import http from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { config, validId } from './config.mjs';
import { allowed, validUrl } from './policy.mjs';
import { Store, RunnerLock } from './store.mjs';
import { Manager } from './manager.mjs';

export function createServer(cfg, manager, store) {
  const digest = x => createHash('sha256').update(x).digest();
  const auth = digest(`Bearer ${cfg.token}`);
  let submissions = Promise.resolve();
  return http.createServer({ maxHeaderSize: 8192, requestTimeout: 10000, headersTimeout: 10000 }, async (req, res) => {
    const respond = (status, data) => {
      const body = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data));
      if (body.length > (Buffer.isBuffer(data) ? cfg.maxImage : cfg.maxResult)) { res.writeHead(500); res.end(); return; }
      res.writeHead(status, { 'Content-Type': Buffer.isBuffer(data) ? 'image/png' : 'application/json',
        'Content-Length': body.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(body);
    };
    if (!timingSafeEqual(auth, digest(req.headers.authorization || ''))) { respond(401, { error: 'unauthorized' }); return; }
    try {
      if (req.method === 'GET' && req.url === '/v1/health') {
        respond(200, { state: manager.quarantined ? 'quarantined' : manager.active ? 'busy' : 'ready',
          scan_id: manager.active?.job.scan_id ?? null, mode: cfg.mode, isolation_verified: false }); return;
      }
      if (req.method === 'POST' && req.url === '/v1/jobs') {
        const chunks = []; let size = 0;
        for await (const chunk of req) { size += chunk.length; if (size > 4096) { respond(413, { error: 'body_limit' }); return; } chunks.push(chunk); }
        const body = JSON.parse(Buffer.concat(chunks));
        if (!body || Object.keys(body).sort().join(',') !== 'scan_id,url' || !validId(body.scan_id) || !validUrl(body.url)) {
          respond(400, { error: 'invalid_job' }); return;
        }
        if (!await allowed(body.url, cfg)) { respond(403, { error: 'target_policy' }); return; }
        const work = submissions.then(() => manager.submit(body.scan_id, body.url));
        submissions = work.catch(() => {});
        const result = await work; respond(result.code, result.body); return;
      }
      const match = /^\/v1\/jobs\/([^/]+)(?:\/artifacts\/([a-f0-9]{64}))?$/.exec(req.url);
      if (!match || !validId(match[1])) { respond(404, { error: 'not_found' }); return; }
      if (req.method === 'GET' && match[2]) { respond(200, await store.artifact(match[1], match[2])); return; }
      if (req.method === 'GET') {
        const job = await manager.get(match[1]); respond(job ? job.state === 'expired' ? 410 : 200 : 404, job || { error: 'not_found' }); return;
      }
      if (req.method === 'DELETE' && !match[2]) { respond(202, await manager.cancel(match[1])); return; }
      respond(405, { error: 'method_not_allowed' });
    } catch { respond(400, { error: 'request_failed' }); }
  });
}

async function main() {
  const cfg = config(), store = new Store(cfg), lock = new RunnerLock(cfg);
  await lock.acquire(); await store.init();
  const manager = new Manager(cfg, store, lock);
  await manager.start();
  const server = createServer(cfg, manager, store);
  server.keepAliveTimeout = 5000;
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(cfg.port, cfg.bind, resolve); });
  console.log('Android runner ready (authenticated management API; isolation not certified).');
  let closing = false;
  const close = async () => {
    if (closing) return; closing = true;
    server.close(); server.closeIdleConnections();
    try { await manager.close(); process.exit(0); } catch { process.exit(1); }
  };
  process.on('SIGINT', close); process.on('SIGTERM', close);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => { console.error('Runner startup failed; check configuration/device and recovery procedure.'); process.exitCode = 1; });
}
