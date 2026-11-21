import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { CHROME, PROBE, Budget } from './config.mjs';
const exec = promisify(execFile);

export async function adb(cfg, args, timeout = cfg.prepareMs) {
  try {
    const { stdout } = await exec(cfg.adb, ['-H', '127.0.0.1', '-P', '5037', '-s', cfg.serial, ...args], {
      timeout, maxBuffer: 256 * 1024, windowsHide: true, encoding: 'utf8',
    });
    return stdout.trim();
  } catch (e) {
    // Never return subprocess stderr/command strings (paths or credentials).
    throw new Error(e.killed ? 'adb_command_timeout' : 'adb_command_failed');
  }
}
export function parseAvdName(stdout) {
  // Windows adb console output can contain CR CR LF, not just CR LF.
  const lines = stdout.split(/[\r\n]+/).map(s => s.trim()).filter(Boolean);
  if (lines.length !== 2 || lines[1] !== 'OK' || !/^[A-Za-z0-9_.-]{1,100}$/.test(lines[0])) {
    throw new Error('avd_name_response_invalid');
  }
  return lines[0];
}
export async function verifyDevice(cfg, budget = new Budget(cfg.prepareMs), run = adb) {
  if (await run(cfg, ['get-state'], budget.left()) !== 'device') throw new Error('device_unavailable');
  const name = parseAvdName(await run(cfg, ['emu', 'avd', 'name'], budget.left()));
  if (name !== cfg.avd) throw new Error('avd_identity_mismatch');
  const qemu = await run(cfg, ['shell', 'getprop', 'ro.kernel.qemu'], budget.left());
  if (qemu !== '1') throw new Error('physical_device_refused');
  if (await run(cfg, ['shell', 'getprop', 'sys.boot_completed'], budget.left()) !== '1') throw new Error('device_not_booted');
  if (cfg.mode === 'external-test') {
    // Android keeps per-interface policy-routing tables that a plain
    // `route show default` misses. Require IPv6 to be disabled at the kernel
    // boundary and verify that no residual route exists in any table.
    const ipv6Disabled = await run(cfg, ['shell', 'cat', '/proc/sys/net/ipv6/conf/all/disable_ipv6'], budget.left());
    if (ipv6Disabled !== '1') throw new Error('external_test_ipv6_not_disabled');
    const ipv6Routes = await run(cfg, ['shell', 'ip', '-6', 'route', 'show', 'table', 'all'], budget.left());
    if (ipv6Routes) throw new Error('external_test_ipv6_route_present');

    // Basic disposable-AVD hygiene is fail-closed. This cannot prove that no
    // secret exists anywhere in the image, but it prevents common accidental
    // reuse of a signed-in/personal device or a host-shared workspace.
    const accounts = await run(cfg, ['shell', 'dumpsys', 'account'], budget.left());
    const accountCounts = [...accounts.matchAll(/^\s*Accounts:\s*(\d+)\s*$/gm)];
    const thirdParty = (await run(cfg, ['shell', 'pm', 'list', 'packages', '-3'], budget.left()))
      .split(/[\r\n]+/).map(x => x.trim()).filter(Boolean);
    const sharedFile = await run(cfg, ['shell', 'find', '/sdcard', '-type', 'f', '-print', '-quit'], budget.left());
    const mounts = await run(cfg, ['shell', 'cat', '/proc/mounts'], budget.left());
    if (!accountCounts.length || accountCounts.some(x => Number(x[1]) !== 0) ||
        thirdParty.length !== 1 || thirdParty[0] !== `package:${PROBE}` || sharedFile ||
        /\s(?:9p|virtiofs)\s/.test(mounts)) {
      throw new Error('external_test_device_not_pristine');
    }
  }
  return true;
}
export async function stopApps(cfg, budget = new Budget(cfg.recoveryMs), run = adb) {
  try {
    await verifyDevice(cfg, budget, run);
    const packages = [CHROME, PROBE];
    for (const pkg of packages) await run(cfg, ['shell', 'am', 'force-stop', pkg], budget.left());
    // force-stop acknowledgement is not proof that all processes have exited.
    // Wait for two empty observations of BOTH packages within the same budget.
    let quiet = 0, retries = 0, retryAt = performance.now() + 2000;
    while (quiet < 2) {
      const alive = [];
      for (const pkg of packages) {
        const pid = await run(cfg, ['shell', `pidof ${pkg}; exit 0`], budget.left());
        if (pid && !/^\d+(?:\s+\d+)*$/.test(pid)) throw new Error('device_process_response_invalid');
        if (pid) alive.push(pkg);
      }
      quiet = alive.length ? 0 : quiet + 1;
      if (alive.length && retries < 2 && performance.now() >= retryAt) {
        for (const pkg of alive) await run(cfg, ['shell', 'am', 'force-stop', pkg], budget.left());
        retries++; retryAt = performance.now() + 2000;
      }
      if (quiet < 2) await new Promise(resolve => setTimeout(resolve, budget.left(100)));
    }
  } catch (e) {
    if (e.message === 'deadline_exceeded') throw new Error('device_recovery_timeout');
    throw e;
  }
}
export async function resetVisit(cfg, profile) {
  const budget = new Budget(cfg.prepareMs);
  await stopApps(cfg, budget);
  // pm clear also removes Chrome's non-root command-line opt-in. Do not pretend
  // that a Play Store/user AVD supports this reset strategy automatically.
  if (profile !== 'B' && await adb(cfg, ['shell', 'id', '-u'], budget.left()) !== '0') {
    throw new Error('chrome_reset_requires_rooted_disposable_avd');
  }
  const pkg = profile === 'B' ? PROBE : CHROME;
  if (await adb(cfg, ['shell', 'pm', 'clear', pkg], budget.left()) !== 'Success') throw new Error('package_reset_failed');
  await adb(cfg, ['shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0'], budget.left());
  await adb(cfg, ['shell', 'settings', 'put', 'system', 'user_rotation', '0'], budget.left());
  await adb(cfg, ['shell', 'input', 'keyevent', 'KEYCODE_WAKEUP'], budget.left());
  await adb(cfg, ['shell', 'wm', 'dismiss-keyguard'], budget.left());
}
export async function versions(cfg) {
  const budget = new Budget(cfg.prepareMs);
  const android = await adb(cfg, ['shell', 'getprop', 'ro.build.version.release'], budget.left());
  const chrome = (await adb(cfg, ['shell', 'dumpsys', 'package', CHROME], budget.left())).match(/versionName=([^\s]+)/)?.[1] || 'unknown';
  const webview = (await adb(cfg, ['shell', 'dumpsys', 'webviewupdate'], budget.left())).match(/Current WebView package[^\n]*/)?.[0] || 'unknown';
  return { android, chrome, webview, playwright: '1.65.0' };
}
