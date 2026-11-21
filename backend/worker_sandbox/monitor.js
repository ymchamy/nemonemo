/*
 * Monitoring Hook (worker-sandbox) — 21개 행동 감시
 * analyzer.py가 context.add_init_script()로 주입 → 분석 대상 JS보다 먼저 실행된다.
 * 감시 API가 호출될 때마다 console.debug("<토큰>키")를 남기고 analyzer.py가 센다.
 */
(() => {
  'use strict';
  if (window.__nmHooked) return;
  Object.defineProperty(window, '__nmHooked', { value: true });

  // ---------- Python으로 보고 ----------
  const TOKEN = '__NM_TOKEN__';
  const originalDebug = console.debug.bind(console);
  const MAX_REPORTS = 300;                 // 같은 항목은 최대 300번까지만 (반복 호출로 분석이 멈추는 것 방지)
  const sent = Object.create(null);
  const report = (key) => {
    const c = (sent[key] = (sent[key] || 0) + 1);
    if (c > MAX_REPORTS) return;
    try { originalDebug(TOKEN + key); } catch (e) {}
  };

  // 분석 대상 JS(http://sandbox.local/에서 제공)가 부른 경우만 센다 (Playwright가 부른 eval 제외)
  const ANALYZED_ORIGIN = 'http://sandbox.local/';
  const fromAnalyzedCode = () => {
    try {
      const limit = Error.stackTraceLimit;
      Error.stackTraceLimit = 50;
      const stack = new Error().stack || '';
      Error.stackTraceLimit = limit;
      return stack.includes(ANALYZED_ORIGIN);
    } catch (e) { return true; }
  };

  // ---------- 공통 헬퍼 ----------
  const wrapMethod = (obj, name, onCall) => {
    if (!obj) return;
    const original = obj[name];
    if (typeof original !== 'function') return;
    const wrapper = function (...args) {
      try { onCall.call(this, args); } catch (e) {}
      return original.apply(this, args);
    };
    try {
      Object.defineProperty(obj, name, {
        value: wrapper, writable: true, configurable: true, enumerable: false,
      });
    } catch (e) {}
  };

  const wrapAccessor = (proto, prop, onGet, onSet) => {
    if (!proto) return;
    const d = Object.getOwnPropertyDescriptor(proto, prop);
    if (!d || !d.configurable) return;
    try {
      Object.defineProperty(proto, prop, {
        configurable: true,
        enumerable: d.enumerable,
        get: d.get ? function () {
          try { if (onGet) onGet.call(this); } catch (e) {}
          return d.get.call(this);
        } : undefined,
        set: d.set ? function (v) {
          try { if (onSet) onSet.call(this, v); } catch (e) {}
          return d.set.call(this, v);
        } : undefined,
      });
    } catch (e) {}
  };

  // ===== 코드 실행·난독화 =====
  wrapMethod(window, 'eval', () => { if (fromAnalyzedCode()) report('eval_count'); });

  const OriginalFunction = window.Function;
  const FunctionProxy = new Proxy(OriginalFunction, {
    apply(target, thisArg, args) {
      try { if (fromAnalyzedCode()) report('function_constructor_count'); } catch (e) {}
      return Reflect.apply(target, thisArg, args);
    },
    construct(target, args, newTarget) {
      try { if (fromAnalyzedCode()) report('function_constructor_count'); } catch (e) {}
      return Reflect.construct(target, args, newTarget === FunctionProxy ? target : newTarget);
    },
  });
  try {
    Object.defineProperty(window, 'Function', { value: FunctionProxy, writable: true, configurable: true });
    Object.defineProperty(OriginalFunction.prototype, 'constructor', { value: FunctionProxy, writable: true, configurable: true });
  } catch (e) {}

  wrapMethod(window, 'atob', () => report('atob_count'));
  ['unescape', 'decodeURIComponent', 'decodeURI'].forEach((n) =>
    wrapMethod(window, n, () => report('string_decode_count')));
  wrapMethod(String, 'fromCharCode', () => report('string_decode_count'));
  ['setTimeout', 'setInterval'].forEach((n) =>
    wrapMethod(window, n, (args) => { if (typeof args[0] === 'string') report('timer_string_count'); }));

  // ===== 페이지 조작 =====
  wrapMethod(Document.prototype, 'write', () => report('document_write_count'));
  wrapMethod(Document.prototype, 'writeln', () => report('document_write_count'));
  wrapMethod(Document.prototype, 'createElement', (args) => {
    const tag = String(args[0] || '').toLowerCase();
    if (tag === 'script') report('dynamic_script_insert_count');
    else if (tag === 'iframe' || tag === 'frame') report('dynamic_iframe_insert_count');
  });
  const IFRAME_RE = /<i?frame[\s>]/i;
  const LARGE_HTML = 1000;
  const checkHtml = (v) => {
    const s = String(v);
    if (IFRAME_RE.test(s)) report('dynamic_iframe_insert_count');
    if (s.length >= LARGE_HTML) report('large_html_write_count');
  };
  wrapAccessor(Element.prototype, 'innerHTML', null, checkHtml);
  wrapAccessor(Element.prototype, 'outerHTML', null, checkHtml);
  wrapMethod(Element.prototype, 'insertAdjacentHTML', (args) => checkHtml(args[1]));
  wrapMethod(URL, 'createObjectURL', () => report('blob_url_count'));

  // ===== 데이터 접근 =====
  let ls;
  const isLocalStorage = (s) => {
    if (ls === undefined) {
      try { ls = window.localStorage; } catch (e) { ls = null; }
    }
    return s === ls;
  };
  ['getItem', 'key'].forEach((n) => wrapMethod(Storage.prototype, n, function () {
    if (isLocalStorage(this)) report('localstorage_read_count');
  }));
  ['setItem', 'removeItem', 'clear'].forEach((n) => wrapMethod(Storage.prototype, n, function () {
    if (isLocalStorage(this)) report('localstorage_write_count');
  }));
  wrapAccessor(Document.prototype, 'cookie',
    () => report('cookie_access_count'), () => report('cookie_access_count'));

  // ===== 전송 =====
  wrapMethod(window, 'fetch', () => report('fetch_count'));
  wrapMethod(XMLHttpRequest.prototype, 'send', () => report('xhr_count'));
  wrapMethod(Navigator.prototype, 'sendBeacon', () => report('beacon_count'));

  // ===== 환경 탐지·지문 =====
  ['webdriver', 'userAgent', 'plugins', 'languages', 'platform', 'vendor',
   'hardwareConcurrency', 'deviceMemory', 'maxTouchPoints'].forEach((p) =>
    wrapAccessor(Navigator.prototype, p, () => report('navigator_probe_count')));
  if (window.HTMLCanvasElement) wrapMethod(HTMLCanvasElement.prototype, 'toDataURL', () => report('fingerprint_count'));
  if (window.CanvasRenderingContext2D) wrapMethod(CanvasRenderingContext2D.prototype, 'getImageData', () => report('fingerprint_count'));
  if (window.WebGLRenderingContext) wrapMethod(WebGLRenderingContext.prototype, 'getParameter', () => report('fingerprint_count'));
  if (window.WebGL2RenderingContext) wrapMethod(WebGL2RenderingContext.prototype, 'getParameter', () => report('fingerprint_count'));

  // ===== 권한 요청 =====
  if (window.Notification) wrapMethod(Notification, 'requestPermission', () => report('permission_request_count'));
  if (window.Geolocation) {
    wrapMethod(Geolocation.prototype, 'getCurrentPosition', () => report('permission_request_count'));
    wrapMethod(Geolocation.prototype, 'watchPosition', () => report('permission_request_count'));
  }
  if (window.Clipboard) {
    ['readText', 'read', 'writeText', 'write'].forEach((n) =>
      wrapMethod(Clipboard.prototype, n, () => report('permission_request_count')));
  }

  // ===== 주소 변경 =====
  wrapMethod(History.prototype, 'pushState', () => report('location_change_count'));
  wrapMethod(History.prototype, 'replaceState', () => report('location_change_count'));
  window.addEventListener('hashchange', () => report('location_change_count'));

  // ===== 입력 감시·이탈 방지 리스너 (맨 마지막에 감싸서 위의 hashchange 등록은 세지 않음) =====
  const WATCHED = new Set(['keydown', 'keyup', 'keypress', 'input', 'paste', 'copy', 'cut',
    'contextmenu', 'beforeunload', 'visibilitychange', 'devicemotion', 'deviceorientation']);
  wrapMethod(EventTarget.prototype, 'addEventListener', (args) => {
    if (WATCHED.has(String(args[0]).toLowerCase())) report('event_listener_count');
  });
})();
