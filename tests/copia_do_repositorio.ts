import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const RAIZ_REPOSITORIO = path.resolve(import.meta.dirname, '..');
const IGNORADOS = ['__pycache__', 'perfil_teste_plugavel'];

/** Copia o código (sem dados, .env ou .venv) para uma pasta com espaço e acento. */
export function copiarRepositorio(opcoes: { comDependencias: boolean }): { raiz: string; apagar: () => void } {
  const base = mkdtempSync(path.join(tmpdir(), 'cinova_copia_'));
  const raiz = path.join(base, 'pasta com espaço ção');
  mkdirSync(path.join(raiz, 'tests'), { recursive: true });
  for (const item of ['engine', 'cabine', 'perfis', 'package.json', 'package-lock.json', 'requirements.txt', 'requirements_ia.txt']) {
    cpSync(path.join(RAIZ_REPOSITORIO, item), path.join(raiz, item), {
      recursive: true,
      filter: (origem) => !IGNORADOS.includes(path.basename(origem)),
    });
  }
  const atalho = path.join(raiz, 'node_modules');
  const dependencias = path.join(RAIZ_REPOSITORIO, 'node_modules');
  if (opcoes.comDependencias && existsSync(dependencias)) symlinkSync(dependencias, atalho, 'junction');
  return {
    raiz,
    apagar: () => {
      // Remove o atalho antes, para nunca apagar o node_modules real.
      if (opcoes.comDependencias && existsSync(atalho)) unlinkSync(atalho);
      rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    },
  };
}

/** Ambiente de um processo filho; `caminhoDeBusca` troca o PATH em qualquer sistema. */
export function ambienteDoFilho(extras: Record<string, string> = {}, caminhoDeBusca?: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, ...extras };
  delete env.NODE_TEST_CONTEXT;
  if (caminhoDeBusca !== undefined) {
    for (const chave of Object.keys(env)) if (chave.toUpperCase() === 'PATH') delete env[chave];
    env.PATH = caminhoDeBusca;
  }
  return env;
}
