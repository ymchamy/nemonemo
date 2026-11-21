/** Controlled pages only. No proxy, shell, arbitrary files or external resources. */
import http from 'node:http';
import { pathToFileURL } from 'node:url';
export function fixtureServer() {
  const received = []; // bounded, test UA/Client Hints only; never persist cookies/auth headers
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://fixture.invalid');
    const ua = req.headers['user-agent'] || '';
    const hints = Object.fromEntries(Object.entries(req.headers).filter(([k]) => k.startsWith('sec-ch-ua')));
    received.push({ path: u.pathname, ua, hints }); if (received.length > 1024) received.shift();
    res.setHeader('Cache-Control', 'no-store');
    if (u.pathname === '/abort-target') {
      setTimeout(() => { if (!res.destroyed) res.end('late resource'); }, 300);
      return;
    }
    if (u.pathname === '/__probe') {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ nonce: u.searchParams.get('nonce'), user_agent: ua, client_hints: hints })); return;
    }
    if (u.pathname === '/redirect/1' || u.pathname === '/redirect/2') {
      res.writeHead(302, { Location: u.pathname === '/redirect/1' ? '/redirect/2' : '/status/404' }); res.end(); return;
    }
    if (u.pathname === '/blocked-redirect') {
      res.writeHead(302, { Location: 'http://127.0.0.1:9/blocked' }); res.end(); return;
    }
    const status = /^\/status\/(403|404|500)$/.exec(u.pathname);
    res.statusCode = status ? Number(status[1]) : 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    let body = '<h1>Identical controlled page</h1><p>Android content area</p>', script = '';
    if (u.pathname === '/ua') body = /Googlebot/.test(ua) ? '<h1>BOT VIEW</h1><div class="pattern"></div>' : /; wv\)/.test(ua) ? '<h1>WEBVIEW</h1><div class="stripe"></div>' : body;
    if (u.pathname === '/delayed') script = "setTimeout(()=>location.href='/status/403',700)";
    if (u.pathname === '/history') script = "history.pushState({},'', '/history?step=1'); history.replaceState({},'', '/history?step=2'); location.hash='done'";
    if (u.pathname === '/moving') script = "setTimeout(()=>location.href='/moving?step='+Math.random(),150)";
    if (u.pathname === '/cancelled') script = "setTimeout(()=>{for(let i=0;i<24;i++){const c=new AbortController();fetch('/abort-target?i='+i,{signal:c.signal}).catch(()=>{});setTimeout(()=>c.abort(),10);}},100)";
    if (u.pathname === '/blocked-js') script = "setTimeout(()=>location.href='http://127.0.0.1:9/blocked',500)";
    if (u.pathname === '/subresource') body += '<iframe src="/status/403"></iframe><img src="/status/404">';
    if (u.pathname === '/state') {
      const dirtyCookie = /probe_state=/.test(req.headers.cookie || '');
      body = `<h1 id="state">${dirtyCookie ? 'DIRTY COOKIE' : 'CLEAN'}</h1>`;
      res.setHeader('Set-Cookie', 'probe_state=1; SameSite=Lax; Path=/');
      script = "if(localStorage.getItem('probe') || sessionStorage.getItem('probe'))document.getElementById('state').textContent='DIRTY STORAGE';localStorage.setItem('probe','1');sessionStorage.setItem('probe','1')";
    }
    res.end(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:white;color:#101828;font:24px sans-serif}h1{padding:20px}.pattern{height:300px;background:repeating-conic-gradient(#000 0% 25%,#fff 0% 50%) 0/80px 80px}.stripe{height:300px;background:repeating-linear-gradient(45deg,#000 0 25px,#fff 25px 50px)}</style></head><body>${body}<script>${script}</script></body></html>`);
  });
  return { server, received };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { server } = fixtureServer();
  server.listen(8877, '127.0.0.1', () => console.log('Controlled fixture listening on 127.0.0.1:8877'));
}
