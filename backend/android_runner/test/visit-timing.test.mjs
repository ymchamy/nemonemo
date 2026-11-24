import test from 'node:test';
import assert from 'node:assert/strict';
import { config, VISIT_CLEANUP_RESERVE_MS } from '../src/config.mjs';
import { VisitTiming } from '../src/visit-timing.mjs';

const env = { ANDROID_SERIAL: 'emulator-5580', ANDROID_AVD_NAME: 'test',
  ANDROID_RESET_ACK: 'test:emulator-5580', ANDROID_RUNNER_TOKEN: 'x'.repeat(32),
  FIXTURE_ORIGIN: 'http://10.0.2.2:8877' };

test('defaults retain preparation, navigation, observation and watchdogs while increasing capture allowance', () => {
  const c = config(env);
  assert.deepEqual([c.prepareMs, c.navMs, c.observeMs, c.captureMs, c.captureStageMs, c.visitMs, c.scanMs],
    [40000, 20000, 5000, 10000, 25000, 90000, 700000]);
  assert.throws(() => config({ ...env, ANDROID_VISIT_MS: String(VISIT_CLEANUP_RESERVE_MS) }), /invalid_budgets/);
  assert.throws(() => config({ ...env, ANDROID_CAPTURE_STAGE_MS: '9000' }), /invalid_budgets/);
});

test('capture calls exceeding the previous 5-second cap can finish, but repeated calls share 25 seconds', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let now = 0;
  const timing = new VisitTiming(90000, () => now);
  const scope = timing.scope(25000, 'capture_stage_timeout');
  const action = () => new Promise(resolve => setTimeout(() => resolve('image'), 8000));
  const advance = ms => { now += ms; t.mock.timers.tick(ms); };
  for (let i = 0; i < 3; i++) {
    const pending = timing.run('capture_screenshot_timeout', 10000, action, scope);
    await Promise.resolve();
    advance(8000);
    assert.equal(await pending, 'image');
  }
  const pending = timing.run('capture_metrics_timeout', 10000, action, scope);
  const rejected = assert.rejects(pending, /capture_stage_timeout/);
  await Promise.resolve();
  advance(1000);
  await rejected;
  let started = false;
  await assert.rejects(timing.run('capture_save_timeout', 10000, () => { started = true; }, scope), /capture_stage_timeout/);
  assert.equal(started, false);
});

test('stalled work stops before cleanup reserve and does not start further operations', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let now = 0;
  // Includes time already spent in the parent starting the child.
  const timing = new VisitTiming(88000, () => now);
  now = 79000;
  const pending = timing.run('browser_launch_timeout', 40000, () => new Promise(() => {}));
  const rejected = assert.rejects(pending, /visit_work_timeout/);
  now += 1000; t.mock.timers.tick(1000);
  await rejected;
  let started = false;
  await assert.rejects(timing.run('cdp_setup_timeout', 40000, () => { started = true; }), /visit_work_timeout/);
  assert.equal(started, false);
});

test('operation timers and Playwright/ADB timeouts identify the failing stage; identity errors survive', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const timing = new VisitTiming(90000);
  const pending = timing.run('browser_launch_timeout', 40000, () => new Promise(() => {}));
  const rejected = assert.rejects(pending, /browser_launch_timeout/);
  t.mock.timers.tick(40000);
  await rejected;
  for (const error of [Object.assign(new Error('private URL'), { name: 'TimeoutError' }), new Error('adb_command_timeout')]) {
    await assert.rejects(timing.run('cdp_setup_timeout', 40000, () => { throw error; }), /cdp_setup_timeout/);
  }
  await assert.rejects(timing.run('device_reset_timeout', 40000, () => { throw new Error('avd_identity_mismatch'); }), /avd_identity_mismatch/);
});

test('a late result cannot bypass a delayed event-loop timer', async () => {
  let now = 0;
  const timing = new VisitTiming(90000, () => now);
  await assert.rejects(timing.run('capture_save_timeout', 10000, () => {
    now += 10001;
    return 'late artifact';
  }), /capture_save_timeout/);
});
