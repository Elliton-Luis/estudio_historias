import type http from 'node:http';
import { localizarProjeto } from '../engine/ciclo/id_projeto.ts';
import { adicionarRecado, ErroRecadoNaoEncontrado, listarRecados, resolverRecado } from '../engine/ciclo/recados.ts';
import { lerJson, responderJson } from './pedido_e_resposta.ts';

const ROTA_DE_RECADOS = /^\/api\/projetos\/([^/]+)\/recados(?:\/(\d+)\/resolver)?$/;

function responderResolucao(res: http.ServerResponse, referencia: string, numero: number): void {
  try {
    responderJson(res, 200, { recado: resolverRecado(referencia, numero) });
  } catch (erro) {
    if (!(erro instanceof ErroRecadoNaoEncontrado)) throw erro;
    responderJson(res, 404, { erro: erro.message });
  }
}

// Devolve false quando o pedido não é de recados. Não reserva o projeto: funciona com tarefa em andamento.
export async function atenderRotaDeRecados(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  rota: string,
): Promise<boolean> {
  const partes = rota.match(ROTA_DE_RECADOS);
  if (!partes) return false;
  const [, idNaRota, numero] = partes;
  const metodoAceito = numero ? req.method === 'POST' : req.method === 'GET' || req.method === 'POST';
  if (!metodoAceito) return false;

  const referencia = localizarProjeto(decodeURIComponent(idNaRota));
  if (numero) {
    responderResolucao(res, referencia, Number(numero));
  } else if (req.method === 'GET') {
    responderJson(res, 200, { recados: listarRecados(referencia) });
  } else {
    const corpo = await lerJson<{ alvo?: unknown; texto?: unknown } | null>(req);
    responderJson(res, 201, { recado: adicionarRecado(referencia, corpo?.alvo, corpo?.texto) });
  }
  return true;
}
