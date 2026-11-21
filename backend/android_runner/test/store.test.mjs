import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { RunnerLock, Store } from '../src/store.mjs';

async function setup(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'cloaking-store-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return { root, cfg: { stateDir: path.join(root, 'state'), serial: 'emulator-5580', avd: 'test', leaseMs: 20,
    keepMs: 60000, maxDisk: 100000000, maxJobs: 10, maxImage: 2097152, maxResult: 1048576 } };
}
test('same emulator cannot be acquired with a second state directory, even after expiry', async t => {
  const {root,cfg}=await setup(t), lockRoot=path.join(root,'locks');
  const first=new RunnerLock(cfg,lockRoot), second=new RunnerLock({...cfg,stateDir:path.join(root,'other')},lockRoot);
  await first.acquire(); await first.update(randomUUID(),12345);
  await new Promise(r=>setTimeout(r,30)); await assert.rejects(second.acquire(),/runner_locked/);
  await first.heartbeat();
  const owner=JSON.parse(await fs.readFile(path.join(first.dir,'owner.json'),'utf8'));
  assert.equal(owner.child_pid,12345); assert.equal(owner.pid,process.pid);
  await first.release(); await second.acquire(); await second.release();
});
test('artifact lookup requires owning job, canonical ID/hash and enforces retention', async t => {
  const {cfg}=await setup(t), store=new Store(cfg); await store.init();
  const id=randomUUID(), raw=Buffer.from('test evidence'), sha=createHash('sha256').update(raw).digest('hex');
  const job={scan_id:id,url:'https://fixture.test/',state:'done',created_at:Date.now(),result:{visits:[{artifact_sha256:sha}]}};
  await store.write(job); await fs.writeFile(path.join(store.dir(id),`${sha}.png`),raw);
  assert.deepEqual(await store.artifact(id,sha),raw);
  await assert.rejects(store.artifact(randomUUID(),sha)); await assert.rejects(store.artifact(id,'../x'));
  assert.throws(()=>store.dir('../x'));
  job.created_at=1; await store.write(job); await store.sweep();
  await assert.rejects(store.artifact(id,sha)); assert.equal((await store.read(id)).state,'expired');
  assert.equal((await fs.readdir(store.dir(id))).some(x=>x.endsWith('.png')),false);
});
test('disk and tombstone capacity stop admission before new evidence is written',async t=>{
  const {cfg}=await setup(t), store=new Store({...cfg,maxDisk:1024});await store.init();
  await assert.rejects(store.reserve(randomUUID()),/storage_capacity/);
});
