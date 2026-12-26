import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { DIR_ENGINE, RAIZ } from '../engine/caminhos.ts';

const cliDoRemotion = path.join(RAIZ, 'node_modules/@remotion/cli/remotion-cli.js');
const entrada = path.relative(RAIZ, path.join(DIR_ENGINE, 'video/entrada_render.tsx'));
const r = spawnSync(process.execPath, [cliDoRemotion, 'studio', entrada, '--public-dir=assets'], {
  cwd: RAIZ,
  stdio: 'inherit',
});
process.exit(r.status ?? 1);
