// Comando `npm run preparar`. Roda antes do `npm ci`: não importe pacotes de node_modules de forma estática.
import {
  conferirAlinhamentoFino,
  mostrarVideo,
  prepararChrome,
  prepararPacotesNode,
  prepararRequisitos,
  prepararVenv,
} from './preparacao/dependencias.ts';
import { houveFalta } from './preparacao/relatorio.ts';
import { conferirFfmpeg, conferirNode, procurarPythonDoSistema } from './preparacao/sistema.ts';

const somenteVerificar = process.argv.includes('--verificar');

conferirNode();
const temPacotes = prepararPacotesNode(somenteVerificar);
const temFfmpeg = conferirFfmpeg();
const pythonDoSistema = procurarPythonDoSistema();
const pythonDoProjeto = prepararVenv(pythonDoSistema, somenteVerificar);
if (pythonDoProjeto) prepararRequisitos(pythonDoProjeto, somenteVerificar);
if (temPacotes) await prepararChrome(somenteVerificar);
if (temFfmpeg) await mostrarVideo();
conferirAlinhamentoFino();

process.exitCode = houveFalta() ? 1 : 0;
