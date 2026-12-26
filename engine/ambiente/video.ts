import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const VALORES_GL = ['angle', 'swangle', 'egl', 'swiftshader', 'vulkan'] as const;
export type Gl = (typeof VALORES_GL)[number];
export type Codificador = 'h264_nvenc' | 'h264_qsv' | 'h264_amf' | 'libx264';

const DISPOSITIVO_GPU_LINUX = '/dev/dri/renderD128';
const TEMPO_MAXIMO_TESTE_MS = 20_000;

export function escolherGl(
  opcoes: { plataforma?: NodeJS.Platform; existeGpuLinux?: boolean; variavel?: string } = {},
): Gl {
  const variavel = 'variavel' in opcoes ? opcoes.variavel : process.env.HS_GL;
  if (variavel) {
    if (!(VALORES_GL as readonly string[]).includes(variavel)) {
      throw new Error(`HS_GL inválido: "${variavel}". Use um destes valores: ${VALORES_GL.join(', ')}.`);
    }
    return variavel as Gl;
  }
  const plataforma = opcoes.plataforma ?? process.platform;
  const existeGpu = opcoes.existeGpuLinux ?? existsSync(DISPOSITIVO_GPU_LINUX);
  return plataforma === 'linux' && !existeGpu ? 'swangle' : 'angle';
}

function codificaClipeDeTeste(codificador: Codificador): boolean {
  const r = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=320x240:r=30:d=0.2',
      '-vf', 'format=nv12', '-c:v', codificador, '-f', 'null', '-'],
    { stdio: 'ignore', timeout: TEMPO_MAXIMO_TESTE_MS },
  );
  return r.status === 0;
}

let codificadorDetectado: Codificador | null = null;

export function escolherCodificador(
  opcoes: { plataforma?: NodeJS.Platform; variavel?: string; testar?: (codificador: Codificador) => boolean } = {},
): Codificador {
  const variavel = 'variavel' in opcoes ? opcoes.variavel : process.env.HS_CODIFICADOR;
  if (variavel === 'cpu') return 'libx264';
  if (!opcoes.testar && !opcoes.plataforma && codificadorDetectado) return codificadorDetectado;

  const candidatos: Codificador[] = ['h264_nvenc', 'h264_qsv'];
  if ((opcoes.plataforma ?? process.platform) === 'win32') candidatos.push('h264_amf');
  const escolhido = candidatos.find(opcoes.testar ?? codificaClipeDeTeste) ?? 'libx264';
  if (!opcoes.testar && !opcoes.plataforma) codificadorDetectado = escolhido;
  return escolhido;
}

export function argumentosDoCodificador(codificador: Codificador, grao: number): string[] {
  const limiteDeTaxa = ['-maxrate', '12M', '-bufsize', '24M'];
  if (codificador !== 'libx264') return ['-c:v', codificador, '-b:v', '11M', ...limiteDeTaxa];
  const ajusteDeGrao = grao >= 0.1 ? ['-tune', 'grain'] : [];
  return ['-c:v', 'libx264', '-preset', 'slow', '-crf', '16', ...ajusteDeGrao, ...limiteDeTaxa, '-pix_fmt', 'yuv420p'];
}
