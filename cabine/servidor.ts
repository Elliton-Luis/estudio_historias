import { createReadStream, existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIR_ASSETS, DIR_FONTES, DIR_INPUT, DIR_OUTPUT, DIR_PROJETOS, RAIZ, RAIZ_DADOS } from '../engine/caminhos.ts';
import { executarLimpezaFabrica } from '../engine/ciclo/limpeza_fabrica.ts';
import {
  anexarAudioAoProjeto,
  aprovarProjeto,
  atualizarRoteiroProjeto,
  avancarOuRetomarProjeto,
  carregarManifestoPorId,
  criarProjeto,
  inspecionarInput,
  listarProjetos,
  salvarManifesto,
  type OpcoesCriarProjeto,
} from '../engine/ciclo/orquestrador.ts';
import type { EscopoLimpeza, ModoVozProjeto, ResultadoBuscaImagem } from '../engine/contratos.ts';
import { carregarIndiceAcervo, listarMusicasDisponiveis } from '../engine/midia/acervo.ts';
import {
  buscarImagens,
  listarAdaptadoresImagem,
  materializarImagemNoProjeto,
} from '../engine/midia/imagens.ts';
import { listarPerfis } from '../engine/perfis_loader.ts';
import { listarAdaptadoresTexto } from '../engine/roteiro/provedores_texto.ts';
import { carregarConfigCabine, salvarConfigCabine } from './config.ts';
import { renderizarHtmlCabine } from './pagina.ts';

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

type TarefaAtiva = { tipo: string; iniciada_em: string };
const tarefasAtivas = new Map<string, TarefaAtiva>();

function responderJson(res: http.ServerResponse, status: number, payload: unknown): void {
  const corpo = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(corpo);
}

async function lerCorpoBuffer(req: http.IncomingMessage, maxBytes = 120 * 1024 * 1024): Promise<Buffer> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += b.byteLength;
    if (total > maxBytes) throw new Error('Payload excede o limite permitido (120 MB).');
    pedacos.push(b);
  }
  return Buffer.concat(pedacos);
}

async function lerJson<T>(req: http.IncomingMessage): Promise<T> {
  const buf = await lerCorpoBuffer(req, 10 * 1024 * 1024);
  if (!buf.byteLength) return {} as T;
  return JSON.parse(buf.toString('utf-8')) as T;
}

