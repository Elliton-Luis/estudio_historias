// Revisao de seguranca: T04 regras 13 (fim), 18 e 19; T07 caractere de controle e numero gigante.
import {
  clonarNoOutroPerfil, desligarServidor, idCompleto, ligarServidor, pedir, projeto, retratar, rota,
} from './cabine_de_teste.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, test, type TestContext } from 'node:test';
import { DIR_INPUT, DIR_PROJETOS } from '../engine/caminhos.ts';
import type { ManifestoProjeto } from '../engine/contratos.ts';

const { criar, montarRoteiro, pastaDe, textoDoRoteiro, PASTA_DADOS_TESTE } = projeto;
const MANIFESTO_INVALIDO = { erro: 'Manifesto do projeto inválido.' };
const NOME_INVALIDO = { erro: 'Nome de arquivo inválido.' };
const SEGREDO = '- [ ] #1 2026-12-01 10:00 | geral | SEGREDO_DE_FORA\n';
const FORA = path.join(PASTA_DADOS_TESTE, 'fora_do_projeto');
const NOMES_FIXOS = ['manifesto.json', 'recados.md', 'audio_final.wav', 'qualidade.json', 'prompt_roteiro.txt'];
const CENA = '== a doc_citacao | 1s | texto="Frase"';

before(ligarServidor);
after(desligarServidor);

let contador = 0;
const novoProjeto = () => criar(`Seguranca ${++contador}`, [CENA]);
const arquivoDe = (m: ManifestoProjeto) => path.join(pastaDe(m), 'recados.md');
const enviar = (m: ManifestoProjeto, texto: string, alvo = 'geral') =>
  pedir('POST', rota(idCompleto(m), 'recados'), { alvo, texto });
const listar = async (m: ManifestoProjeto) => (await pedir('GET', rota(idCompleto(m), 'recados'))).json.recados;
const rodarCli = (...args: string[]) =>
  spawnSync(process.execPath, ['cabine/cli.ts', ...args], {
    cwd: path.resolve(import.meta.dirname, '..'), env: process.env, encoding: 'utf-8', timeout: 60_000,
  });

async function exigirProjetoRecusado(m: ManifestoProjeto) {
  const respostas = [
    await pedir('GET', rota(idCompleto(m))),
    await pedir('GET', rota(idCompleto(m), 'recados')),
    await enviar(m, 'invasor'),
    await pedir('POST', `${rota(idCompleto(m), 'recados')}/1/resolver`, {}),
  ];
  for (const r of respostas) assert.deepEqual([r.status, r.json], [400, MANIFESTO_INVALIDO]);
}

/** Troca o arquivo de nome fixo por um link; devolve false se o sistema nao deixa criar. */
function ligarParaFora(m: ManifestoProjeto, nome: string, alvo: string, tipo: 'file' | 'junction'): boolean {
  const caminho = path.join(pastaDe(m), nome);
  rmSync(caminho, { force: true });
  try {
    symlinkSync(alvo, caminho, tipo);
    return true;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'EPERM') return false;
    throw e;
  }
}

/** O projeto com link nao pode ficar para os outros testes. */
const apagarDepois = (t: TestContext, m: ManifestoProjeto) =>
  t.after(() => rmSync(pastaDe(m), { recursive: true, force: true }));

for (const nome of NOMES_FIXOS) {
  test(`T04 13: ${nome} como link de arquivo para fora invalida o projeto`, async (t) => {
    const m = await novoProjeto();
    apagarDepois(t, m);
    const alvo = path.join(FORA, `${contador}_${nome}`);
    mkdirSync(FORA, { recursive: true });
    const conteudo = nome === 'manifesto.json' ? readFileSync(path.join(pastaDe(m), nome), 'utf-8') : SEGREDO;
    writeFileSync(alvo, conteudo);
    if (!ligarParaFora(m, nome, alvo, 'file')) return t.skip('o sistema nao permite criar link de arquivo (EPERM)');

    await exigirProjetoRecusado(m);
    assert.equal(readFileSync(alvo, 'utf-8'), conteudo);
  });
}

// A juncao nao pede privilegio no Windows: cobre a regra onde o link de arquivo e proibido.
for (const nome of NOMES_FIXOS.filter((n) => n !== 'manifesto.json')) {
  test(`T04 13: ${nome} como juncao para uma pasta de fora invalida o projeto`, async (t) => {
    const m = await novoProjeto();
    apagarDepois(t, m);
    const alvo = path.join(FORA, `pasta_${contador}`);
    mkdirSync(alvo, { recursive: true });
    if (!ligarParaFora(m, nome, alvo, 'junction')) return t.skip('o sistema nao permite criar link (EPERM)');

    await exigirProjetoRecusado(m);
    assert.deepEqual(readdirSync(alvo), []);
  });

  test(`T04 13: ${nome} como link quebrado para fora invalida o projeto e nada e criado la`, async (t) => {
    const m = await novoProjeto();
    apagarDepois(t, m);
    const alvo = path.join(FORA, `ainda_nao_existe_${contador}`);
    if (!ligarParaFora(m, nome, alvo, 'junction')) return t.skip('o sistema nao permite criar link (EPERM)');

    await exigirProjetoRecusado(m);
    assert.equal(existsSync(alvo), false);
  });
}

