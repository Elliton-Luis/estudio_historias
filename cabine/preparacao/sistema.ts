// Itens que dependem de programas do sistema: o preparo só confere e diz como instalar.
import { spawnSync } from 'node:child_process';
import { ambienteDoPython } from '../../engine/ambiente/python.ts';
import { relatar } from './relatorio.ts';

export type PythonDoSistema = { executavel: string; argumentos: string[]; versao: string };

const NODE_MINIMO = [22, 18];
const PYTHON_MINIMO = [3, 11];
const noWindows = process.platform === 'win32';

export const COMANDO_INSTALAR_FFMPEG = noWindows ? 'winget install Gyan.FFmpeg' : 'sudo apt install ffmpeg';
export const COMANDO_INSTALAR_PYTHON = noWindows
  ? 'winget install Python.Python.3.12'
  : 'sudo apt install python3 python3-venv';

export function versaoAtende(versao: string, [maiorMinimo, menorMinimo]: number[] = PYTHON_MINIMO): boolean {
  const [maior, menor] = versao.split('.').map(Number);
  return maior > maiorMinimo || (maior === maiorMinimo && menor >= menorMinimo);
}

export function conferirNode(): void {
  const versao = process.versions.node;
  if (versaoAtende(versao, NODE_MINIMO)) return relatar('OK', `Node ${versao}`);
  relatar('FALTA', `Node ${versao}: instale o Node ${NODE_MINIMO.join('.')} ou mais novo (https://nodejs.org).`);
}

export function conferirFfmpeg(): boolean {
  let completo = true;
  for (const programa of ['ffmpeg', 'ffprobe']) {
    if (spawnSync(programa, ['-version'], { stdio: 'ignore' }).status === 0) {
      relatar('OK', `${programa} no PATH`);
      continue;
    }
    completo = false;
    relatar('FALTA', `${programa} não está no PATH. Instale com: ${COMANDO_INSTALAR_FFMPEG}`);
  }
  if (!completo) return false;
  const filtros = spawnSync('ffmpeg', ['-hide_banner', '-filters'], { encoding: 'utf-8' });
  if (/\sass\s/.test(filtros.stdout ?? '')) relatar('OK', 'filtro ass do FFmpeg (legendas)');
  else relatar('FALTA', `FFmpeg sem o filtro ass. Instale uma versão completa: ${COMANDO_INSTALAR_FFMPEG}`);
  return true;
}

// O atalho da loja do Windows existe no PATH, mas falha: só a execução prova que o Python existe.
export function lerVersaoDoPython(executavel: string, argumentos: string[] = []): string | null {
  const codigo = 'import sys; print("%d.%d.%d" % sys.version_info[:3])';
  const r = spawnSync(executavel, [...argumentos, '-c', codigo], { encoding: 'utf-8', env: ambienteDoPython() });
  return r.status === 0 ? r.stdout.trim() : null;
}

export function procurarPythonDoSistema(): PythonDoSistema | null {
  const candidatos = noWindows ? [['py', '-3'], ['python'], ['python3']] : [['python3'], ['python']];
  for (const [executavel, ...argumentos] of candidatos) {
    const versao = lerVersaoDoPython(executavel, argumentos);
    if (versao && versaoAtende(versao)) {
      relatar('OK', `Python ${versao} do sistema (${[executavel, ...argumentos].join(' ')})`);
      return { executavel, argumentos, versao };
    }
  }
  relatar('FALTA', `Python ${PYTHON_MINIMO.join('.')} ou mais novo. Instale com: ${COMANDO_INSTALAR_PYTHON}`);
  return null;
}
