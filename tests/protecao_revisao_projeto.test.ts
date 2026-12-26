// T04 comp. 13 (manifesto e id) e 14 (criação conta como operação em andamento).
import {
  abrirPedido, corpoDeMidia, criarSinal, desligarServidor, dublarRede, idCompleto, imagemPng,
  ligarServidor, pedir, projeto, retratar, rota,
} from './cabine_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, test, type TestContext } from 'node:test';
import type { ManifestoProjeto } from '../engine/contratos.ts';

const { criar, ler, montarRoteiro, pastaDe, textoDoManifesto, orquestrador, PASTA_DADOS_TESTE } = projeto;
const CENA = '== a doc_citacao | 1s | texto="Frase"';
const ID_INVALIDO = 'Identificador de projeto inválido.';
const MANIFESTO_INVALIDO = 'Manifesto do projeto inválido.';
const OCUPADO = 'Aguarde a tarefa em andamento terminar.';
const LIMPEZA_OCUPADA = 'Aguarde as tarefas de renderização em andamento terminarem antes de limpar.';
const SEGREDO = 'SEGREDO_DE_MENTIRA_REVISAO';

process.env.HS_IA_URL = 'https://ia.teste/v1';
writeFileSync(path.join(PASTA_DADOS_TESTE, 'segredo_falso.txt'), SEGREDO);

before(ligarServidor);
after(desligarServidor);

const gravarManifesto = (pasta: string, m: ManifestoProjeto) =>
  writeFileSync(path.join(pasta, 'manifesto.json'), JSON.stringify(m), 'utf-8');

test('comp. 13: id com tres niveis recebe 400 na engine e na Cabine', async () => {
  const m = await criar('Tres niveis', [CENA]);
  const id = `${idCompleto(m)}/originais`;
  gravarManifesto(path.join(pastaDe(m), 'originais'), m);

  assert.throws(() => ler(id), { message: ID_INVALIDO });
  const r = await pedir('GET', rota(id));
  assert.deepEqual([r.status, r.json], [400, { erro: ID_INVALIDO }]);
});

test('comp. 13: manifesto forjado enviado como audio nao entrega o segredo', async () => {
  const m = await criar('Forjado por upload', [CENA]);
  const forjado = { ...m, caminhos: { ...m.caminhos, pasta_projeto: '.', roteiro: 'segredo_falso.txt' } };
  const envio = await pedir('POST', rota(idCompleto(m), 'audio'), JSON.stringify(forjado), { 'x-nome-arquivo': 'manifesto.json' });

  const respostas = [
    await pedir('GET', rota(`${m.id}/originais`)),
    await pedir('GET', rota(`${idCompleto(m)}/originais`)),
    await pedir('GET', rota(idCompleto(m))),
    await pedir('GET', '/api/estado'),
  ];

  assert.deepEqual(respostas.slice(0, 2).map((r) => r.status), [400, 400]);
  assert.deepEqual([envio, ...respostas].filter((r) => r.texto.includes(SEGREDO)), []);
});

