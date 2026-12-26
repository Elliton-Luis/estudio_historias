import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { test } from 'node:test';
import { criarServidorCabine } from '../cabine/servidor.ts';
import { DIR_ASSETS, DIR_INPUT, DIR_OUTPUT, DIR_PROJETOS, RAIZ } from '../engine/caminhos.ts';
import { executarLimpezaFabrica, TOKEN_CONFIRMACAO_LIMPEZA } from '../engine/ciclo/limpeza_fabrica.ts';
import {
  anexarAudioAoProjeto,
  atualizarRoteiroProjeto,
  carregarManifestoPorId,
  criarProjeto,
  inspecionarInput,
} from '../engine/ciclo/orquestrador.ts';
import { buscarNoAcervoLocal, carregarIndiceAcervo, promoverAssetParaAcervo, salvarIndiceAcervo } from '../engine/midia/acervo.ts';

test('ingestao limpa input/, pausa em aguardando_audio quando falta ElevenLabs e retoma ao anexar audio', async (t) => {
  // Garante que input/ comece limpo
  assert.deepEqual(inspecionarInput(), { roteiros: [], audios: [], imagens: [], outros: [] });

  const arqRotInput = path.join(DIR_INPUT, 'roteiro_teste_ciclo.txt');
  const arqFotoInput = path.join(DIR_INPUT, 'grafico_b3.png');
  writeFileSync(
    arqRotInput,
    `titulo: Ciclo Agnóstico ElevenLabs
perfil: documentario_escuro
formato: 16:9
== ab doc_abertura | dissolve 4s | titulo="Ciclo Agnóstico"
narrador: Texto que irá para o ElevenLabs antes da gravação.
`,
    'utf-8',
  );
  // 1x1 PNG valido
  const pngMin = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  );
  writeFileSync(arqFotoInput, pngMin);

  let pastaCriadaAbs = '';
  t.after(() => {
    rmSync(arqRotInput, { force: true });
    rmSync(arqFotoInput, { force: true });
    if (pastaCriadaAbs && existsSync(pastaCriadaAbs)) {
      rmSync(pastaCriadaAbs, { recursive: true, force: true });
    }
    // Remove pasta do perfil se ficou vazia
    const pPerfil = path.join(DIR_PROJETOS, 'documentario_escuro');
    if (existsSync(pPerfil)) {
      try { rmSync(pPerfil); } catch { /* nao vazia */ }
    }
  });

  const manifesto = await criarProjeto({
    modoVoz: 'externo',
    consumirInput: true,
    autoAvancarPrevia: false,
  });
  pastaCriadaAbs = path.join(PASTA_DADOS_TESTE, manifesto.caminhos.pasta_projeto);

  assert.doesNotMatch(manifesto.caminhos.pasta_projeto, /\\/, 'comp. 16: manifesto grava "/"');

  // 1) input/ deve estar imediatamente limpo!
  assert.deepEqual(inspecionarInput(), { roteiros: [], audios: [], imagens: [], outros: [] });

  // 2) Projeto deve ter pausado em aguardando_audio com locucao_elevenlabs.txt pronta!
  assert.equal(manifesto.status, 'aguardando_audio');
  assert.equal(manifesto.etapas.ingestao.status, 'concluido');
  assert.equal(manifesto.etapas.roteiro.status, 'concluido');
  assert.equal(manifesto.etapas.audio.status, 'pausado');
  const locucao = readFileSync(path.join(pastaCriadaAbs, 'locucao_elevenlabs.txt'), 'utf-8').trim();
  assert.equal(locucao, 'Texto que irá para o ElevenLabs antes da gravação.');
  assert.ok(existsSync(path.join(pastaCriadaAbs, 'originais/imagens/grafico_b3.png')));

  // 3) Usuario grava no ElevenLabs e solta voz.wav em input/ -> anexarAudioAoProjeto limpa input/ e destrava
  const arqAudioInput = path.join(DIR_INPUT, 'voz_elevenlabs.wav');
  writeFileSync(arqAudioInput, Buffer.from('RIFF_SIMULADO'));
  const posAudio = anexarAudioAoProjeto(manifesto.id);
  assert.equal(existsSync(arqAudioInput), false, 'input/ deve voltar a ficar limpo apos puxar o audio');
  assert.equal(posAudio.status, 'em_producao');
  assert.equal(posAudio.caminhos.audio_original, 'originais/voz_elevenlabs.wav');

  // 4) Edicao incremental do roteiro preserva estado salvo em manifesto.json
  const editado = atualizarRoteiroProjeto(
    manifesto.id,
    readFileSync(path.join(pastaCriadaAbs, 'roteiro.txt'), 'utf-8').replace('Ciclo Agnóstico', 'Ciclo Editado'),
  );
  assert.equal(carregarManifestoPorId(manifesto.id).titulo, editado.titulo);
});

