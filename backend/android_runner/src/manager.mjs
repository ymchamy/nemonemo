import { fork } from 'node:child_process';
import path from 'node:path';
import { ROOT, ORDER, unavailableVisit } from './config.mjs';
import { stopApps } from './device.mjs';

function recoveryCode(error) {
  const known = ['adb_command_timeout', 'adb_command_failed', 'device_recovery_timeout', 'device_process_response_invalid',
    'device_unavailable', 'avd_name_response_invalid', 'avd_identity_mismatch', 'physical_device_refused', 'device_not_booted',
    'external_test_ipv6_not_disabled', 'external_test_ipv6_route_present', 'external_test_device_not_pristine'];
  return known.includes(error?.message) ? error.message : 'device_recovery_failed';
}

export function childVisit(cfg, job, signal, lock, launch = fork) {
  return new Promise((resolve, reject) => {
    const started = performance.now();
    const child = launch(path.join(ROOT, 'src', 'visit-child.mjs'), [], {
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'], windowsHide: true,
      // Management credentials are not passed to the browser process or page.
      env: { ...process.env },
    });
    let result, timedOut = false, childError = false, reapTimer;
    const stop = () => {
      timedOut = true;
      try { child.kill('SIGKILL'); } catch { childError = true; }
      if (!reapTimer) reapTimer = setTimeout(() => {
        clearTimeout(timer);
        signal.removeEventListener('abort', stop);
        reject(new Error('child_unreaped')); // caller quarantines; never release an unconfirmed child
      }, 5000);
    };
    const timer = setTimeout(stop, Math.max(1, cfg.visitMs - (performance.now() - started)));
    signal.addEventListener('abort', stop, { once: true });
    let ready;
    const childReady = new Promise(resolve => { ready = resolve; });
    child.on('message', message => { if (message.ready) ready(); if (message.result) result = message.result; });
    child.once('error', () => { childError = true; stop(); });
    child.once('close', () => {
      clearTimeout(timer); signal.removeEventListener('abort', stop);
      clearTimeout(reapTimer);
      if (childError) reject(new Error('child_failed'));
      else if (timedOut) reject(new Error(signal.aborted ? 'cancelled' : 'visit_timeout'));
      else if (!result) reject(new Error('child_failed'));
      else resolve(result);
    });
    Promise.all([lock.update(job.scan_id, child.pid), childReady]).then(() => {
      const remaining = Math.floor(cfg.visitMs - (performance.now() - started));
      if (timedOut) return;
      if (signal.aborted || remaining <= 0) stop();
      else child.send({ ...job, visit_budget_ms: remaining });
    }).catch(stop);
  });
}

export class Manager {
  constructor(cfg, store, lock, { execute = childVisit, recover = stopApps } = {}) {
    this.cfg = cfg; this.store = store; this.lock = lock; this.execute = execute; this.recover = recover;
    this.active = null; this.quarantined = false; this.accepting = true;
  }
  async start() { await this.recover(this.cfg); }
  async submit(id, url) {
    // The HTTP handler serializes submit calls. No awaits can admit a competing job.
    const prior = await this.store.read(id);
    if (prior) {
      if (prior.url !== url) return { code: 409, body: { error: 'scan_id_conflict' } };
      if (prior.state === 'expired') return { code: 410, body: { error: 'result_expired' } };
      if (this.active?.job.scan_id === id) this.active.lease = performance.now();
      return { code: 200, body: prior };
    }
    if (!this.accepting || this.quarantined) return { code: 503, body: { error: 'device_quarantined' } };
    if (this.active) return { code: 409, body: { error: 'busy' } };
    await this.store.reserve(id);
    const job = { scan_id: id, url, state: 'running', created_at: Date.now(),
      result: { scan_id: id, url, order: ORDER, isolation: { mode: this.cfg.mode, verified: false,
        external_egress_required: true }, visits: [] } };
    const state = { job, lease: performance.now(), start: performance.now(), abort: new AbortController() };
    this.active = state;
    await this.store.write(job);
    state.promise = this.run(state);
    return { code: 202, body: { scan_id: id, state: 'running' } };
  }
  async get(id) {
    if (this.active?.job.scan_id === id) this.active.lease = performance.now();
    const job = await this.store.read(id);
    if (job && Date.now() - job.created_at > this.cfg.keepMs && job.state !== 'running') return { state: 'expired' };
    return job;
  }
  async cancel(id) {
    if (this.active?.job.scan_id === id) {
      this.active.abort.abort();
      // Do not return a large result; client may be cancelling during a soft timeout.
      return { state: 'cancelling' };
    }
    return { state: 'inactive' };
  }
  async run(state) {
    const { job } = state;
    let recoveryFailed = false, heartbeatAt = performance.now();
    const watchdog = setInterval(() => {
      if (performance.now() - state.lease > this.cfg.leaseMs || performance.now() - state.start > this.cfg.scanMs) state.abort.abort();
      if (performance.now() - heartbeatAt >= 5000 && this.lock.heartbeat) {
        heartbeatAt = performance.now();
        this.lock.heartbeat().catch(() => { recoveryFailed = true; this.quarantined = true; state.abort.abort(); });
      }
    }, Math.min(1000, this.cfg.leaseMs / 3));
    try {
      for (const [order, visit_id] of ORDER.entries()) {
        if (state.abort.signal.aborted) break;
        await this.lock.update(job.scan_id);
        let visit;
        try {
          visit = await this.execute(this.cfg, { scan_id: job.scan_id, url: job.url, visit_id, order }, state.abort.signal, this.lock);
        } catch (e) {
          if (e.message === 'child_unreaped') { this.quarantined = true; recoveryFailed = true; }
          visit = unavailableVisit({ scan_id: job.scan_id, visit_id, order },
            ['visit_timeout', 'cancelled', 'child_failed', 'child_unreaped'].includes(e.message) ? e.message : 'visit_failed', 'error');
        }
        job.result.visits.push(visit);
        await this.store.write(job);
        if (recoveryFailed) break;
        // Child is closed before recovery. A timeout alone never frees the device.
        try { await this.recover(this.cfg); }
        catch (e) { job.result.error_code = recoveryCode(e); recoveryFailed = true; this.quarantined = true; break; }
        await this.lock.update(job.scan_id);
      }
    } catch { this.quarantined = true; recoveryFailed = true; }
    finally {
      clearInterval(watchdog);
      if (!recoveryFailed) {
        try { await this.recover(this.cfg); }
        catch (e) { job.result.error_code = recoveryCode(e); recoveryFailed = true; this.quarantined = true; }
      }
      for (const [order, visit_id] of ORDER.entries()) {
        if (!job.result.visits.some(v => v.visit_id === visit_id)) job.result.visits.push(unavailableVisit(
          { scan_id: job.scan_id, visit_id, order }, recoveryFailed ? 'device_recovery_failed' : 'cancelled_or_deadline'));
      }
      job.state = recoveryFailed ? 'failed' : state.abort.signal.aborted ? 'cancelled' : 'done';
      job.result.device_recovered = !recoveryFailed;
      try {
        await this.store.write(job);
        if (recoveryFailed) { if (this.lock.heartbeat) await this.lock.heartbeat(); }
        else await this.lock.update(null);
      }
      catch { this.quarantined = true; }
      this.active = null;
    }
  }
  async close() {
    this.accepting = false;
    if (this.active) { this.active.abort.abort(); await this.active.promise; }
    if (!this.quarantined) { await this.recover(this.cfg); await this.lock.release(); }
  }
}
