// Remotion Studio com todos os episodios processados.
// Pastas: "pecas" (cada tipo de cena sozinho) e uma pasta por episodio (completo + cada cena).
// Uso: npm run studio   (porta 3001; ou HS_PORTA_STUDIO)
import { spawn } from 'node:child_process';
import path from 'node:path';
import { atualizarCatalogo } from '../pipeline/catalogo.ts';

const RAIZ = path.resolve(import.meta.dirname, '../..');
export const PORTA_STUDIO = Number(process.env.HS_PORTA_STUDIO ?? 3001);

export function abrirStudio(abrirNavegador = true) {
  atualizarCatalogo();
  const args = ['studio', 'src/video/index.ts', `--public-dir=${path.join(RAIZ, 'series')}`, `--port=${PORTA_STUDIO}`];
  if (!abrirNavegador) args.push('--no-open');
  return spawn(path.join(RAIZ, 'node_modules/.bin/remotion'), args, { stdio: 'inherit', cwd: RAIZ });
}

if (import.meta.main) abrirStudio();
