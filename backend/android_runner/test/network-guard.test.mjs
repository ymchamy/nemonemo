import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { NetworkGuard } from '../src/network-guard.mjs';

function setup(send, permit=async()=>true) {
  const cdp=new EventEmitter(); cdp.send=send;
  const guard=new NetworkGuard(cdp,permit,()=>1000);
  const paused=(id='n')=>cdp.emit('Fetch.requestPaused',{requestId:'fetch-'+id,networkId:id,request:{url:'https://fixture.test/'}});
  return {cdp,guard,paused};
}
test('only a terminal Network request confirms an expired Fetch ID; other guard failures stay errors',async()=>{
  for(const confirmed of [false,true]) {
    const {cdp,guard,paused}=setup(async method=>{if(method==='Fetch.continueRequest')throw Error('Protocol error: Invalid InterceptionId.');});
    paused();
    if(confirmed)setTimeout(()=>cdp.emit('Network.loadingFailed',{requestId:'n',canceled:true}),5);
    await guard.settle(500);
    assert.equal(guard.errors.size,confirmed?0:1);
    assert.equal(guard.retired,confirmed?1:0);
    guard.detach();
  }
});
test('stale terminal evidence cannot excuse a new request reusing an id',async()=>{
  const {cdp,guard,paused}=setup(async method=>{if(method==='Fetch.continueRequest')throw Error('Invalid InterceptionId.');});
  cdp.emit('Network.loadingFinished',{requestId:'n'});
  cdp.emit('Network.requestWillBeSent',{requestId:'n'}); paused();
  await guard.settle(500); assert.ok(guard.errors.has('unconfirmed_interception_id')); guard.detach();
});
test('policy/transport errors fail closed; blocked requests remain recorded',async()=>{
  const sent=[];
  const {guard,paused}=setup(async(m,p)=>sent.push([m,p]),async()=>{throw Error('DNS/transport error containing private data');});
  paused(); await guard.settle(500);
  assert.equal(sent.at(-1)[0],'Fetch.failRequest');
  assert.deepEqual(guard.result().error_codes,['guard_command_or_policy_failed']); guard.detach();
  const blocked=setup(async()=>{},async()=>false);
  blocked.paused(); await blocked.guard.settle(500);
  assert.equal(blocked.guard.blocked,1); assert.equal(blocked.guard.errors.size,0); blocked.guard.detach();
});
test('settle observes late callbacks, is bounded, and closing aborts instead of continuing requests',async()=>{
  const sent=[]; const {guard,paused}=setup(async(m)=>sent.push(m));
  guard.closingPage(); paused(); await guard.settle(500);
  assert.deepEqual(sent,['Fetch.failRequest']); assert.equal(guard.errors.size,0); guard.detach();
  const hung=setup(async()=>new Promise(()=>{})); hung.paused();
  await hung.guard.settle(10); assert.ok(hung.guard.errors.has('guard_timeout'));
  hung.guard.closingPage(); hung.guard.detach();
});
