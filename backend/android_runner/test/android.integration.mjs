/** Requires a prepared dedicated AVD, fixture server and authenticated runner.
 * This is deliberately separate from the device-free `npm test` suite. */
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config, ORDER, BOT_UA } from '../src/config.mjs';
const cfg = config();
assert.equal(cfg.mode, 'development', 'integration requires controlled development fixtures');
const base = `http://127.0.0.1:${cfg.port}`;
const headers = { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' };
const output = process.argv.find(a=>a.startsWith('--output='))?.slice(9);
if(output)await fs.mkdir(output,{recursive:true});
async function request(method, endpoint, body) {
  const res = await fetch(base + endpoint, { method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(10000) });
  return { code: res.status, data: await res.json() };
}
async function run(route) {
  const scan_id=randomUUID(), url=cfg.fixtureOrigin+route;
  const started=await request('POST','/v1/jobs',{scan_id,url}); assert.equal(started.code,202);
  assert.equal((await request('POST','/v1/jobs',{scan_id,url})).code,200);
  assert.equal((await request('POST','/v1/jobs',{scan_id:randomUUID(),url})).code,409);
  const end=performance.now()+cfg.scanMs+cfg.recoveryMs*2;
  while(performance.now()<end){
    const {code,data}=await request('GET',`/v1/jobs/${scan_id}`); assert.equal(code,200);
    if(data.state!=='running'){
      if(output)await fs.writeFile(path.join(output,`${scan_id}.json`),JSON.stringify(data,null,2));
      assert.equal(data.state,'done', JSON.stringify(data.result.visits.map(v=>[v.visit_id,v.error_code])));
      assert.deepEqual(data.result.visits.map(v=>v.visit_id),ORDER);
      return data.result;
    }
    await new Promise(r=>setTimeout(r,1000));
  }
  await request('DELETE',`/v1/jobs/${scan_id}`); throw new Error('integration_deadline');
}
const smoke=process.argv.includes('--smoke');
const stability=process.argv.includes('--stability');
for(const route of (smoke ? ['/state'] : stability ? ['/state','/history','/cancelled','/blocked-redirect'] : ['/state','/ua','/redirect/1','/delayed','/history','/status/403','/status/404','/status/500','/subresource','/blocked-redirect','/blocked-js','/moving'])){
  const result=await run(route);
  for(const visit of result.visits){
    if(route==='/moving'){
      assert.ok(visit.status!=='ok' || visit.document_generation>1 || visit.incomplete_reasons.length>0,
        'continuous navigation must be observed or explicitly incomplete');
      continue;
    }
    assert.equal(visit.status,'ok',`${route} ${visit.visit_id}: ${visit.error_code}`);
    assert.equal(visit.capture_consistent,true,`${route} ${visit.visit_id} capture`);
    assert.ok(!visit.incomplete_reasons.includes('network_guard_error'),JSON.stringify(visit.interception));
    assert.deepEqual(visit.capture.pixels,[cfg.width,cfg.height]);
    if(!route.startsWith('/blocked-'))assert.deepEqual(visit.capture.viewport,[cfg.width,cfg.height]);
    assert.equal(visit.ua.navigator,visit.ua.server_header);
    if(visit.profile==='C')assert.equal(visit.ua.navigator,BOT_UA);
    if(visit.profile==='B')assert.match(visit.ua.navigator,/; wv\)/);
    if(route==='/state')assert.equal(visit.fixture_observations.state_text,'CLEAN');
    if(route==='/redirect/1'){assert.equal(visit.http_redirect_count,2);assert.equal(visit.document_status,404);}
    if(route==='/delayed'){assert.equal(visit.document_status,403);assert.ok(visit.client_navigations.length>=1);}
    if(route==='/history'){assert.equal(visit.document_status,200);assert.ok(visit.same_document_navigations.length>=2);}
    if(route.startsWith('/status/'))assert.equal(visit.document_status,Number(route.split('/').pop()));
    if(route==='/subresource')assert.equal(visit.document_status,200);
    if(route.startsWith('/blocked-')){assert.ok(visit.interception.blocked>=1);assert.ok(visit.incomplete_reasons.includes('network_policy_blocked'));}
    if(visit.artifact_sha256){
      const res=await fetch(`${base}/v1/jobs/${result.scan_id}/artifacts/${visit.artifact_sha256}`,{headers,signal:AbortSignal.timeout(10000)});
      assert.equal(res.status,200);const png=Buffer.from(await res.arrayBuffer());
      assert.equal(createHash('sha256').update(png).digest('hex'),visit.artifact_sha256);
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],visit.capture.pixels);
      if(output)await fs.writeFile(path.join(output,`${visit.artifact_sha256}.png`),png);
    }
  }
  console.log(`PASS real Android ${route}: six visits, UA and document evidence checked`);
}
if(smoke)process.exit(0);
// Cancel while a visit is active; await terminal state before testing the next scan.
const cancelled=randomUUID();
await request('POST','/v1/jobs',{scan_id:cancelled,url:cfg.fixtureOrigin+'/moving'});
await request('DELETE',`/v1/jobs/${cancelled}`);
const deadline=performance.now()+cfg.visitMs+cfg.recoveryMs*2;
let terminal;
while(performance.now()<deadline){
  terminal=(await request('GET',`/v1/jobs/${cancelled}`)).data;
  if(terminal.state!=='running')break;
  await new Promise(r=>setTimeout(r,1000));
}
assert.equal(terminal.state,'cancelled');assert.equal(terminal.result.device_recovered,true);
if(output)await fs.writeFile(path.join(output,`${cancelled}.json`),JSON.stringify(terminal,null,2));
const reused=await run('/state');
for(const visit of reused.visits){
  assert.equal(visit.status,'ok',visit.error_code);
  assert.deepEqual(visit.incomplete_reasons,[]);
  assert.equal(visit.fixture_observations.state_text,'CLEAN');
  assert.equal(visit.capture_consistent,true);
  assert.deepEqual(visit.capture.viewport,[cfg.width,cfg.height]);
}
console.log('PASS real Android cancellation and device reuse');
