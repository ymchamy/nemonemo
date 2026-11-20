import { bounded } from './config.mjs';

/** A retired Fetch ID is harmless ONLY with matching Network terminal evidence.
 * Unknown protocol/policy errors still invalidate the visit; never allow on error. */
export class NetworkGuard {
  constructor(cdp, permit, timeout) {
    this.cdp = cdp; this.permit = permit; this.timeout = timeout;
    this.pending = new Set(); this.terminal = new Set(); this.closing = false;
    this.resetCounters();
    this.onTerminal = e => {
      this.terminal.add(e.requestId);
      if (this.terminal.size > 2048) this.terminal.delete(this.terminal.values().next().value);
    };
    this.onRequest = e => this.terminal.delete(e.requestId);
    this.onPaused = e => {
      const task = this.handle(e);
      this.pending.add(task);
      task.finally(() => this.pending.delete(task)); // handle always resolves
    };
    cdp.on('Network.loadingFailed', this.onTerminal);
    cdp.on('Network.loadingFinished', this.onTerminal);
    cdp.on('Network.requestWillBeSent', this.onRequest);
    cdp.on('Fetch.requestPaused', this.onPaused);
  }
  resetCounters() { this.intercepted = 0; this.blocked = 0; this.retired = 0; this.errors = new Set(); }
  async send(method, requestId, params = {}) {
    return bounded(this.cdp.send(method, { requestId, ...params }), this.timeout(), 'guard_timeout');
  }
  async handle(e) {
    if (this.closing) {
      try { await this.send('Fetch.failRequest', e.requestId, { errorReason:'Aborted' }); } catch {}
      return;
    }
    this.intercepted++;
    let permitted = false;
    try {
      permitted = await bounded(this.permit(e.request.url), this.timeout(), 'guard_timeout');
      if (!permitted) this.blocked++;
      await this.send(permitted ? 'Fetch.continueRequest' : 'Fetch.failRequest', e.requestId,
        permitted ? {} : { errorReason:'BlockedByClient' });
    } catch (e2) {
      if (this.closing) return;
      const stale = /Invalid (?:InterceptionId|interception id)|Invalid RequestId/i.test(e2.message || '');
      if (stale && e.networkId) {
        // Network.loadingFailed may be queued just after the Fetch command error.
        try { await new Promise(resolve => setTimeout(resolve, Math.min(50, this.timeout()))); } catch {}
        if (this.terminal.has(e.networkId)) { this.retired++; return; }
      }
      this.errors.add(stale ? 'unconfirmed_interception_id' : e2.message === 'guard_timeout' || e2.message === 'deadline_exceeded'
        ? 'guard_timeout' : /closed|detached/i.test(e2.message || '') ? 'guard_session_closed' : 'guard_command_or_policy_failed');
      try { await this.send('Fetch.failRequest', e.requestId, { errorReason:'BlockedByClient' }); } catch {}
    }
  }
  async settle(ms) {
    try {
      // Include newly queued callbacks, but never let a request stream extend the deadline.
      await bounded((async () => { while (this.pending.size) await Promise.all([...this.pending]); })(), ms, 'guard_timeout');
    } catch { this.errors.add('guard_timeout'); }
  }
  result() {
    return { method:'CDP.Fetch', intercepted:this.intercepted, blocked:this.blocked,
      retired_requests:this.retired, error_codes:[...this.errors].sort(), complete_isolation:false };
  }
  // Keep failing new paused requests until the page closes. Never disable Fetch to clean up.
  closingPage() { this.closing = true; }
  detach() {
    this.cdp.off('Network.loadingFailed',this.onTerminal);
    this.cdp.off('Network.loadingFinished',this.onTerminal);
    this.cdp.off('Network.requestWillBeSent',this.onRequest);
    this.cdp.off('Fetch.requestPaused',this.onPaused);
  }
}