const PASTA_QUEBRADA = path.join(DIR_PROJETOS, 'documentario_escuro', 'quebrado');
const NOME_QUEBRADO = 'documentario_escuro/quebrado';

/** Grava projetos/documentario_escuro/quebrado; null faz de manifesto.json uma pasta. */
function gravarQuebrado(t: TestContext, conteudo: string | null): void {
  t.after(() => rmSync(PASTA_QUEBRADA, { recursive: true, force: true }));
  const manifesto = path.join(PASTA_QUEBRADA, 'manifesto.json');
  mkdirSync(conteudo === null ? manifesto : PASTA_QUEBRADA, { recursive: true });
  if (conteudo !== null) writeFileSync(manifesto, conteudo);
}

const doQuebrado = (m: ManifestoProjeto, mudar: (copia: any) => void) => {
  const copia = structuredClone(m) as any;
  copia.id = 'quebrado';
  copia.caminhos.pasta_projeto = 'projetos/documentario_escuro/quebrado';
  mudar(copia);
  return JSON.stringify(copia);
};

const QUEBRADOS: [string, (m: ManifestoProjeto) => string | null][] = [
  ['JSON cortado', () => '{"id":'], ['vazio', () => ''], ['null', () => 'null'], ['lista', () => '[]'],
  ['objeto vazio', () => '{}'], ['sem id', (m) => doQuebrado(m, (c) => delete c.id)],
  ['sem caminhos', (m) => doQuebrado(m, (c) => delete c.caminhos)], ['que e uma pasta', () => null],
  ['com pasta_projeto de outro projeto', (m) => doQuebrado(m, (c) => (c.caminhos.pasta_projeto = m.caminhos.pasta_projeto))],
  ['com roteiro fora da pasta', (m) => doQuebrado(m, (c) => (c.caminhos.roteiro = '../../../../fora.txt'))],
];
for (const [nome, conteudo] of QUEBRADOS) {
  test(`T04 18: manifesto.json ${nome} sai da lista e aparece em projetos_invalidos`, async (t) => {
    const bom = await novoProjeto();
    gravarQuebrado(t, conteudo(bom));

    const estado = await pedir('GET', '/api/estado');
    const pulso = await pedir('GET', '/api/pulso');

    assert.deepEqual([estado.status, pulso.status], [200, 200], estado.texto);
    assert.deepEqual(estado.json.projetos_invalidos, [NOME_QUEBRADO]);
    const ids = estado.json.projetos.map((p: any) => p?.id);
    assert.ok(ids.includes(bom.id), estado.texto);
    assert.ok(!ids.includes('quebrado') && !ids.includes(undefined), JSON.stringify(ids));
    assert.ok(pulso.json.assinatura.includes(bom.id));
  });
}

test('T04 18: sem projeto quebrado, projetos_invalidos e uma lista vazia', async () => {
  await novoProjeto();
  assert.deepEqual((await pedir('GET', '/api/estado')).json.projetos_invalidos, []);
});

for (const comando of ['listar', 'recados']) {
  for (const [nome, conteudo] of [QUEBRADOS[0], QUEBRADOS.at(-1)!]) {
    test(`T04 18: cli ${comando} avisa o manifesto ${nome} e lista os outros`, async (t) => {
      const bom = await novoProjeto();
      await enviar(bom, 'recado do bom');
      gravarQuebrado(t, conteudo(bom));

      const r = rodarCli(comando);

      const saida = r.stdout + r.stderr;
      assert.equal(r.status, 0, saida);
      assert.ok(saida.includes(`Projeto ignorado, manifesto inválido: ${NOME_QUEBRADO}`), saida);
      assert.ok(r.stdout.includes(comando === 'listar' ? bom.id : 'recado do bom'), saida);
    });
  }
}

test('mesmo id em dois perfis: detalhe, recado e roteiro agem so no projeto do <perfil>/<id>', async (t) => {
  const escuro = await novoProjeto();
  const colagem = clonarNoOutroPerfil(escuro);
  apagarDepois(t, colagem);
  apagarDepois(t, escuro);
  const colagemAntes = retratar(pastaDe(colagem));

  const detalhe = await pedir('GET', rota(idCompleto(escuro)));
  const recado = await enviar(escuro, 'So no escuro.');
  const roteiro = await pedir('PUT', rota(idCompleto(escuro), 'roteiro'), {
    roteiroTexto: montarRoteiro('Roteiro trocado', [CENA]),
  });

  assert.deepEqual([detalhe.status, detalhe.json.manifesto.perfil], [200, 'documentario_escuro']);
  assert.deepEqual([recado.status, roteiro.status], [201, 200], recado.texto + roteiro.texto);
  assert.equal(roteiro.json.manifesto.perfil, 'documentario_escuro');
  assert.match(textoDoRoteiro(escuro), /Roteiro trocado/);
  assert.deepEqual(retratar(pastaDe(colagem)), colagemAntes);

  const escuroAntes = retratar(pastaDe(escuro));
  const outroDetalhe = await pedir('GET', rota(idCompleto(colagem)));
  await enviar(colagem, 'So na colagem.');
  assert.equal(outroDetalhe.json.manifesto.titulo, 'Clone de outro perfil');
  assert.deepEqual((await listar(colagem)).map((x: any) => x.texto), ['So na colagem.']);
  assert.deepEqual(retratar(pastaDe(escuro)), escuroAntes);
});

