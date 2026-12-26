// T04 comp. 12 (moldura), 15 (erro de leitura) e 16 (ateEtapa).
import {
  desligarServidor, esperarFimDaTarefa, idCompleto, ligarServidor, pedir, porta, projeto, rota,
} from './cabine_de_teste.ts';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import http from 'node:http';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { Readable } from 'node:stream';
import { after, before, test, type TestContext } from 'node:test';
import { DIR_ASSETS } from '../engine/caminhos.ts';

const { criar, ler, mudarManifesto, textoDoManifesto } = projeto;
const CENA = '== a doc_citacao | 1s | texto="Frase"';

before(ligarServidor);
after(desligarServidor);

type Crua = { status: number; headers: http.IncomingHttpHeaders; texto: string; cortada: boolean };

/** Devolve também os cabeçalhos e diz se a conexão fechou antes do fim da resposta. */
function pedirCru(metodo: string, caminho: string, headers: Record<string, string> = {}): Promise<Crua> {
  return new Promise((ok) => {
    const pedido = http.request({ host: '127.0.0.1', port: porta, method: metodo, path: caminho, headers, agent: false });
    // Estourar o prazo não conta como fechamento feito pelo servidor.
    let expirou = false;
    pedido.setTimeout(5_000, () => {
      expirou = true;
      pedido.destroy();
    });
    pedido.on('error', () => ok({ status: 0, headers: {}, texto: '', cortada: !expirou }));
    pedido.on('response', (res) => {
      let texto = '';
      res.on('data', (d) => (texto += d));
      res.on('error', () => {});
      res.on('close', () => ok({ status: res.statusCode!, headers: res.headers, texto, cortada: !res.complete && !expirou }));
    });
    pedido.end();
  });
}

const RESPOSTAS: { nome: string; status: number; metodo: string; caminho: string; headers?: Record<string, string> }[] = [
  { nome: 'pagina', status: 200, metodo: 'GET', caminho: '/' },
  { nome: 'JSON', status: 200, metodo: 'GET', caminho: '/api/pulso' },
  { nome: 'arquivo de /f/', status: 200, metodo: 'GET', caminho: '/f/assets/fontes/LICENCA.txt' },
  { nome: 'trecho de /f/', status: 206, metodo: 'GET', caminho: '/f/assets/fontes/LICENCA.txt', headers: { Range: 'bytes=0-3' } },
  { nome: '403 de Host', status: 403, metodo: 'GET', caminho: '/', headers: { Host: 'site-malicioso.com' } },
  { nome: '403 de Origin', status: 403, metodo: 'POST', caminho: '/api/config', headers: { Origin: 'null' } },
  { nome: '403 de pasta', status: 403, metodo: 'GET', caminho: '/f/package.json' },
  { nome: '404 de rota', status: 404, metodo: 'GET', caminho: '/rota_que_nao_existe' },
  { nome: '404 de arquivo', status: 404, metodo: 'GET', caminho: '/f/assets/nao_existe.png' },
  { nome: '400 de id', status: 400, metodo: 'GET', caminho: '/api/projetos/a..b' },
];
for (const caso of RESPOSTAS) {
  test(`comp. 12: ${caso.nome} proibe moldura`, async () => {
    const r = await pedirCru(caso.metodo, caso.caminho, caso.headers);
    assert.deepEqual(
      [r.status, r.headers['x-frame-options'], r.headers['content-security-policy']],
      [caso.status, 'DENY', "frame-ancestors 'none'"],
    );
  });
}

// Troca fs.createReadStream (vale no Windows e no Linux): não há trava de arquivo portável.
function quebrarLeitura(t: TestContext, nome: string, criarFluxo: (original: any, args: any[]) => Readable) {
  const fs = createRequire(import.meta.url)('node:fs');
  const original = fs.createReadStream;
  fs.createReadStream = (...args: any[]) => (String(args[0]).endsWith(nome) ? criarFluxo(original, args) : original(...args));
  syncBuiltinESMExports();
  t.after(() => {
    fs.createReadStream = original;
    syncBuiltinESMExports();
  });
  writeFileSync(path.join(DIR_ASSETS, 'imagens', nome), '0123456789');
}

const sumiuAntesDeAbrir = (original: any, [arquivo, opcoes]: any[]) => original(`${arquivo}.sumiu`, opcoes);

for (const [nome, headers] of [['inteiro', {}], ['em trecho', { Range: 'bytes=0-3' }]] as const) {
  test(`comp. 15: arquivo ${nome} que falha antes de enviar responde 500 e a Cabine continua`, async (t) => {
    quebrarLeitura(t, 'sumido.txt', sumiuAntesDeAbrir);

    const r = await pedirCru('GET', '/f/assets/imagens/sumido.txt', headers);

    assert.equal(r.status, 500);
    assert.equal((await pedir('GET', '/api/pulso')).status, 200);
  });
}

test('comp. 15: falha no meio do envio fecha a conexao e a Cabine continua', async (t) => {
  quebrarLeitura(t, 'metade.txt', () => {
    let enviou = false;
    return new Readable({
      read() {
        if (enviou) return;
        enviou = true;
        this.push('01234');
        setImmediate(() => this.destroy(new Error('arquivo travado')));
      },
    });
  });

  const r = await pedirCru('GET', '/f/assets/imagens/metade.txt');

  assert.equal(r.cortada, true);
  assert.equal((await pedir('GET', '/api/pulso')).status, 200);
});

async function criarSemAudio(titulo: string) {
  const m = await criar(titulo, [CENA]);
  mudarManifesto(m, (atual) => { atual.modo_voz = 'externo'; });
  return ler(m.id);
}

for (const ateEtapa of ['tudo', '', 'PREVIA', 1]) {
  test(`comp. 16: ateEtapa ${JSON.stringify(ateEtapa)} recebe 400 sem comecar tarefa`, async () => {
    const m = await criarSemAudio(`Etapa ruim ${JSON.stringify(ateEtapa)}`);
    const antes = textoDoManifesto(m);

    const r = await pedir('POST', rota(idCompleto(m), 'executar'), { ateEtapa });

    assert.deepEqual([r.status, r.json], [400, { erro: 'Etapa inválida.' }]);
    assert.equal((await pedir('GET', rota(idCompleto(m)))).json.tarefaAtiva, null);
    assert.equal(textoDoManifesto(m), antes);
  });
}

const ETAPAS_ACEITAS = [
  { corpo: { ateEtapa: 'previa' }, tarefa: 'previa' },
  { corpo: { ateEtapa: 'final' }, tarefa: 'final' },
  { corpo: {}, tarefa: 'previa' },
  { corpo: { ateEtapa: null }, tarefa: 'previa' },
];
for (const [i, caso] of ETAPAS_ACEITAS.entries()) {
  test(`comp. 16: corpo ${JSON.stringify(caso.corpo)} comeca a tarefa ${caso.tarefa}`, async () => {
    const m = await criarSemAudio(`Etapa boa ${i}`);

    const r = await pedir('POST', rota(idCompleto(m), 'executar'), caso.corpo);
    await esperarFimDaTarefa(idCompleto(m));

    assert.deepEqual([r.status, r.json.tarefa], [202, caso.tarefa]);
  });
}
