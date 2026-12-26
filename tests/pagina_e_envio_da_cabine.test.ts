// T07: a pagina servida de cabine/pagina/ e o envio para input/ (comp. 8 e 9).
import { desligarServidor, ligarServidor, pedir, porta } from './cabine_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { DIR_INPUT } from '../engine/caminhos.ts';

const PAGINA = path.resolve(import.meta.dirname, '..', 'cabine', 'pagina');
const lerDaPagina = (nome: string) => readFileSync(path.join(PAGINA, nome), 'utf-8');

before(ligarServidor);
after(desligarServidor);

const obter = (caminho: string) =>
  new Promise<{ status: number; tipo: string; texto: string }>((ok, falhar) => {
    http.get({ host: '127.0.0.1', port: porta, path: caminho, agent: false }, (res) => {
      let texto = '';
      res.setEncoding('utf-8');
      res.on('data', (d) => (texto += d));
      res.on('end', () => ok({ status: res.statusCode!, tipo: String(res.headers['content-type']), texto }));
    }).on('error', falhar);
  });

test('pagina: GET / entrega cabine/pagina/index.html como HTML', async () => {
  const r = await obter('/');
  assert.equal(r.status, 200);
  assert.match(r.tipo, /^text\/html/);
  assert.equal(r.texto, lerDaPagina('index.html'));
});

test('pagina: cada .js e .css da pasta e servido com o seu tipo e o seu conteudo', async (t) => {
  for (const nome of readdirSync(PAGINA).filter((n) => /\.(js|css)$/.test(n))) {
    await t.test(nome, async () => {
      const r = await obter(`/pagina/${nome}`);
      assert.equal(r.status, 200);
      assert.match(r.tipo, nome.endsWith('.js') ? /^text\/javascript/ : /^text\/css/);
      assert.equal(r.texto, lerDaPagina(nome));
    });
  }
});

const FUGAS = [
  '/pagina/../servidor.ts', '/pagina/%2e%2e/servidor.ts', '/pagina/..%2Fservidor.ts', '/pagina/..%5Cservidor.ts',
  '/pagina/%2e%2e%2fservidor.ts', '/pagina/..%252Fservidor.ts', '/pagina/..%2Fpagina.ts', '/pagina/..%2F..%2Fpackage.json',
  '/pagina/..%5C..%5Cpackage.json', `/pagina/${encodeURIComponent(path.resolve(PAGINA, '..', '..', 'package.json'))}`,
  '/pagina/index.html%00.js', '/pagina/', '/pagina/nao_existe.js', '/pagina/%E0%A4%A',
];
for (const caminho of FUGAS) {
  test(`pagina: ${caminho} e recusado sem entregar arquivo de fora da pasta`, async () => {
    const r = await obter(caminho);
    assert.ok([400, 403, 404].includes(r.status), `status ${r.status}`);
    assert.doesNotMatch(r.texto, /criarServidorCabine|estudio_historias|renderizarHtmlCabine/);
  });
}

test('Nunca: a pagina servida nao referencia endereco externo', async () => {
  for (const nome of readdirSync(PAGINA)) {
    const { texto, status } = await obter(nome === 'index.html' ? '/' : `/pagina/${nome}`);
    assert.equal(status, 200, nome);
    assert.doesNotMatch(texto, /(src|href)\s*=\s*["'](https?:)?\/\/|url\(\s*["']?(https?:)?\/\/|@import\s+["'](https?:)?\/\/|fetch\(\s*["'`](https?:)?\/\//i, nome);
  }
});

const subir = (nome: string, conteudo: string) =>
  pedir('POST', '/api/input/upload', conteudo, { 'x-nome-arquivo': encodeURIComponent(nome) });
const conteudoDaEntrada = () =>
  Object.fromEntries(readdirSync(DIR_INPUT).map((n) => [n, readFileSync(path.join(DIR_INPUT, n), 'utf-8')]));

beforeEach(() => {
  for (const nome of existsSync(DIR_INPUT) ? readdirSync(DIR_INPUT) : []) rmSync(path.join(DIR_INPUT, nome), { force: true });
});

test('comp. 9: nome repetido recebe _2 e _3 antes da extensao e nada e sobrescrito', async () => {
  const nomes: string[] = [];
  for (const conteudo of ['um', 'dois', 'tres']) nomes.push((await subir('foto.png', conteudo)).json.arquivo);

  assert.deepEqual(nomes, ['foto.png', 'foto_2.png', 'foto_3.png']);
  assert.deepEqual(conteudoDaEntrada(), { 'foto.png': 'um', 'foto_2.png': 'dois', 'foto_3.png': 'tres' });
});

test('comp. 9: nome sem extensao tambem recebe sufixo', async () => {
  await subir('LEIAME', 'um');
  assert.equal((await subir('LEIAME', 'dois')).json.arquivo, 'LEIAME_2');
  assert.deepEqual(conteudoDaEntrada(), { LEIAME: 'um', LEIAME_2: 'dois' });
});

test('comp. 9: sufixo ja ocupado por arquivo posto a mao e pulado', async () => {
  writeFileSync(path.join(DIR_INPUT, 'audio.mp3'), 'um');
  writeFileSync(path.join(DIR_INPUT, 'audio_2.mp3'), 'dois');

  assert.equal((await subir('audio.mp3', 'tres')).json.arquivo, 'audio_3.mp3');
  assert.deepEqual(conteudoDaEntrada(), { 'audio.mp3': 'um', 'audio_2.mp3': 'dois', 'audio_3.mp3': 'tres' });
});

test('comp. 9: nomes que ficam iguais depois da limpeza de caracteres nao sobrescrevem', async () => {
  await subir('minha foto.png', 'um');
  await subir('minha_foto.png', 'dois');
  assert.deepEqual(conteudoDaEntrada(), { 'minha_foto.png': 'um', 'minha_foto_2.png': 'dois' });
});

test('comp. 9: nome que so muda em maiusculas nao sobrescreve', async () => {
  await subir('capa.png', 'um');
  await subir('CAPA.png', 'dois');
  assert.deepEqual(Object.values(conteudoDaEntrada()).sort(), ['dois', 'um']);
});

test('comp. 9: envios simultaneos com o mesmo nome ficam todos em input/', async () => {
  const conteudos = ['a', 'b', 'c', 'd', 'e'];
  await Promise.all(conteudos.map((c) => subir('junto.txt', c)));
  assert.deepEqual(Object.values(conteudoDaEntrada()).sort(), conteudos);
});

test('comp. 8 e 9: o que foi enviado aparece em /api/estado', async () => {
  await subir('lista.png', 'um');
  await subir('lista.png', 'dois');
  const { json } = await pedir('GET', '/api/estado');
  assert.deepEqual([...json.input.imagens].sort(), ['lista.png', 'lista_2.png']);
});
