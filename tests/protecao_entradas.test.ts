// T04 comp. 4: identificadores de projeto.  E o "Nunca": conteúdo do .env fora das respostas.
import {
  clonarNoOutroPerfil, corpoDeMidia, desligarServidor, esperarFimDaTarefa, idCompleto, ligarServidor, pedir, projeto, rota,
} from './cabine_de_teste.ts';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';

const INVALIDO = 'Identificador de projeto inválido.';
const { criar, ler, mudarManifesto, textoDoManifesto, PASTA_DADOS_TESTE } = projeto;

before(ligarServidor);
after(desligarServidor);

const IDS_INVALIDOS = [
  '..', '../x', 'documentario_escuro/../colagem_editorial/x', 'documentario_escuro\\x', '..\\x',
  'a..b', '/documentario_escuro/x', 'C:/x', 'c:x', 'x\0y',
];
for (const id of IDS_INVALIDOS) {
  test(`comp. 4: a engine recusa o id ${JSON.stringify(id)}`, () => {
    assert.throws(() => ler(id), { message: INVALIDO });
  });
}

// '..' sozinho não chega por HTTP: o próprio parser de URL o resolve.
for (const id of IDS_INVALIDOS.filter((i) => i !== '..')) {
  test(`comp. 4: a Cabine responde 400 ao id ${JSON.stringify(id)}`, async () => {
    const r = await pedir('GET', rota(id));
    assert.deepEqual([r.status, r.json], [400, { erro: INVALIDO }]);
  });
}

test('comp. 4: id invalido recebe 400 tambem nas rotas que gravam', async () => {
  const pedidos = [
    await pedir('PUT', rota('../x', 'roteiro'), { roteiroTexto: 'x' }),
    await pedir('POST', rota('../x', 'audio')),
    await pedir('POST', rota('../x', 'midia'), corpoDeMidia('https://fotos.teste/a.png')),
    await pedir('POST', rota('../x', 'executar'), {}),
    await pedir('POST', rota('../x', 'aprovar'), {}),
  ];
  assert.deepEqual(pedidos.map((r) => [r.status, r.json.erro]), Array(5).fill([400, INVALIDO]));
});

test('comp. 4: <perfil>/<id> abre exatamente aquele projeto, com o mesmo id em dois perfis', async () => {
  const escuro = await criar('Mesmo id', ['== a doc_citacao | 1s | texto="Frase"']);
  const colagem = clonarNoOutroPerfil(escuro);

  assert.equal(ler(idCompleto(escuro)).perfil, 'documentario_escuro');
  assert.equal(ler(idCompleto(colagem)).perfil, 'colagem_editorial');
  const r = await pedir('GET', rota(idCompleto(escuro)));
  assert.deepEqual([r.status, r.json.manifesto.perfil], [200, 'documentario_escuro']);
});

async function criarGemeosSemAudio(titulo: string) {
  const escuro = await criar(titulo, ['== a doc_citacao | 1s | texto="Frase"']);
  mudarManifesto(escuro, (m) => { m.modo_voz = 'externo'; m.status = 'em_producao'; });
  return { escuro: ler(idCompleto(escuro)), colagem: clonarNoOutroPerfil(ler(escuro.id)) };
}

test('comp. 4: executar mexe so no projeto do perfil pedido', async () => {
  const { escuro, colagem } = await criarGemeosSemAudio('Executa certo');
  const colagemAntes = textoDoManifesto(colagem);

  const r = await pedir('POST', rota(idCompleto(escuro), 'executar'), {});
  await esperarFimDaTarefa(idCompleto(escuro));

  assert.equal(r.status, 202);
  assert.equal(ler(idCompleto(escuro)).status, 'aguardando_audio');
  assert.equal(textoDoManifesto(colagem), colagemAntes);
});

test('comp. 4 e 10: aprovar opera e registra o erro so no projeto do perfil pedido', async () => {
  const { escuro, colagem } = await criarGemeosSemAudio('Aprova certo');
  const colagemAntes = textoDoManifesto(colagem);

  await pedir('POST', rota(idCompleto(escuro), 'aprovar'), {});
  const depois = await esperarFimDaTarefa(idCompleto(escuro));
  const outro = await pedir('GET', rota(idCompleto(colagem)));

  assert.equal(depois.erroUltimaTarefa, 'O projeto ainda não tem vídeo final. Resolva a pendência e gere o vídeo antes de aprovar.');
  assert.equal(outro.json.erroUltimaTarefa, null);
  assert.equal(textoDoManifesto(colagem), colagemAntes);
});

test('Nunca: nenhuma resposta traz o conteudo de um .env', async () => {
  const marca = 'SEGREDO_DE_MENTIRA_T04';
  writeFileSync(path.join(PASTA_DADOS_TESTE, '.env'), `CHAVE=${marca}\n`);
  const m = await criar('Sem segredo', ['== a doc_citacao | 1s | texto="Frase"']);

  const respostas = [
    await pedir('GET', '/f/.env'),
    await pedir('GET', '/f/assets%2F..%2F.env'),
    await pedir('GET', '/f/projetos/..%2F.env'),
    await pedir('GET', rota('../.env')),
    await pedir('POST', rota(idCompleto(m), 'midia'), corpoDeMidia('local://assets/../.env')),
    await pedir('GET', '/api/estado'),
  ];

  assert.deepEqual(respostas.filter((r) => r.texto.includes(marca)), []);
});
