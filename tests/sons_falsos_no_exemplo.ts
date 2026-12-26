// Para `NODE_OPTIONS=--import`: o gerar-exemplo usa uma pasta de dados temporaria, em processos
// filhos. Cada filho recebe nela os sons falsos, e assim nao chama o Python para sintetiza-los.
import path from 'node:path';
// `copiar` evita o `cpSync`, que aborta o Node 22 no Windows em caminho com acento.
import { copiar } from './copia_do_repositorio.ts';

const { HS_RAIZ_DADOS: dados, CINOVA_SONS_FALSOS: sons } = process.env;
if (dados && sons) copiar(sons, path.join(dados, 'assets', 'sons'));
