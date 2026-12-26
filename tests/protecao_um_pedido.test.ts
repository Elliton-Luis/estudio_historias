// T04 comp. 6 a 9: um pedido por vez em cada projeto. O teste segura o corpo ou o download.
import {
  abrirPedido, chamadasDeRede, clonarNoOutroPerfil, corpoDeMidia, criarSinal, desligarServidor, dublarRede,
  esperarFimDaTarefa, idCompleto, imagemPng, ligarServidor, pedir, projeto, retratar, rota,
} from './cabine_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, test, type TestContext } from 'node:test';
import { DIR_OUTPUT } from '../engine/caminhos.ts';
import type { ManifestoProjeto } from '../engine/contratos.ts';

const { criar, ler, mudarManifesto, pastaDe, montarRoteiro, textoDoManifesto } = projeto;
const { calcularAssinaturaFinal } = await import('../engine/ciclo/assinatura_final.ts');
const OCUPADO = { erro: 'Aguarde a tarefa em andamento terminar.' };
const CENA = '== a doc_citacao | 1s | texto="Frase"';
const RAPIDA = corpoDeMidia('https://fotos.teste/rapida.png');
const LENTA = corpoDeMidia('https://fotos.teste/lenta.png');
const PRAZO = { timeout: 90_000 };

before(ligarServidor);
after(desligarServidor);

/** Segura o download lento e a busca de imagem das tarefas até o teste liberar. */
function segurarRede(t: TestContext) {
  const download = criarSinal<Response>();
  const busca = criarSinal<Response>();
  dublarRede((url) => {
    if (url.pathname === '/lenta.png') return download.promessa;
    if (url.hostname === 'commons.wikimedia.org') return busca.promessa;
    return url.hostname === 'fotos.teste' ? imagemPng() : Response.json({});
  });
  const liberar = () => {
    download.liberar(imagemPng('foto lenta'));
    busca.liberar(Response.json({}));
  };
  t.after(liberar);
  return { liberar, falharDownload: () => download.liberar(new Response('', { status: 500 })) };
}

const comBusca = (titulo: string) => criar(titulo, ['== a doc_foto_cheia | 1s | busca_imagem="ponte velha"']);
const simples = (titulo: string) => criar(titulo, [CENA]);
const roteiroNovo = () => ({ roteiroTexto: montarRoteiro('Roteiro trocado', [CENA]) });
const midia = (m: ManifestoProjeto, corpo = RAPIDA) => pedir('POST', rota(idCompleto(m), 'midia'), corpo);
const executar = (m: ManifestoProjeto) => pedir('POST', rota(idCompleto(m), 'executar'), {});
const aprovar = (m: ManifestoProjeto) => pedir('POST', rota(idCompleto(m), 'aprovar'), {});

/** Começa um download que só termina quando o teste liberar. */
async function midiaLenta(m: ManifestoProjeto, id = idCompleto(m)) {
  const aberto = await abrirPedido('POST', rota(id, 'midia'), LENTA);
  return { resposta: aberto.terminar() };
}

async function conferirOcupado(m: ManifestoProjeto, pedidos: (() => ReturnType<typeof pedir>)[]) {
  for (const enviar of pedidos) {
    const antes = retratar(pastaDe(m));
    const r = await enviar();
    assert.deepEqual([r.status, r.json], [409, OCUPADO]);
    assert.deepEqual(retratar(pastaDe(m)), antes);
  }
}

const todasAsOperacoes = (m: ManifestoProjeto) => [
  () => midia(m),
  () => pedir('PUT', rota(idCompleto(m), 'roteiro'), roteiroNovo()),
  () => pedir('POST', rota(idCompleto(m), 'audio'), 'voz', { 'x-nome-arquivo': 'voz.wav' }),
  () => executar(m),
  () => aprovar(m),
];

test('comp. 6 a 8: com um download em andamento, toda operacao no projeto recebe 409', PRAZO, async (t) => {
  const rede = segurarRede(t);
  const m = await simples('Midia primeiro');
  const primeiro = await midiaLenta(m);

  await conferirOcupado(m, todasAsOperacoes(m));

  rede.liberar();
  assert.equal((await primeiro.resposta).status, 200);
  assert.equal((await midia(m)).status, 200);
});

test('comp. 6 a 8: com executar em andamento, toda operacao recebe 409 ate a tarefa acabar', PRAZO, async (t) => {
  const rede = segurarRede(t);
  const m = await comBusca('Executar primeiro');
  assert.equal((await executar(m)).status, 202);

  await conferirOcupado(m, todasAsOperacoes(m));

  rede.liberar();
  await esperarFimDaTarefa(idCompleto(m));
  assert.equal((await midia(m)).status, 200);
});

