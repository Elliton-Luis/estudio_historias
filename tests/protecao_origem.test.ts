// T04 comp. 1 a 3: a Cabine só atende o endereço local e só obedece à própria origem.
import { desligarServidor, ligarServidor, pedir, porta } from './cabine_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { ARQ_CONFIG_CABINE, DIR_INPUT, DIR_PROJETOS } from '../engine/caminhos.ts';

const HOST_RECUSADO = { erro: 'Acesso permitido só pelo endereço local da Cabine.' };
const ORIGEM_RECUSADA = { erro: 'Pedido de outra origem recusado.' };

before(ligarServidor);
after(desligarServidor);

const HOSTS_LOCAIS = ['localhost', 'localhost:3000', '127.0.0.1', '127.0.0.1:65535', '[::1]', '[::1]:3000', 'LOCALHOST:3000', 'LocalHost'];
for (const host of HOSTS_LOCAIS) {
  test(`comp. 1: Host "${host}" e aceito`, async () => {
    assert.equal((await pedir('GET', '/api/pulso', undefined, { Host: host })).status, 200);
  });
}

const HOSTS_ESTRANHOS = [
  'site-malicioso.com', 'site-malicioso.com:3000', 'localhost.site-malicioso.com', '127.0.0.1.site-malicioso.com',
  'localhost@site-malicioso.com', '127.0.0.2', '0.0.0.0', '[::2]:3000',
];
for (const host of HOSTS_ESTRANHOS) {
  test(`comp. 1: Host "${host}" recebe 403`, async () => {
    const r = await pedir('GET', '/api/estado', undefined, { Host: host });
    assert.deepEqual([r.status, r.json], [403, HOST_RECUSADO]);
  });
}

const ROTAS: [string, string][] = [
  ['GET', '/'], ['GET', '/api/pulso'], ['GET', '/f/assets/fontes/LICENCA.txt'], ['GET', '/rota_que_nao_existe'],
  ['POST', '/api/config'], ['PUT', '/api/projetos/x/roteiro'], ['DELETE', '/api/projetos/x'], ['OPTIONS', '/api/config'],
];
for (const [metodo, caminho] of ROTAS) {
  test(`comp. 1: Host estranho recebe 403 em ${metodo} ${caminho}`, async () => {
    const r = await pedir(metodo, caminho, undefined, { Host: 'site-malicioso.com' });
    assert.deepEqual([r.status, r.json], [403, HOST_RECUSADO]);
  });
}

// Socket bruto: o cliente HTTP do Node troca um Host vazio ou ausente pelo endereço do destino.
const pedirCru = (linhas: string[]) =>
  new Promise<string>((ok, falhar) => {
    const pedido = ['GET /api/pulso HTTP/1.1', ...linhas, 'Connection: close', '', ''].join('\r\n');
    const s = net.connect(porta, '127.0.0.1', () => s.write(pedido));
    let texto = '';
    s.on('data', (d) => (texto += d));
    s.on('end', () => ok(texto));
    s.on('error', falhar);
  });

test('comp. 1: Host vazio recebe 403', async () => {
  const resposta = await pedirCru(['Host:']);
  assert.match(resposta, /^HTTP\/1\.1 403 /);
  assert.ok(resposta.includes(JSON.stringify(HOST_RECUSADO)), resposta);
});

test('comp. 1: HTTP/1.1 sem Host recebe o 400 do proprio Node', async () => {
  assert.match(await pedirCru([]), /^HTTP\/1\.1 400 /);
});

test('comp. 2: Origin igual a http:// mais o Host e aceito, e sem Origin tambem', async () => {
  const pares = [`127.0.0.1:${porta}`, `localhost:${porta}`, `[::1]:${porta}`];
  for (const host of pares) {
    const r = await pedir('POST', '/api/config', {}, { Host: host, Origin: `http://${host}` });
    assert.equal(r.status, 200, host);
  }
  assert.equal((await pedir('POST', '/api/config', {})).status, 200);
});

