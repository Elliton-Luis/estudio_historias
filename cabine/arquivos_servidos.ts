import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import type http from 'node:http';
import path from 'node:path';
import type { Readable } from 'node:stream';
import { DIR_ASSETS, DIR_FONTES, DIR_OUTPUT, DIR_PROJETOS, RAIZ, RAIZ_DADOS } from '../engine/caminhos.ts';
import { estaDentro } from '../engine/ciclo/manifesto_seguro.ts';
import { responderJson } from './pedido_e_resposta.ts';

const MIME_POR_EXT: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.mkv': 'video/x-matroska',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};
const CABECALHOS_DO_ARQUIVO = ['Content-Range', 'Accept-Ranges', 'Content-Length', 'Content-Type'];

export function encerrarComErroDeLeitura(res: http.ServerResponse): void {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  for (const nome of CABECALHOS_DO_ARQUIVO) res.removeHeader(nome);
  responderJson(res, 500, { erro: 'Não foi possível ler o arquivo.' });
}

// Sem writeHead: os cabeçalhos só saem com o primeiro pedaço, e um erro antes dele ainda vira 500.
function transmitir(res: http.ServerResponse, origem: Readable): void {
  origem.once('error', (erro) => {
    console.error('[Cabine] Erro ao ler arquivo servido:', erro.message);
    encerrarComErroDeLeitura(res);
  });
  res.once('close', () => origem.destroy());
  origem.pipe(res);
}

function lerIntervalo(cabecalho: string | undefined, tamanho: number): { start: number; end: number } | null {
  const partes = cabecalho?.match(/bytes=(\d*)-(\d*)/);
  if (!partes) return null;
  // "bytes=-5" pede os últimos 5 bytes, e não do começo até o byte 5.
  const sufixo = !partes[1] && partes[2] ? Number(partes[2]) : null;
  const start = sufixo === null ? Number(partes[1]) : Math.max(0, tamanho - sufixo);
  const end = sufixo === null && partes[2] ? Math.min(tamanho - 1, Number(partes[2])) : tamanho - 1;
  return start <= end && start < tamanho ? { start, end } : null;
}

function enviarConteudo(req: http.IncomingMessage, res: http.ServerResponse, arquivo: string): void {
  const { size } = statSync(arquivo);
  const intervalo = lerIntervalo(req.headers.range, size);
  res.statusCode = intervalo ? 206 : 200;
  if (intervalo) res.setHeader('Content-Range', `bytes ${intervalo.start}-${intervalo.end}/${size}`);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Length', intervalo ? intervalo.end - intervalo.start + 1 : size);
  res.setHeader('Content-Type', MIME_POR_EXT[path.extname(arquivo).toLowerCase()] ?? 'application/octet-stream');
  transmitir(res, intervalo ? createReadStream(arquivo, intervalo) : createReadStream(arquivo));
}

// Um link dentro da pasta de um projeto não pode levar para fora dela.
function saiDoProjetoPorLink(arquivo: string): boolean {
  // Em outro disco, path.relative devolve um caminho absoluto: estaDentro cobre esse caso.
  if (!estaDentro(DIR_PROJETOS, arquivo)) return false;
  const partes = path.relative(DIR_PROJETOS, arquivo).split(path.sep);
  if (partes.length < 3) return false;
  const projeto = realpathSync.native(path.join(DIR_PROJETOS, partes[0], partes[1]));
  return !estaDentro(projeto, realpathSync.native(arquivo));
}

// Para um arquivo já escolhido por quem chama: não confere pasta.
export function transmitirArquivo(req: http.IncomingMessage, res: http.ServerResponse, arquivo: string): void {
  try {
    enviarConteudo(req, res, arquivo);
  } catch (erro) {
    console.error('[Cabine] Erro ao ler arquivo servido:', erro instanceof Error ? erro.message : erro);
    encerrarComErroDeLeitura(res);
  }
}

// Serve arquivos estáticos restritos a projetos/, output/, assets/ e às fontes do repositório, com HTTP 206 Range.
export function servirArquivoSeguro(req: http.IncomingMessage, res: http.ServerResponse, relUrl: string): void {
  const decodificado = decodeURIComponent(relUrl).replace(/^\/+/, '');
  const base = decodificado.startsWith('assets/fontes/') ? RAIZ : RAIZ_DADOS;
  const abs = path.resolve(base, decodificado);
  const pastasPermitidas = [DIR_PROJETOS, DIR_OUTPUT, DIR_ASSETS, DIR_FONTES].map((d) => path.resolve(d) + path.sep);
  if (!pastasPermitidas.some((p) => abs.startsWith(p))) {
    responderJson(res, 403, { erro: 'Acesso fora das pastas de mídia permitidas.' });
    return;
  }
  try {
    if (!existsSync(abs) || !statSync(abs).isFile()) {
      responderJson(res, 404, { erro: 'Arquivo não encontrado.' });
    } else if (saiDoProjetoPorLink(abs)) {
      responderJson(res, 403, { erro: 'Acesso fora das pastas de mídia permitidas.' });
    } else {
      enviarConteudo(req, res, abs);
    }
  } catch (erro) {
    console.error('[Cabine] Erro ao ler arquivo servido:', erro instanceof Error ? erro.message : erro);
    encerrarComErroDeLeitura(res);
  }
}
