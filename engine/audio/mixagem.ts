import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { executarProcesso } from '../ambiente/processos.ts';
import type { TimelineProjeto } from '../contratos.ts';

const SR_FINAL = 48000;

async function rodarFfmpeg(args: string[]): Promise<void> {
  const r = await executarProcesso('ffmpeg', ['-v', 'error', '-y', ...args]);
  if (r.codigo !== 0) {
    throw new Error(`FFmpeg falhou na mixagem de áudio: ${r.erro || r.saida}`);
  }
}

async function normalizarVoz(origemAbs: string, pastaInterm: string, lufsAlvo = -16): Promise<string> {
  const h = createHash('sha1').update(origemAbs).update(String(lufsAlvo)).digest('hex').slice(0, 10);
  const destino = path.join(pastaInterm, 'falas_norm', `${h}_${path.basename(origemAbs)}.wav`);
  if (existsSync(destino) && statSync(destino).mtimeMs >= statSync(origemAbs).mtimeMs) {
    return destino;
  }
  mkdirSync(path.dirname(destino), { recursive: true });
  await rodarFfmpeg([
    '-i',
    origemAbs,
    '-af',
    `loudnorm=I=${lufsAlvo.toFixed(1)}:TP=-1.5:LRA=11`,
    '-ar',
    String(SR_FINAL),
    '-ac',
    '2',
    destino,
  ]);
  return destino;
}

// Mixa voz (audio unico ElevenLabs OU clipes TTS) + foley + musica opcional com sidechain ducking.
// Salva audio_final.wav em 48 kHz estereo (preservado no projeto mesmo apos limpeza de intermediarios).
export async function mixarAudioProjeto(
  timeline: TimelineProjeto,
  pastaIntermediarios: string,
  saidaWavAbs: string,
  caminhoMusicaAbs?: string,
  lufsVoz = -16,
): Promise<void> {
  mkdirSync(path.dirname(saidaWavAbs), { recursive: true });
  const fps = timeline.formato.fps;
  const totalSeg = timeline.duracao / fps;
  const T = totalSeg.toFixed(3);
  const limiteAmostras = Math.max(1, Math.round(totalSeg * SR_FINAL));

  const entradas: string[] = [];
  const filtros: string[] = [];
  let idxEntrada = 0;
  const addEntrada = (args: string[]) => {
    entradas.push(...args);
    return idxEntrada++;
  };
  const prep = `aresample=${SR_FINAL},aformat=channel_layouts=stereo`;

  // 1. Barramento de Voz
  const nosVoz: string[] = [];
  if (timeline.audio_unico) {
    const norm = await normalizarVoz(timeline.audio_unico, pastaIntermediarios, lufsVoz);
    const i = addEntrada(['-i', norm]);
    filtros.push(`[${i}:a]${prep},apad,atrim=0:${T}[voz_unica]`);
    nosVoz.push('[voz_unica]');
  } else {
    for (const f of timeline.falas) {
      const norm = await normalizarVoz(f.arquivo, pastaIntermediarios, lufsVoz);
      const i = addEntrada(['-i', norm]);
      const atrasoAmostras = Math.round((f.inicio * SR_FINAL) / fps);
      filtros.push(`[${i}:a]${prep},adelay=${atrasoAmostras}S|${atrasoAmostras}S[f${i}]`);
      nosVoz.push(`[f${i}]`);
    }
  }

  // 2. Barramento de Foley / Efeitos
  const nosFoley: string[] = [];
  for (const s of timeline.sons) {
    if (!existsSync(s.arquivo)) continue;
    const i = addEntrada(['-i', s.arquivo]);
    const atrasoMs = Math.round((s.inicio / fps) * 1000);
    const durS = s.duracao ? s.duracao / fps : 0;
    const corte = durS
      ? `atrim=0:${durS.toFixed(3)},afade=t=out:st=${Math.max(0, durS - 0.5).toFixed(3)}:d=0.5,`
      : '';
    filtros.push(`[${i}:a]${prep},${corte}volume=${s.volume.toFixed(3)},adelay=${atrasoMs}|${atrasoMs}[s${i}]`);
    nosFoley.push(`[s${i}]`);
  }

  // 3. Barramento de Musica de Fundo (opcional)
  const nosMusica: string[] = [];
  if (caminhoMusicaAbs && existsSync(caminhoMusicaAbs) && timeline.musica) {
    const i = addEntrada(['-stream_loop', '-1', '-i', caminhoMusicaAbs]);
    const fadeOutIni = Math.max(0, totalSeg - 2.2).toFixed(3);
    filtros.push(
      `[${i}:a]${prep},atrim=0:${T},volume=${timeline.musica.volume.toFixed(3)},afade=t=in:d=1.2,afade=t=out:st=${fadeOutIni}:d=2.2[mus]`,
    );
    nosMusica.push('[mus]');
  }

  if (nosVoz.length === 0 && nosFoley.length === 0 && nosMusica.length === 0) {
    await rodarFfmpeg(['-f', 'lavfi', '-i', `anullsrc=r=${SR_FINAL}:cl=stereo`, '-t', T, saidaWavAbs]);
    return;
  }

  const submix = (lista: string[], nome: string): string => {
    if (lista.length === 1) return lista[0];
    filtros.push(`${lista.join('')}amix=inputs=${lista.length}:normalize=0:duration=longest[${nome}]`);
    return `[${nome}]`;
  };

  const finais: string[] = [];
  if (nosVoz.length > 0) {
    const busVoz = submix(nosVoz, 'voz_raw');
    filtros.push(`${busVoz}apad,atrim=0:${T}[voz]`);
    const ramos = 1 + (nosMusica.length ? 1 : 0) + (nosFoley.length ? 1 : 0);
    if (ramos === 1) {
      finais.push('[voz]');
    } else {
      filtros.push(
        `[voz]asplit=${ramos}[voz0]${nosMusica.length ? '[sc_mus]' : ''}${nosFoley.length ? '[sc_fx]' : ''}`,
      );
      finais.push('[voz0]');
      if (nosMusica.length) {
        const busMus = submix(nosMusica, 'bg_raw');
        filtros.push(
          `${busMus}[sc_mus]sidechaincompress=threshold=0.015:ratio=10:attack=20:release=500:makeup=1[bg_duck]`,
        );
        finais.push('[bg_duck]');
      }
      if (nosFoley.length) {
        const busFx = submix(nosFoley, 'fx_raw');
        filtros.push(
          `${busFx}[sc_fx]sidechaincompress=threshold=0.04:ratio=3:attack=15:release=280:makeup=1[fx_duck]`,
        );
        finais.push('[fx_duck]');
      }
    }
  } else {
    finais.push(...nosFoley, ...nosMusica);
  }

  filtros.push(
    `${finais.join('')}amix=inputs=${finais.length}:normalize=0:duration=longest,apad,atrim=end_sample=${limiteAmostras},alimiter=limit=0.84:latency=1[saida]`,
  );

  await rodarFfmpeg([
    ...entradas,
    '-filter_complex',
    filtros.join(';'),
    '-map',
    '[saida]',
    '-ar',
    String(SR_FINAL),
    '-ac',
    '2',
    saidaWavAbs,
  ]);
}
