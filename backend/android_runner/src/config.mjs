import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CHROME = 'com.android.chrome';
export const PROBE = 'com.nemonemo.cloakingprobe';
export const ORDER = ['A1', 'B1', 'C1', 'B2', 'C2', 'A2'];
// Two bounded 3-second closes, plus time to return the result before the parent watchdog.
export const VISIT_CLEANUP_RESERVE_MS = 8000;
export function unavailableVisit(job, code, status = 'unavailable') {
  return { scan_id: job.scan_id, visit_id: job.visit_id, profile: job.visit_id[0], order: job.order,
    status, error_code: code, incomplete_reasons: code ? [code] : [],
    started_at: null, finished_at: null, elapsed_ms: null,
    versions: { android: null, chrome: null, webview: null, playwright: '1.65.0' },
    ua: null, configuration: null, final_url: null, document_url: null, document_response_url: null,
    document_status: null, document_status_source: 'unknown', document_generation: null,
    http_chains: null, http_redirect_count: null, client_navigations: null, same_document_navigations: null,
    phash: null, capture: null, capture_consistent: false, artifact_sha256: null };
}
export const BOT_UA = 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

function parseExternalTestOrigins(value) {
  const raw = String(value || '').trim();
  if (raw === '*') return ['*'];
  const entries = raw.split(',').map(x => x.trim()).filter(Boolean);
  if (!entries.length || entries.length > 20) throw new Error('external_test_origins_required');
  const origins = [];
  for (const entry of entries) {
    let parsed;
    try { parsed = new URL(entry); } catch { throw new Error('invalid_external_test_origin'); }
    if (parsed.protocol !== 'https:' || parsed.origin !== entry || parsed.username || parsed.password) {
      throw new Error('invalid_external_test_origin');
    }
    origins.push(parsed.origin);
  }
  return [...new Set(origins)];
}

export function config(env = process.env) {
  const num = (name, fallback, min = 1, max = 3600000) => {
    const n = Number(env[name] ?? fallback);
    if (!Number.isInteger(n) || n < min || n > max) throw new Error(`invalid_${name}`);
    return n;
  };
  const c = {
    serial: env.ANDROID_SERIAL, avd: env.ANDROID_AVD_NAME,
    adb: env.ADB_PATH || 'adb', token: env.ANDROID_RUNNER_TOKEN || '',
    bind: env.RUNNER_BIND || '127.0.0.1', port: num('RUNNER_PORT', 8765, 1, 65535),
    stateDir: path.resolve(env.RUNNER_STATE_DIR || path.join(ROOT, 'state')),
    mode: env.RUNNER_MODE || 'development', fixtureOrigin: env.FIXTURE_ORIGIN,
    externalTestOrigins: [],
    prepareMs: num('ANDROID_PREPARE_MS', 40000), navMs: num('ANDROID_NAV_MS', 20000),
    observeMs: num('ANDROID_OBSERVE_MS', 5000), captureMs: num('ANDROID_CAPTURE_MS', 10000),
    captureStageMs: num('ANDROID_CAPTURE_STAGE_MS', 25000),
    visitMs: num('ANDROID_VISIT_MS', 90000), scanMs: num('ANDROID_SCAN_MS', 700000),
    leaseMs: num('RUNNER_LEASE_MS', 30000), recoveryMs: num('ANDROID_RECOVERY_MS', 20000),
    keepMs: num('RUNNER_KEEP_MS', 86400000, 60000, 604800000),
    maxDisk: num('RUNNER_MAX_DISK_BYTES', 512 * 1024 * 1024, 1024 * 1024, 2147483647),
    maxImage: 2 * 1024 * 1024, maxResult: 1024 * 1024, maxJobs: num('RUNNER_MAX_JOBS', 10000, 1, 100000),
    width: num('CAPTURE_WIDTH', 360, 100, 1080), height: num('CAPTURE_HEIGHT', 480, 100, 1920),
  };
  if (!/^emulator-\d{4,5}$/.test(c.serial || '') || !/^[A-Za-z0-9_.-]{1,100}$/.test(c.avd || '')) throw new Error('explicit_emulator_required');
  if (env.ANDROID_RESET_ACK !== `${c.avd}:${c.serial}`) throw new Error('dedicated_avd_reset_ack_required');
  if (c.token.length < 32 || /[\r\n]/.test(c.token)) throw new Error('runner_token_required');
  if (!['development', 'external-test', 'production'].includes(c.mode)) throw new Error('invalid_mode');
  if (c.mode !== 'production' && (!c.fixtureOrigin || new URL(c.fixtureOrigin).origin !== c.fixtureOrigin)) throw new Error('fixture_origin_required');
  if (c.mode === 'external-test') {
    c.externalTestOrigins = parseExternalTestOrigins(env.EXTERNAL_TEST_ORIGINS);
    if (env.ANDROID_ISOLATION_ACK) throw new Error('external_test_isolation_ack_forbidden');
  }
  if (c.mode === 'production' && env.ANDROID_ISOLATION_ACK !== 'dedicated-egress-verified') throw new Error('external_isolation_required');
  if (c.scanMs < c.visitMs || c.leaseMs < 5000 || c.visitMs <= VISIT_CLEANUP_RESERVE_MS ||
      c.captureStageMs < c.captureMs) throw new Error('invalid_budgets');
  return c;
}

export class Budget {
  constructor(ms) { this.end = performance.now() + ms; }
  left(cap = Infinity) {
    const n = Math.floor(Math.min(cap, this.end - performance.now()));
    if (n <= 0) throw new Error('deadline_exceeded');
    return n;
  }
}
export function bounded(promise, ms, code = 'operation_timeout') {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(code)), ms);
  })]).finally(() => clearTimeout(timer));
}
export const validId = id => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id);
