import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Timeline } from '../roteiro/tipos.ts';
import { prepararDaBiblioteca } from './biblioteca.ts';

const RAIZ = path.resolve(import.meta.dirname, '../..');
const SCRIPT = path.join(RAIZ, 'src/audio/musica.py');

// Gera build/musica.wav (trilha original) a partir das intensidades das cenas.
// Refeita so se a config, os tempos das cenas ou o compositor mudarem.
export function gerarMusica(tl: Timeline, build: string): string | null {
  if (!tl.musica) return null;
  const fps = tl.formato.fps;
  if (tl.musica.arquivo) return musicaDaBiblioteca(tl, build);
  const cfg = {
    genero: tl.musica.genero,
    bpm: tl.musica.bpm,
    tom: tl.musica.tom,
    semente: tl.musica.semente,
    duracao: tl.duracao / fps,
    segmentos: tl.musica.segmentos.map((s) => ({ inicio: s.inicio / fps, fim: s.fim / fps, intensidade: s.intensidade })),
  };
  const hash = createHash('sha1').update(JSON.stringify(cfg) + readFileSync(SCRIPT, 'utf-8')).digest('hex').slice(0, 10);
  const saida = path.join(build, 'musica.wav');
  const marca = path.join(build, 'musica.hash');
  if (existsSync(saida) && existsSync(marca) && readFileSync(marca, 'utf-8') === hash) return saida;

  const arqCfg = path.join(build, 'musica.json');
  writeFileSync(arqCfg, JSON.stringify(cfg, null, 2));
  console.log(`  compondo musica (${cfg.genero}, ${cfg.bpm} bpm)`);
  const r = spawnSync(path.join(RAIZ, '.venv/bin/python'), [SCRIPT, arqCfg, saida], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('falha ao compor a musica');
  writeFileSync(marca, hash);
  return saida;
}

// Faixa real da biblioteca: em loop, com volume seguindo a intensidade de cada cena
function musicaDaBiblioteca(tl: Timeline, build: string): string {
  const fps = tl.formato.fps;
  const fonte = path.join(build, `musica_fonte_${tl.musica!.arquivo.replace(/\//g, '__')}.wav`);
  prepararDaBiblioteca('musicas', tl.musica!.arquivo, fonte);
  const total = (tl.duracao / fps).toFixed(3);
  // ganho por trecho: 0 = silencio; 1 = cheio. Transicoes de 1s via media movel do ffmpeg nao existem,
  // entao usamos rampas lineares entre os pontos medios das cenas.
  const pts = tl.musica!.segmentos.map((s) => ({ t: (s.inicio + s.fim) / 2 / fps, g: s.intensidade === 0 ? 0 : 0.25 + 0.75 * s.intensidade }));
  let expr = `${pts.at(-1)?.g ?? 1}`;
  for (let i = pts.length - 2; i >= 0; i--) {
    const a = pts[i], b = pts[i + 1];
    expr = `if(lt(t,${b.t.toFixed(2)}),${a.g}+(${b.g}-${a.g})*(t-${a.t.toFixed(2)})/${(b.t - a.t).toFixed(2)},${expr})`;
  }
  expr = `if(lt(t,${pts[0]?.t.toFixed(2) ?? 0}),${pts[0]?.g ?? 1},${expr})`;
  const saida = path.join(build, 'musica.wav');
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-stream_loop', '-1', '-i', fonte, '-af',
    `atrim=0:${total},volume='${expr}':eval=frame,afade=t=in:d=1,afade=t=out:st=${Math.max(0, Number(total) - 1.5)}:d=1.5`, saida], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('falha ao preparar a musica da biblioteca');
  return saida;
}
