import { spawn, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Episodio, ManifestoFalas } from '../roteiro/tipos.ts';
import { ehDaBiblioteca, prepararDaBiblioteca } from './biblioteca.ts';
import { sonsUsados } from './timeline.ts';

const RAIZ = path.resolve(import.meta.dirname, '../..');
const PYTHON = path.join(RAIZ, '.venv/bin/python');

function python(script: string, args: string[]) {
  const r = spawnSync(PYTHON, [path.join(RAIZ, 'src/audio', script), ...args], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`${script} falhou (codigo ${r.status})`);
}

// Gera narracao (Kokoro) e efeitos; copia tudo para a pasta build do episodio.
// Sem alinhamento de palavras: ele roda depois, em paralelo ao video (alinharEmParalelo).
export function gerarAudio(ep: Episodio, arquivoEpisodio: string, build: string): ManifestoFalas {
  python('tts.py', [arquivoEpisodio, build, '--sem-alinhar']);

  const sons = sonsUsados(ep);
  const sinteticos = sons.filter((s) => !ehDaBiblioteca(s));
  if (sinteticos.length) python('sfx.py', sinteticos);

  mkdirSync(path.join(build, 'sons'), { recursive: true });
  for (const som of sons) {
    const destino = path.join(build, 'sons', `${som}.wav`);
    if (ehDaBiblioteca(som)) prepararDaBiblioteca('sons', som, destino);
    else cpSync(path.join(RAIZ, 'assets/sons', `${som}.wav`), destino);
  }

  return JSON.parse(readFileSync(path.join(build, 'falas.json'), 'utf-8'));
}

// Alinha as palavras das falas (tempo de cada palavra na legenda) em segundo plano.
// Leva ~10 s (carrega um modelo); o video nao depende disso, so a legenda final.
export function alinharEmParalelo(arquivoEpisodio: string, build: string): Promise<ManifestoFalas> {
  return new Promise((ok) => {
    const p = spawn(PYTHON, [path.join(RAIZ, 'src/audio/tts.py'), arquivoEpisodio, build, '--so-alinhar'], { stdio: 'inherit' });
    p.on('close', () => ok(JSON.parse(readFileSync(path.join(build, 'falas.json'), 'utf-8'))));
  });
}
