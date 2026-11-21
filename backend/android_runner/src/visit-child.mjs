import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { config, validId, ORDER } from './config.mjs';
import { collectVisit } from './collect.mjs';
const cfg = config();
process.on('disconnect', () => process.exit(2));
process.once('message', async job => {
  if (!validId(job.scan_id) || !ORDER.includes(job.visit_id)) process.exit(2);
  try {
    const result = await collectVisit(job, cfg, async image => {
      const sha = createHash('sha256').update(image).digest('hex');
      const dir = path.join(cfg.stateDir, 'jobs', job.scan_id);
      await fs.writeFile(path.join(dir, `${sha}.png`), image, { mode: 0o600 });
      return sha;
    });
    if (Buffer.byteLength(JSON.stringify(result)) > cfg.maxResult / 6) throw new Error('visit_result_size');
    process.send({ result }, () => process.exit(0));
  } catch { process.send({ error: 'visit_process_failed' }, () => process.exit(1)); }
});
