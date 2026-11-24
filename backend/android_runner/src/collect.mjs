import { randomUUID } from 'node:crypto';
import { Budget, bounded, BOT_UA, PROBE, unavailableVisit, VISIT_CLEANUP_RESERVE_MS } from './config.mjs';
import { VisitTiming } from './visit-timing.mjs';
import { resetVisit, versions, adb } from './device.mjs';
import { allowed } from './policy.mjs';
import { DocumentTrace } from './trace.mjs';
import { NetworkGuard } from './network-guard.mjs';

const WEBVIEW_SETTINGS = {
  javascript: true, dom_storage: true, default_user_agent: true, debugging: 'debug_build_only',
  native_bridge: false, file_access: false, content_access: false, file_chooser: false,
  downloads: false, permissions: 'deny', external_apps: false, ssl_errors: 'cancel',
  popups: 'deny', third_party_cookies: false, mixed_content: 'never_allow',
  safe_browsing: true, media_requires_gesture: true, zoom: false, cache: 'no_cache',
  service_worker_network: false, representative_of_all_apps: false,
};

export async function collectVisit(job, cfg, saveImage, {
  loadAndroid = async () => (await import('playwright'))._android,
  reset = resetVisit, readVersions = versions, runAdb = adb, permit = allowed,
  now = () => performance.now(),
} = {}) {
  const timing = new VisitTiming(Math.min(job.visit_budget_ms ?? cfg.visitMs, cfg.visitMs), now);
  const step = (code, ms, action, scope) => timing.run(code, ms, action, scope);
  const profile = job.visit_id[0];
  const out = {
    ...unavailableVisit(job, null),
    scan_id: job.scan_id, visit_id: job.visit_id, profile, order: job.order,
    started_at: new Date().toISOString(), status: 'error', error_code: null,
    incomplete_reasons: [], capture_consistent: false, phash: null,
    configuration: { real_android: true, reset: 'force_stop_and_pm_clear_fixed_package',
      viewport_requested: [cfg.width, cfg.height], popup_policy: 'deny',
      user_agent_override: profile === 'C' ? BOT_UA : null,
      googlebot_reproduction: false, client_hints_may_differ: true,
      webview: profile === 'B' ? WEBVIEW_SETTINGS : null,
      timing: { navigation_wait_until: 'domcontentloaded', observe_ms: cfg.observeMs,
        capture_operation_ms: cfg.captureMs, capture_stage_ms: cfg.captureStageMs,
        cleanup_reserve_ms: VISIT_CLEANUP_RESERVE_MS } },
  };
  let device, ctx, guard;
  const start = now();
  try {
    const android = await step('android_driver_timeout', cfg.prepareMs, () => loadAndroid());
    await step('device_reset_timeout', cfg.prepareMs, ms => reset(cfg, profile, new Budget(ms)));
    out.versions = await step('device_versions_timeout', cfg.prepareMs, ms => readVersions(cfg, new Budget(ms)));
    const devices = await step('device_discovery_timeout', cfg.prepareMs,
      () => android.devices({ host: '127.0.0.1', port: 5037, omitDriverInstall: true }));
    device = devices.find(d => d.serial() === cfg.serial);
    for (const other of devices.filter(d => d !== device)) await step('device_close_timeout', cfg.prepareMs, () => other.close());
    if (!device) throw new Error('specified_device_unavailable');
    device.setDefaultTimeout(timing.left(cfg.prepareMs));
    let page;
    if (profile === 'B') {
      await step('webview_launch_timeout', cfg.prepareMs,
        ms => runAdb(cfg, ['shell', 'am', 'start', '-W', '-n', `${PROBE}/.ProbeActivity`], ms));
      const view = await step('webview_connect_timeout', cfg.prepareMs,
        ms => device.webView({ pkg: PROBE }, { timeout: ms }));
      page = await step('webview_page_timeout', cfg.prepareMs, () => view.page());
      ctx = page.context();
    } else {
      ctx = await step('browser_launch_timeout', cfg.prepareMs, () => device.launchBrowser({ pkg: 'com.android.chrome',
        viewport: null, acceptDownloads: false, serviceWorkers: 'block',
        args: ['--no-first-run', '--no-default-browser-check', '--disable-fre'],
        ...(profile === 'C' ? { userAgent: BOT_UA } : {}),
      }));
      page = ctx.pages()[0] || await step('page_setup_timeout', cfg.prepareMs, () => ctx.newPage());
    }
    page.setDefaultTimeout(timing.left(cfg.prepareMs));
    page.on('dialog', d => d.dismiss().catch(() => {}));
    page.on('download', d => d.cancel().catch(() => {}));
    ctx.on('page', popup => { if (popup !== page) popup.close().catch(() => {}); });
    for (const extra of ctx.pages().filter(p => p !== page)) await step('page_setup_timeout', cfg.prepareMs, () => extra.close());
    await step('page_setup_timeout', cfg.prepareMs, () => ctx.routeWebSocket('**/*', ws => ws.close()));
    const cdp = await step('cdp_setup_timeout', cfg.prepareMs, () => ctx.newCDPSession(page));
    const send = (method, params = {}, code = 'cdp_setup_timeout') => step(code, cfg.prepareMs, () => cdp.send(method, params));
    await send('Page.enable'); await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    await send('Network.setBypassServiceWorker', { bypass: true });
    // Keep the real Android renderer and native DPR. setViewportSize alone can
    // implicitly select desktop metrics on an attached persistent context.
    await send('Emulation.setDeviceMetricsOverride', {
      width: cfg.width, height: cfg.height, deviceScaleFactor: 0, mobile: true,
      screenOrientation: { type: 'portraitPrimary', angle: 0 },
    });
    await send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
    const probeUrl = cfg.mode === 'production' ? process.env.UA_PROBE_URL : `${cfg.fixtureOrigin}/__probe`;
    if (!probeUrl) throw new Error('ua_probe_url_required');
    if (!await step('ua_probe_policy_timeout', cfg.prepareMs, () => permit(probeUrl, cfg))) throw new Error('ua_probe_policy_denied');
    guard = new NetworkGuard(cdp, url => permit(url, cfg), () => timing.left(cfg.prepareMs));
    await send('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] });

    // Validate UA against a controlled server, not the requested configuration object.
    const nonce = randomUUID();
    const check = new URL(probeUrl); check.searchParams.set('nonce', nonce);
    await step('ua_probe_navigation_timeout', cfg.navMs,
      ms => page.goto(check.href, { waitUntil: 'load', timeout: ms }));
    const observed = await step('ua_probe_evaluate_timeout', cfg.prepareMs, () => page.evaluate(() => ({ ua: navigator.userAgent,
      hints: navigator.userAgentData?.toJSON() ?? null, body: document.body.innerText })));
    const echoed = JSON.parse(observed.body);
    if (echoed.nonce !== nonce || echoed.user_agent !== observed.ua ||
        (profile === 'C' && observed.ua !== BOT_UA)) throw new Error('ua_verification_failed');
    await step('ua_probe_settle_timeout', cfg.prepareMs, ms => guard.settle(ms));
    if (!guard.intercepted || guard.errors.size) throw new Error('interception_unavailable');
    out.ua = { navigator: observed.ua, server_header: echoed.user_agent,
      navigator_client_hints: observed.hints, server_client_hints: echoed.client_hints,
      verified: true, probe_url: probeUrl };
    await step('browser_reset_timeout', cfg.navMs, ms => page.goto('about:blank', { timeout: ms }));
    await step('browser_reset_timeout', cfg.prepareMs, ms => guard.settle(ms));
    await send('Network.clearBrowserCookies', {}, 'browser_reset_timeout');
    await send('Network.clearBrowserCache', {}, 'browser_reset_timeout');
    const { frameTree } = await send('Page.getFrameTree', {}, 'trace_setup_timeout');
    const trace = new DocumentTrace(frameTree.frame.id); trace.attach(cdp);
    // Do not erase guard failures from the UA-check/blank transition.
    if (guard.errors.size) throw new Error('interception_unavailable');
    guard.resetCounters();
    try {
      await step('navigation_timeout', cfg.navMs,
        ms => page.goto(job.url, { waitUntil: 'domcontentloaded', timeout: ms }));
    } catch (e) {
      if (e.message === 'visit_work_timeout') throw e;
      out.incomplete_reasons.push(e.message === 'navigation_timeout' ? 'navigation_timeout' : 'navigation_failure');
    }
    // All profiles receive the full observation window; never silently shorten it at the deadline.
    if (timing.left() < cfg.observeMs) throw new Error('observation_timeout');
    await new Promise(resolve => setTimeout(resolve, cfg.observeMs));
    timing.left();
    const captureScope = timing.scope(cfg.captureStageMs, 'capture_stage_timeout');
    const capture = (code, action) => step(code, cfg.captureMs, action, captureScope);
    await capture('capture_prepare_timeout', () => page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); window.scrollTo(0, 0); }));
    const metrics = () => page.evaluate(() => ({ url: location.href, document_url: document.URL,
      time_origin: performance.timeOrigin, viewport: [innerWidth, innerHeight], dpr: devicePixelRatio,
      scale: visualViewport?.scale ?? null, scroll: [scrollX, scrollY],
      visual_viewport: [visualViewport?.width ?? null, visualViewport?.height ?? null],
    }));
    let image, before;
    for (let attempt = 0; attempt < 2; attempt++) {
      before = await capture('capture_metrics_timeout', metrics);
      const generation = trace.snapshot();
      if (before.viewport[0] < cfg.width || before.viewport[1] < cfg.height || before.scale !== 1 || before.scroll.some(x => x !== 0) ||
          !Number.isFinite(before.dpr) || before.dpr <= 0 ||
          Math.abs(before.visual_viewport[0] - cfg.width) > .01 || Math.abs(before.visual_viewport[1] - cfg.height) > .01) {
        throw new Error('capture_geometry_unavailable');
      }
      // Chromium restores the capturing session's metrics after a screenshot.
      // page.screenshot uses Playwright's OTHER session and resets our viewport on Android.
      const shot = await capture('capture_screenshot_timeout', () => cdp.send('Page.captureScreenshot', { format:'png', fromSurface:true,
        captureBeyondViewport:false, clip:{ x:0, y:0, width:cfg.width, height:cfg.height, scale:1 / before.dpr } }));
      if (shot.data.length > Math.ceil(cfg.maxImage / 3) * 4) throw new Error('image_size_limit');
      image = Buffer.from(shot.data, 'base64');
      if (image.length < 24 || image.readUInt32BE(16) !== cfg.width || image.readUInt32BE(20) !== cfg.height) throw new Error('capture_dimensions_mismatch');
      const after = await capture('capture_metrics_timeout', metrics);
      if (trace.snapshot() === generation && JSON.stringify(before) === JSON.stringify(after)) { out.capture_consistent = true; break; }
    }
    Object.assign(out, trace.result(page.url()));
    if (cfg.mode === 'development') {
      out.fixture_observations = await capture('capture_fixture_timeout',
        () => page.evaluate(() => ({ state_text: document.getElementById('state')?.textContent ?? null })));
    }
    if (!out.capture_consistent) out.incomplete_reasons.push('navigation_during_capture');
    if (out.document_status === null) out.incomplete_reasons.push('document_status_unknown');
    if (trace.truncated) out.incomplete_reasons.push('trace_limit');
    await capture('capture_guard_timeout', ms => guard.settle(ms));
    if (guard.blocked) out.incomplete_reasons.push('network_policy_blocked');
    if (guard.errors.size) out.incomplete_reasons.push('network_guard_error');
    out.interception = guard.result();
    if (image.length > cfg.maxImage) throw new Error('image_size_limit');
    out.capture = { method: 'web_content_clip', transport:'cdp_same_session', css_clip: [0, 0, cfg.width, cfg.height],
      pixels: [image.readUInt32BE(16), image.readUInt32BE(20)], viewport: before.viewport,
      dpr: before.dpr, visual_viewport: before.visual_viewport, scale: before.scale,
      scroll: before.scroll, orientation: 'portrait', screenshot_scale: 'css' };
    out.artifact_sha256 = await capture('capture_save_timeout', () => saveImage(image));
    out.status = 'ok';
  } catch (e) {
    // Only our fixed error codes escape. Playwright errors can contain URLs and page content.
    const known = /^[a-z][a-z0-9_]{2,80}$/.test(e.message || '');
    out.error_code = known ? e.message : e.name === 'TimeoutError' ? 'playwright_timeout' : 'android_collection_failed';
    if (!out.incomplete_reasons.includes(out.error_code)) out.incomplete_reasons.push(out.error_code);
    out.status = out.ua ? 'error' : 'unavailable';
  } finally {
    if (guard) {
      guard.closingPage(); out.interception = guard.result();
      if (guard.errors.size && !out.incomplete_reasons.includes('network_guard_error')) out.incomplete_reasons.push('network_guard_error');
      if (guard.blocked && !out.incomplete_reasons.includes('network_policy_blocked')) out.incomplete_reasons.push('network_policy_blocked');
    }
    try { if (ctx) await bounded(ctx.close(), 3000); } catch {}
    try { if (device) await bounded(device.close(), 3000); } catch {}
    if (guard) guard.detach();
    out.elapsed_ms = Math.round(now() - start);
    out.finished_at = new Date().toISOString();
  }
  return out;
}
