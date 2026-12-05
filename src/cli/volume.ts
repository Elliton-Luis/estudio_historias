// Confere a mixagem: volume da fala x volume do fundo (musica, ambiente, efeitos).
// Uso: npm run -s volume -- series/<serie>/<ep>   (depois de produzir)
// Regra do projeto: fundo pelo menos 6 dB abaixo da fala; picos de efeito nunca acima da fala + 3 dB.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Timeline } from '../roteiro/tipos.ts';

const pasta = process.argv[2];
if (!pasta) throw new Error('uso: npm run -s volume -- series/<serie>/<ep>');
const build = path.join(pasta, 'build');
const audio = path.join(build, 'audio.wav');
if (!existsSync(audio)) throw new Error(`${audio} nao existe; rode npm run -s produzir primeiro`);
const tl: Timeline = JSON.parse(readFileSync(path.join(build, 'timeline.json'), 'utf-8'));
const fps = tl.formato.fps;

// loudness momentanea (janela 400 ms), uma leitura a cada 100 ms
const r = spawnSync('ffmpeg', ['-v', 'error', '-i', audio, '-af', 'ebur128=metadata=1,ametadata=print:key=lavfi.r128.M:file=-', '-f', 'null', '-'], { encoding: 'utf-8', maxBuffer: 64 << 20 });
if (r.status !== 0) throw new Error(r.error?.message ?? `Não foi possível medir o áudio: ${r.stderr.trim()}`);
const leituras = [...r.stdout.matchAll(/pts_time:([\d.]+)[\s\S]*?lavfi\.r128\.M=(-?[\d.inf]+)/g)].map((m) => ({ t: Number(m[1]), db: Number(m[2]) }));
const falando = (t: number) => tl.falas.some((f) => t >= f.inicio / fps + 0.2 && t <= (f.inicio + f.duracao) / fps - 0.1);
const longe = (t: number) => tl.falas.every((f) => t < f.inicio / fps - 0.4 || t > (f.inicio + f.duracao) / fps + 0.4);
const validos = leituras.filter((l) => Number.isFinite(l.db) && l.db > -70);
const media = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN);

if (tl.falas.length === 0) {
  const todos = validos.map((l) => l.db);
  const mTotal = media(todos);
  const pico = todos.length ? Math.max(...todos) : -Infinity;
  console.log(`sem falas (episodio puramente sonoro)`);
  console.log(`audio: media ${mTotal.toFixed(1)} LUFS | pico ${pico.toFixed(1)} LUFS`);
  const ok = Number.isFinite(mTotal) && mTotal > -45 && pico <= -1;
  console.log(ok ? 'OK' : 'AJUSTAR: audio baixo demais ou estourado');
  process.exitCode = ok ? 0 : 1;
  process.exit();
}

const fala = validos.filter((l) => falando(l.t)).map((l) => l.db);
const pausas = leituras.filter((l) => longe(l.t));
const fundo = pausas.filter((l) => Number.isFinite(l.db) && l.db > -70);
if (!fala.length || !pausas.length) {
  console.log('INCONCLUSIVO: não houve amostras suficientes de fala ou de pausas isoladas para comparar com o fundo.');
  process.exit(1);
}
const mFala = media(fala);
const mFundo = fundo.length ? media(fundo.map((l) => l.db)) : -70;
const picos = fundo.filter((l) => l.db > mFala + 3);

console.log(`fala:  media ${mFala.toFixed(1)} LUFS (ideal perto de -16)`);
console.log(`fundo: media ${mFundo.toFixed(1)} LUFS nas pausas (${(mFala - mFundo).toFixed(1)} dB abaixo da fala; minimo 6)`);
if (picos.length) {
  const trechos = [...new Set(picos.map((p) => Math.floor(p.t)))];
  console.log(`ATENCAO: efeito mais alto que a fala em ${trechos.length} s: ${trechos.slice(0, 12).map((s) => `${s}s`).join(', ')}`);
}
const ok = mFala - mFundo >= 6 && picos.length <= 10;
console.log(ok ? 'OK' : 'AJUSTAR: baixe o v. dos sons nesses trechos ou a trilha/musica');
process.exitCode = ok ? 0 : 1;
