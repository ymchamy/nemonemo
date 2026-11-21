/** CDP document correlation: frame + loader + request chain, not last response. */
export class DocumentTrace {
  constructor(mainFrame, limit = 256) {
    this.mainFrame = mainFrame; this.limit = limit; this.chains = new Map();
    this.commits = []; this.same = []; this.clients = []; this.generation = 0;
    this.current = null; this.truncated = false; this.events = 0;
  }
  accept() { if (++this.events > this.limit) { this.truncated = true; return false; } return true; }
  request(e) {
    if (e.type !== 'Document' || e.frameId !== this.mainFrame || !this.accept()) return;
    let chain = this.chains.get(e.requestId);
    if (e.redirectResponse && chain) {
      const prev = chain.hops.at(-1);
      prev.status = e.redirectResponse.status;
      prev.redirect_to = e.request.url;
    } else if (!chain) {
      chain = { request_id: e.requestId, loader_id: e.loaderId, hops: [] };
      this.chains.set(e.requestId, chain);
      if (e.redirectResponse) {
        this.truncated = true;
        chain.hops.push({ url: e.redirectResponse.url, status: e.redirectResponse.status, redirect_to: e.request.url });
      }
    } else {
      // Unexpected request-id reuse cannot be safely associated.
      this.truncated = true; return;
    }
    chain.hops.push({ url: e.request.url, status: null });
  }
  response(e) {
    if (e.type !== 'Document' || e.frameId !== this.mainFrame) return;
    const c = this.chains.get(e.requestId);
    if (c && c.loader_id === e.loaderId && c.hops.at(-1)?.url === e.response.url) {
      c.hops.at(-1).status = e.response.status;
      c.from_service_worker = !!e.response.fromServiceWorker;
    }
  }
  failed(e) {
    const c = this.chains.get(e.requestId);
    if (c) c.network_error = e.canceled ? 'cancelled' : 'network_failure';
  }
  committed({ frame, type }) {
    if (frame.parentId || frame.id !== this.mainFrame || !this.accept()) return;
    frame = { ...frame, url: frame.url + (frame.urlFragment || '') };
    if (this.current && /^https?:/.test(this.current.url) && frame.loaderId !== this.current.loader_id) {
      this.clients.push({ kind: 'client_or_unknown', url: frame.url, from: this.current.url });
    }
    this.current = { loader_id: frame.loaderId, url: frame.url, document_url: frame.url, type };
    this.commits.push({ ...this.current }); this.generation++;
  }
  within(e) {
    if (e.frameId !== this.mainFrame || !this.accept()) return;
    this.same.push({ kind: e.navigationType === 'fragment' ? 'hash' : e.navigationType === 'historyApi' ? 'history_api' : 'same_document_unknown', url: e.url });
    if (this.current) this.current.url = e.url;
  }
  snapshot() { return JSON.stringify([this.generation, this.current]); }
  result(finalUrl) {
    const clean = u => { try { const v = new URL(u); v.hash = ''; return v.href; } catch { return u; } };
    const candidates = [...this.chains.values()].filter(c => c.loader_id === this.current?.loader_id &&
      clean(c.hops.at(-1)?.url) === clean(this.current?.document_url));
    const match = candidates.length === 1 && !candidates[0].network_error ? candidates[0] : null;
    const known = match && this.current?.url === finalUrl;
    const chains = [...this.chains.values()];
    return {
      final_url: finalUrl, document_url: this.current?.url ?? null,
      document_response_url: this.current?.document_url ?? null,
      document_status: known ? match.hops.at(-1).status : null,
      document_status_source: known ? 'frame_loader_request' : 'unknown',
      document_generation: this.generation,
      http_chains: chains,
      http_redirect_count: chains.reduce((sum, c) => sum + c.hops.filter(h => h.redirect_to).length, 0),
      client_navigations: this.clients, same_document_navigations: this.same,
      trace_truncated: this.truncated,
    };
  }
  attach(cdp) {
    cdp.on('Network.requestWillBeSent', e => this.request(e));
    cdp.on('Network.responseReceived', e => this.response(e));
    cdp.on('Network.loadingFailed', e => this.failed(e));
    cdp.on('Page.frameNavigated', e => this.committed(e));
    cdp.on('Page.navigatedWithinDocument', e => this.within(e));
  }
}
