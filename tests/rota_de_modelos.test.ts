// T08 comp. 8, 9 e o "Nunca": a rota /modelos, numa copia do repositorio com perfis controlados.
import './ambiente_isolado.ts';
import './remotion_duble.ts';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { copiarRepositorio } from './copia_do_repositorio.ts';

const VIDEO = '0123456789abcdefghijklmnopqrstuv';
const copia = copiarRepositorio({ comDependencias: true });
const perfis = path.join(copia.raiz, 'perfis');
let servidor: http.Server;
let porta = 0;

before(async () => {
  writeFileSync(path.join(perfis, 'documentario_escuro', 'exemplo.mp4'), VIDEO);
  rmSync(path.join(perfis, 'colagem_editorial', 'exemplo.mp4'), { force: true });
  rmSync(path.join(perfis, 'minimalista_dados', 'exemplo.mp4'), { force: true });
  mkdirSync(path.join(perfis, 'minimalista_dados', 'exemplo.mp4'));
  for (const semPerfil of ['fantasma', '_base']) {
    mkdirSync(path.join(perfis, semPerfil), { recursive: true });
    writeFileSync(path.join(perfis, semPerfil, 'exemplo.mp4'), 'SEGREDO');
  }
  writeFileSync(path.join(copia.raiz, 'segredo.mp4'), 'SEGREDO');
  const modulo = await import(pathToFileURL(path.join(copia.raiz, 'cabine', 'servidor.ts')).href);
  servidor = modulo.criarServidorCabine();
  await new Promise<void>((ok) => servidor.listen(0, '127.0.0.1', ok));
  porta = (servidor.address() as AddressInfo).port;
});
after(() => {
  servidor?.closeAllConnections();
  servidor?.close();
  copia.apagar();
});

const obter = (caminho: string, headers: Record<string, string> = {}) =>
  new Promise<{ status: number; headers: http.IncomingHttpHeaders; texto: string }>((ok, falhar) => {
    http.get({ host: '127.0.0.1', port: porta, path: caminho, headers, agent: false }, (res) => {
      let texto = '';
      res.setEncoding('utf-8');
      res.on('data', (d) => (texto += d));
      res.on('end', () => ok({ status: res.statusCode!, headers: res.headers, texto }));
    }).on('error', falhar);
  });

test('comp. 8 e 9: /api/estado traz video_exemplo, e null no perfil sem video', async () => {
  const r = await obter('/api/estado');
  assert.equal(r.status, 200);
  const videos = Object.fromEntries(JSON.parse(r.texto).perfis.map((p: any) => [p.id, p.video_exemplo]));
  assert.equal(videos.documentario_escuro, '/modelos/documentario_escuro.mp4');
  assert.equal(videos.colagem_editorial, null);
  assert.equal(videos.minimalista_dados, null);
});

test('comp. 8: GET /modelos/<id>.mp4 entrega o video inteiro e anuncia Range', async () => {
  const r = await obter('/modelos/documentario_escuro.mp4');
  assert.deepEqual([r.status, r.texto], [200, VIDEO]);
  assert.equal(r.headers['content-type'], 'video/mp4');
  assert.equal(r.headers['accept-ranges'], 'bytes');
});

const FAIXAS: [string, string, string][] = [
  ['bytes=0-15', '0123456789abcdef', 'bytes 0-15/32'],
  ['bytes=16-', 'ghijklmnopqrstuv', 'bytes 16-31/32'],
  ['bytes=31-999', 'v', 'bytes 31-31/32'],
  ['bytes=-5', 'rstuv', 'bytes 27-31/32'],
];
for (const [faixa, trecho, cabecalho] of FAIXAS) {
  test(`comp. 8: Range ${faixa} responde 206 com o trecho`, async () => {
    const r = await obter('/modelos/documentario_escuro.mp4', { Range: faixa });
    assert.deepEqual([r.status, r.texto, r.headers['content-range']], [206, trecho, cabecalho]);
  });
}

for (const id of ['nao_existe', 'colagem_editorial', 'minimalista_dados', 'fantasma', '_base']) {
  test(`comp. 8: /modelos/${id}.mp4 responde 404`, async () => {
    const r = await obter(`/modelos/${id}.mp4`);
    assert.equal(r.status, 404, r.texto);
  });
}

test('Nunca: link simbolico no lugar do exemplo.mp4 recebe 404', async (t) => {
  const video = path.join(perfis, 'arquivo_historico', 'exemplo.mp4');
  rmSync(video, { force: true });
  try {
    symlinkSync(path.join(copia.raiz, 'segredo.mp4'), video, 'file');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EPERM') throw e;
    return t.skip('o sistema nao permite criar link de arquivo (EPERM)');
  }

  const r = await obter('/modelos/arquivo_historico.mp4');

  assert.equal(r.status, 404, r.texto);
  assert.doesNotMatch(r.texto, /SEGREDO/);
});

const FUGAS = [
  '/modelos/', '/modelos/documentario_escuro', '/modelos/perfil.json', '/modelos/documentario_escuro.json',
  '/modelos/documentario_escuro/perfil.json', '/modelos/documentario_escuro/exemplo.txt',
  '/modelos/documentario_escuro/REGRAS.md', '/modelos/documentario_escuro%2Fperfil.json',
  '/modelos/documentario_escuro%2Fexemplo.txt', '/modelos/documentario_escuro%2FREGRAS.md',
  '/modelos/documentario_escuro%2Fperfil.json%00.mp4', '/modelos/documentario_escuro%2Fexemplo.mp4',
  '/modelos/..%2Fsegredo.mp4', '/modelos/..%5Csegredo.mp4', '/modelos/..%252Fsegredo.mp4',
  '/modelos/%2e%2e%2f%2e%2e%2fsegredo.mp4', '/modelos/../perfis/documentario_escuro/perfil.json',
  '/modelos/documentario_escuro.mp4%00.json', '/modelos/%E0%A4%A.mp4', '/f/perfis/documentario_escuro/perfil.json',
  '/f/perfis/documentario_escuro/exemplo.txt', '/f/assets/../perfis/documentario_escuro/REGRAS.md',
];
for (const caminho of FUGAS) {
  test(`Nunca: ${caminho} e recusado sem entregar arquivo`, async () => {
    const r = await obter(caminho);
    assert.ok([400, 403, 404].includes(r.status), `status ${r.status}`);
    assert.doesNotMatch(r.texto, /SEGREDO|proporcao_padrao|cenas_permitidas|== |^# /);
  });
}