test('promocao de assets deduplica por SHA-1 e limpeza de fabrica exige confirmacao explicita', (t) => {
  const indiceBackup = carregarIndiceAcervo();
  const dirTmpProj = path.join(DIR_PROJETOS, 'colagem_editorial', '2099-01-01_teste_limpeza');
  const pastaInterm = path.join(dirTmpProj, 'intermediarios/cenas');
  const imgRelProj = 'originais/imagens/moeda_teste.png';
  mkdirSync(pastaInterm, { recursive: true });
  mkdirSync(path.join(dirTmpProj, 'originais/imagens'), { recursive: true });

  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
    'base64',
  );
  writeFileSync(path.join(dirTmpProj, imgRelProj), pngBytes);
  writeFileSync(path.join(pastaInterm, 'c1_e100_abcdef1234.mkv'), 'segmento_descartavel');
  writeFileSync(path.join(dirTmpProj, 'roteiro.txt'), 'titulo: Preservar', 'utf-8');

  let promovidoAbs = '';
  t.after(() => {
    rmSync(dirTmpProj, { recursive: true, force: true });
    if (promovidoAbs && existsSync(promovidoAbs)) rmSync(promovidoAbs, { force: true });
    salvarIndiceAcervo(indiceBackup);
    if (indiceBackup.itens.length === 0) {
      rmSync(path.join(DIR_ASSETS, 'indice.json'), { force: true });
    }
    const pCol = path.join(DIR_PROJETOS, 'colagem_editorial');
    if (existsSync(pCol)) {
      try { rmSync(pCol); } catch { /* nao vazia */ }
    }
  });

  // Promove asset 2x: deve gerar apenas 1 arquivo no acervo (deduplicado por hash SHA-1)
  const rel1 = promoverAssetParaAcervo(dirTmpProj, {
    id: 'img1',
    tipo: 'imagem',
    caminho_no_projeto: imgRelProj,
    origem: 'teste',
    tags: ['cambio', 'moeda'],
    reutilizavel: true,
  });
  assert.ok(rel1 && rel1.startsWith('assets/imagens/'));
  promovidoAbs = path.join(PASTA_DADOS_TESTE, rel1);
  assert.ok(existsSync(promovidoAbs), 'caminho do acervo resolve pela pasta de dados');
  const rel2 = promoverAssetParaAcervo(dirTmpProj, {
    id: 'img2',
    tipo: 'imagem',
    caminho_no_projeto: imgRelProj,
    origem: 'teste2',
    tags: ['dolar'],
    reutilizavel: true,
  });
  assert.equal(rel1, rel2);
  assert.ok(buscarNoAcervoLocal('imagem', 'cambio dolar').some((i) => i.caminho_relativo === rel1));

  // Limpeza sem token de confirmacao DEVE falhar
  assert.throws(
    () => executarLimpezaFabrica({ escopos: ['intermediarios'], simular: false, confirmacao: 'ERRADO' }),
    /CONFIRMAR_LIMPEZA/,
  );

  // Simulacao dry-run mede sem apagar
  const sim = executarLimpezaFabrica({ escopos: ['intermediarios'], simular: true });
  assert.equal(sim.simulado, true);
  assert.ok(sim.total_arquivos >= 1);
  assert.equal(existsSync(path.join(pastaInterm, 'c1_e100_abcdef1234.mkv')), true);

  // Execucao confirmada do escopo 'intermediarios' apaga intermediarios/ mas preserva roteiro.txt e originais/!
  const exec = executarLimpezaFabrica({
    escopos: ['intermediarios'],
    simular: false,
    confirmacao: TOKEN_CONFIRMACAO_LIMPEZA,
  });
  assert.equal(exec.simulado, false);
  assert.equal(existsSync(path.join(dirTmpProj, 'intermediarios')), false);
  assert.equal(existsSync(path.join(dirTmpProj, 'roteiro.txt')), true);
  assert.equal(existsSync(path.join(dirTmpProj, imgRelProj)), true);
});

