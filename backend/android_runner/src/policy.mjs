import dns from 'node:dns/promises';
import { isIP } from 'node:net';
import { bounded } from './config.mjs';

export function validUrl(value) {
  if (typeof value !== 'string' || value.length > 2048 || /[\s\x00-\x1f\x7f\\]/.test(value)) return false;
  try {
    const u = new URL(value);
    return ['http:', 'https:'].includes(u.protocol) && !!u.hostname && !u.username && !u.password;
  } catch { return false; }
}
export function publicIPv4(ip) {
  if (isIP(ip) !== 4) return false; // IPv6 is conservatively denied by this application guard.
  const [a,b,c] = ip.split('.').map(Number);
  return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113));
}
export async function allowed(value, cfg, lookup = dns.lookup) {
  if (!validUrl(value)) return false;
  const u = new URL(value);
  if (cfg.mode === 'development') return u.origin === cfg.fixtureOrigin;
  if (cfg.mode === 'external-test') {
    // The only private-network exception in external-test is the fixed local
    // UA echo endpoint. A target page cannot use the fixture origin as a
    // general-purpose redirect or subresource escape hatch.
    if (u.origin === cfg.fixtureOrigin) return u.pathname === '/__probe';
    if (!cfg.externalTestOrigins?.includes('*') && !cfg.externalTestOrigins?.includes(u.origin)) return false;
  }
  const host = u.hostname.toLowerCase();
  if (/\.(local|internal|localhost)\.?$/.test(host) || host === 'localhost') return false;
  try {
    const options = cfg.mode === 'external-test'
      ? { all: true, verbatim: true, family: 4 }
      : { all: true, verbatim: true };
    const ips = await bounded(lookup(host, options), 3000, 'dns_timeout');
    return ips.length > 0 && ips.every(x => publicIPv4(x.address));
  } catch { return false; }
}
