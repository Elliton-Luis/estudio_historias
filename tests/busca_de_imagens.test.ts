// T02 comp. 3, 4, 6 e 7: imagem vinda de busca. A rede é sempre um dublê de fetch.
import {
  avisosSemImagem, criar, gravarRoteiro, imagensRenderizadas, ler, pastaDe, previa,
} from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, test } from 'node:test';

let rede: 'ok' | 'fora' | 'vazia' = 'ok';
let chamadas: string[] = [];

globalThis.fetch = (async (entrada: string | URL) => {
  const url = new URL(String(entrada));
  chamadas.push(url.href);
  if (rede === 'fora') throw new Error('sem rede');
  if (url.hostname === 'fotos.teste') {
    return new Response(`bytes de ${url.pathname}`, { headers: { 'content-type': 'image/png' } });
  }
  if (url.hostname !== 'commons.wikimedia.org' || rede === 'vazia') return Response.json({});
  const consulta = (url.searchParams.get('gsrsearch') ?? '').replace(' filetype:bitmap', '');
  const info = {
    url: `https://fotos.teste/${encodeURIComponent(consulta)}.png`,
    mime: 'image/png', width: 1600, height: 900,
    extmetadata: { LicenseShortName: { value: 'CC0' } },
  };
  return Response.json({ query: { pages: { 1: { pageid: 1, title: `File:${consulta}.png`, imageinfo: [info] } } } });
}) as typeof fetch;

beforeEach(() => {
  rede = 'ok';
  chamadas = [];
});

const comBusca = (termo: string) => `== a doc_foto_cheia | 1s | busca_imagem="${termo}"`;
const CITACAO = '== c doc_citacao | 1s | texto="Frase"';

test('T02 comp. 3: vinculo com a mesma busca e arquivo existente e reaproveitado sem rede', async () => {
  const m = await criar('Reaproveita', [comBusca('old bridge')]);
  const primeira = await imagensRenderizadas(m);
  rede = 'fora';
  chamadas = [];

  const segunda = await imagensRenderizadas(m);
  const terceira = await imagensRenderizadas(m);

  assert.match(String(primeira.a), /^originais\/imagens\/a_[0-9a-f]+\.png$/);
  assert.deepEqual([segunda, terceira], [primeira, primeira]);
  assert.deepEqual(chamadas, []);
  assert.deepEqual(ler(m.id).imagens_por_cena?.a, { caminho: primeira.a, busca: 'old bridge' });
});

test('T02 comp. 3: texto novo de busca_imagem resolve de novo', async () => {
  const m = await criar('Busca mudou', [comBusca('red boat')]);
  const antes = await imagensRenderizadas(m);
  gravarRoteiro(m, [comBusca('green field')]);

  const depois = await imagensRenderizadas(m);

  assert.notEqual(depois.a, antes.a);
  assert.deepEqual(ler(m.id).imagens_por_cena?.a, { caminho: depois.a, busca: 'green field' });
});

test('T02 comp. 3: arquivo vinculado apagado do disco e baixado de novo', async () => {
  const m = await criar('Arquivo sumiu', [comBusca('stone wall')]);
  const antes = await imagensRenderizadas(m);
  rmSync(path.join(pastaDe(m), String(antes.a)));
  chamadas = [];

  const depois = await imagensRenderizadas(m);

  assert.ok(chamadas.length > 0);
  assert.ok(existsSync(path.join(pastaDe(m), String(depois.a))));
});

test('T02 comp. 4: imagem de busca e marcada como automatica e nao vira foto avulsa', async () => {
  const m = await criar('Automatica', [comBusca('tall tower')]);
  await previa(m);
  gravarRoteiro(m, ['== b doc_foto_cheia | 1s']);

  const imagens = await imagensRenderizadas(m);

  assert.deepEqual(ler(m.id).assets.filter((a) => a.tipo === 'imagem').map((a) => a.automatica), [true]);
  assert.deepEqual(imagens, { b: undefined });
});

for (const [situacao, estado] of [['sem rede', 'fora'], ['sem resultado', 'vazia']] as const) {
  test(`T02 comp. 6 e 7: busca ${situacao} nao derruba o render e a execucao seguinte tenta de novo`, async () => {
    const m = await criar(`Busca ${situacao}`, [`== c doc_citacao | 1s | texto="Frase" busca_imagem="${situacao}"`]);
    rede = estado;

    const falhou = await previa(m);

    assert.equal(falhou.status, 'em_revisao');
    assert.equal(falhou.imagens_por_cena?.c, undefined);
    assert.deepEqual(avisosSemImagem(m), [{ categoria: 'video', status: 'aviso', mensagem: 'Cena "c" está sem imagem.' }]);

    rede = 'ok';
    const imagens = await imagensRenderizadas(m);

    assert.match(String(imagens.c), /^originais\/imagens\/c_[0-9a-f]+\.png$/);
    assert.deepEqual(avisosSemImagem(m), []);
  });
}

test('T02 comp. 7: cena sem foto e sem busca nao gera aviso de imagem', async () => {
  const m = await criar('Sem foto', [CITACAO]);

  await previa(m);

  assert.deepEqual(avisosSemImagem(m), []);
  assert.deepEqual(chamadas, []);
});
