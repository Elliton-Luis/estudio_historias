import path from 'node:path';

export const RAIZ = path.resolve(import.meta.dirname, '..');
export const DIR_ENGINE = path.join(RAIZ, 'engine');
export const DIR_PERFIS = path.join(RAIZ, 'perfis');
export const DIR_CABINE = path.join(RAIZ, 'cabine');
export const DIR_FONTES = path.join(RAIZ, 'assets', 'fontes');

export const RAIZ_DADOS = path.resolve(process.env.HS_RAIZ_DADOS || RAIZ);
export const DIR_ASSETS = path.join(RAIZ_DADOS, 'assets');
export const DIR_INPUT = path.join(RAIZ_DADOS, 'input');
export const DIR_PROJETOS = path.join(RAIZ_DADOS, 'projetos');
export const DIR_OUTPUT = path.join(RAIZ_DADOS, 'output');
export const ARQ_CONFIG_CABINE = path.join(RAIZ_DADOS, 'cabine_config.json');
export const ARQ_INDICE_ASSETS = path.join(DIR_ASSETS, 'indice.json');
