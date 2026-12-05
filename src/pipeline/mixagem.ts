import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Timeline } from '../roteiro/tipos.ts';

// Mixa o audio do episodio com ffmpeg: falas + efeitos + ambiente (loop) + musica.
// A musica abaixa automaticamente quando alguem fala (sidechain).
// Independente do video: trocar som, voz ou musica so refaz esta etapa (segundos).
export function mixarAudio(timeline: Timeline, build: string, saida: string, musica: string | null = null): void {
  const fps = timeline.formato.fps;
  const total = timeline.duracao / fps;
  const T = total.toFixed(3);
  const entradas: string[] = [];
  const filtros: string[] = [];
  let n = 0;
  const entrada = (args: string[]) => {
    entradas.push(...args);
    return n++;
  };
  const prep = 'aresample=44100,aformat=channel_layouts=stereo';

  // falas -> barramento [voz]
  const vozes: string[] = [];
  for (const f of timeline.falas) {
    const i = entrada(['-i', normalizada(build, f.arquivo)]);
    const inicio = Math.round(f.inicio * 44100 / fps);
    const cena = timeline.cenas.find((c) => f.inicio >= c.inicio && f.inicio < c.inicio + c.duracao);
    const falha = cena?.tipo === 'fita_corrompida' ? cena.params.voz_falha : undefined;
    let fonte = `[${i}:a]${prep}`;
    if (falha === 'metal') {
      fonte += ',rubberband=pitch=0.5:tempo=0.68,lowpass=f=2600,aecho=0.83:0.87:31|69|117:0.38|0.28|0.19';
    } else if (falha === 'reverso') {
      filtros.push(`${fonte},rubberband=pitch=0.5:tempo=0.72,lowpass=f=2300,apad=pad_dur=0.25,asplit=2[rev${i}][dir${i}]`);
      filtros.push(`[rev${i}]atrim=end_sample=7938,areverse,asetpts=N/SR/TB[r${i}]`);
      filtros.push(`[dir${i}]atrim=start_sample=7938,asetpts=N/SR/TB[d${i}]`);
      filtros.push(`[r${i}][d${i}]concat=n=2:v=0:a=1[j${i}]`);
      fonte = `[j${i}]volume=1.1`;
    } else if (falha === 'subgrave') {
      fonte += ',rubberband=pitch=0.445:tempo=0.61,lowpass=f=136,volume=3,asoftclip=type=tanh,aecho=0.8:0.85:42:0.33';
    }
    if (falha === 'metal' || falha === 'reverso' || falha === 'subgrave') fonte += ',apad,atrim=end_sample=88200,asetpts=N/SR/TB';
    filtros.push(`${fonte},adelay=${inicio}S|${inicio}S[f${i}]`);
    vozes.push(`[f${i}]`);
  }

  // efeitos sonoros
  const outros: string[] = [];
  for (const s of timeline.sons) {
    const i = entrada(['-i', path.join(build, s.arquivo)]);
    const ms = Math.round((s.inicio / fps) * 1000);
    const d = s.duracao ? s.duracao / fps : 0;
    const corte = d ? `atrim=0:${d.toFixed(3)},afade=t=out:st=${Math.max(0, d - 0.6).toFixed(3)}:d=0.6,` : '';
    filtros.push(`[${i}:a]${prep},${corte}volume=${s.volume},adelay=${ms}|${ms}[s${i}]`);
    outros.push(`[s${i}]`);
  }

  // ambiente em loop (vai para o barramento de fundo, junto com a musica)
  const fundo: string[] = [];
  if (timeline.trilha) {
    const i = entrada(['-stream_loop', '-1', '-i', path.join(build, timeline.trilha.arquivo)]);
    filtros.push(`[${i}:a]${prep},atrim=0:${T},volume=${timeline.trilha.volume},afade=t=in:d=2,afade=t=out:st=${Math.max(0, total - 2).toFixed(3)}:d=2[amb]`);
    fundo.push('[amb]');
  }

  // voz no barramento. Fundo (musica + ambiente) so preenche o silencio: abaixa ~12 dB quando alguem fala.
  // Efeitos pontuais cedem ~6 dB para nao cobrir a narracao.
  const efeitos = [...outros];
  outros.length = 0;
  if (musica && timeline.musica) {
    const i = entrada(['-i', musica]);
    filtros.push(`[${i}:a]${prep},volume=${timeline.musica.volume}[mus]`);
    fundo.push('[mus]');
  }
  const barramento = (lista: string[], nome: string) => {
    if (lista.length === 1) return lista[0];
    filtros.push(`${lista.join('')}amix=inputs=${lista.length}:normalize=0:duration=longest[${nome}]`);
    return `[${nome}]`;
  };
  if (vozes.length) {
    filtros.push(`${vozes.join('')}amix=inputs=${vozes.length}:normalize=0:duration=longest,apad,atrim=0:${T}[voz]`);
    const ramos = 1 + (fundo.length ? 1 : 0) + (efeitos.length ? 1 : 0);
    filtros.push(`[voz]asplit=${ramos}[voz0]${fundo.length ? '[scb]' : ''}${efeitos.length ? '[scf]' : ''}`);
    outros.push('[voz0]');
    if (fundo.length) {
      filtros.push(`${barramento(fundo, 'bg')}[scb]sidechaincompress=threshold=0.015:ratio=10:attack=20:release=500:makeup=1[bgd]`);
      outros.push('[bgd]');
    }
    if (efeitos.length) {
      filtros.push(`${barramento(efeitos, 'fx')}[scf]sidechaincompress=threshold=0.04:ratio=3:attack=15:release=300:makeup=1[fxd]`);
      outros.push('[fxd]');
    }
  } else outros.push(...efeitos, ...fundo);

  if (outros.length === 0) {
    run(['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', T, saida]);
    return;
  }
  const amostra = (frame: number) => Math.round(frame * 44100 / fps);
  const falhas = timeline.cenas.flatMap((c) => {
    const em = c.params?.falha_pitch_em;
    const frame = typeof em === 'number' ? Math.round(em * fps) : -1;
    return Number.isFinite(frame) && frame >= 0 && frame + fps <= c.duracao ? [amostra(c.inicio + frame)] : [];
  });
  const limite = amostra(timeline.duracao);
  const silencios = timeline.cenas.flatMap((c) => {
    const { silencio_em: em, silencio_duracao: d } = c.params ?? {};
    if (typeof em !== 'number' || typeof d !== 'number' || !Number.isFinite(em) || !Number.isFinite(d) || em < 0 || d <= 0) return [];
    const inicio = Math.round(em * fps);
    const fim = Math.min(c.duracao, Math.round((em + d) * fps));
    return fim > inicio ? [`between(n,${amostra(c.inicio + inicio)},${amostra(c.inicio + fim) - 1})`] : [];
  });
  const preSilencio = silencios.length ? 'antes_silencio' : 'saida';
  const trechos: { inicio: number; fim: number; falha?: boolean }[] = [];
  let cursor = 0;
  for (const inicio of falhas) {
    if (inicio > cursor) trechos.push({ inicio: cursor, fim: inicio });
    cursor = inicio + 44100;
    trechos.push({ inicio, fim: cursor, falha: true });
  }
  if (cursor < limite) trechos.push({ inicio: cursor, fim: limite });

  filtros.push(`${outros.join('')}amix=inputs=${outros.length}:normalize=0:duration=longest,apad,atrim=end_sample=${limite},alimiter=limit=0.95:latency=1[${falhas.length ? 'fita' : preSilencio}]`);
  if (falhas.length) {
    filtros.push(`[fita]asplit=${trechos.length}${trechos.map((_, i) => `[entrada${i}]`).join('')}`);
    for (const [i, { inicio, fim, falha }] of trechos.entries()) {
      const pitch = falha ? ',rubberband=pitch=0.82:formant=preserved,apad,atrim=end_sample=44100,asetpts=N/SR/TB' : '';
      filtros.push(`[entrada${i}]atrim=start_sample=${inicio}:end_sample=${fim},asetpts=N/SR/TB${pitch}[trecho${i}]`);
    }
    filtros.push(`${trechos.map((_, i) => `[trecho${i}]`).join('')}concat=n=${trechos.length}:v=0:a=1[${preSilencio}]`);
  }
  if (silencios.length) filtros.push(`[${preSilencio}]aformat=channel_layouts=stereo,aeval=exprs='if(${silencios.join('+')},0,val(0))|if(${silencios.join('+')},0,val(1))':channel_layout=stereo[saida]`);
  run([...entradas, '-filter_complex', filtros.join(';'), '-map', '[saida]', '-ar', '44100', saida]);
}

// Cada fala no mesmo volume (-16 LUFS), independente do motor/efeito, bem acima do fundo.
// Feito em arquivo separado (build/falas_norm/): loudnorm dentro do grafo da mixagem quebra o adelay.
function normalizada(build: string, arquivo: string): string {
  const origem = path.join(build, arquivo);
  const destino = path.join(build, 'falas_norm', path.basename(arquivo));
  if (existsSync(destino) && statSync(destino).mtimeMs >= statSync(origem).mtimeMs) return destino;
  mkdirSync(path.dirname(destino), { recursive: true });
  run(['-i', origem, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '44100', destino]);
  return destino;
}

function run(args: string[]) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg falhou na mixagem');
}
