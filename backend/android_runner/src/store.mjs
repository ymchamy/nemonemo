import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { validId } from './config.mjs';

export async function writeJson(file, value) {
  await fs.writeFile(`${file}.tmp`, JSON.stringify(value), { mode: 0o600 });
  await fs.rename(`${file}.tmp`, file);
}
export class Store {
  constructor(cfg) { this.cfg = cfg; this.root = path.join(cfg.stateDir, 'jobs'); }
  dir(id) { if (!validId(id)) throw new Error('invalid_id'); return path.join(this.root, id); }
  async init() { await fs.mkdir(this.root, { recursive: true, mode: 0o700 }); }
  async read(id) {
    try { return JSON.parse(await fs.readFile(path.join(this.dir(id), 'job.json'), 'utf8')); }
    catch (e) { if (e.code === 'ENOENT') return null; throw e; }
  }
  async write(job) {
    await fs.mkdir(this.dir(job.scan_id), { recursive: true, mode: 0o700 });
    await writeJson(path.join(this.dir(job.scan_id), 'job.json'), job);
  }
  async sweep(activeId) {
    let bytes = 0, count = 0;
    for (const entry of await fs.readdir(this.root, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.isSymbolicLink() || !validId(entry.name)) continue;
      count++;
      const dir = this.dir(entry.name), job = await this.read(entry.name);
      const expired = job && entry.name !== activeId && Date.now() - job.created_at > this.cfg.keepMs;
      for (const file of await fs.readdir(dir, { withFileTypes: true })) {
        if (!file.isFile() || file.isSymbolicLink()) throw new Error('unexpected_artifact_entry');
        const full = path.join(dir, file.name);
        if (expired && /^[a-f0-9]{64}\.png$/.test(file.name)) await fs.unlink(full);
        else bytes += (await fs.stat(full)).size;
      }
      if (expired && job.state !== 'expired') {
        // Keep a small permanent tombstone: a late duplicate must never revisit the URL.
        await this.write({ scan_id: job.scan_id, url: job.url, state: 'expired', created_at: job.created_at });
      }
    }
    return { bytes, count };
  }
  async reserve(id) {
    const { bytes, count } = await this.sweep(id);
    if (count >= this.cfg.maxJobs || bytes + 6 * this.cfg.maxImage + this.cfg.maxResult > this.cfg.maxDisk) throw new Error('storage_capacity');
  }
  async artifact(id, sha) {
    if (!/^[a-f0-9]{64}$/.test(sha)) throw new Error('invalid_artifact');
    const job = await this.read(id);
    if (!job || !['done', 'failed', 'cancelled'].includes(job.state) ||
        !job.result?.visits?.some(v => v.artifact_sha256 === sha) || Date.now() - job.created_at > this.cfg.keepMs) throw new Error('artifact_unavailable');
    const file = path.join(this.dir(id), `${sha}.png`);
    const stat = await fs.lstat(file);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > this.cfg.maxImage) throw new Error('invalid_artifact');
    return fs.readFile(file);
  }
}

export class RunnerLock {
  constructor(cfg, root = path.join(os.tmpdir(), 'nemonemo-android-locks')) {
    this.cfg = cfg; this.dir = path.join(root, `${cfg.serial}.lock`);
    this.writes = Promise.resolve(); this.owner = null;
  }
  async acquire() {
    await fs.mkdir(this.cfg.stateDir, { recursive: true, mode: 0o700 });
    await fs.mkdir(path.dirname(this.dir), { recursive: true, mode: 0o700 });
    try { await fs.mkdir(this.dir, { mode: 0o700 }); }
    catch { throw new Error('runner_locked_manual_recovery_required'); }
    await this.update(null);
  }
  async update(scanId, childPid = null) {
    this.owner = {
      pid: process.pid, child_pid: childPid, serial: this.cfg.serial, avd: this.cfg.avd,
      state_dir: this.cfg.stateDir,
      scan_id: scanId, heartbeat_at: new Date().toISOString(),
      lease_expires_at: new Date(Date.now() + this.cfg.leaseMs).toISOString(),
      policy: 'never_unlock_on_expiry_stop_and_verify_first',
    };
    return this.persist();
  }
  persist() {
    const snapshot = { ...this.owner };
    this.writes = this.writes.then(() => writeJson(path.join(this.dir, 'owner.json'), snapshot));
    return this.writes;
  }
  heartbeat() {
    if (!this.owner) throw new Error('lock_not_owned');
    this.owner.heartbeat_at = new Date().toISOString();
    this.owner.lease_expires_at = new Date(Date.now() + this.cfg.leaseMs).toISOString();
    return this.persist();
  }
  async release() {
    await this.writes;
    await fs.unlink(path.join(this.dir, 'owner.json'));
    await fs.rmdir(this.dir);
  }
}
