// Para `NODE_OPTIONS=--import`: o gerar-exemplo usa uma pasta de dados temporaria, em processos
// filhos. Cada filho recebe nela os sons falsos, e assim nao chama o Python para sintetiza-los.
import { cpSync } from 'node:fs';
import path from 'node:path';

const { HS_RAIZ_DADOS: dados, CINOVA_SONS_FALSOS: sons } = process.env;
if (dados && sons) cpSync(sons, path.join(dados, 'assets', 'sons'), { recursive: true });
