import test from 'node:test';
import assert from 'node:assert/strict';
import { allowed, publicIPv4, validUrl } from '../src/policy.mjs';
import { config } from '../src/config.mjs';
test('SSRF addresses and malformed URLs are refused', async () => {
  for (const ip of ['127.0.0.1','10.0.2.2','169.254.169.254','192.168.1.1','172.31.1.1','100.64.0.1','0.0.0.0','224.0.0.1','::1','::ffff:127.0.0.1','198.18.0.1','203.0.113.1']) assert.equal(publicIPv4(ip),false,ip);
  assert.equal(publicIPv4('8.8.8.8'),true);
  for (const url of ['file:///a','intent://a','https://a:b@example.com','http://example.com\\@127.0.0.1','http://a/\n']) assert.equal(validUrl(url),false,url);
  const cfg={mode:'production'};
  assert.equal(await allowed('https://example.com',cfg,async()=>[{address:'8.8.8.8'},{address:'10.0.0.1'}]),false);
  let calls=0; const lookup=async()=>[{address:++calls===1?'8.8.8.8':'127.0.0.1'}];
  assert.equal(await allowed('https://example.com',cfg,lookup),true);
  assert.equal(await allowed('https://example.com',cfg,lookup),false);
});
test('development allows only one explicit controlled origin, no blanket local-network exemption', async () => {
  const cfg={mode:'development',fixtureOrigin:'http://10.0.2.2:8877'};
  assert.equal(await allowed('http://10.0.2.2:8877/test',cfg),true);
  for (const u of ['http://10.0.2.2:8765/','http://127.0.0.1/','https://example.com/']) assert.equal(await allowed(u,cfg),false);
});
test('external-test allows only the controlled probe and exact HTTPS origins with fresh public IPv4 DNS', async () => {
  const cfg={mode:'external-test',fixtureOrigin:'http://10.0.2.2:8877',
    externalTestOrigins:['https://approved-fixture.example']};
  let calls=0;
  const publicLookup=async(host,options)=>{
    calls++;
    assert.equal(host,'approved-fixture.example');
    assert.equal(options.family,4);
    return [{address:'172.66.173.30'},{address:'104.20.31.159'}];
  };
  assert.equal(await allowed('http://10.0.2.2:8877/__probe',cfg,publicLookup),true);
  assert.equal(await allowed('http://10.0.2.2:8877/__probe?nonce=test',cfg,publicLookup),true);
  assert.equal(await allowed('http://10.0.2.2:8877/anything-else',cfg,publicLookup),false);
  assert.equal(calls,0);
  assert.equal(await allowed('https://approved-fixture.example/path',cfg,publicLookup),true);
  assert.equal(calls,1);
  for (const url of ['http://approved-fixture.example/','https://www.approved-fixture.example/',
    'https://cdn.example.com/a.js','http://10.0.2.2:5000/']) {
    assert.equal(await allowed(url,cfg,publicLookup),false,url);
  }
  assert.equal(calls,1);
  let lookupCount=0;
  const changingLookup=async()=>[{address:++lookupCount===1?'104.20.31.159':'127.0.0.1'}];
  assert.equal(await allowed('https://approved-fixture.example/',cfg,changingLookup),true);
  assert.equal(await allowed('https://approved-fixture.example/',cfg,changingLookup),false);
});
test('configuration refuses physical devices, missing reset acknowledgement and unsafe mode settings', () => {
  const env={ANDROID_SERIAL:'emulator-5580',ANDROID_AVD_NAME:'test',ANDROID_RESET_ACK:'test:emulator-5580',ANDROID_RUNNER_TOKEN:'x'.repeat(32),FIXTURE_ORIGIN:'http://10.0.2.2:8877'};
  assert.equal(config(env).mode,'development');
  assert.throws(()=>config({...env,ANDROID_SERIAL:'physical-phone'}));
  assert.throws(()=>config({...env,ANDROID_RESET_ACK:''}));
  assert.throws(()=>config({...env,RUNNER_MODE:'production'}));
  const external=config({...env,RUNNER_MODE:'external-test',EXTERNAL_TEST_ORIGINS:'https://approved-fixture.example'});
  assert.deepEqual(external.externalTestOrigins,['https://approved-fixture.example']);
  assert.throws(()=>config({...env,RUNNER_MODE:'external-test'}),/external_test_origins_required/);
  assert.throws(()=>config({...env,RUNNER_MODE:'external-test',EXTERNAL_TEST_ORIGINS:'http://example.com'}),/invalid_external_test_origin/);
  assert.throws(()=>config({...env,RUNNER_MODE:'external-test',EXTERNAL_TEST_ORIGINS:'https://example.com/path'}),/invalid_external_test_origin/);
  assert.throws(()=>config({...env,RUNNER_MODE:'external-test',EXTERNAL_TEST_ORIGINS:'https://example.com',ANDROID_ISOLATION_ACK:'dedicated-egress-verified'}),/external_test_isolation_ack_forbidden/);
});