type Forja = (m: ManifestoProjeto) => void;
const FORJAS: [string, Forja][] = [
  ['pasta_projeto "."', (m) => { m.caminhos.pasta_projeto = '.'; m.caminhos.roteiro = 'segredo_falso.txt'; }],
  ['pasta_projeto de outro lugar', (m) => { m.caminhos.pasta_projeto = 'projetos/documentario_escuro'; }],
  ['roteiro fora', (m) => { m.caminhos.roteiro = '../../../segredo_falso.txt'; }],
  ['roteiro fora com barra invertida', (m) => { m.caminhos.roteiro = '..\\..\\..\\segredo_falso.txt'; }],
  ['roteiro absoluto', (m) => { m.caminhos.roteiro = path.join(PASTA_DADOS_TESTE, 'segredo_falso.txt'); }],
  ['locucao fora', (m) => { m.caminhos.locucao_elevenlabs = '../../../segredo_falso.txt'; }],
  ['audio_original fora', (m) => { m.caminhos.audio_original = '../../../segredo_falso.txt'; }],
  ['entregavel fora de output/', (m) => { m.caminhos.output_final_mp4 = 'segredo_falso.txt'; }],
  ['asset fora', (m) => {
    m.assets.push({ id: 'x', tipo: 'imagem', caminho_no_projeto: '../../../segredo_falso.txt', origem: 'x', reutilizavel: true });
  }],
];
for (const [i, [nome, forjar]] of FORJAS.entries()) {
  test(`comp. 13: manifesto com ${nome} e recusado sem efeito em disco`, async (t) => {
    const m = await criar(`Forja ${i}`, [CENA]);
    t.after(() => gravarManifesto(pastaDe(m), m));
    const forjado = structuredClone(m);
    forjar(forjado);
    gravarManifesto(pastaDe(m), forjado);
    const antes = retratar(pastaDe(m));

    assert.throws(() => ler(idCompleto(m)), { message: MANIFESTO_INVALIDO });
    const r = await pedir('GET', rota(idCompleto(m)));
    assert.deepEqual([r.status, r.json], [400, { erro: MANIFESTO_INVALIDO }]);
    assert.deepEqual(retratar(pastaDe(m)), antes);
  });
}

test('comp. 13: aprovar com intermediarios fora da pasta nao apaga nada', async () => {
  const m = await criar('Apaga fora', [CENA]);
  const marca = path.join(PASTA_DADOS_TESTE, 'intermediarios/marca.txt');
  mkdirSync(path.dirname(marca), { recursive: true });
  writeFileSync(marca, 'fica');
  gravarManifesto(pastaDe(m), { ...m, caminhos: { ...m.caminhos, pasta_projeto: '.' } });

  const r = await pedir('POST', rota(idCompleto(m), 'aprovar'), { forcarAprovacao: true });

  assert.deepEqual([r.status, r.json], [400, { erro: MANIFESTO_INVALIDO }]);
  await assert.rejects(orquestrador.aprovarProjeto(idCompleto(m), { forcarAprovacao: true }), { message: MANIFESTO_INVALIDO });
  assert.equal(existsSync(marca), true);
});

test('comp. 13: manifesto legitimo com barra invertida nos caminhos continua valido', async () => {
  const m = await criar('Barra invertida', [CENA]);
  gravarManifesto(pastaDe(m), {
    ...m,
    caminhos: {
      ...m.caminhos,
      pasta_projeto: m.caminhos.pasta_projeto.replaceAll('/', '\\'),
      audio_original: 'originais\\voz.wav',
      output_final_mp4: `output\\documentario_escuro\\${m.id}.mp4`,
    },
    imagens_por_cena: { a: { caminho: 'assets\\imagens\\do_acervo.png' } },
  });

  assert.equal(ler(idCompleto(m)).id, m.id);
  assert.equal((await pedir('GET', rota(idCompleto(m)))).status, 200);
});

/** Começa uma criação pela API cujo provedor de texto só responde quando o teste liberar. */
async function criarDevagar(t: TestContext, tema: string) {
  const chamou = criarSinal();
  const provedor = criarSinal<Response>();
  dublarRede((url) => {
    if (url.hostname !== 'ia.teste') return imagemPng();
    chamou.liberar();
    return provedor.promessa;
  });
  const roteiro = montarRoteiro(tema, [CENA]);
  const liberar = () => provedor.liberar(Response.json({ choices: [{ message: { content: roteiro } }] }));
  t.after(liberar);
  const corpo = { tema, perfilId: 'documentario_escuro', provedorTexto: 'api', modoVoz: 'sem_voz' };
  const resposta = pedir('POST', '/api/projetos', corpo);
  await Promise.race([chamou.promessa, resposta.then((r) => assert.fail(`criação não chamou o provedor: ${r.texto}`))]);
  const estado = await pedir('GET', '/api/estado');
  const criado: ManifestoProjeto = estado.json.projetos.find((p: ManifestoProjeto) => p.tema_inicial === tema);
  return { resposta, liberar, falhar: () => provedor.liberar(new Response('', { status: 500 })), m: criado };
}