test('comp. 2: Origin com maiusculas diferentes das do Host e aceito', async () => {
  const pares = [[`localhost:${porta}`, `HTTP://LOCALHOST:${porta}`], [`LocalHost:${porta}`, `http://localhost:${porta}`]];
  for (const [host, origem] of pares) {
    const r = await pedir('POST', '/api/config', {}, { Host: host, Origin: origem });
    assert.equal(r.status, 200, origem);
  }
});

const ORIGENS_ESTRANHAS: [string, () => string][] = [
  ['outro site', () => 'http://site-malicioso.com'],
  ['null', () => 'null'],
  ['vazia', () => ''],
  ['https', () => `https://127.0.0.1:${porta}`],
  ['outra porta', () => `http://127.0.0.1:${porta + 1}`],
  ['sem a porta', () => 'http://127.0.0.1'],
  ['outro nome local que o do Host', () => `http://localhost:${porta}`],
  ['prefixo do Host', () => `http://127.0.0.1:${porta}.site-malicioso.com`],
];
for (const [nome, origem] of ORIGENS_ESTRANHAS) {
  test(`comp. 2: POST com Origin ${nome} recebe 403 e nao grava`, async () => {
    rmSync(ARQ_CONFIG_CABINE, { force: true });
    const r = await pedir('POST', '/api/config', { perfil_padrao: 'invasor' }, { Origin: origem() });
    assert.deepEqual([r.status, r.json], [403, ORIGEM_RECUSADA]);
    assert.equal(existsSync(ARQ_CONFIG_CABINE), false);
  });
}

for (const metodo of ['PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
  test(`comp. 2: ${metodo} de outra origem recebe 403`, async () => {
    const r = await pedir(metodo, '/api/projetos/x/roteiro', undefined, { Origin: 'http://site-malicioso.com' });
    assert.deepEqual([r.status, r.json], [403, ORIGEM_RECUSADA]);
  });
}

test('comp. 2: GET e HEAD com outra Origin nao sao recusados', async () => {
  const cabecalhos = { Origin: 'http://site-malicioso.com' };
  assert.equal((await pedir('GET', '/api/pulso', undefined, cabecalhos)).status, 200);
  assert.notEqual((await pedir('HEAD', '/api/pulso', undefined, cabecalhos)).status, 403);
});

test('comp. 3: a recusa chega sem o servidor esperar o corpo', async (t) => {
  const pedido = http.request({
    host: '127.0.0.1', port: porta, method: 'POST', path: '/api/input/upload', agent: false,
    headers: { Origin: 'http://site-malicioso.com', 'Content-Length': '1000' },
  });
  t.after(() => pedido.destroy());
  pedido.on('error', () => {});
  pedido.flushHeaders();

  const status = await new Promise((ok) => {
    const prazo = setTimeout(() => ok('sem resposta: esperou o corpo'), 5_000);
    pedido.on('response', (res) => {
      clearTimeout(prazo);
      ok(res.statusCode);
    });
  });

  assert.equal(status, 403);
});

test('comp. 3: upload e limpeza de outra origem nao mexem no disco', async () => {
  const marca = path.join(DIR_PROJETOS, 'marca.txt');
  writeFileSync(marca, 'fica');
  const origem = { Origin: 'http://site-malicioso.com' };

  const upload = await pedir('POST', '/api/input/upload', 'conteudo', { ...origem, 'x-nome-arquivo': 'invasor.txt' });
  const limpeza = await pedir('POST', '/api/limpeza', { escopos: ['projetos_e_outputs'], confirmacao: 'CONFIRMAR_LIMPEZA' }, origem);

  assert.deepEqual([upload.status, limpeza.status], [403, 403]);
  assert.equal(existsSync(path.join(DIR_INPUT, 'invasor.txt')), false);
  assert.equal(existsSync(marca), true);
});
