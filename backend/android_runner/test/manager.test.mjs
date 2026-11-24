import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fork } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { Manager, childVisit } from '../src/manager.mjs';
import { Store } from '../src/store.mjs';
import { createServer } from '../src/server.mjs';

async function setup(t, overrides={}) {
  const stateDir=await fs.mkdtemp(path.join(os.tmpdir(),'cloaking-test-'));
  t.after(()=>fs.rm(stateDir,{recursive:true,force:true}));
  const cfg={stateDir,mode:'development',fixtureOrigin:'https://fixture.test',maxImage:2097152,maxResult:1048576,maxJobs:100,maxDisk:100000000,keepMs:60000,leaseMs:100,scanMs:10000};
  const store=new Store(cfg); await store.init();
  const lock={update:async()=>{},release:async()=>{}};
  const execute=async(c,j)=>({scan_id:j.scan_id,visit_id:j.visit_id,profile:j.visit_id[0],order:j.order,status:'ok'});
  const manager=new Manager(cfg,store,lock,{execute,recover:async()=>{},...overrides});
  return {cfg,store,manager};
}
test('six visits run serially, busy jobs do not interleave, and duplicate ids do not rerun', async t=>{
  let release; const gate=new Promise(r=>release=r); let running=0,max=0,calls=[];
  const {manager,store}=await setup(t,{execute:async(c,j)=>{running++;max=Math.max(max,running);calls.push(j.visit_id);await gate;running--;return {scan_id:j.scan_id,visit_id:j.visit_id,profile:j.visit_id[0],status:'ok'};}});
  const id=randomUUID(), url='https://fixture.test/';
  assert.equal((await manager.submit(id,url)).code,202);
  assert.equal((await manager.submit(randomUUID(),url)).body.error,'busy');
  assert.equal((await manager.submit(id,url)).code,200);
  assert.equal((await manager.submit(id,url+'other')).body.error,'scan_id_conflict');
  const done=manager.active.promise; release(); await done;
  assert.equal(max,1); assert.deepEqual(calls,['A1','B1','C1','B2','C2','A2']);
  assert.equal((await manager.submit(id,url)).code,200); assert.equal(calls.length,6);
  assert.equal((await store.read(id)).state,'done');
});
test('lease expiry cancels and waits for child completion and verified recovery before freeing device', async t=>{
  let recovery=0;
  const {manager,store}=await setup(t,{execute:async(c,j,signal)=>new Promise((r,reject)=>signal.addEventListener('abort',()=>setTimeout(()=>reject(new Error('cancelled')),30))),recover:async()=>{recovery++;}});
  const id=randomUUID(); await manager.submit(id,'https://fixture.test/'); const p=manager.active.promise;
  await new Promise(r=>setTimeout(r,115)); assert.ok(manager.active);
  await p; assert.ok(recovery>=1); assert.equal(manager.active,null);
  assert.equal((await store.read(id)).state,'cancelled'); assert.equal((await store.read(id)).result.visits.length,6);
});
test('ADB/app recovery failure quarantines the runner and preserves collected visits',async t=>{
  const {manager,store}=await setup(t,{recover:async()=>{throw new Error('adb_offline');}});
  const id=randomUUID(); await manager.submit(id,'https://fixture.test/'); await manager.active.promise;
  const job=await store.read(id); assert.equal(job.state,'failed'); assert.equal(job.result.visits[0].status,'ok');
  assert.equal(job.result.error_code,'device_recovery_failed');
  assert.equal(job.result.visits[1].error_code,'device_recovery_failed');
  assert.equal((await manager.submit(randomUUID(),'https://fixture.test/')).code,503);
});
test('recovery deadline is reported without discarding prior visits or admitting a new job',async t=>{
  const {manager,store}=await setup(t,{recover:async()=>{throw new Error('device_recovery_timeout');}});
  const id=randomUUID(); await manager.submit(id,'https://fixture.test/'); await manager.active.promise;
  const job=await store.read(id);
  assert.equal(job.result.error_code,'device_recovery_timeout'); assert.equal(job.result.device_recovered,false);
  assert.equal(job.result.visits[0].status,'ok'); assert.equal(job.state,'failed');
  assert.equal((await manager.submit(randomUUID(),'https://fixture.test/')).code,503);
});
test('expired results retain tombstones and cannot trigger duplicate visits',async t=>{
  const {manager,store}=await setup(t); const id=randomUUID();
  await store.write({scan_id:id,url:'https://fixture.test/',state:'done',created_at:1,result:{visits:[]}});
  await store.sweep(); assert.equal((await manager.submit(id,'https://fixture.test/')).code,410);
});
test('management API authenticates, validates IDs/fields and serializes simultaneous submits',async t=>{
  let release; const gate=new Promise(r=>release=r);
  const {cfg,manager,store}=await setup(t,{execute:async(c,j)=>{await gate;return {scan_id:j.scan_id,visit_id:j.visit_id,status:'ok'};}});
  cfg.token='t'.repeat(32);
  const server=createServer(cfg,manager,store); await new Promise(r=>server.listen(0,'127.0.0.1',r));
  t.after(()=>{release();server.closeAllConnections();server.close();});
  const base=`http://127.0.0.1:${server.address().port}`;
  const headers={Authorization:`Bearer ${cfg.token}`,'Content-Type':'application/json'};
  assert.equal((await fetch(base+'/v1/health')).status,401);
  assert.equal((await fetch(base+'/v1/jobs',{method:'POST',headers,body:JSON.stringify({scan_id:'../../x',url:'https://fixture.test/'})})).status,400);
  assert.equal((await fetch(base+'/v1/jobs',{method:'POST',headers,body:JSON.stringify({scan_id:randomUUID(),url:'https://fixture.test/',shell:'id'})})).status,400);
  const responses=await Promise.all([1,2].map(()=>fetch(base+'/v1/jobs',{method:'POST',headers,body:JSON.stringify({scan_id:randomUUID(),url:'https://fixture.test/'})})));
  assert.deepEqual(responses.map(r=>r.status).sort(),[202,409]);
  const p=manager.active.promise; release(); await p;
});