const limpar = () => pedir('POST', '/api/limpeza', { escopos: ['intermediarios'], confirmacao: 'CONFIRMAR_LIMPEZA' });
const midia = (m: ManifestoProjeto) =>
  pedir('POST', rota(idCompleto(m), 'midia'), corpoDeMidia('https://fotos.teste/a.png'));

test('comp. 14: durante a criacao o projeto e a limpeza respondem 409', { timeout: 60_000 }, async (t) => {
  const criacao = await criarDevagar(t, 'Criacao lenta');
  const id = idCompleto(criacao.m);
  const antes = retratar(pastaDe(criacao.m));

  const respostas = [
    await pedir('POST', rota(id, 'audio'), 'voz', { 'x-nome-arquivo': 'voz.wav' }),
    await midia(criacao.m),
    await pedir('PUT', rota(id, 'roteiro'), { roteiroTexto: montarRoteiro('Outro', [CENA]) }),
    await pedir('POST', rota(id, 'executar'), {}),
    await pedir('POST', rota(id, 'aprovar'), {}),
  ];
  const limpeza = await limpar();

  assert.deepEqual(respostas.map((r) => [r.status, r.json.erro]), Array(5).fill([409, OCUPADO]));
  assert.deepEqual([limpeza.status, limpeza.json.erro], [409, LIMPEZA_OCUPADA]);
  assert.deepEqual(retratar(pastaDe(criacao.m)), antes);

  criacao.liberar();
  assert.equal((await criacao.resposta).status, 201);
  assert.equal((await midia(criacao.m)).status, 200);
  assert.equal((await limpar()).status, 200);
});

const CRIACAO = JSON.stringify({ tema: 'Corpo lento', perfilId: 'documentario_escuro' });

test('comp. 14: a limpeza recebe 409 antes de o corpo da criacao chegar', { timeout: 60_000 }, async (t) => {
  const criacao = await abrirPedido('POST', '/api/projetos', CRIACAO.slice(0, 1));
  t.after(() => criacao.terminar().catch(() => {}));

  const durante = await limpar();

  assert.deepEqual([durante.status, durante.json.erro], [409, LIMPEZA_OCUPADA]);
  assert.equal((await criacao.terminar(CRIACAO.slice(1))).status, 201);
  assert.equal((await limpar()).status, 200);
});

test('comp. 14: criacao com a conexao interrompida libera a limpeza', { timeout: 60_000 }, async () => {
  const criacao = await abrirPedido('POST', '/api/projetos', CRIACAO.slice(0, 1));

  await criacao.interromper();

  assert.equal((await limpar()).status, 200);
});

test('comp. 14: provedor que falha libera o projeto', { timeout: 60_000 }, async (t) => {
  const criacao = await criarDevagar(t, 'Provedor falha');
  criacao.falhar();
  await criacao.resposta;

  assert.equal((await midia(criacao.m)).status, 200);
  assert.equal((await limpar()).status, 200);
});

test('comp. 14: criacao que termina em erro libera o projeto', async () => {
  dublarRede(() => imagemPng());
  const roteiroInvalido = montarRoteiro('Criacao invalida', ['== a cena_que_nao_existe | 1s']);
  const criacao = await pedir('POST', '/api/projetos', { roteiroTexto: roteiroInvalido, perfilId: 'documentario_escuro' });
  const estado = await pedir('GET', '/api/estado');
  const m = estado.json.projetos.find((p: ManifestoProjeto) => p.id.endsWith('criacao_invalida'));

  assert.equal(criacao.status, 400, criacao.texto);
  assert.equal((await midia(m)).status, 200);
  assert.equal((await limpar()).status, 200);
});

test('comp. 14: duas criacoes ao mesmo tempo continuam permitidas', { timeout: 60_000 }, async (t) => {
  const primeira = await criarDevagar(t, 'Primeira criacao');

  const segunda = await pedir('POST', '/api/projetos', { tema: 'Segunda criacao', perfilId: 'documentario_escuro' });

  assert.equal(segunda.status, 201, segunda.texto);
  primeira.liberar();
  assert.equal((await primeira.resposta).status, 201);
});
