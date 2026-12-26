// T07 comp. 1 a 4, 6, 7 e o "Nunca" dos recados, pelas rotas da Cabine.
import {
  abrirPedido, clonarNoOutroPerfil, desligarServidor, idCompleto, ligarServidor, pedir, projeto, retratar, rota,
} from './cabine_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import type { ManifestoProjeto } from '../engine/contratos.ts';

const { criar, pastaDe } = projeto;
const NAO_ENCONTRADO = { erro: 'Recado não encontrado.' };

before(ligarServidor);
after(desligarServidor);

let contador = 0;
const novoProjeto = () => criar(`Recados ${++contador}`, ['== a doc_citacao | 1s | texto="Frase"']);
const arquivoDe = (m: ManifestoProjeto) => path.join(pastaDe(m), 'recados.md');
const linhasDe = (m: ManifestoProjeto) =>
  existsSync(arquivoDe(m)) ? readFileSync(arquivoDe(m), 'utf-8').split(/\r?\n/).filter(Boolean) : [];
const enviar = (m: ManifestoProjeto, texto: unknown, alvo: unknown = 'geral') =>
  pedir('POST', rota(idCompleto(m), 'recados'), { alvo, texto });
const listar = async (m: ManifestoProjeto) => (await pedir('GET', rota(idCompleto(m), 'recados'))).json.recados;
const resolver = (m: ManifestoProjeto, numero: number | string) =>
  pedir('POST', `${rota(idCompleto(m), 'recados')}/${numero}/resolver`, {});
const pulso = async () => (await pedir('GET', '/api/pulso')).json.assinatura as string;

