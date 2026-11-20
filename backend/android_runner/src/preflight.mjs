import { config } from './config.mjs';
import { verifyDevice, versions, adb } from './device.mjs';
const cfg = config();
try {
  await verifyDevice(cfg);
  const installed = await versions(cfg);
  const checks = { rooted_adbd: await adb(cfg, ['shell', 'id', '-u']) === '0',
    chrome_present: installed.chrome !== 'unknown', webview_present: installed.webview !== 'unknown',
    probe_present: (await adb(cfg, ['shell', 'pm', 'path', 'com.nemonemo.cloakingprobe'])).startsWith('package:') };
  console.log(JSON.stringify({ serial: cfg.serial, avd: cfg.avd, versions: installed, checks,
    android_visits_verified: false, note: 'Run integration after starting runner and fixture.' }, null, 2));
  if (Object.values(checks).some(x => !x)) process.exitCode = 1;
} catch { console.error('Preflight failed: selected emulator/packages unavailable. No device was selected automatically.'); process.exitCode = 1; }
