// T04 comp. 5: endereços de imagem aceitos, redirecionamento, limite de 25 MB e filtro da busca.
import {
  chamadasDeRede, corpoDeMidia, desligarServidor, dublarRede, idCompleto, imagemPng, ligarServidor, pedir, projeto, retratar, rota,
} from './cabine_de_teste.ts';
import assert from 'node:assert/strict';
import { statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { DIR_ASSETS } from '../engine/caminhos.ts';
import type { ResultadoBuscaImagem } from '../engine/contratos.ts';

const { buscarImagens, materializarImagemNoProjeto } = await import('../engine/midia/imagens.ts');
const { criar, pastaDe, PASTA_DADOS_TESTE } = projeto;

const INVALIDO = 'Endereço de imagem inválido.';
const GRANDE = 'Imagem excede o limite de 25 MB.';
const LIMITE = 25 * 1024 * 1024;

before(ligarServidor);
after(desligarServidor);

const baixar = (url_download: string, pasta = path.join(PASTA_DADOS_TESTE, 'projetos/solto')) =>
  materializarImagemNoProjeto({ url_download, provedor: 'wikimedia', titulo: 'Foto', licenca: 'CC0' } as ResultadoBuscaImagem, pasta);

const ENDERECOS_RECUSADOS = [
  '', 'http://fotos.teste/a.png', 'ftp://fotos.teste/a.png', 'file:///etc/passwd', 'data:image/png;base64,AAAA',
  'assets/imagens/a.png', 'local://projetos/x/a.png', 'local://package.json', 'local://assets_de_fora/a.png',
  'local://assets/../package.json', 'local://assets/imagens/../../.env', 'local://assets\\..\\package.json', 'local:///etc/passwd',
];
for (const endereco of ENDERECOS_RECUSADOS) {
  test(`comp. 5: "${endereco}" e recusado sem acesso a rede`, async () => {
    dublarRede(() => imagemPng());
    await assert.rejects(baixar(endereco), { message: INVALIDO });
    assert.deepEqual(chamadasDeRede, []);
  });
}

test('comp. 5: local:// de arquivo do acervo e aceito e o inexistente e recusado, sem rede', async () => {
  writeFileSync(path.join(DIR_ASSETS, 'imagens/do_acervo.png'), 'foto');
  dublarRede(() => imagemPng());

  assert.equal(await baixar('local://assets/imagens/do_acervo.png'), 'assets/imagens/do_acervo.png');
  await assert.rejects(baixar('local://assets/imagens/sumiu.png'), { message: 'Imagem do acervo não encontrada.' });
  assert.deepEqual(chamadasDeRede, []);
});

test('comp. 5: local:// que aponta para pasta e acervo nao encontrado, sem rede', async () => {
  dublarRede(() => imagemPng());
  for (const pasta of ['local://assets/imagens', 'local://assets/imagens/']) {
    await assert.rejects(baixar(pasta), { message: 'Imagem do acervo não encontrada.' }, pasta);
  }
  assert.deepEqual(chamadasDeRede, []);
});

const redirecionar = (para: string) => new Response(null, { status: 302, headers: { location: para } });
const cadeia = (saltos: number) => (url: URL) => {
  const passo = Number(url.pathname.slice(1));
  return passo < saltos ? redirecionar(`https://fotos.teste/${passo + 1}`) : imagemPng();
};

test('comp. 5: cinco redirecionamentos https sao seguidos', async () => {
  dublarRede(cadeia(5));
  assert.match(await baixar('https://fotos.teste/0'), /^originais\/imagens\/.+\.png$/);
  assert.equal(chamadasDeRede.length, 6);
});

test('comp. 5: Location relativo e resolvido sobre o endereco atual', async () => {
  const saltos: Record<string, string> = { '/fotos/a.png': 'b.png', '/fotos/b.png': '/outras/c.png' };
  dublarRede((url) => (saltos[url.pathname] ? redirecionar(saltos[url.pathname]) : imagemPng()));

  assert.match(await baixar('https://fotos.teste/fotos/a.png'), /^originais\/imagens\/.+\.png$/);
  assert.deepEqual(chamadasDeRede, [
    'https://fotos.teste/fotos/a.png', 'https://fotos.teste/fotos/b.png', 'https://fotos.teste/outras/c.png',
  ]);
});

test('comp. 5: o sexto redirecionamento e recusado', async () => {
  dublarRede(cadeia(6));
  await assert.rejects(baixar('https://fotos.teste/0'), { message: INVALIDO });
  assert.equal(chamadasDeRede.length, 6);
});

for (const destino of ['http://interno.teste/a.png', 'file:///etc/passwd', 'data:image/png;base64,AAAA']) {
  test(`comp. 5: redirecionamento para ${destino} e recusado sem ser acessado`, async () => {
    dublarRede((url) => (url.hostname === 'fotos.teste' ? redirecionar(destino) : imagemPng()));
    await assert.rejects(baixar('https://fotos.teste/a.png'), { message: INVALIDO });
    assert.deepEqual(chamadasDeRede, ['https://fotos.teste/a.png']);
  });
}

test('comp. 5: imagem de exatamente 25 MB e aceita', async () => {
  dublarRede(() => imagemPng(new Uint8Array(LIMITE)));
  const relativo = await baixar('https://fotos.teste/cheia.png');
  assert.equal(statSync(path.join(PASTA_DADOS_TESTE, 'projetos/solto', relativo)).size, LIMITE);
});

test('comp. 5: um byte acima de 25 MB e recusado e nada fica no disco', async () => {
  const pasta = path.join(PASTA_DADOS_TESTE, 'projetos/acima');
  dublarRede(() => imagemPng(new Uint8Array(LIMITE + 1)));
  await assert.rejects(baixar('https://fotos.teste/acima.png', pasta), { message: GRANDE });
  assert.deepEqual(retratar(pasta).filter((l) => l.includes('|')), []);
});

test('comp. 5: o download para logo depois de passar do limite', async () => {
  const MEGA = 1024 * 1024;
  let entregues = 0;
  const corpo = new ReadableStream<Uint8Array>({
    pull(controle) {
      if (entregues === 200) return controle.close();
      entregues++;
      controle.enqueue(new Uint8Array(MEGA));
    },
  });
  dublarRede(() => imagemPng(corpo));

  await assert.rejects(baixar('https://fotos.teste/sem_fim.png'), { message: GRANDE });

  assert.ok(entregues <= 30, `consumiu ${entregues} MB`);
});

test('comp. 5: POST midia responde 400 ao endereco, ao acervo ausente e ao tamanho, sem gravar', async () => {
  const m = await criar('Midia recusada', ['== a doc_citacao | 1s | texto="Frase"']);
  const antes = retratar(pastaDe(m));
  dublarRede(() => imagemPng(new Uint8Array(LIMITE + 1)));
  const enviar = (url: string) => pedir('POST', rota(idCompleto(m), 'midia'), corpoDeMidia(url));

  const respostas = [
    await enviar('http://fotos.teste/a.png'),
    await enviar('local://assets/imagens/sumiu.png'),
    await enviar('https://fotos.teste/grande.png'),
  ];

  assert.deepEqual(respostas.map((r) => [r.status, r.json.erro]), [
    [400, INVALIDO], [400, 'Imagem do acervo não encontrada.'], [400, GRANDE],
  ]);
  assert.deepEqual(retratar(pastaDe(m)), antes);
});

const paginasWikimedia = (urls: string[]) => Response.json({
  query: { pages: Object.fromEntries(urls.map((url, i) => [i + 1, {
    pageid: i + 1, title: `File:${i}.png`,
    imageinfo: [{ url, mime: 'image/png', width: 1600, height: 900, extmetadata: { LicenseShortName: { value: 'CC0' } } }],
  }])) },
});

test('comp. 5: a busca descarta o que nao e https antes de contar o limite', async () => {
  dublarRede(() => paginasWikimedia([
    'http://fotos.teste/1.png', 'data:image/png;base64,AAAA', 'https://fotos.teste/3.png', 'https://fotos.teste/4.png',
  ]));

  const achados = await buscarImagens('ponte', 2, 'wikimedia');

  assert.deepEqual(achados.map((r) => r.url_download), ['https://fotos.teste/3.png', 'https://fotos.teste/4.png']);
});

test('comp. 5: resultado descartado nao impede o proximo provedor', async () => {
  dublarRede((url) => url.hostname === 'commons.wikimedia.org'
    ? paginasWikimedia(['http://fotos.teste/1.png'])
    : Response.json({ results: [{ id: '1', url: 'https://fotos.teste/aberta.png', width: 1600 }] }));

  const achados = await buscarImagens('torre sem acervo', 1);

  assert.deepEqual(achados.map((r) => r.url_download), ['https://fotos.teste/aberta.png']);
});