test('one visit timeout preserves later visits after successful device recovery', async t=>{
  let calls=0;
  const {manager,store}=await setup(t,{execute:async(c,j)=>{
    if(++calls===1)throw new Error('visit_timeout');
    return {scan_id:j.scan_id,visit_id:j.visit_id,profile:j.visit_id[0],status:'ok'};
  }});
  const id=randomUUID();await manager.submit(id,'https://fixture.test/');await manager.active.promise;
  const job=await store.read(id);assert.equal(job.result.visits[0].error_code,'visit_timeout');
  assert.equal(job.result.visits.filter(v=>v.status==='ok').length,5);
  assert.equal(manager.quarantined,false);
});
test('unconfirmed child termination quarantines even when ADB recovery could succeed', async t=>{
  const {manager}=await setup(t,{execute:async()=>{throw new Error('child_unreaped');}});
  await manager.submit(randomUUID(),'https://fixture.test/');await manager.active.promise;
  assert.equal(manager.quarantined,true);
  assert.equal((await manager.submit(randomUUID(),'https://fixture.test/')).code,503);
});
test('real child watchdog waits for OS close and leaves no running collector process', async()=>{
  let pid;
  const lock={update:async(id,childPid)=>{pid=childPid;}};
  const launch=(file,args,options)=>fork(new URL('./fixtures/hang-child.mjs',import.meta.url),[],options);
  await assert.rejects(childVisit({visitMs:200},{scan_id:randomUUID(),visit_id:'A1'},new AbortController().signal,lock,launch),/visit_timeout/);
  assert.ok(pid>0);
  assert.throws(()=>process.kill(pid,0));
});

test('collector work budget is sent only after child readiness and lock acquisition', async () => {
  const child = new EventEmitter(); child.pid = 123;
  let unlock, sent;
  const lock = { update: () => new Promise(resolve => { unlock = resolve; }) };
  child.kill = () => { child.emit('close'); };
  child.send = job => {
    sent = job;
    queueMicrotask(() => { child.emit('message', { result: { status: 'ok' } }); child.emit('close'); });
  };
  const pending = childVisit({ visitMs: 2000 }, { scan_id: randomUUID(), visit_id: 'A1' },
    new AbortController().signal, lock, () => child);
  child.emit('message', { ready: true });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(sent, undefined);
  unlock();
  assert.equal((await pending).status, 'ok');
  assert.ok(sent.visit_budget_ms > 0 && sent.visit_budget_ms < 2000);
});
