import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RAIZ_DADOS } from '../engine/caminhos.ts';
import { executarLimpezaFabrica } from '../engine/ciclo/limpeza_fabrica.ts';
import {
  anexarAudioAoProjeto,
  aprovarProjeto,
  atualizarRoteiroProjeto,
  avancarOuRetomarProjeto,
  carregarManifestoPorId,
  criarProjeto,
  inspecionarInput,
  separarProjetos,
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
import { localizarProjeto } from '../engine/ciclo/id_projeto.ts';
import { ErroFinalDesatualizado, verificarFinalAtualizado } from '../engine/ciclo/assinatura_final.ts';
import { listarAdaptadoresTexto } from '../engine/roteiro/provedores_texto.ts';
import { exigirNomeDeArquivo, gravarEmInput } from '../engine/ciclo/envio_para_input.ts';
import { assinarArquivosDoProjeto } from './arquivos_do_pulso.ts';
import { servirArquivoSeguro } from './arquivos_servidos.ts';
import { carregarConfigCabine, salvarConfigCabine } from './config.ts';
import { lerCorpoBuffer, lerJson, responderJson } from './pedido_e_resposta.ts';
import { portaEstaOcupada } from './porta.ts';
import { verificarOrigemLocal } from './protecao.ts';
import { atenderRotaDeModelos, listarPerfisComExemplo } from './rotas_modelos.ts';
import { atenderRotaDaPagina } from './rotas_pagina.ts';
import { atenderRotaDeRecados } from './rotas_recados.ts';
import {
  comCriacaoDeProjeto,
  comProjetoReservado,
  ErroProjetoOcupado,
  esquecerErros,
  haOperacaoEmAndamento,
  lerTarefaAtiva,
  lerUltimoErro,
  listarTarefas,
  resumirTarefasParaPulso,
  type IniciarTarefa,
} from './tarefas.ts';

// Ausente, pasta ou link vira texto vazio: a tela continua a abrir e um link não expõe arquivo de fora.
function lerTextoDoProjeto(arquivo: string): string {
  return lstatSync(arquivo, { throwIfNoEntry: false })?.isFile() ? readFileSync(arquivo, 'utf-8') : '';
}

export function criarServidorCabine(): http.Server {
  return http.createServer(async (req, res) => {
    // Antes de tudo, para valer também em erro e recusa: nenhum site põe a Cabine numa moldura.
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
    try {
      const recusa = verificarOrigemLocal(req);
      if (recusa) {
        responderJson(res, 403, { erro: recusa });
        return;
      }

      const urlObj = new URL(req.url ?? '/', 'http://localhost');
      const rota = urlObj.pathname;
      const metodo = req.method ?? 'GET';

      if (atenderRotaDaPagina(req, res, rota)) return;
      if (atenderRotaDeModelos(req, res, rota)) return;
      if (await atenderRotaDeRecados(req, res, rota)) return;

      if (metodo === 'GET' && rota.startsWith('/f/')) {
        servirArquivoSeguro(req, res, rota.slice(3));
        return;
      }

      if (metodo === 'GET' && rota === '/api/pulso') {
        const inp = inspecionarInput();
        const { projetos: projs, invalidos } = separarProjetos();
        const assinatura = JSON.stringify({
          i: [inp.roteiros, inp.audios, inp.imagens, inp.outros],
          x: invalidos,
          p: projs.map((p) => [p.id, p.status, p.atualizado_em, ...assinarArquivosDoProjeto(p)]),
          t: resumirTarefasParaPulso(),
        });
        responderJson(res, 200, { assinatura });
        return;
      }

      if (metodo === 'GET' && rota === '/api/estado') {
        const { projetos, invalidos } = separarProjetos();
        responderJson(res, 200, {
          perfis: listarPerfisComExemplo(),
          input: inspecionarInput(),
          projetos,
          projetos_invalidos: invalidos,
          config: carregarConfigCabine(),
          acervo: carregarIndiceAcervo(),
          musicas: listarMusicasDisponiveis(),
          adaptadores: {
            texto: listarAdaptadoresTexto(),
            imagem: listarAdaptadoresImagem(),
          },
          tarefas: listarTarefas(),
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
        const nomeSeguro = exigirNomeDeArquivo(decodeURIComponent(rawNome)).replace(/[^a-zA-Z0-9._-]/g, '_');
        const buf = await lerCorpoBuffer(req);
        const arquivo = gravarEmInput(nomeSeguro, buf);
        responderJson(res, 200, { ok: true, arquivo, input: inspecionarInput() });
        return;
      }

      if (metodo === 'POST' && rota === '/api/projetos') {
        await comCriacaoDeProjeto(async (reservar) => {
          const { autoAvancarPrevia, ...resto } = await lerJson<OpcoesCriarProjeto>(req);
          let referencia = '';
          let iniciarTarefa: IniciarTarefa | undefined;
          const manifesto = await criarProjeto({
            ...resto,
            autoAvancarPrevia: false,
            aoDefinirProjeto: (definida) => {
              referencia = definida;
              iniciarTarefa = reservar(definida);
            },
          });
          if (autoAvancarPrevia && manifesto.status === 'em_producao') {
            iniciarTarefa?.('previa', () => avancarOuRetomarProjeto(referencia, { ateEtapa: 'previa' }));
          }
          responderJson(res, 201, { manifesto });
        });
        return;
      }

      const mProj = rota.match(/^\/api\/projetos\/([^/]+)(?:\/([a-z-]+))?$/);
      if (mProj) {
        const idProj = decodeURIComponent(mProj[1]);
        const acao = mProj[2];

        if (metodo === 'GET' && !acao) {
          const referencia = localizarProjeto(idProj);
          const manifesto = carregarManifestoPorId(referencia);
          const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
          const arqRot = path.join(pastaAbs, manifesto.caminhos.roteiro);
          const arqLoc = manifesto.caminhos.locucao_elevenlabs
            ? path.join(pastaAbs, manifesto.caminhos.locucao_elevenlabs)
            : '';
          const arqPrompt = path.join(pastaAbs, 'prompt_roteiro.txt');

          responderJson(res, 200, {
            manifesto,
            roteiroTexto: lerTextoDoProjeto(arqRot),
            locucaoElevenLabs: lerTextoDoProjeto(arqLoc),
            promptRoteiro: lerTextoDoProjeto(arqPrompt),
            tarefaAtiva: lerTarefaAtiva(referencia),
            erroUltimaTarefa: lerUltimoErro(referencia),
          });
          return;
        }

        if (metodo === 'PUT' && acao === 'roteiro') {
          const referencia = localizarProjeto(idProj);
          await comProjetoReservado(referencia, async () => {
            const body = await lerJson<{ roteiroTexto: string; modoVoz?: ModoVozProjeto }>(req);
            const manifesto = atualizarRoteiroProjeto(referencia, body.roteiroTexto, body.modoVoz);
            responderJson(res, 200, { manifesto });
          });
          return;
        }

        if (metodo === 'POST' && acao === 'audio') {
          const referencia = localizarProjeto(idProj);
          await comProjetoReservado(referencia, async () => {
            const headerNome = req.headers['x-nome-arquivo'];
            const nome =
              headerNome === undefined ? undefined : exigirNomeDeArquivo(decodeURIComponent(String(headerNome)));
            const buf = nome ? await lerCorpoBuffer(req) : undefined;
            const manifesto = anexarAudioAoProjeto(referencia, undefined, nome, buf);
            responderJson(res, 200, { manifesto });
          });
          return;
        }

        if (metodo === 'POST' && acao === 'executar') {
          const referencia = localizarProjeto(idProj);
          await comProjetoReservado(referencia, async (iniciarTarefa) => {
            const body = await lerJson<{ ateEtapa?: 'previa' | 'final'; somenteCenaId?: string }>(req);
            const ateEtapa = body.ateEtapa ?? 'previa';
            if (ateEtapa !== 'previa' && ateEtapa !== 'final') throw new Error('Etapa inválida.');
            const manifesto = carregarManifestoPorId(referencia);
            iniciarTarefa(ateEtapa, () =>
              avancarOuRetomarProjeto(referencia, { ateEtapa, somenteCenaId: body.somenteCenaId }),
            );
            responderJson(res, 202, { ok: true, id: manifesto.id, tarefa: ateEtapa });
          });
          return;
        }

        if (metodo === 'POST' && acao === 'midia') {
          const referencia = localizarProjeto(idProj);
          await comProjetoReservado(referencia, async () => {
            const body = await lerJson<{ item: ResultadoBuscaImagem }>(req);
            const manifesto = carregarManifestoPorId(referencia);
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
          });
          return;
        }

        if (metodo === 'POST' && acao === 'aprovar') {
          const referencia = localizarProjeto(idProj);
          await comProjetoReservado(referencia, async (iniciarTarefa) => {
            const body = await lerJson<{ idsAssetsReutilizaveis?: string[]; forcarAprovacao?: boolean }>(req);
            const manifesto = carregarManifestoPorId(referencia);
            verificarFinalAtualizado(manifesto);
            iniciarTarefa('aprovacao_100', () =>
              aprovarProjeto(referencia, {
                idsAssetsReutilizaveis: body.idsAssetsReutilizaveis,
                forcarAprovacao: body.forcarAprovacao,
              }),
            );
            responderJson(res, 202, { ok: true, id: manifesto.id });
          });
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
        const body = await lerJson<{
          escopos: EscopoLimpeza[];
          simular?: boolean;
          confirmacao?: string;
        }>(req);
        // A reserva é conferida depois do corpo, para nenhum pedido começar entre a checagem e a limpeza.
        if (haOperacaoEmAndamento()) {
          responderJson(res, 409, { erro: 'Aguarde as tarefas de renderização em andamento terminarem antes de limpar.' });
          return;
        }
        const resultado = executarLimpezaFabrica(body);
        if (!body.simular && body.escopos.includes('projetos_e_outputs')) esquecerErros();
        responderJson(res, 200, resultado);
        return;
      }

      responderJson(res, 404, { erro: `Rota não encontrada: ${metodo} ${rota}` });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const conflito = e instanceof ErroProjetoOcupado || e instanceof ErroFinalDesatualizado;
      responderJson(res, conflito ? 409 : 400, { erro: msg });
    }
  });
}

function iniciadoPelaLinhaDeComando(): boolean {
  const arquivo = process.argv[1];
  return Boolean(arquivo) && existsSync(arquivo) && realpathSync(arquivo) === fileURLToPath(import.meta.url);
}

function encerrarPorPortaOcupada(porta: number): never {
  console.error(`A porta ${porta} já está em uso. Feche o outro programa ou defina PORT.`);
  process.exit(1);
}

async function subirCabine(porta: number): Promise<void> {
  if (await portaEstaOcupada(porta)) encerrarPorPortaOcupada(porta);
  const srv = criarServidorCabine();
  srv.on('error', (erro: NodeJS.ErrnoException) => {
    if (erro.code !== 'EADDRINUSE') throw erro;
    encerrarPorPortaOcupada(porta);
  });
  srv.listen(porta, '127.0.0.1', () => {
    console.log(`Cabine 2D rodando em http://localhost:${porta}`);
  });
}

if (iniciadoPelaLinhaDeComando()) await subirCabine(Number(process.env.PORT ?? 3000));
