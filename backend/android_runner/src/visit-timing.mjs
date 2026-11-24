import { bounded, VISIT_CLEANUP_RESERVE_MS } from './config.mjs';

/** All operation and stage limits share the visit's monotonic work deadline. */
export class VisitTiming {
  constructor(visitMs, now = () => performance.now()) {
    this.now = now;
    this.workEnd = now() + visitMs - VISIT_CLEANUP_RESERVE_MS;
  }
  scope(ms, code) { return { end: this.now() + ms, code }; }
  limit(ms, code, scope) {
    const now = this.now();
    let end = now + ms;
    if (scope && scope.end <= end) { end = scope.end; code = scope.code; }
    if (this.workEnd <= end) { end = this.workEnd; code = 'visit_work_timeout'; }
    const left = Math.floor(end - now);
    if (left <= 0) throw new Error(code);
    return { ms: left, code };
  }
  left(ms = Infinity) { return this.limit(ms, 'visit_work_timeout').ms; }
  async run(code, ms, action, scope) {
    // Evaluate the deadline before starting work, rather than racing an already-started operation.
    const limit = this.limit(ms, code, scope);
    const expires = this.now() + limit.ms;
    try {
      const value = await bounded(Promise.resolve().then(() => action(limit.ms)), limit.ms, limit.code);
      // A busy event loop can delay the timer; a late result must not become a successful visit.
      if (this.now() >= expires) throw new Error(limit.code);
      return value;
    } catch (e) {
      if (e.name === 'TimeoutError' || ['adb_command_timeout', 'device_recovery_timeout', 'deadline_exceeded'].includes(e.message)) {
        throw new Error(limit.code);
      }
      throw e;
    }
  }
}