test('comp. 6: aprovar ocupa o projeto ate a tarefa acabar', PRAZO, async (t) => {
  const rede = segurarRede(t);
  const m = await comBusca('Aprovar primeiro');
  assert.equal((await aprovar(m)).status, 202);

  await conferirOcupado(m, [() => midia(m), () => executar(m), () => aprovar(m)]);

  rede.liberar();
  await esperarFimDaTarefa(idCompleto(m));
  assert.equal((await midia(m)).status, 200);
});

const PEDIDOS_DE_CORPO_LENTO: { nome: string; metodo: string; acao: string; corpo: () => string; headers?: Record<string, string> }[] = [
  { nome: 'PUT roteiro', metodo: 'PUT', acao: 'roteiro', corpo: () => JSON.stringify(roteiroNovo()) },
  { nome: 'POST audio', metodo: 'POST', acao: 'audio', corpo: () => 'bytes da voz', headers: { 'x-nome-arquivo': 'voz.wav' } },
  { nome: 'POST midia', metodo: 'POST', acao: 'midia', corpo: () => RAPIDA },
  { nome: 'POST executar', metodo: 'POST', acao: 'executar', corpo: () => '{}' },
  { nome: 'POST aprovar', metodo: 'POST', acao: 'aprovar', corpo: () => '{}' },
];

for (const caso of PEDIDOS_DE_CORPO_LENTO) {
  test(`comp. 7: ${caso.nome} reserva o projeto antes de o corpo chegar`, PRAZO, async (t) => {
    dublarRede(() => imagemPng());
    const m = await simples(`Corpo lento ${caso.acao}`);
    mudarManifesto(m, (atual) => { atual.modo_voz = 'externo'; });
    const corpo = caso.corpo();
    const primeiro = await abrirPedido(caso.metodo, rota(idCompleto(m), caso.acao), corpo.slice(0, 1), caso.headers);
    t.after(() => primeiro.terminar().catch(() => {}));

    await conferirOcupado(m, [() => midia(m), () => executar(m)]);

    const r = await primeiro.terminar(corpo.slice(1));
    assert.ok(r.status < 300, r.texto);
    await esperarFimDaTarefa(idCompleto(m));
  });
}

for (const caso of PEDIDOS_DE_CORPO_LENTO) {
  test(`comp. 7: conexao interrompida em ${caso.nome} libera o projeto`, PRAZO, async () => {
    dublarRede(() => imagemPng());
    const m = await simples(`Interrompido ${caso.acao}`);
    const aberto = await abrirPedido(caso.metodo, rota(idCompleto(m), caso.acao), caso.corpo().slice(0, 1), caso.headers);

    await aberto.interromper();

    assert.equal((await midia(m)).status, 200);
  });
}

test('comp. 7: pedido que termina em erro libera o projeto', PRAZO, async (t) => {
  const rede = segurarRede(t);
  const m = await simples('Libera com erro');
  const primeiro = await midiaLenta(m);
  rede.falharDownload();
  assert.equal((await primeiro.resposta).status, 400);
  assert.equal((await midia(m)).status, 200);

  const invalido = await pedir('PUT', rota(idCompleto(m), 'roteiro'), '{ isto nao e json');
  assert.equal(invalido.status, 400);
  assert.equal((await midia(m)).status, 200);
});

test('comp. 7: a limpeza recebe 409 enquanto ha reserva e nada e apagado', PRAZO, async (t) => {
  const rede = segurarRede(t);
  const m = await simples('Limpeza espera');
  const marca = path.join(pastaDe(m), 'intermediarios/marca.txt');
  mkdirSync(path.dirname(marca), { recursive: true });
  writeFileSync(marca, 'fica');
  const primeiro = await midiaLenta(m);
  const limpar = () => pedir('POST', '/api/limpeza', { escopos: ['intermediarios'], confirmacao: 'CONFIRMAR_LIMPEZA' });

  const durante = await limpar();

  assert.deepEqual([durante.status, durante.json], [409, { erro: 'Aguarde as tarefas de renderização em andamento terminarem antes de limpar.' }]);
  assert.equal(existsSync(marca), true);
  rede.liberar();
  await primeiro.resposta;
  assert.equal((await limpar()).status, 200);
});