// Serve arquivos estaticos restritos a projetos/, output/, assets/ e as fontes do repositorio, com suporte a HTTP 206 Range
function servirArquivoSeguro(req: http.IncomingMessage, res: http.ServerResponse, relUrl: string): void {
  const decodificado = decodeURIComponent(relUrl).replace(/^\/+/, '');
  const base = decodificado.startsWith('assets/fontes/') ? RAIZ : RAIZ_DADOS;
  const abs = path.resolve(base, decodificado);
  const pastasPermitidas = [DIR_PROJETOS, DIR_OUTPUT, DIR_ASSETS, DIR_FONTES].map((d) => path.resolve(d) + path.sep);
  if (!pastasPermitidas.some((p) => abs.startsWith(p))) {
    responderJson(res, 403, { erro: 'Acesso fora das pastas de mídia permitidas.' });
    return;
  }
  if (!existsSync(abs) || !statSync(abs).isFile()) {
    responderJson(res, 404, { erro: 'Arquivo não encontrado.' });
    return;
  }

  const st = statSync(abs);
  const ext = path.extname(abs).toLowerCase();
  const mime = MIME_POR_EXT[ext] ?? 'application/octet-stream';
  const range = req.headers.range;

  if (range) {
    const m = range.match(/bytes=(\d*)-(\d*)/);
    if (m) {
      const ini = m[1] ? Number(m[1]) : 0;
      const fim = m[2] ? Math.min(st.size - 1, Number(m[2])) : st.size - 1;
      if (ini <= fim && ini < st.size) {
        res.writeHead(206, {
          'Content-Range': `bytes ${ini}-${fim}/${st.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': fim - ini + 1,
          'Content-Type': mime,
        });
        createReadStream(abs, { start: ini, end: fim }).pipe(res);
        return;
      }
    }
  }

  res.writeHead(200, {
    'Accept-Ranges': 'bytes',
    'Content-Length': st.size,
    'Content-Type': mime,
  });
  createReadStream(abs).pipe(res);
}

function dispararEmBackground(idProjeto: string, tipo: string, fn: () => Promise<unknown>): void {
  if (tarefasAtivas.has(idProjeto)) {
    throw new Error(`O projeto "${idProjeto}" já possui uma tarefa em andamento (${tarefasAtivas.get(idProjeto)?.tipo}).`);
  }
  tarefasAtivas.set(idProjeto, { tipo, iniciada_em: new Date().toISOString() });
  fn()
    .catch((err) => {
      console.error(`[Cabine] Erro na tarefa "${tipo}" do projeto ${idProjeto}:`, err);
    })
    .finally(() => {
      tarefasAtivas.delete(idProjeto);
    });
}

export function criarServidorCabine(): http.Server {
  return http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url ?? '/', 'http://localhost');
      const rota = urlObj.pathname;
      const metodo = req.method ?? 'GET';

      if (metodo === 'GET' && rota === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(renderizarHtmlCabine());
        return;
      }

      if (metodo === 'GET' && rota.startsWith('/f/')) {
        servirArquivoSeguro(req, res, rota.slice(3));
        return;
      }

      if (metodo === 'GET' && rota === '/api/pulso') {
        const inp = inspecionarInput();
        const projs = listarProjetos();
        const assinatura = JSON.stringify({
          i: [inp.roteiros, inp.audios, inp.imagens, inp.outros],
          p: projs.map((p) => [p.id, p.status, p.atualizado_em]),
          t: [...tarefasAtivas.keys()],
        });
        responderJson(res, 200, { assinatura });
        return;
      }

      if (metodo === 'GET' && rota === '/api/estado') {
        responderJson(res, 200, {
          perfis: listarPerfis(),
          input: inspecionarInput(),
          projetos: listarProjetos(),
          config: carregarConfigCabine(),
          acervo: carregarIndiceAcervo(),
          musicas: listarMusicasDisponiveis(),
          adaptadores: {
            texto: listarAdaptadoresTexto(),
            imagem: listarAdaptadoresImagem(),
          },
          tarefas: Object.fromEntries(tarefasAtivas.entries()),
        });
        return;
      }

      if (metodo === 'POST' && rota === '/api/config') {
        const body = await lerJson<Record<string, unknown>>(req);
        responderJson(res, 200, salvarConfigCabine(body));
        return;
      }

      if (metodo === 'POST' && rota === '/api/input/upload') {
        const rawNome = String(req.headers['x-nome-arquivo'] ?? 'arquivo.bin');
        const nomeSeguro = path.basename(decodeURIComponent(rawNome)).replace(/[^a-zA-Z0-9._-]/g, '_');
        const buf = await lerCorpoBuffer(req);
        mkdirSync(DIR_INPUT, { recursive: true });
        writeFileSync(path.join(DIR_INPUT, nomeSeguro), buf);
        responderJson(res, 200, { ok: true, arquivo: nomeSeguro, input: inspecionarInput() });
        return;
      }

      if (metodo === 'POST' && rota === '/api/projetos') {
        const body = await lerJson<OpcoesCriarProjeto>(req);
        const { autoAvancarPrevia, ...resto } = body;
        const manifesto = await criarProjeto({ ...resto, autoAvancarPrevia: false });
        if (autoAvancarPrevia && manifesto.status === 'em_producao') {
          dispararEmBackground(manifesto.id, 'previa', () =>
            avancarOuRetomarProjeto(manifesto.id, { ateEtapa: 'previa' }),
          );
        }
        responderJson(res, 201, { manifesto });
        return;
      }

      const mProj = rota.match(/^\/api\/projetos\/([^/]+)(?:\/([a-z-]+))?$/);
      if (mProj) {
        const idProj = decodeURIComponent(mProj[1]);
        const acao = mProj[2];

        if (metodo === 'GET' && !acao) {
          const manifesto = carregarManifestoPorId(idProj);
          const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
          const arqRot = path.join(pastaAbs, manifesto.caminhos.roteiro);
          const arqLoc = manifesto.caminhos.locucao_elevenlabs
            ? path.join(pastaAbs, manifesto.caminhos.locucao_elevenlabs)
            : '';
          const arqPrompt = path.join(pastaAbs, 'prompt_roteiro.txt');

          responderJson(res, 200, {
            manifesto,
            roteiroTexto: existsSync(arqRot) ? readFileSync(arqRot, 'utf-8') : '',
            locucaoElevenLabs: arqLoc && existsSync(arqLoc) ? readFileSync(arqLoc, 'utf-8') : '',
            promptRoteiro: existsSync(arqPrompt) ? readFileSync(arqPrompt, 'utf-8') : '',
            tarefaAtiva: tarefasAtivas.get(manifesto.id) ?? null,
          });
          return;
        }

        if (metodo === 'PUT' && acao === 'roteiro') {
          const body = await lerJson<{ roteiroTexto: string; modoVoz?: ModoVozProjeto }>(req);
          const manifesto = atualizarRoteiroProjeto(idProj, body.roteiroTexto, body.modoVoz);
          responderJson(res, 200, { manifesto });
          return;
        }

        if (metodo === 'POST' && acao === 'audio') {
          const headerNome = req.headers['x-nome-arquivo'];
          if (headerNome) {
            const nome = decodeURIComponent(String(headerNome));
            const buf = await lerCorpoBuffer(req);
            const manifesto = anexarAudioAoProjeto(idProj, undefined, nome, buf);
            responderJson(res, 200, { manifesto });
            return;
          }
          const manifesto = anexarAudioAoProjeto(idProj);
          responderJson(res, 200, { manifesto });
          return;
        }

        if (metodo === 'POST' && acao === 'executar') {
          const body = await lerJson<{ ateEtapa?: 'previa' | 'final'; somenteCenaId?: string }>(req);
          const ateEtapa = body.ateEtapa ?? 'previa';
          const manifesto = carregarManifestoPorId(idProj);
          dispararEmBackground(manifesto.id, ateEtapa, () =>
            avancarOuRetomarProjeto(manifesto.id, {
              ateEtapa,
              somenteCenaId: body.somenteCenaId,
            }),
          );
          responderJson(res, 202, { ok: true, id: manifesto.id, tarefa: ateEtapa });
          return;
        }

        if (metodo === 'POST' && acao === 'midia') {
          const body = await lerJson<{ item: ResultadoBuscaImagem }>(req);
          const manifesto = carregarManifestoPorId(idProj);
          const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
          const caminho = await materializarImagemNoProjeto(body.item, pastaAbs, body.item.provedor);
          if (!caminho.startsWith('assets/') && !manifesto.assets.some((a) => a.caminho_no_projeto === caminho)) {
            manifesto.assets.push({
              id: `img_${Date.now()}`,
              tipo: 'imagem',
              caminho_no_projeto: caminho,
              origem: `${body.item.provedor}:${body.item.titulo}`,
              licenca: body.item.licenca,
              reutilizavel: true,
            });
            salvarManifesto(manifesto);
          }
          responderJson(res, 200, { ok: true, caminho, manifesto });
          return;
        }

        if (metodo === 'POST' && acao === 'aprovar') {
          const body = await lerJson<{ idsAssetsReutilizaveis?: string[]; forcarAprovacao?: boolean }>(req);
          const manifesto = carregarManifestoPorId(idProj);
          dispararEmBackground(manifesto.id, 'aprovacao_100', () =>
            aprovarProjeto(manifesto.id, {
              idsAssetsReutilizaveis: body.idsAssetsReutilizaveis,
              forcarAprovacao: body.forcarAprovacao,
            }),
          );
          responderJson(res, 202, { ok: true, id: manifesto.id });
          return;
        }
      }

      if (metodo === 'GET' && rota === '/api/midia/buscar') {
        const q = urlObj.searchParams.get('q')?.trim() ?? '';
        const provedor = urlObj.searchParams.get('provedor') || undefined;
        if (!q) {
          responderJson(res, 400, { erro: 'Informe o parâmetro q para busca.' });
          return;
        }
        const resultados = await buscarImagens(q, 8, provedor);
        responderJson(res, 200, { resultados });
        return;
      }

      if (metodo === 'POST' && rota === '/api/limpeza') {
        if (tarefasAtivas.size > 0) {
          responderJson(res, 409, { erro: 'Aguarde as tarefas de renderização em andamento terminarem antes de limpar.' });
          return;
        }
        const body = await lerJson<{
          escopos: EscopoLimpeza[];
          simular?: boolean;
          confirmacao?: string;
        }>(req);
        const resultado = executarLimpezaFabrica(body);
        responderJson(res, 200, resultado);
        return;
      }

      responderJson(res, 404, { erro: `Rota não encontrada: ${metodo} ${rota}` });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      responderJson(res, 400, { erro: msg });
    }
  });
}

function iniciadoPelaLinhaDeComando(): boolean {
  const arquivo = process.argv[1];
  return Boolean(arquivo) && existsSync(arquivo) && realpathSync(arquivo) === fileURLToPath(import.meta.url);
}

function subirCabine(porta: number): void {
  const srv = criarServidorCabine();
  srv.on('error', (erro: NodeJS.ErrnoException) => {
    if (erro.code !== 'EADDRINUSE') throw erro;
    console.error(`A porta ${porta} já está em uso. Feche o outro programa ou defina PORT.`);
    process.exit(1);
  });
  srv.listen(porta, '127.0.0.1', () => {
    console.log(`Cabine 2D rodando em http://localhost:${porta}`);
  });
}

if (iniciadoPelaLinhaDeComando()) subirCabine(Number(process.env.PORT ?? 3000));
