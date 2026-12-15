/*
 * Monitoring Hook (worker-sandbox) — 23개 행동 감시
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

  // 분석 대상 JS(analyzer.py가 제공한 주소)가 부른 경우만 센다 (Playwright가 부른 eval 제외)
  // 기본 모드: 'http://sandbox.local/', 강화 모드: '/__sandbox__/js/' (원래 도메인에서 제공)
  const ANALYZED_ORIGIN = '__NM_ANALYZED__';
  const ENHANCED = '__NM_ENHANCED__' === '1';
  // 폼 입력 모드(학습 데이터 추출·강화 모드)에서만 입력값 읽기·submit 감시. 서비스 모드는 v40과 같게 끔
  const FORM = '__NM_FORM__' === '1';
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

  // ===== 강화 모드 전용: 실행 중 문자열 수집 · 비밀번호 추적 · 이벤트 대상 기록 =====
  const PW = '__NM_PW__';
  let captured = 0;
  const MAX_CAPTURE = __NM_MAX_CAPTURE__;
  const capture = (kind, v) => {
    if (!ENHANCED || captured >= MAX_CAPTURE) return;
    try {
      let s = typeof v === 'string' ? v : String(v);
      if (s.length < 8) return;
      // 분석기 자신의 코드(page.evaluate·page.clock 주입)도 eval을 거치므로 분석 대상 JS에서 온 것만
      if (kind === 'code' && !fromAnalyzedCode()) return;
      s = s.slice(0, Math.min(8000, MAX_CAPTURE - captured));
      captured += s.length;
      for (let i = 0; i < s.length; i += 4000) originalDebug(TOKEN + 'S|' + kind + '|' + s.slice(i, i + 4000));
    } catch (e) {}
  };
  const hasPw = (v) => {
    if (!ENHANCED || !PW || v == null) return false;
    try { return (typeof v === 'string' ? v : String(v)).includes(PW); } catch (e) { return false; }
  };
  const targets = [];
  const CLICKLIKE = new Set(['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart',
    'touchend', 'change', 'input', 'keyup', 'keydown', 'blur', 'focusout', 'submit']);
  if (ENHANCED) {
    try { Object.defineProperty(window, '__NM_TARGETS__', { get: () => targets, enumerable: false }); } catch (e) {}
    // 결과값을 봐야 하는 함수 (원래 결과를 그대로 돌려줌)
    const wrapResult = (obj, name, onResult) => {
      const original = obj && obj[name];
      if (typeof original !== 'function') return;
      try {
        Object.defineProperty(obj, name, {
          value: function (...args) {
            const r = original.apply(this, args);
            try { onResult.call(this, r, args); } catch (e) {}
            return r;
          }, writable: true, configurable: true, enumerable: false,
        });
      } catch (e) {}
    };
    wrapResult(window, 'atob', (r) => capture('atob', r));
    ['unescape', 'decodeURIComponent', 'decodeURI'].forEach((n) => wrapResult(window, n, (r) => capture('decode', r)));
    wrapResult(String, 'fromCharCode', (r) => { if (r && r.length >= 20) capture('charcode', r); });
    wrapResult(window, 'btoa', (r, a) => { if (hasPw(a[0])) report('pw_js_encode'); });
    wrapResult(window, 'encodeURIComponent', (r, a) => { if (hasPw(a[0])) report('pw_js_encode'); });
    wrapResult(JSON, 'stringify', (r) => { if (hasPw(r)) report('pw_js_encode'); });
    wrapResult(window, 'eval', (r, a) => { if (typeof a[0] === 'string') capture('code', a[0]); });
    ['setTimeout', 'setInterval'].forEach((n) =>
      wrapResult(window, n, (r, a) => { if (typeof a[0] === 'string') capture('code', a[0]); }));
    // 지연 실행 앞당기기: 시계(Date.now)는 실제로 흐르게 두고 타이머 지연만 줄인다
    // (가짜 시계는 바쁜 대기 루프 `while (Date.now() - t < ms)`가 끝나지 않는 문제가 있음)
    const TIMER_SCALE = Number('__NM_TIMER_SCALE__') || 1;
    const MIN_INTERVAL = Number('__NM_MIN_INTERVAL__') || 50;
    if (TIMER_SCALE > 1) {
      wrapMethod(window, 'setTimeout', (a) => {
        const d = Number(a[1]) || 0;
        if (d > 0) a[1] = Math.floor(d / TIMER_SCALE);
      });
      wrapMethod(window, 'setInterval', (a) => {
        const d = Number(a[1]) || 0;
        if (d > MIN_INTERVAL) a[1] = Math.max(MIN_INTERVAL, Math.floor(d / TIMER_SCALE));
      });
    }
    wrapResult(Storage.prototype, 'setItem', (r, a) => { if (hasPw(a[1])) report('pw_storage_write'); });
    if (window.WebSocket) wrapMethod(WebSocket.prototype, 'send', (a) => { if (hasPw(a[0])) report('pw_ws_send'); });
    wrapMethod(window, 'postMessage', (a) => {
      let m = a[0];
      try { if (typeof m !== 'string') m = JSON.stringify(m); } catch (e) {}
      if (hasPw(m)) report('pw_postmessage');
    });
    wrapMethod(Document.prototype, 'write', (a) => capture('html', a.join('')));
    wrapMethod(Document.prototype, 'writeln', (a) => capture('html', a.join('')));
    // 인라인 스크립트를 동적으로 넣는 경우 코드 내용
    const scriptText = (node) => {
      try {
        if (node && node.tagName === 'SCRIPT' && !node.src) capture('code', node.text || node.textContent);
      } catch (e) {}
    };
    wrapMethod(Node.prototype, 'appendChild', (a) => scriptText(a[0]));
    wrapMethod(Node.prototype, 'insertBefore', (a) => scriptText(a[0]));
  }

  // ===== 코드 실행·난독화 =====
  wrapMethod(window, 'eval', () => { if (fromAnalyzedCode()) report('eval_count'); });

  const OriginalFunction = window.Function;
  const FunctionProxy = new Proxy(OriginalFunction, {
    apply(target, thisArg, args) {
      try { if (fromAnalyzedCode()) report('function_constructor_count'); } catch (e) {}
      try { if (ENHANCED) capture('code', args.join('\n')); } catch (e) {}
      return Reflect.apply(target, thisArg, args);
    },
    construct(target, args, newTarget) {
      try { if (fromAnalyzedCode()) report('function_constructor_count'); } catch (e) {}
      try { if (ENHANCED) capture('code', args.join('\n')); } catch (e) {}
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
    if (s.length >= 200) capture('html', s);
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
    () => report('cookie_access_count'),
    (v) => { report('cookie_access_count'); if (hasPw(v)) report('pw_storage_write'); });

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

  // ===== 폼 입력값 읽기 (가짜 로그인 폼에 넣은 값을 JS가 가져가는지) =====
  // Playwright의 fill/type은 별도 world에서 돌아 이 후킹을 거치지 않는다
  const reportValueRead = () => { if (fromAnalyzedCode()) report('input_value_read_count'); };
  if (FORM && window.HTMLInputElement) wrapAccessor(HTMLInputElement.prototype, 'value', reportValueRead, null);
  if (FORM && window.FormData) {
    const OriginalFormData = window.FormData;
    const FormDataProxy = new Proxy(OriginalFormData, {
      construct(target, args, newTarget) {
        try { if (args[0] instanceof HTMLFormElement) reportValueRead(); } catch (e) {}
        return Reflect.construct(target, args, newTarget === FormDataProxy ? target : newTarget);
      },
    });
    try { Object.defineProperty(window, 'FormData', { value: FormDataProxy, writable: true, configurable: true }); } catch (e) {}
  }
  if (FORM) {
    wrapAccessor(HTMLElement.prototype, 'onsubmit', null, (v) => {
      if (typeof v === 'function') report('submit_listener_count');
    });
  }

  // ===== 입력 감시·이탈 방지 리스너 (맨 마지막에 감싸서 위의 hashchange 등록은 세지 않음) =====
  const WATCHED = new Set(['keydown', 'keyup', 'keypress', 'input', 'paste', 'copy', 'cut',
    'contextmenu', 'beforeunload', 'visibilitychange', 'devicemotion', 'deviceorientation']);
  wrapMethod(EventTarget.prototype, 'addEventListener', function (args) {
    const type = String(args[0]).toLowerCase();
    if (ENHANCED && targets.length < 300 && CLICKLIKE.has(type)
        && (this instanceof Element || this === document)) targets.push([this, type]);
    if (WATCHED.has(type)) report('event_listener_count');
    else if (FORM && type === 'submit') report('submit_listener_count');
  });
})();
