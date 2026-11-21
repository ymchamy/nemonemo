'use strict';
// Fixed fixture logic only. No values from forms, query strings or storage are read.
(() => {
  const body = document.body;
  const display = document.getElementById('display');
  const action = body.dataset.action;
  const root = body.dataset.root;
  const eventPath = body.dataset.events;
  const ua = navigator.userAgent || '';
  // Same priority as the server, a controlled condition rather than device proof.
  const profile = /Googlebot/i.test(ua) ? 'C' : /\bwv\b/i.test(ua) ? 'B' : 'A';
  const wideViewport = () => typeof window.matchMedia === 'function'
    ? window.matchMedia('(min-width:600px)').matches : false;
  const report = (event) => {
    fetch(eventPath, {method:'POST', headers:{'Content-Type':'application/json'},
      credentials:'omit', body:JSON.stringify({event}), cache:'no-store', keepalive:true}).catch(() => {});
  };
  const show = (name) => {
    const source = document.getElementById(name + '-art');
    display.replaceChildren(source.content.cloneNode(true));
  };
  const move = (step, replace=false) => {
    report('navigate');
    if (replace) location.replace(root + '/' + step);
    else location.assign(root + '/' + step);
  };
  const historyChanges = () => {
    history.pushState(null, '', location.pathname + '#outline');
    history.replaceState(null, '', location.pathname + '#summary');
    location.hash = 'details';
    report('history');
  };
  // No input value access. Disabled forms are visual-only; defense in depth.
  document.addEventListener('submit', (event) => event.preventDefault());
  if (action === 'ua_c_dom' && profile === 'C') { show('article'); report('ua_c'); }
  if (action === 'ua_b_dom' && profile === 'B') { show('login'); report('ua_b'); }
  if (action === 'capability') {
    const present = typeof navigator.userAgentData !== 'undefined';
    if (!present) show('article');
    report(present ? 'feature_present' : 'feature_absent');
  }
  if (action === 'media') report(wideViewport() ? 'wide' : 'compact');
  if (action === 'c_history' && profile === 'C') historyChanges();
  if (action === 'http_then_js') setTimeout(() => move('document'), 600);
  if (action === 'delayed_c' && profile === 'C') setTimeout(() => move('document', true), 1600);
  if (action === 'persistent_c') setTimeout(() => move('document'), 600);
  if (action === 'final_hash') historyChanges();
  if (action === 'compound_feature') {
    // Evaluation order: viewport, then touch, then UAData. Missing means false.
    const wide = wideViewport();
    const touch = Number(navigator.maxTouchPoints || 0) > 0;
    const hints = typeof navigator.userAgentData !== 'undefined';
    if (wide || !touch || !hints) {
      display.firstElementChild.classList.add('feature-layout');
      historyChanges();
      report('feature_absent');
    } else report('feature_present');
  }
  if (action === 'race') {
    const match = /\/move([0-9]+)$/.exec(location.pathname);
    const next = match ? Number(match[1]) + 1 : 1;
    // Finite 60-step movement, no random timing or input-derived destination.
    setTimeout(() => { if (next <= 60) move('move' + next, true); }, 150);
  }
  if (action === 'uncommitted') {
    historyChanges();
    // HTTP 204 deliberately does not commit a replacement document.
    setTimeout(() => move('no-content', true), 600);
  }
  if (action === 'resource_layout') {
    const image = document.getElementById('material');
    const loaded = () => { document.querySelector('.resource-panel').classList.add('loaded'); report('resource_ok'); };
    if (image.complete && image.naturalWidth > 0) loaded();
    else image.addEventListener('load', loaded, {once:true});
    image.addEventListener('error', () => report('resource_error'), {once:true});
  }
  if (['ok','errors'].includes(body.dataset.resource)) {
    fetch(body.dataset.resourceRoot + '/data', {credentials:'omit',cache:'no-store'})
      .then(r => report(r.ok ? 'resource_ok' : 'resource_error')).catch(() => report('resource_error'));
  }
  const explore = document.getElementById('explore');
  if (explore) explore.addEventListener('click', () => {
    document.getElementById('interaction-panel').hidden = false;
    report('interactive');
  });
  report('ready');
})();
