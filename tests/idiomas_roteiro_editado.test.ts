import { pedidosDeSintese } from './idiomas_processos_duble.ts';
import * as projeto from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verificarFinalAtualizado } from '../engine/ciclo/assinatura_final.ts';
import type { ManifestoProjeto, ModoVozProjeto } from '../engine/contratos.ts';

const CENA = '== ab doc_abertura | dissolve 2s | titulo="Inicio"';
let contador = 0;

const criar = (cabecalho: string[], modoVoz: ModoVozProjeto = 'sem_voz', falas: string[] = []) =>
  projeto.orquestrador.criarProjeto({
    roteiroTexto: projeto.montarRoteiro(`Editado ${++contador}`, [...cabecalho, CENA, ...falas]),
    modoVoz,
    consumirInput: false,
    autoAvancarPrevia: false,
  });
const idiomaGravado = (m: ManifestoProjeto) => projeto.ler(`${m.perfil}/${m.id}`).idioma;
const previaDeCena = (m: ManifestoProjeto) =>
  projeto.orquestrador.avancarOuRetomarProjeto(`${m.perfil}/${m.id}`, { somenteCenaId: 'ab' });

test('T05 comp. 3: idioma editado no roteiro.txt vale ao avancar o projeto', async (t) => {
  const casos: [string, (m: ManifestoProjeto) => Promise<unknown>][] = [
    ['previa', projeto.previa],
    ['final', projeto.final],
    ['previa de cena', previaDeCena],
  ];
  for (const [nome, avancar] of casos) {
    await t.test(nome, async () => {
      const m = await criar(['idioma: en-us']);
      projeto.gravarRoteiro(m, ['idioma: es_MX', CENA]);

      await avancar(m);

      assert.equal(idiomaGravado(m), 'es-mx');
    });
  }
});

test('T05 comp. 3: o idioma editado no roteiro.txt escolhe a voz ja no primeiro avanco', async () => {
  const m = await criar(['idioma: en-us'], 'tts_kokoro', ['narrador: hello']);
  projeto.gravarRoteiro(m, ['idioma: ja-jp', CENA, 'narrador: こんにちは']);
  pedidosDeSintese.length = 0;

  await assert.rejects(projeto.previa(m), /dublê: síntese interrompida/);

  const voz = pedidosDeSintese[0].vozes.narrador;
  assert.deepEqual([voz.voz, voz.idioma, idiomaGravado(m)], ['jm_kumo', 'ja', 'ja-jp']);
});

test('T05 comp. 3: roteiro.txt sem a linha idioma mantem o idioma do projeto', async () => {
  const m = await criar(['idioma: en-us']);
  projeto.gravarRoteiro(m, [CENA]);

  await projeto.previa(m);

  assert.equal(idiomaGravado(m), 'en-us');
});

test('T05 comp. 1: idioma invalido editado no roteiro.txt e recusado ao avancar', async () => {
  const m = await criar(['idioma: en-us']);
  projeto.gravarRoteiro(m, ['idioma: english', CENA]);

  await assert.rejects(projeto.previa(m), /Idioma inválido: "english"\. Use um código como pt-br, en-us ou ja\./);

  assert.equal(idiomaGravado(m), 'en-us');
});

test('T05 comp. 3: final gerado com roteiro sem mudanca continua atualizado', async (t) => {
  const casos: [string, string[], string][] = [
    ['com a linha idioma', ['idioma: en_US'], 'en-us'],
    ['sem a linha idioma', [], 'pt-br'],
  ];
  for (const [nome, cabecalho, idioma] of casos) {
    await t.test(nome, async () => {
      const m = await criar(cabecalho);
      await projeto.final(m);

      await projeto.previa(m);
      await previaDeCena(m);

      assert.equal(idiomaGravado(m), idioma);
      assert.doesNotThrow(() => verificarFinalAtualizado(projeto.ler(`${m.perfil}/${m.id}`)));
    });
  }
});

test('T05 comp. 3: a opcao de idioma da criacao continua valendo depois do primeiro avanco', async () => {
  const m = await projeto.orquestrador.criarProjeto({
    roteiroTexto: projeto.montarRoteiro('Opcao vence o cabecalho', ['idioma: en-us', CENA, 'narrador: hello']),
    modoVoz: 'tts_kokoro',
    idioma: 'ja_JP',
    consumirInput: false,
    autoAvancarPrevia: false,
  });
  pedidosDeSintese.length = 0;

  await assert.rejects(projeto.previa(m), /dublê: síntese interrompida/);

  const voz = pedidosDeSintese[0].vozes.narrador;
  assert.deepEqual([idiomaGravado(m), voz.voz, voz.idioma], ['ja-jp', 'jm_kumo', 'ja']);
});
