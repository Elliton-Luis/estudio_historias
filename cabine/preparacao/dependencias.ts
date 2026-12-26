// Itens que ficam dentro do repositório: o preparo instala o que falta, exceto com --verificar.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { ambienteDoPython, localizarPython } from '../../engine/ambiente/python.ts';
import { escolherCodificador, escolherGl } from '../../engine/ambiente/video.ts';
import { RAIZ } from '../../engine/caminhos.ts';
import { relatar } from './relatorio.ts';
import { COMANDO_INSTALAR_PYTHON, lerVersaoDoPython, versaoAtende, type PythonDoSistema } from './sistema.ts';

const PEDIR_PREPARO = 'Rode "npm run preparar".';

function executar(executavel: string, args: string[]): boolean {
  return spawnSync(executavel, args, { cwd: RAIZ, env: ambienteDoPython(), stdio: 'inherit' }).status === 0;
}

export function prepararPacotesNode(somenteVerificar: boolean): boolean {
  // O npm grava este arquivo no fim: a pasta sozinha pode ser de uma instalação interrompida.
  const marcador = path.join(RAIZ, 'node_modules', '.package-lock.json');
  if (!existsSync(marcador) && !somenteVerificar) {
    const npm = process.env.npm_execpath;
    if (npm) executar(process.execPath, [npm, 'ci']);
  }
  const pronto = existsSync(marcador);
  relatar(pronto ? 'OK' : 'FALTA', pronto ? 'pacotes Node (node_modules)' : `pacotes Node ausentes. ${PEDIR_PREPARO}`);
  return pronto;
}

function criarVenv(python: PythonDoSistema): void {
  const pasta = path.join(RAIZ, '.venv');
  const jaExistia = existsSync(pasta);
  const criou = executar(python.executavel, [...python.argumentos, '-m', 'venv', pasta]);
  // Sem python3-venv sobra uma pasta sem pip, que pareceria pronta na próxima execução.
  if (!criou && !jaExistia) rmSync(pasta, { recursive: true, force: true });
}

export function prepararVenv(python: PythonDoSistema | null, somenteVerificar: boolean): string | null {
  if (!localizarPython('principal') && python && !somenteVerificar) criarVenv(python);
  const doVenv = localizarPython('principal');
  if (!doVenv) {
    const orientacao = somenteVerificar ? PEDIR_PREPARO : `Instale com: ${COMANDO_INSTALAR_PYTHON}`;
    relatar('FALTA', `ambiente .venv ausente. ${orientacao}`);
    return null;
  }
  const versao = lerVersaoDoPython(doVenv);
  if (!versao || !versaoAtende(versao)) {
    relatar('FALTA', `.venv quebrado ou com Python antigo. Apague a pasta .venv. ${PEDIR_PREPARO}`);
    return null;
  }
  relatar('OK', `.venv com Python ${versao}`);
  return doVenv;
}

function requisitosInstalados(python: string): boolean {
  const codigo = [
    'import sys',
    'from importlib.metadata import version',
    'linhas = [l.strip() for l in open(sys.argv[1], encoding="utf-8")]',
    'pares = [l.split("==") for l in linhas if "==" in l and not l.startswith("#")]',
    'sys.exit(any(version(nome) != esperada for nome, esperada in pares))',
  ].join('\n');
  const r = spawnSync(python, ['-c', codigo, path.join(RAIZ, 'requirements.txt')], { stdio: 'ignore', env: ambienteDoPython() });
  return r.status === 0;
}

export function prepararRequisitos(python: string, somenteVerificar: boolean): void {
  if (!requisitosInstalados(python) && !somenteVerificar) {
    executar(python, ['-m', 'pip', 'install', '-r', path.join(RAIZ, 'requirements.txt')]);
  }
  if (requisitosInstalados(python)) return relatar('OK', 'pacotes Python (requirements.txt)');
  relatar('FALTA', `pacotes Python de requirements.txt. ${PEDIR_PREPARO}`);
}

function chromeBaixado(): boolean {
  if (process.env.HS_CHROME) return existsSync(process.env.HS_CHROME);
  const pasta = path.join(RAIZ, 'node_modules', '.remotion', 'chrome-headless-shell');
  return existsSync(pasta) && readdirSync(pasta).length > 0;
}

export async function prepararChrome(somenteVerificar: boolean): Promise<void> {
  if (!somenteVerificar) {
    try {
      const { ensureBrowser } = await import('@remotion/renderer');
      await ensureBrowser({ browserExecutable: process.env.HS_CHROME || undefined });
    } catch (e) {
      return relatar('FALTA', `Chrome do Remotion: ${(e as Error).message}`);
    }
  }
  if (chromeBaixado()) return relatar('OK', 'Chrome do Remotion');
  relatar('FALTA', `Chrome do Remotion ausente. ${PEDIR_PREPARO}`);
}

export async function mostrarVideo(): Promise<void> {
  try {
    const gl = escolherGl();
    const codificador = await escolherCodificador();
    const grafico = gl === 'swangle' || gl === 'swiftshader' ? 'sem GPU' : 'com GPU';
    const situacao = codificador === 'libx264' ? 'AVISO' : 'OK';
    relatar(situacao, `render ${grafico} (gl=${gl}); codificador do vídeo final: ${codificador}`);
  } catch (e) {
    relatar('FALTA', (e as Error).message);
  }
}

export function conferirAlinhamentoFino(): void {
  const temVenvIa = localizarPython('ia')?.includes('.venv_ia');
  if (temVenvIa) return relatar('OK', 'alinhamento fino (.venv_ia)');
  relatar('AVISO', 'alinhamento fino (.venv_ia) ausente. É opcional: veja o README.');
}
