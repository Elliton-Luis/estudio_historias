import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { RAIZ_DADOS } from '../caminhos.ts';

const PREFIXO_LOCAL = 'local://';
const MAX_REDIRECIONAMENTOS = 5;
const STATUS_DE_REDIRECIONAMENTO = new Set([301, 302, 303, 307, 308]);
const MAX_BYTES_IMAGEM = 25 * 1024 * 1024;
const PRAZO_DOWNLOAD_MS = 20_000;
const ENDERECO_INVALIDO = 'Endereço de imagem inválido.';
const IMAGEM_GRANDE_DEMAIS = 'Imagem excede o limite de 25 MB.';

export function temEnderecoAceito(endereco: string): boolean {
  return /^(https|local):\/\//i.test(endereco);
}

export function ehImagemDoAcervo(endereco: string): boolean {
  return typeof endereco === 'string' && endereco.startsWith(PREFIXO_LOCAL);
}

export function localizarImagemDoAcervo(endereco: string): string {
  const relativo = endereco.slice(PREFIXO_LOCAL.length);
  if (relativo.includes('..') || !relativo.startsWith('assets/')) throw new Error(ENDERECO_INVALIDO);
  const absoluto = path.join(RAIZ_DADOS, relativo);
  if (!existsSync(absoluto) || !statSync(absoluto).isFile()) {
    throw new Error('Imagem do acervo não encontrada.');
  }
  return relativo;
}

function exigirHttps(endereco: string, base?: string): string {
  if (typeof endereco !== 'string' || (!base && !/^https:\/\//i.test(endereco))) {
    throw new Error(ENDERECO_INVALIDO);
  }
  const url = URL.parse(endereco, base);
  if (url?.protocol !== 'https:') throw new Error(ENDERECO_INVALIDO);
  return url.href;
}

async function buscarSeguindoRedirecionamentos(endereco: string, agente: string): Promise<Response> {
  const signal = AbortSignal.timeout(PRAZO_DOWNLOAD_MS);
  let atual = exigirHttps(endereco);
  for (let seguidos = 0; seguidos <= MAX_REDIRECIONAMENTOS; seguidos++) {
    const resp = await fetch(atual, { headers: { 'User-Agent': agente }, redirect: 'manual', signal });
    if (!STATUS_DE_REDIRECIONAMENTO.has(resp.status)) return resp;
    await resp.body?.cancel();
    const destino = resp.headers.get('location');
    if (!destino) break;
    atual = exigirHttps(destino, atual);
  }
  throw new Error(ENDERECO_INVALIDO);
}

// Lê em pedaços para parar o download assim que passar do limite.
async function lerAteOLimite(resp: Response): Promise<Buffer> {
  if (Number(resp.headers.get('content-length')) > MAX_BYTES_IMAGEM) {
    await resp.body?.cancel();
    throw new Error(IMAGEM_GRANDE_DEMAIS);
  }
  const pedacos: Uint8Array[] = [];
  let total = 0;
  for await (const pedaco of resp.body ?? []) {
    total += pedaco.byteLength;
    if (total > MAX_BYTES_IMAGEM) throw new Error(IMAGEM_GRANDE_DEMAIS);
    pedacos.push(pedaco);
  }
  return Buffer.concat(pedacos);
}

export async function baixarImagem(endereco: string, agente: string): Promise<{ bytes: Buffer; tipo: string }> {
  const resp = await buscarSeguindoRedirecionamentos(endereco, agente);
  if (!resp.ok) throw new Error(`Falha ao baixar imagem (${resp.status}): ${endereco}`);
  const tipo = resp.headers.get('content-type') ?? '';
  if (!tipo.startsWith('image/')) throw new Error(`Conteúdo retornado não é imagem (${tipo}).`);
  return { bytes: await lerAteOLimite(resp), tipo };
}