test('comp. 1 e 2: o POST responde 201 com o recado e grava uma linha no formato', async () => {
  const m = await novoProjeto();

  const r = await enviar(m, 'Troque a foto.', 'cena:abertura');

  assert.equal(r.status, 201);
  const { criado_em, ...recado } = r.json.recado;
  assert.deepEqual(recado, { numero: 1, alvo: 'cena:abertura', texto: 'Troque a foto.', resolvido: false });
  assert.match(criado_em, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  assert.deepEqual(linhasDe(m), [`- [ ] #1 ${criado_em} | cena:abertura | Troque a foto.`]);
});

for (const alvo of ['geral', 'cena:abertura', 'roteiro', 'video:00:00', 'video:12:34', 'arquivo:foto_1.png']) {
  test(`comp. 1: o alvo ${alvo} e aceito e volta igual na lista`, async () => {
    const m = await novoProjeto();
    assert.equal((await enviar(m, 'Ajuste.', alvo)).status, 201);
    assert.deepEqual((await listar(m)).map((x: any) => [x.alvo, x.texto]), [[alvo, 'Ajuste.']]);
  });
}

const ALVOS_INVALIDOS: unknown[] = [
  undefined, null, 7, '', 'outro', 'Geral', 'geral:x', 'cena', 'cena:', 'arquivo:', 'video:', 'video:abc', 'video:90',
  'roteiro | geral', 'cena:a | falso', 'cena:a\n- [ ] #9 2026-01-01 00:00 | geral | falso', 'arquivo:a\r\nb',
];
for (const alvo of ALVOS_INVALIDOS) {
  test(`comp. 2: o alvo ${JSON.stringify(alvo)} recebe 400 e nada e gravado`, async () => {
    const m = await novoProjeto();
    const r = await pedir('POST', rota(idCompleto(m), 'recados'), { alvo, texto: 'Ajuste.' });
    assert.equal(r.status, 400, r.texto);
    assert.equal(existsSync(arquivoDe(m)), false);
  });
}

const TEXTOS_INVALIDOS: [string, unknown][] = [
  ['ausente', undefined], ['null', null], ['numero', 5], ['lista', ['a']], ['objeto', { a: 1 }], ['vazio', ''],
  ['so espacos', '   '], ['so quebras de linha', '\r\n\n'], ['com 1001 caracteres', 'a'.repeat(1001)],
];
for (const [nome, texto] of TEXTOS_INVALIDOS) {
  test(`comp. 2: texto ${nome} recebe 400 e nada e gravado`, async () => {
    const m = await novoProjeto();
    const r = await enviar(m, texto);
    assert.equal(r.status, 400, r.texto);
    assert.equal(existsSync(arquivoDe(m)), false);
  });
}

test('comp. 2: corpo que nao e JSON recebe 400 e nada e gravado', async () => {
  const m = await novoProjeto();
  const r = await pedir('POST', rota(idCompleto(m), 'recados'), '{alvo');
  assert.equal(r.status, 400, r.texto);
  assert.equal(existsSync(arquivoDe(m)), false);
});

test('comp. 2: texto com exatamente 1000 caracteres e aceito inteiro', async () => {
  const m = await novoProjeto();
  assert.equal((await enviar(m, 'a'.repeat(1000))).status, 201);
  assert.equal((await listar(m))[0].texto, 'a'.repeat(1000));
});

test('comp. 2: a barra vertical no texto e aceita e volta igual', async () => {
  const m = await novoProjeto();
  assert.equal((await enviar(m, 'Use A | B | geral |', 'roteiro')).status, 201);
  assert.deepEqual((await listar(m)).map((x: any) => [x.alvo, x.texto]), [['roteiro', 'Use A | B | geral |']]);
});

for (const [nome, quebra] of [['LF', '\n'], ['CRLF', '\r\n'], ['CR', '\r']]) {
  test(`comp. 2: quebra de linha ${nome} vira espaco`, async () => {
    const m = await novoProjeto();
    assert.equal((await enviar(m, `antes${quebra}depois`)).status, 201);
    assert.match((await listar(m))[0].texto, /^antes {1,2}depois$/);
    assert.equal(linhasDe(m).length, 1);
  });
}

test('comp. 2: texto que imita outro recado em Markdown fica numa linha so', async () => {
  const m = await novoProjeto();
  const falso = 'ok\n- [x] #99 2026-01-01 00:00 | geral | falso\r\n# Titulo\n- [ ] #100 2026-01-01 00:00 | roteiro | outro';

  assert.equal((await enviar(m, falso)).status, 201);

  assert.equal(linhasDe(m).length, 1);
  assert.deepEqual((await listar(m)).map((x: any) => [x.numero, x.resolvido]), [[1, false]]);
  assert.equal((await enviar(m, 'Segundo.')).json.recado.numero, 2);
});

test('comp. 3: sem arquivo a lista e vazia e o GET nao cria o arquivo', async () => {
  const m = await novoProjeto();
  const r = await pedir('GET', rota(idCompleto(m), 'recados'));
  assert.deepEqual([r.status, r.json], [200, { recados: [] }]);
  assert.equal(existsSync(arquivoDe(m)), false);
});

test('comp. 3 e 4: resolver responde 200, marca [x] e o recado vai para depois dos abertos', async () => {
  const m = await novoProjeto();
  for (const texto of ['um', 'dois', 'tres']) await enviar(m, texto);

  assert.equal((await resolver(m, 1)).status, 200);

  const recados = await listar(m);
  assert.deepEqual(recados.map((x: any) => x.resolvido), [false, false, true]);
  assert.equal(recados[2].numero, 1);
  assert.deepEqual(linhasDe(m).map((l) => l.slice(0, 8)).sort(), ['- [ ] #2', '- [ ] #3', '- [x] #1']);
});

for (const numero of [0, 2, 99]) {
  test(`comp. 4: resolver o numero inexistente ${numero} recebe 404 e nao muda o arquivo`, async () => {
    const m = await novoProjeto();
    await enviar(m, 'um');
    const antes = readFileSync(arquivoDe(m), 'utf-8');

    const r = await resolver(m, numero);

    assert.deepEqual([r.status, r.json], [404, NAO_ENCONTRADO]);
    assert.equal(readFileSync(arquivoDe(m), 'utf-8'), antes);
  });
}

test('comp. 4: resolver sem nenhum arquivo de recados recebe 404 e nao cria o arquivo', async () => {
  const m = await novoProjeto();
  const r = await resolver(m, 1);
  assert.deepEqual([r.status, r.json], [404, NAO_ENCONTRADO]);
  assert.equal(existsSync(arquivoDe(m)), false);
});

for (const numero of ['abc', '-1', '1.5', '1e0', '0x1']) {
  test(`comp. 4: resolver o numero invalido "${numero}" e recusado e nao muda o arquivo`, async () => {
    const m = await novoProjeto();
    await enviar(m, 'um');
    const antes = readFileSync(arquivoDe(m), 'utf-8');

    const r = await resolver(m, numero);

    assert.ok([400, 404].includes(r.status), `${r.status} ${r.texto}`);
    assert.equal(readFileSync(arquivoDe(m), 'utf-8'), antes);
  });
}

test('comp. 6: linhas escritas a mao fora do formato ficam no arquivo e fora da lista', async () => {
  const m = await novoProjeto();
  const soltas = ['# Notas do agente', 'Lembrar da trilha.', '- [ ] sem numero', '- [ ] #abc | geral | torto'];
  const valida = '- [x] #7 2026-12-01 10:00 | roteiro | Antigo.';
  writeFileSync(arquivoDe(m), [...soltas, valida].join('\n'), 'utf-8');

  const novo = (await enviar(m, 'Novo.')).json.recado;
  await resolver(m, novo.numero);

  assert.equal(novo.numero, 8);
  assert.deepEqual((await listar(m)).map((x: any) => x.numero).sort(), [7, 8]);
  assert.deepEqual(linhasDe(m), [...soltas, valida, `- [x] #8 ${novo.criado_em} | geral | Novo.`]);
});

test('comp. 1 e 3: o agente edita o arquivo com CRLF e a lista reflete a edicao', async () => {
  const m = await novoProjeto();
  writeFileSync(arquivoDe(m), '- [x] #1 2026-12-01 10:00 | geral | Feito.\r\n- [ ] #2 2026-12-01 10:01 | cena:a | Falta.\r\n', 'utf-8');

  assert.deepEqual(await listar(m), [
    { numero: 2, criado_em: '2026-12-01 10:01', alvo: 'cena:a', texto: 'Falta.', resolvido: false },
    { numero: 1, criado_em: '2026-12-01 10:00', alvo: 'geral', texto: 'Feito.', resolvido: true },
  ]);
});

test('comp. 6: o numero nao se repete depois de resolver o ultimo', async () => {
  const m = await novoProjeto();
  await enviar(m, 'um');
  await enviar(m, 'dois');
  await resolver(m, 2);
  assert.equal((await enviar(m, 'tres')).json.recado.numero, 3);
});

test('Nunca: recados que chegam juntos sao todos gravados, com numeros diferentes', async () => {
  const m = await novoProjeto();
  const textos = Array.from({ length: 12 }, (_, i) => `recado ${i}`);

  const respostas = await Promise.all(textos.map((t) => enviar(m, t)));

  assert.deepEqual(respostas.map((r) => r.status), Array(12).fill(201));
  const recados = await listar(m);
  assert.deepEqual(recados.map((x: any) => x.texto).sort(), [...textos].sort());
  assert.deepEqual(recados.map((x: any) => x.numero).sort((a: number, b: number) => a - b), textos.map((_, i) => i + 1));
});

test('Nunca: dois recados com os corpos abertos ao mesmo tempo sao gravados', async () => {
  const m = await novoProjeto();
  const corpo = (texto: string) => JSON.stringify({ alvo: 'geral', texto });
  const [a, b] = [corpo('primeiro'), corpo('segundo')];
  const abertoA = await abrirPedido('POST', rota(idCompleto(m), 'recados'), a.slice(0, 5));
  const abertoB = await abrirPedido('POST', rota(idCompleto(m), 'recados'), b.slice(0, 5));

  const respostas = await Promise.all([abertoB.terminar(b.slice(5)), abertoA.terminar(a.slice(5))]);

  assert.deepEqual(respostas.map((r) => r.status), [201, 201]);
  assert.deepEqual((await listar(m)).map((x: any) => x.texto).sort(), ['primeiro', 'segundo']);
});

test('comp. 2: o recado entra mesmo com o projeto ocupado por outra operacao', async () => {
  const m = await novoProjeto();
  const ocupante = await abrirPedido('PUT', rota(idCompleto(m), 'roteiro'), '{');

  const r = await enviar(m, 'Durante o render.');
  await ocupante.terminar('}');

  assert.equal(r.status, 201, r.texto);
});

test('Nunca: criar e resolver recado nao muda roteiro, manifesto nem video', async () => {
  const m = await novoProjeto();
  const semRecados = () => retratar(pastaDe(m)).filter((item) => !item.startsWith('recados.md'));
  const antes = semRecados();

  assert.equal((await enviar(m, 'Troque o roteiro e gere o video.', 'roteiro')).status, 201);
  await resolver(m, 1);
  const depois = await pedir('GET', rota(idCompleto(m)));

  assert.deepEqual(semRecados(), antes);
  assert.equal(depois.json.tarefaAtiva, null);
});

test('comp. 1: o mesmo id em dois perfis tem recados separados', async () => {
  const escuro = await novoProjeto();
  const colagem = clonarNoOutroPerfil(escuro);

  await enviar(escuro, 'So no escuro.');

  assert.equal(existsSync(arquivoDe(colagem)), false);
  assert.deepEqual(await listar(colagem), []);
  assert.equal((await resolver(colagem, 1)).status, 404);
});

test('T04 nas rotas novas: outra origem recebe 403 e nada e gravado', async () => {
  const m = await novoProjeto();
  const r = await pedir('POST', rota(idCompleto(m), 'recados'), { alvo: 'geral', texto: 'invasor' }, { Origin: 'http://site-malicioso.com' });
  assert.equal(r.status, 403);
  assert.equal(existsSync(arquivoDe(m)), false);
});

test('T04 nas rotas novas: id com .. recebe 400', async () => {
  const pedidos = [
    await pedir('GET', rota('../x', 'recados')),
    await pedir('POST', rota('../x', 'recados'), { alvo: 'geral', texto: 'x' }),
    await pedir('POST', `${rota('../x', 'recados')}/1/resolver`, {}),
  ];
  assert.deepEqual(pedidos.map((r) => [r.status, r.json.erro]), Array(3).fill([400, 'Identificador de projeto inválido.']));
});

test('comp. 7: recado novo e recado resolvido mudam o pulso, e a leitura nao muda', async () => {
  const m = await novoProjeto();
  const inicial = await pulso();

  await enviar(m, 'um');
  const comRecado = await pulso();
  await listar(m);
  const depoisDaLeitura = await pulso();
  await resolver(m, 1);
  const comResolvido = await pulso();

  assert.notEqual(comRecado, inicial);
  assert.equal(depoisDaLeitura, comRecado);
  assert.notEqual(comResolvido, comRecado);
});

test('comp. 7: o pulso muda quando o agente cria e edita o arquivo', async () => {
  const m = await novoProjeto();
  const inicial = await pulso();

  writeFileSync(arquivoDe(m), '- [ ] #1 2026-12-01 10:00 | geral | Um.\n', 'utf-8');
  const criado = await pulso();
  writeFileSync(arquivoDe(m), '- [x] #1 2026-12-01 10:00 | geral | Um, feito.\n', 'utf-8');
  const editado = await pulso();

  assert.notEqual(criado, inicial);
  assert.notEqual(editado, criado);
});