test('comp. 6: o projeto e o mesmo com ou sem o perfil na URL', PRAZO, async (t) => {
  segurarRede(t);
  const m = await simples('Duas escritas do id');
  await midiaLenta(m, m.id);

  await conferirOcupado(m, [() => midia(m)]);
});

test('comp. 6 e 8: projetos diferentes rodam juntos, inclusive com o mesmo id em outro perfil', PRAZO, async (t) => {
  const rede = segurarRede(t);
  const a = await simples('Vizinho um');
  const b = await simples('Vizinho dois');
  const gemeo = clonarNoOutroPerfil(a);
  const primeiro = await midiaLenta(a);

  assert.equal((await midia(b)).status, 200);
  assert.equal((await midia(gemeo)).status, 200);

  rede.liberar();
  assert.equal((await primeiro.resposta).status, 200);
});

test('comp. 8: o manifesto usado na gravacao e lido depois da reserva', PRAZO, async () => {
  dublarRede(() => imagemPng('foto nova'));
  const m = await simples('Le depois');
  const aberto = await abrirPedido('POST', rota(idCompleto(m), 'midia'), RAPIDA.slice(0, 1));
  mudarManifesto(m, (atual) => { atual.titulo = 'Mudou durante o envio'; });

  const r = await aberto.terminar(RAPIDA.slice(1));

  assert.equal(r.status, 200);
  assert.ok(chamadasDeRede.length > 0);
  assert.deepEqual([ler(m.id).titulo, ler(m.id).assets.length], ['Mudou durante o envio', 1]);
});

const MUDOU =
  'O roteiro, o áudio, as imagens ou o perfil mudaram depois do vídeo final. Gere o vídeo final de novo e confira antes de aprovar.';

async function comFinalAntigo(titulo: string): Promise<ManifestoProjeto> {
  const m = await comBusca(titulo);
  const relativo = `output/documentario_escuro/${m.id}.mp4`;
  mkdirSync(path.join(DIR_OUTPUT, 'documentario_escuro'), { recursive: true });
  writeFileSync(path.join(DIR_OUTPUT, 'documentario_escuro', `${m.id}.mp4`), 'video antigo');
  mudarManifesto(m, (atual) => {
    atual.caminhos.output_final_mp4 = relativo;
    atual.etapas.final.hash_entrada = 'assinatura_antiga';
  });
  return ler(m.id);
}

test('comp. 9: aprovar com video antigo recebe 409 e nenhuma tarefa comeca', PRAZO, async () => {
  const m = await comFinalAntigo('Final antigo');
  const antes = textoDoManifesto(m);

  const r = await aprovar(m);
  const projetoDepois = await pedir('GET', rota(idCompleto(m)));

  assert.deepEqual([r.status, r.json], [409, { erro: MUDOU }]);
  assert.equal(projetoDepois.json.tarefaAtiva, null);
  assert.equal(textoDoManifesto(m), antes);
  assert.equal((await midia(m, corpoDeMidia('https://fotos.teste/a.png'))).status, 200);
});

test('comp. 8: aprovar le o manifesto depois da reserva', PRAZO, async () => {
  const m = await comFinalAntigo('Aprovar le depois');
  mudarManifesto(m, (atual) => { atual.etapas.final.hash_entrada = calcularAssinaturaFinal(atual); });
  const aberto = await abrirPedido('POST', rota(idCompleto(m), 'aprovar'), '{');
  mudarManifesto(m, (atual) => { atual.etapas.final.hash_entrada = 'assinatura_antiga'; });

  const r = await aberto.terminar('}');
  await esperarFimDaTarefa(idCompleto(m));

  assert.deepEqual([r.status, r.json], [409, { erro: MUDOU }]);
});

test('comp. 9: projeto ocupado vem antes do video antigo', PRAZO, async (t) => {
  segurarRede(t);
  const m = await comFinalAntigo('Ocupado e antigo');
  await midiaLenta(m);

  await conferirOcupado(m, [() => aprovar(m)]);
});

test('comp. 9: outro erro da verificacao do video segue a regra geral 400', PRAZO, async () => {
  const m = await comFinalAntigo('Verificacao quebra');
  rmSync(path.join(pastaDe(m), 'roteiro.txt'));
  mkdirSync(path.join(pastaDe(m), 'roteiro.txt'));

  const r = await aprovar(m);

  assert.equal(r.status, 400, r.texto);
  assert.equal((await pedir('GET', rota(idCompleto(m)))).json.tarefaAtiva, null);
});
