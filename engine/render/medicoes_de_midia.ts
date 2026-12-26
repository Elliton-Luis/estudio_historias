import { executarProcesso } from '../ambiente/processos.ts';
import type { TimelineProjeto } from '../contratos.ts';

export async function medirVideoFfprobe(caminhoMp4: string): Promise<{
  largura: number;
  altura: number;
  fps: number;
  duracao_s: number;
  bitrate_kbps: number;
}> {
  const r = await executarProcesso(
    'ffprobe',
    [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=width,height,r_frame_rate:format=duration,bit_rate',
      '-of',
      'json',
      caminhoMp4,
    ],
  );
  if (r.codigo !== 0) {
    throw new Error(`ffprobe falhou em ${caminhoMp4}: ${r.erro}`);
  }
  const j = JSON.parse(r.saida) as {
    streams?: { width?: number; height?: number; r_frame_rate?: string }[];
    format?: { duration?: string; bit_rate?: string };
  };
  const st = j.streams?.[0] ?? {};
  const [num, den] = (st.r_frame_rate ?? '24/1').split('/').map(Number);
  return {
    largura: st.width ?? 0,
    altura: st.height ?? 0,
    fps: den ? Math.round((num / den) * 100) / 100 : 24,
    duracao_s: Number(j.format?.duration ?? 0),
    bitrate_kbps: Math.round(Number(j.format?.bit_rate ?? 0) / 1000),
  };
}

export async function medirDuracaoAudio(caminhoWav: string): Promise<number> {
  const r = await executarProcesso('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nk=1:nw=1', caminhoWav,
  ]);
  return r.codigo === 0 ? Number(r.saida.trim()) || 0 : 0;
}

export async function medirBrilhoMedioYavg(caminhoMp4: string): Promise<number | null> {
  // Amostra 1 quadro por segundo com signalstats para detectar quadros pretos ou estourados de forma barata
  const r = await executarProcesso(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      caminhoMp4,
      '-vf',
      'fps=1,scale=160:-2,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-',
      '-f',
      'null',
      '-',
    ],
  );
  if (r.codigo !== 0) return null;
  const valores = [...r.saida.matchAll(/lavfi\.signalstats\.YAVG=([\d.]+)/g)]
    .map((m) => Number(m[1]))
    .filter((v) => Number.isFinite(v));
  if (!valores.length) return null;
  return Math.round((valores.reduce((a, b) => a + b, 0) / valores.length) * 10) / 10;
}

function calcularMargemFalaFundo(leiturasMomentaneas: string, timeline: TimelineProjeto): number | null {
  const fps = timeline.formato.fps;
  const leituras = [...leiturasMomentaneas.matchAll(/pts_time:([\d.]+)[\s\S]*?lavfi\.r128\.M=(-?[\d.inf]+)/g)].map(
    (m) => ({ t: Number(m[1]), db: Number(m[2]) }),
  );
  const falando = (t: number) =>
    timeline.falas.some((f) => t >= f.inicio / fps + 0.15 && t <= (f.inicio + f.duracao) / fps - 0.1);
  const longe = (t: number) =>
    timeline.falas.every((f) => t < f.inicio / fps - 0.35 || t > (f.inicio + f.duracao) / fps + 0.35);

  const amFala = leituras.filter((l) => Number.isFinite(l.db) && l.db > -70 && falando(l.t)).map((l) => l.db);
  const amPausa = leituras.filter((l) => longe(l.t));
  const amFundo = amPausa.filter((l) => Number.isFinite(l.db) && l.db > -70).map((l) => l.db);
  if (amFala.length < 3 || amPausa.length < 3) return null;
  const mediaFala = amFala.reduce((a, b) => a + b, 0) / amFala.length;
  const mediaFundo = amFundo.length ? amFundo.reduce((a, b) => a + b, 0) / amFundo.length : -70;
  return Math.round((mediaFala - mediaFundo) * 10) / 10;
}

async function medirMargemFalaFundo(caminhoWav: string, timeline: TimelineProjeto): Promise<number | null> {
  if (timeline.falas.length === 0) return null;
  const r = await executarProcesso('ffmpeg', [
    '-v', 'error', '-i', caminhoWav,
    '-af', 'ebur128=metadata=1,ametadata=print:key=lavfi.r128.M:file=-',
    '-f', 'null', '-',
  ]);
  return r.codigo === 0 ? calcularMargemFalaFundo(r.saida, timeline) : null;
}

export async function medirAudioEbur128(
  caminhoWav: string,
  timeline: TimelineProjeto,
): Promise<{
  lufs_integrado: number | null;
  true_peak_dbtp: number | null;
  margem_fala_fundo_db: number | null;
}> {
  const [resumo, margem] = await Promise.all([
    executarProcesso('ffmpeg', ['-hide_banner', '-nostats', '-i', caminhoWav, '-af', 'ebur128=peak=true', '-f', 'null', '-']),
    medirMargemFalaFundo(caminhoWav, timeline),
  ]);
  const log = `${resumo.erro}\n${resumo.saida}`;
  const mI = log.match(/I:\s*(-?[\d.]+)\s*LUFS/);
  const mTp = log.match(/Peak:\s*(-?[\d.]+)\s*dBFS/);
  const lufs = mI ? Number(mI[1]) : null;
  const tp = mTp ? Number(mTp[1]) : null;
  return {
    lufs_integrado: lufs !== null && Number.isFinite(lufs) ? lufs : null,
    true_peak_dbtp: tp !== null && Number.isFinite(tp) ? tp : null,
    margem_fala_fundo_db: margem,
  };
}
