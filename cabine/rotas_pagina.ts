import { existsSync, readFileSync } from 'node:fs';
import type http from 'node:http';
import path from 'node:path';
import { DIR_CABINE } from '../engine/caminhos.ts';
import { encerrarComErroDeLeitura } from './arquivos_servidos.ts';
import { responderJson } from './pedido_e_resposta.ts';

const DIR_PAGINA = path.join(DIR_CABINE, 'pagina');
// Só um nome simples, sem barra nem "..", para nada sair da pasta da página.
const ARQUIVO_DA_PAGINA = /^\/pagina\/([a-z0-9_-]+\.(js|css))$/i;
const TIPOS: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
};

function enviarArquivo(res: http.ServerResponse, nome: string, tipo: string): void {
  const arquivo = path.join(DIR_PAGINA, nome);
  if (!existsSync(arquivo)) {
    responderJson(res, 404, { erro: 'Arquivo não encontrado.' });
    return;
  }
  try {
    const conteudo = readFileSync(arquivo);
    res.writeHead(200, { 'Content-Type': TIPOS[tipo], 'Cache-Control': 'no-store' });
    res.end(conteudo);
  } catch {
    encerrarComErroDeLeitura(res);
  }
}

// Devolve false quando o pedido não é da página.
export function atenderRotaDaPagina(req: http.IncomingMessage, res: http.ServerResponse, rota: string): boolean {
  if (req.method !== 'GET') return false;
  if (rota === '/') {
    enviarArquivo(res, 'index.html', 'html');
    return true;
  }
  const partes = rota.match(ARQUIVO_DA_PAGINA);
  if (!partes) return false;
  enviarArquivo(res, partes[1], partes[2].toLowerCase());
  return true;
}
