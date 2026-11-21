import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAvdName, verifyDevice, stopApps } from '../src/device.mjs';
const cfg = { avd:'dedicated_test', prepareMs:2000, recoveryMs:2000 };
const identity = args => args[0] === 'get-state' ? 'device' : args[0] === 'emu' ? 'dedicated_test\r\r\nOK\r\r\n' : '1';

test('AVD console CRCRLF is normalized, malformed replies and other device identities are refused', async () => {
  for(const ending of ['\n','\r\n','\r\r\n']) assert.equal(parseAvdName(`dedicated_test${ending}OK${ending}`),'dedicated_test');
  for(const bad of ['','dedicated_test','dedicated_test\nKO','other\ndedicated_test\nOK']) assert.throws(()=>parseAvdName(bad));
  await verifyDevice(cfg,undefined,async(c,a)=>identity(a));
  let commands=[];
  await assert.rejects(stopApps(cfg,undefined,async(c,a)=>{commands.push(a);return a[0]==='emu'?'personal_avd\nOK':identity(a);}),/avd_identity_mismatch/);
  assert.equal(commands.some(a=>a.includes('force-stop')),false);
  await assert.rejects(verifyDevice(cfg,undefined,async(c,a)=>a.includes('ro.kernel.qemu')?'0':identity(a)),/physical_device_refused/);
});

test('recovery waits for delayed process exit and two quiet observations of both fixed packages', async () => {
  let reads=0, stopped=[];
  await stopApps(cfg,undefined,async(c,a)=>{
    if(a.includes('force-stop')) {stopped.push(a.at(-1));return '';}
    if(a[1]?.startsWith('pidof')) return ++reads<=2?'123 456':'';
    return identity(a);
  });
  assert.deepEqual(stopped,['com.android.chrome','com.nemonemo.cloakingprobe']);
  assert.equal(reads,6);
});

test('non-terminating processes, ADB failure and malformed PID output cannot release the device', async () => {
  await assert.rejects(stopApps({...cfg,recoveryMs:40},undefined,async(c,a)=>a.includes('force-stop')?'':a[1]?.startsWith('pidof')?'123':identity(a)),/device_recovery_timeout/);
  await assert.rejects(stopApps(cfg,undefined,async(c,a)=>{if(a.includes('force-stop'))throw new Error('adb_command_timeout');return identity(a);}),/adb_command_timeout/);
  await assert.rejects(stopApps(cfg,undefined,async(c,a)=>a.includes('force-stop')?'':a[1]?.startsWith('pidof')?'error: offline':identity(a)),/device_process_response_invalid/);
});

test('external-test requires disabled IPv6 and a clean dedicated AVD', async () => {
  const externalCfg={...cfg,mode:'external-test'};
  const runWithState=(disabled='1',route='',overrides={})=>async(c,a)=>{
    const command=a.join(' ');
    if(Object.hasOwn(overrides,command)) return overrides[command];
    if(command==='shell cat /proc/sys/net/ipv6/conf/all/disable_ipv6') return disabled;
    if(command==='shell ip -6 route show table all') return route;
    if(command==='shell dumpsys account') return 'User UserInfo{0:Owner}:\n  Accounts: 0';
    if(command==='shell pm list packages -3') return 'package:com.nemonemo.cloakingprobe';
    if(command==='shell find /sdcard -type f -print -quit') return '';
    if(command==='shell cat /proc/mounts') return 'tmpfs /dev tmpfs rw 0 0';
    return identity(a);
  };
  await verifyDevice(externalCfg,undefined,runWithState());
  await assert.rejects(
    verifyDevice(externalCfg,undefined,runWithState('0')),
    /external_test_ipv6_not_disabled/,
  );
  await assert.rejects(
    verifyDevice(externalCfg,undefined,runWithState('1','default via fe80::1 dev wlan0 table wlan0')),
    /external_test_ipv6_route_present/,
  );
  for(const [command,value] of [
    ['shell dumpsys account','User UserInfo{0:Owner}:\n  Accounts: 1'],
    ['shell pm list packages -3','package:com.nemonemo.cloakingprobe\npackage:com.example.personal'],
    ['shell find /sdcard -type f -print -quit','/sdcard/Download/private.txt'],
    ['shell cat /proc/mounts','host /mnt/shared virtiofs rw 0 0'],
  ]) {
    await assert.rejects(
      verifyDevice(externalCfg,undefined,runWithState('1','',{[command]:value})),
      /external_test_device_not_pristine/,
    );
  }
});
