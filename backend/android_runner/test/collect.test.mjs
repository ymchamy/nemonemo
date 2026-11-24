import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { collectVisit } from '../src/collect.mjs';
import { BOT_UA } from '../src/config.mjs';

const cfg = { serial: 'emulator-5580', mode: 'development', fixtureOrigin: 'http://fixture.test',
  prepareMs: 40000, navMs: 20000, observeMs: 1, captureMs: 10000, captureStageMs: 25000,
  visitMs: 90000, width: 360, height: 480, maxImage: 2097152 };
const target = 'http://fixture.test/slow-load';
const timeout = () => Object.assign(new Error('must not leak private page contents'), { name: 'TimeoutError' });

function setup(profile, { fail, navigationTimeout = false, exhaustObservation = false, exhaustCapture = false } = {}) {
  let now = 0, currentUrl = 'about:blank', nonce, captures = 0, metricsRead = 0;
  const closes = [], navigations = [];
  const ua = profile === 'C' ? BOT_UA : profile === 'B' ? 'test; wv)' : 'test Chrome';
  const cdp = new EventEmitter();
  const tickCapture = () => { if (exhaustCapture) now += 6000; };
  cdp.send = async method => {
    if (fail === method) throw timeout();
    if (method === 'Page.getFrameTree') return { frameTree: { frame: { id: 'top' } } };
    if (method === 'Page.captureScreenshot') {
      captures++; tickCapture();
      const png = Buffer.alloc(24);
      png.writeUInt32BE(cfg.width, 16); png.writeUInt32BE(cfg.height, 20);
      return { data: png.toString('base64') };
    }
    return {};
  };
  const page = {
    setDefaultTimeout() {}, on() {}, context: () => ctx, url: () => currentUrl,
    async goto(url, options) {
      navigations.push({ url, ...options }); currentUrl = url;
      if (url.includes('/__probe')) {
        nonce = new URL(url).searchParams.get('nonce');
        cdp.emit('Fetch.requestPaused', { requestId: 'probe', request: { url } });
      }
      if (url === target) {
        cdp.emit('Network.requestWillBeSent', { requestId: 'doc', loaderId: 'loader', frameId: 'top', type: 'Document', request: { url } });
        cdp.emit('Network.responseReceived', { requestId: 'doc', loaderId: 'loader', frameId: 'top', type: 'Document', response: { url, status: 200 } });
        cdp.emit('Page.frameNavigated', { frame: { id: 'top', loaderId: 'loader', url } });
        if (exhaustObservation) now = 82000;
        if (navigationTimeout || options.waitUntil === 'load') throw timeout();
      }
    },
    async evaluate(fn) {
      const code = fn.toString();
      if (code.includes('navigator.userAgent')) return { ua, hints: null, body: JSON.stringify({ nonce, user_agent: ua, client_hints: {} }) };
      if (code.includes('activeElement')) {
        if (fail === 'capture_prepare') throw timeout();
        tickCapture(); return;
      }
      if (code.includes('time_origin')) {
        tickCapture();
        return { url: currentUrl, document_url: currentUrl, time_origin: exhaustCapture ? ++metricsRead : 1,
          viewport: [360, 480], dpr: 2, scale: 1, scroll: [0, 0], visual_viewport: [360, 480] };
      }
      return { state_text: 'CLEAN' };
    },
  };
  const ctx = { pages: () => [page], on() {}, routeWebSocket: async () => {},
    newCDPSession: async () => cdp, close: async () => { closes.push('context'); } };
  const device = { serial: () => cfg.serial, setDefaultTimeout() {},
    launchBrowser: async () => { if (fail === 'launch') throw timeout(); return ctx; },
    webView: async () => ({ page: async () => page }), close: async () => { closes.push('device'); } };
  const dependencies = { loadAndroid: async () => ({ devices: async () => [device] }), reset: async () => {},
    readVersions: async () => ({ android: 'test' }), runAdb: async () => '', permit: async () => true, now: () => now };
  return { closes, navigations, captures: () => captures,
    run: () => collectVisit({ scan_id: 'test', visit_id: profile + '1', order: 0, url: target }, cfg, async () => 'saved', dependencies) };
}

test('all profiles use DOMContentLoaded and the same observation/capture policy for slow-loading pages', async () => {
  for (const profile of ['A', 'B', 'C']) {
    const h = setup(profile), result = await h.run();
    assert.equal(result.status, 'ok', result.error_code);
    assert.deepEqual(result.incomplete_reasons, []);
    assert.equal(result.document_status, 200);
    assert.equal(result.capture_consistent, true);
    assert.equal(result.configuration.timing.observe_ms, cfg.observeMs);
    assert.equal(result.configuration.timing.capture_stage_ms, 25000);
    const navigation = h.navigations.find(n => n.url === target);
    assert.equal(navigation.waitUntil, 'domcontentloaded');
    assert.equal(navigation.timeout, 20000);
    assert.deepEqual(h.closes, ['context', 'device']);
  }
});

test('real navigation timeout remains incomplete even when capture subsequently succeeds', async () => {
  const result = await setup('C', { navigationTimeout: true }).run();
  assert.equal(result.status, 'ok');
  assert.ok(result.incomplete_reasons.includes('navigation_timeout'));
});

test('preparation and capture failures expose fixed stage codes and still close connections', async () => {
  for (const [fail, expected] of [['launch', 'browser_launch_timeout'], ['Page.enable', 'cdp_setup_timeout'],
    ['capture_prepare', 'capture_prepare_timeout'], ['Page.captureScreenshot', 'capture_screenshot_timeout']]) {
    const h = setup('A', { fail }), result = await h.run();
    assert.equal(result.error_code, expected);
    assert.ok(result.incomplete_reasons.includes(expected));
    assert.ok(h.closes.includes('device'));
    if (fail !== 'launch') assert.ok(h.closes.includes('context'));
    assert.equal(JSON.stringify(result).includes('private page'), false);
  }
});

test('the shared capture budget also covers the second attempt', async () => {
  const h = setup('A', { exhaustCapture: true }), result = await h.run();
  assert.equal(result.error_code, 'capture_stage_timeout');
  assert.equal(h.captures(), 1);
  assert.equal(result.artifact_sha256, null);
  assert.deepEqual(h.closes, ['context', 'device']);
});

test('insufficient observation budget cannot produce a successful shortened observation', async () => {
  const h = setup('B', { exhaustObservation: true }), result = await h.run();
  assert.equal(result.error_code, 'visit_work_timeout');
  assert.equal(h.captures(), 0);
  assert.deepEqual(h.closes, ['context', 'device']);
});