test('Cabine HTTP local serve UI, API de estado, streaming Range 206 e bloqueia path traversal', async (t) => {
  const servidor = criarServidorCabine();
  await new Promise<void>((resolve) => servidor.listen(0, '127.0.0.1', resolve));
  t.after(() => servidor.close());
  const porta = (servidor.address() as AddressInfo).port;
  const base = `http://127.0.0.1:${porta}`;

  const rHtml = await fetch(`${base}/`);
  assert.equal(rHtml.status, 200);
  const html = await rHtml.text();
  assert.match(html, /<title>Cabine<\/title>/);

  const rEstado = await fetch(`${base}/api/estado`);
  assert.equal(rEstado.status, 200);
  const estado = (await rEstado.json()) as { perfis: { id: string }[] };
  assert.ok(estado.perfis.length >= 4);

  // Streaming HTTP 206 Partial Content de arquivo da pasta de dados
  writeFileSync(path.join(DIR_ASSETS, 'imagens/amostra_range.txt'), '0123456789abcdefghijklmnopqrstuv');
  const rRange = await fetch(`${base}/f/assets/imagens/amostra_range.txt`, {
    headers: { Range: 'bytes=0-15' },
  });
  assert.equal(rRange.status, 206);
  assert.equal(await rRange.text(), '0123456789abcdef');

  // Bloqueio estrito de acesso a arquivos fora de projetos/, output/ e assets/ (ex.: package.json ou .env)
  const rProibido = await fetch(`${base}/f/package.json`);
  assert.equal(rProibido.status, 403);
});

function retratarDadosDoRepositorio(): string[] {
  const retrato: string[] = [];
  const visitar = (alvo: string) => {
    if (!existsSync(alvo)) return;
    const st = statSync(alvo);
    if (!st.isDirectory()) return void retrato.push(`${alvo}|${st.size}|${st.mtimeMs}`);
    retrato.push(alvo);
    for (const nome of readdirSync(alvo)) visitar(path.join(alvo, nome));
  };
  for (const item of ['input', 'projetos', 'output', 'assets', 'cabine_config.json']) visitar(path.join(RAIZ, item));
  return retrato.sort();
}

test('Nunca 1: limpeza confirmada de todos os escopos nao toca nos dados do repositorio', () => {
  const marcas = [
    path.join(DIR_INPUT, 'descartar.txt'),
    path.join(DIR_OUTPUT, 'descartar.mp4'),
    path.join(DIR_ASSETS, 'imagens/descartar.png'),
    path.join(PASTA_DADOS_TESTE, 'cabine_config.json'),
  ];
  for (const marca of marcas) writeFileSync(marca, '{}');
  const escopos = ['intermediarios', 'assets_baixados', 'projetos_e_outputs', 'configuracoes'] as const;
  const simulacao = executarLimpezaFabrica({ escopos: [...escopos], simular: true });
  const alvos = simulacao.por_escopo.flatMap((e) => e.caminhos_exemplo);
  assert.deepEqual(alvos.filter((a) => !a.startsWith(PASTA_DADOS_TESTE)), []);
  const antes = retratarDadosDoRepositorio();

  executarLimpezaFabrica({ escopos: [...escopos], confirmacao: TOKEN_CONFIRMACAO_LIMPEZA });

  assert.deepEqual(marcas.filter((m) => existsSync(m)), []);
  assert.deepEqual(retratarDadosDoRepositorio(), antes);
});

test('comp. 1: /f/assets/fontes/ serve o arquivo do repositorio com a pasta de dados em outro lugar', async (t) => {
  const servidor = criarServidorCabine();
  await new Promise<void>((resolve) => servidor.listen(0, '127.0.0.1', resolve));
  t.after(() => servidor.close());
  const porta = (servidor.address() as AddressInfo).port;

  const r = await fetch(`http://127.0.0.1:${porta}/f/assets/fontes/LICENCA.txt`);

  assert.equal(r.status, 200);
  assert.equal(await r.text(), readFileSync(path.join(RAIZ, 'assets/fontes/LICENCA.txt'), 'utf-8'));
});
