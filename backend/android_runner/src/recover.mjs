import fs from 'node:fs/promises';
import path from 'node:path';
import { config, validId, ORDER, unavailableVisit } from './config.mjs';
import { stopApps } from './device.mjs';
import { RunnerLock, Store } from './store.mjs';
const cfg = config(), lock = new RunnerLock(cfg), store = new Store(cfg);
try {
  const owner = JSON.parse(await fs.readFile(path.join(lock.dir, 'owner.json'), 'utf8'));
  if (owner.serial !== cfg.serial || owner.avd !== cfg.avd || owner.state_dir !== cfg.stateDir) throw new Error('identity_mismatch');
  for (const pid of [owner.pid, owner.child_pid].filter(Boolean)) {
    let alive = true;
    try { process.kill(pid, 0); } catch (e) { if (e.code === 'ESRCH') alive = false; }
    if (alive) throw new Error('owner_or_child_still_alive');
  }
  // Never delete a stale lock until the exact emulator's app processes have stopped.
  await stopApps(cfg);
  await store.init();
  for (const id of await fs.readdir(store.root)) {
    if (!validId(id)) continue;
    const job = await store.read(id);
    if (job?.state === 'running') {
      job.state = 'failed'; job.result.error_code = 'runner_interrupted';
      for (const [order, visit_id] of ORDER.entries()) {
        if (!job.result.visits.some(v => v.visit_id === visit_id)) job.result.visits.push(
          unavailableVisit({ scan_id: id, visit_id, order }, 'runner_interrupted'));
      }
      await store.write(job);
    }
  }
  await lock.release(); console.log('Verified device recovery complete. Restart runner.');
} catch { console.error('Recovery refused: verify identity, owner/child processes and ADB; lock retained.'); process.exitCode = 1; }
