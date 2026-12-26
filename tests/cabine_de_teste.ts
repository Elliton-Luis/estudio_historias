// Apoio dos testes da T04: servidor no próprio processo, cliente node:http (deixa o fetch livre
// para o dublê da rede) e pedidos cujo corpo o teste libera quando quer.
import * as projeto from './projeto_de_teste.ts';
import { copiar } from './copia_do_repositorio.ts';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { DIR_PROJETOS } from '../engine/caminhos.ts';
import type { ManifestoProjeto } from '../engine/contratos.ts';

export { projeto };
const { criarServidorCabine } = await import('../cabine/servidor.ts');

export const chamadasDeRede: string[] = [];
let responderRede: (url: URL) => Response | Promise<Response> = () => Response.json({});

export function dublarRede(responder: (url: URL) => Response | Promise<Response>): void {
  responderRede = responder;
  chamadasDeRede.length = 0;
}

globalThis.fetch = (async (entrada: string | URL | Request) => {
  const url = new URL(entrada instanceof Request ? entrada.url : String(entrada));
  chamadasDeRede.push(url.href);
  return responderRede(url);
}) as typeof fetch;

export const imagemPng = (corpo: BodyInit = 'bytes da foto') =>
  new Response(corpo, { headers: { 'content-type': 'image/png' } });

export function criarSinal<T = void>() {
  let liberar!: (valor: T) => void;
  const promessa = new Promise<T>((ok) => (liberar = ok));
  return { promessa, liberar };
}

export type Resposta = { status: number; texto: string; json: any };
type Cabecalhos = Record<string, string>;

let servidor: http.Server;
export let porta = 0;

export async function ligarServidor(): Promise<void> {
  servidor = criarServidorCabine();
  await new Promise<void>((ok) => servidor.listen(0, '127.0.0.1', ok));
  porta = (servidor.address() as AddressInfo).port;
}

export function desligarServidor(): void {
  servidor.closeAllConnections();
  servidor.close();
}

function iniciarPedido(metodo: string, caminho: string, headers: Cabecalhos) {
  const pedido = http.request({ host: '127.0.0.1', port: porta, method: metodo, path: caminho, headers, agent: false });
  const resposta = new Promise<Resposta>((ok, falhar) => {
    pedido.on('error', falhar);
    pedido.on('response', (res) => {
      let texto = '';
      res.setEncoding('utf-8');
      res.on('data', (d) => (texto += d));
      res.on('end', () => {
        const eJson = String(res.headers['content-type']).startsWith('application/json') && texto;
        ok({ status: res.statusCode!, texto, json: eJson ? JSON.parse(texto) : null });
      });
    });
  });
  resposta.catch(() => {});
  return { pedido, resposta };
}

export function pedir(metodo: string, caminho: string, corpo?: unknown, headers: Cabecalhos = {}): Promise<Resposta> {
  const { pedido, resposta } = iniciarPedido(metodo, caminho, headers);
  pedido.end(corpo === undefined || typeof corpo === 'string' ? corpo : JSON.stringify(corpo));
  return resposta;
}

/** Envia cabeçalhos e o começo do corpo; resolve quando o servidor já começou a tratar o pedido. */
export async function abrirPedido(metodo: string, caminho: string, inicio: string, headers: Cabecalhos = {}) {
  const chegou = criarSinal<http.IncomingMessage>();
  servidor.once('request', (req) => chegou.liberar(req));
  const { pedido, resposta } = iniciarPedido(metodo, caminho, headers);
  pedido.write(inicio);
  const recebido = await chegou.promessa;
  return {
    resposta,
    terminar: (resto = '') => {
      pedido.end(resto);
      return resposta;
    },
    async interromper(): Promise<void> {
      const fechou = new Promise((ok) => recebido.socket.once('close', ok));
      pedido.destroy();
      await fechou;
      await new Promise((ok) => setImmediate(ok));
    },
  };
}

export const rota = (id: string, acao?: string) =>
  `/api/projetos/${encodeURIComponent(id)}${acao ? `/${acao}` : ''}`;
export const idCompleto = (m: ManifestoProjeto) => `${m.perfil}/${m.id}`;

export const corpoDeMidia = (url_download: string) =>
  JSON.stringify({ item: { url_download, provedor: 'wikimedia', titulo: 'Foto', licenca: 'CC0' } });

export async function esperarFimDaTarefa(id: string): Promise<any> {
  const limite = Date.now() + 60_000;
  while (Date.now() < limite) {
    const { json } = await pedir('GET', rota(id));
    if (!json.tarefaAtiva) return json;
    await esperar(20);
  }
  throw new Error(`a tarefa de ${id} não terminou`);
}

export function retratar(pasta: string): string[] {
  if (!existsSync(pasta)) return [];
  return (readdirSync(pasta, { recursive: true }) as string[]).sort().map((nome) => {
    const alvo = path.join(pasta, nome);
    return statSync(alvo).isDirectory() ? nome : `${nome}|${readFileSync(alvo).toString('base64')}`;
  });
}

/** Mesmo id em outro perfil (colagem_editorial vem antes na leitura das pastas). */
export function clonarNoOutroPerfil(m: ManifestoProjeto): ManifestoProjeto {
  const destino = path.join(DIR_PROJETOS, 'colagem_editorial', m.id);
  copiar(projeto.pastaDe(m), destino);
  const clone: ManifestoProjeto = {
    ...m,
    perfil: 'colagem_editorial',
    titulo: 'Clone de outro perfil',
    caminhos: { ...m.caminhos, pasta_projeto: `projetos/colagem_editorial/${m.id}` },
  };
  writeFileSync(path.join(destino, 'manifesto.json'), JSON.stringify(clone, null, 2), 'utf-8');
  return clone;
}
