import path from 'node:path';

export const RAIZ = path.resolve(import.meta.dirname, '..');
export const DIR_ENGINE = path.join(RAIZ, 'engine');
export const DIR_PERFIS = path.join(RAIZ, 'perfis');
export const DIR_CABINE = path.join(RAIZ, 'cabine');
export const DIR_ASSETS = path.join(RAIZ, 'assets');
export const DIR_INPUT = path.join(RAIZ, 'input');
export const DIR_PROJETOS = path.join(RAIZ, 'projetos');
export const DIR_OUTPUT = path.join(RAIZ, 'output');
export const ARQ_CONFIG_CABINE = path.join(RAIZ, 'cabine_config.json');
export const ARQ_INDICE_ASSETS = path.join(DIR_ASSETS, 'indice.json');

export const PYTHON_VENV = path.join(RAIZ, '.venv/bin/python');
export const PYTHON_VENV_IA = path.join(RAIZ, '.venv_ia/bin/python');