const subir = (nome: string) =>
  pedir('POST', '/api/input/upload', 'conteudo', { 'x-nome-arquivo': encodeURIComponent(nome) });
const entrada = () => (existsSync(DIR_INPUT) ? readdirSync(DIR_INPUT).sort() : []);

const NOMES_RUINS = [
  '', '.', '..', 'a'.repeat(201), 'foto.', 'foto.png.', 'foto ', 'foto.png ',
  'con', 'CON', 'nul', 'prn.txt', 'aux.png', 'Nul.tar.gz', 'com1', 'COM9.mp3', 'lpt1', 'LPT9.txt',
];
for (const nome of NOMES_RUINS) {
  test(`T04 19: upload com o nome ${JSON.stringify(nome.slice(0, 20))} (${nome.length}) recebe 400`, async () => {
    const antes = entrada();
    const r = await subir(nome);
    assert.deepEqual([r.status, r.json], [400, NOME_INVALIDO]);
    assert.deepEqual(entrada(), antes);
  });
}

for (const nome of ['a'.repeat(200), 'console.txt', 'com0', 'com10.txt', 'lpt.txt', 'meu.con.png', '.gitkeep']) {
  test(`T04 19: upload com o nome valido ${nome.slice(0, 20)} (${nome.length}) e aceito`, async () => {
    const r = await subir(nome);
    assert.equal(r.status, 200, r.texto);
    assert.ok(entrada().includes(r.json.arquivo));
  });
}

const CONTROLES = ['\x00', '\x01', '\x07', '\t', '\x1b', '\x7f', '\x9b'];
for (const c of CONTROLES) {
  const codigo = `U+${c.charCodeAt(0).toString(16).padStart(4, '0')}`;

  test(`T07: ${codigo} no texto do recado vira espaco`, async () => {
    const m = await novoProjeto();
    assert.equal((await enviar(m, `antes${c}depois`)).status, 201);
    assert.equal((await listar(m))[0].texto, 'antes depois');
    assert.ok(!readFileSync(arquivoDe(m), 'utf-8').includes(c));
  });

  test(`T07: ${codigo} no alvo recebe 400 e nada e gravado`, async () => {
    const m = await novoProjeto();
    const r = await enviar(m, 'Ajuste.', `cena:a${c}b`);
    assert.equal(r.status, 400, r.texto);
    assert.equal(existsSync(arquivoDe(m)), false);
  });
}

test('T07: controle escrito a mao no arquivo sai como espaco na CLI', async () => {
  const m = await novoProjeto();
  writeFileSync(arquivoDe(m), '- [ ] #1 2026-12-01 10:00 | geral | antes\x1b[31m\x07meio\x9bfim\x00.\n', 'utf-8');

  const r = rodarCli('recados', m.id);

  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes('antes [31m meio fim .'), JSON.stringify(r.stdout));
  assert.doesNotMatch(r.stdout, /(?![\r\n])\p{Cc}/u);
});

test('T07: linha com numero fora do limite e preservada e ignorada', async () => {
  const m = await novoProjeto();
  const fora = ['0', '9007199254740991', '9007199254740993', '9'.repeat(400)]
    .map((n) => `- [ ] #${n} 2026-12-01 10:00 | geral | fora`);
  writeFileSync(arquivoDe(m), `${fora.join('\n')}\n`, 'utf-8');

  assert.deepEqual(await listar(m), []);
  const resolucao = await pedir('POST', `${rota(idCompleto(m), 'recados')}/9007199254740991/resolver`, {});
  assert.equal(resolucao.status, 404);
  assert.equal((await enviar(m, 'Novo.')).json.recado.numero, 1);

  const linhas = readFileSync(arquivoDe(m), 'utf-8').split(/\r?\n/).filter(Boolean);
  assert.deepEqual(linhas.slice(0, 4), fora);
  assert.equal(linhas.length, 5);
});

test('T07: o maior numero dentro do limite ainda e um recado', async () => {
  const m = await novoProjeto();
  writeFileSync(arquivoDe(m), '- [ ] #9007199254740990 2026-12-01 10:00 | geral | limite\n', 'utf-8');
  assert.deepEqual((await listar(m)).map((x: any) => x.numero), [9007199254740990]);
});
