import { statSync } from 'node:fs';
import path from 'node:path';
import { RAIZ } from '../caminhos.ts';

export type UsoPython = 'principal' | 'ia';
export type OpcoesPython = { raiz?: string; plataforma?: NodeJS.Platform };

const PASTAS_POR_USO: Record<UsoPython, string[]> = {
  principal: ['.venv'],
  ia: ['.venv_ia', '.venv'],
};

export function localizarPython(uso: UsoPython, opcoes: OpcoesPython = {}): string | null {
  const raiz = opcoes.raiz ?? RAIZ;
  const plataforma = opcoes.plataforma ?? process.platform;
  const executavel = plataforma === 'win32' ? ['Scripts', 'python.exe'] : ['bin', 'python'];
  for (const pasta of PASTAS_POR_USO[uso]) {
    const candidato = path.join(raiz, pasta, ...executavel);
    if (statSync(candidato, { throwIfNoEntry: false })?.isFile()) return candidato;
  }
  return null;
}

export function exigirPython(uso: UsoPython, opcoes: OpcoesPython = {}): string {
  const python = localizarPython(uso, opcoes);
  if (!python) throw new Error('Python do projeto não encontrado. Rode "npm run preparar".');
  return python;
}

// Sem PYTHONUTF8 o Python no Windows lê e escreve texto com a página de código do sistema.
export function ambienteDoPython(): NodeJS.ProcessEnv {
  return { ...process.env, PYTHONUTF8: '1' };
}
