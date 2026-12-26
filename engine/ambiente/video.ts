import { existsSync } from 'node:fs';
import { executarProcesso } from './processos.ts';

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

async function codificaClipeDeTeste(codificador: Codificador): Promise<boolean> {
  try {
    const r = await executarProcesso(
      'ffmpeg',
      ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=320x240:r=30:d=0.2',
        '-vf', 'format=nv12', '-c:v', codificador, '-f', 'null', '-'],
      { tempoMaximoMs: TEMPO_MAXIMO_TESTE_MS },
    );
    return r.codigo === 0;
  } catch {
    // Sem FFmpeg nenhuma placa serve; a composição dá o erro com a instrução.
    return false;
  }
}

let codificadorDetectado: Codificador | null = null;

export async function escolherCodificador(
  opcoes: {
    plataforma?: NodeJS.Platform;
    variavel?: string;
    testar?: (codificador: Codificador) => boolean | Promise<boolean>;
  } = {},
): Promise<Codificador> {
  const variavel = 'variavel' in opcoes ? opcoes.variavel : process.env.HS_CODIFICADOR;
  if (variavel === 'cpu') return 'libx264';
  if (!opcoes.testar && !opcoes.plataforma && codificadorDetectado) return codificadorDetectado;

  const candidatos: Codificador[] = ['h264_nvenc', 'h264_qsv'];
  if ((opcoes.plataforma ?? process.platform) === 'win32') candidatos.push('h264_amf');
  const testar = opcoes.testar ?? codificaClipeDeTeste;
  let escolhido: Codificador = 'libx264';
  for (const candidato of candidatos) {
    if (await testar(candidato)) {
      escolhido = candidato;
      break;
    }
  }
  if (!opcoes.testar && !opcoes.plataforma) codificadorDetectado = escolhido;
  return escolhido;
}

// A placa de vídeo só entra a pedido; o padrão é o libx264.
export async function escolherCodificadorDoFinal(): Promise<Codificador> {
  return process.env.HS_CODIFICADOR === 'gpu' ? escolherCodificador() : 'libx264';
}

export function argumentosDoCodificador(codificador: Codificador): string[] {
  const limiteDeTaxa = ['-maxrate', '8M', '-bufsize', '16M'];
  if (codificador !== 'libx264') return ['-c:v', codificador, '-b:v', '8M', ...limiteDeTaxa];
  return ['-c:v', 'libx264', '-preset', 'slow', '-crf', '18', ...limiteDeTaxa, '-pix_fmt', 'yuv420p', '-profile:v', 'high'];
}
