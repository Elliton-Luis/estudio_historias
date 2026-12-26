// Itens que dependem de programas do sistema: o preparo só confere e diz como instalar.
import { spawnSync } from 'node:child_process';
import { ambienteDoPython } from '../../engine/ambiente/python.ts';
import { relatar } from './relatorio.ts';

export type PythonDoSistema = { executavel: string; argumentos: string[]; versao: string };

const NODE_MINIMO = [22, 18];
// Intervalo com pacote pronto do onnxruntime; o número maior do Python é sempre 3.
const PYTHON_3_MENOR_MINIMO = 11;
const PYTHON_3_MENOR_MAXIMO = 14;
export const INTERVALO_PYTHON = `3.${PYTHON_3_MENOR_MINIMO} a 3.${PYTHON_3_MENOR_MAXIMO}`;
const noWindows = process.platform === 'win32';

export const COMANDO_INSTALAR_FFMPEG = noWindows ? 'winget install Gyan.FFmpeg' : 'sudo apt install ffmpeg';
export const COMANDO_INSTALAR_PYTHON = noWindows
  ? 'winget install Python.Python.3.12'
  : 'sudo apt install python3 python3-venv';
// No Linux o python3 da distribuição pode ser justamente o que está fora do intervalo.
export const COMANDO_INSTALAR_PYTHON_ACEITO = noWindows
  ? COMANDO_INSTALAR_PYTHON
  : 'sudo apt install python3.12 python3.12-venv';

export function versaoAtende(versao: string, [maiorMinimo, menorMinimo]: number[]): boolean {
  const [maior, menor] = versao.split('.').map(Number);
  return maior > maiorMinimo || (maior === maiorMinimo && menor >= menorMinimo);
}

export function pythonNoIntervalo(versao: string): boolean {
  const [maior, menor] = versao.split('.').map(Number);
  return maior === 3 && menor >= PYTHON_3_MENOR_MINIMO && menor <= PYTHON_3_MENOR_MAXIMO;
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

// Sem a variável, o instalador do Windows baixa sozinho a versão pedida e ausente.
export function ambienteDoPythonDoSistema(): NodeJS.ProcessEnv {
  return { ...ambienteDoPython(), PYTHON_MANAGER_AUTOMATIC_INSTALL: 'false' };
}

// O atalho da loja do Windows existe no PATH, mas falha: só a execução prova que o Python existe.
export function lerVersaoDoPython(executavel: string, argumentos: string[] = []): string | null {
  const codigo = 'import sys; print("%d.%d.%d" % sys.version_info[:3])';
  const r = spawnSync(executavel, [...argumentos, '-c', codigo], { encoding: 'utf-8', env: ambienteDoPythonDoSistema() });
  return r.status === 0 ? r.stdout.trim() : null;
}

// O Python padrão vem primeiro; se ele não serve, os instalados por versão, do mais novo ao mais antigo.
function listarCandidatosDePython(): string[][] {
  const menores = Array.from(
    { length: PYTHON_3_MENOR_MAXIMO - PYTHON_3_MENOR_MINIMO + 1 },
    (_, i) => PYTHON_3_MENOR_MAXIMO - i,
  );
  if (noWindows) return [['py', '-3'], ...menores.map((m) => ['py', `-3.${m}`]), ['python'], ['python3']];
  return [['python3'], ...menores.map((m) => [`python3.${m}`]), ['python']];
}

export function procurarPythonDoSistema(): PythonDoSistema | null {
  let recusada: string | null = null;
  for (const [executavel, ...argumentos] of listarCandidatosDePython()) {
    const versao = lerVersaoDoPython(executavel, argumentos);
    if (!versao) continue;
    if (pythonNoIntervalo(versao)) {
      relatar('OK', `Python ${versao} do sistema (${[executavel, ...argumentos].join(' ')})`);
      return { executavel, argumentos, versao };
    }
    recusada ??= versao;
  }
  relatar(
    'FALTA',
    recusada
      ? `Python ${recusada} não serve: use do ${INTERVALO_PYTHON}. Instale com: ${COMANDO_INSTALAR_PYTHON_ACEITO}`
      : `Python ${INTERVALO_PYTHON}. Instale com: ${COMANDO_INSTALAR_PYTHON}`,
  );
  return null;
}
