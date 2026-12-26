// T03 comp. 2, 4 e 5: o que muda e o que não muda o hash de um segmento.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { DIR_PERFIS } from '../engine/caminhos.ts';
import type { FalaTimeline, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { hashSegmentoCena } from '../engine/render/renderizador.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { caminhoRelativoFonteCena } from '../perfis/catalogo_cenas.ts';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';

const roteiro = interpretarRoteiro(`
titulo: Hash
perfil: colagem_editorial
== c1 colagem_duelo | corte 4s | topo_titulo="DOLAR"
== c2 colagem_sintese | dissolve 4s | c1_titulo="DOLAR"
`);
const montada = montarTimelineProjeto(roteiro, carregarPerfil('colagem_editorial'), { modo: 'sem_voz' }, (s) => s);

const fala = (id: string, inicio: number): FalaTimeline => ({
  id, arquivo: `${id}.wav`, quem: 'narrador', texto: `Texto ${id}`, inicio, duracao: 20, palavras: [[0, 9], [10, 20]],
});

// c1 vai de 0 a 96 e c2 de 96 a 192; as duas falas ficam longe da fronteira.
const base: TimelineProjeto = {
  ...montada,
  legendas: true,
  legenda: { ...montada.legenda, modo: 'tira_papel' },
  cenas: [
    { ...montada.cenas[0], inicio: 0, duracao: 96 },
    { ...montada.cenas[1], inicio: 96, duracao: 96 },
  ],
  falas: [fala('f1', 10), fala('f2', 120)],
};

const hashDaSegunda = (tl: TimelineProjeto, escala = 1) => hashSegmentoCena(tl, tl.cenas[1], escala, 'base', PASTA_DADOS_TESTE);

function alterada(mudar: (tl: TimelineProjeto) => void): TimelineProjeto {
  const copia = structuredClone(base);
  mudar(copia);
  return copia;
}

test('T03 comp. 4: mudar a duracao da cena 1 nao muda o hash da cena 2 (falas com inicio relativo)', () => {
  const deslocada = alterada((tl) => {
    tl.cenas[0].duracao += 48;
    tl.cenas[1].inicio += 48;
    tl.falas[1].inicio += 48;
  });

  assert.equal(hashDaSegunda(deslocada), hashDaSegunda(base));
});

const MUDANCAS: [string, (tl: TimelineProjeto) => void][] = [
  ['duracao', (tl) => { tl.cenas[1].duracao += 1; }],
  ['params', (tl) => { tl.cenas[1].params = { ...tl.cenas[1].params, c1_titulo: 'EURO' }; }],
  ['tipo', (tl) => { tl.cenas[1].tipo = 'colagem_duelo'; }],
  ['transicao', (tl) => { tl.cenas[1].transicao = 'fade'; }],
  ['tema', (tl) => { tl.tema = { ...tl.tema, fundo: '#123456' }; }],
  ['vinheta', (tl) => { tl.vinheta += 0.1; }],
  ['config da legenda', (tl) => { tl.legenda = { ...tl.legenda, tamanho: tl.legenda.tamanho + 1 }; }],
  ['legendas desligadas', (tl) => { tl.legendas = false; }],
  ['formato', (tl) => { tl.formato = { ...tl.formato, fps: 30 }; }],
  ['texto da fala visivel', (tl) => { tl.falas[1].texto = 'Outro texto'; }],
  ['inicio relativo da fala visivel', (tl) => { tl.falas[1].inicio += 1; }],
  ['duracao da fala visivel', (tl) => { tl.falas[1].duracao += 1; }],
  ['tempo das palavras', (tl) => { tl.falas[1].palavras = [[0, 8], [9, 20]]; }],
  ['posicao da fala na lista', (tl) => { tl.falas.unshift(fala('f0', 0)); }],
];

test('T03 comp. 5: cada mudanca que aparece na tela muda o hash', async (t) => {
  for (const [nome, mudar] of MUDANCAS) {
    await t.test(nome, () => assert.notEqual(hashDaSegunda(alterada(mudar)), hashDaSegunda(base)));
  }
});

test('T03 comp. 5: a escala muda o hash', () => {
  assert.notEqual(hashDaSegunda(base, 0.5), hashDaSegunda(base, 1));
});

test('T03 comp. 5: ser a primeira cena muda o hash, porque a primeira nao tem transicao', () => {
  const semFalas = alterada((tl) => { tl.falas = []; });
  const sozinha = { ...semFalas, cenas: [semFalas.cenas[1]] };

  assert.notEqual(
    hashSegmentoCena(sozinha, sozinha.cenas[0], 1, 'base', PASTA_DADOS_TESTE),
    hashDaSegunda(semFalas),
  );
});

test('T03 comp. 5: trocar o conteudo da imagem muda o hash', () => {
  const imagem = path.join(PASTA_DADOS_TESTE, 'foto.jpg');
  const comImagem = alterada((tl) => { tl.cenas[1].params = { imagem: 'foto.jpg' }; });
  writeFileSync(imagem, 'primeira');
  const antes = hashDaSegunda(comImagem);

  writeFileSync(imagem, 'segunda foto, maior');

  assert.notEqual(hashDaSegunda(comImagem), antes);
});

// Fórmula da versão PNG, copiada de antes da T03.
function hashDaVersaoPng(tl: TimelineProjeto): string {
  const c = tl.cenas[0];
  const payload = JSON.stringify({
    v: '2d_png_crf0_v1', escala: 1, formato: tl.formato, tema: tl.tema, vinheta: tl.vinheta, legenda: null,
    falasCena: null,
    cena: { id: c.id, inicio: c.inicio, duracao: c.duracao, tipo: c.tipo, transicao: c.transicao, params: c.params },
    assinaturaMidia: '',
  });
  const codigo = readFileSync(path.join(DIR_PERFIS, caminhoRelativoFonteCena(c.tipo)), 'utf-8');
  return createHash('sha1').update(payload).update('base').update(codigo).digest('hex').slice(0, 10);
}

test('T03 comp. 2: o hash novo nunca encontra o segmento PNG antigo', () => {
  const semLegenda = alterada((tl) => { tl.legendas = false; });

  assert.notEqual(
    hashSegmentoCena(semLegenda, semLegenda.cenas[0], 1, 'base', PASTA_DADOS_TESTE),
    hashDaVersaoPng(semLegenda),
  );
});

// A c2 começa no quadro 96. A tira de papel segura a fala por 10 quadros depois do fim dela.
function textoDaCaudaMudaOHash(inicioDaCauda: number, inicioDaSeguinte: number): boolean {
  const com = (texto: string) =>
    alterada((tl) => { tl.falas = [{ ...fala('cauda', inicioDaCauda), texto }, fala('seguinte', inicioDaSeguinte)]; });
  return hashDaSegunda(com('Um texto')) !== hashDaSegunda(com('Outro texto'));
}

test('T03 comp. 5: a cauda da fala que entra na cena seguinte muda o hash dela', () => {
  assert.equal(textoDaCaudaMudaOHash(67, 150), true, 'a tira aparece no quadro 96');
  assert.equal(textoDaCaudaMudaOHash(66, 150), false, 'a tira some antes do quadro 96');
});

test('T03 comp. 5: a fala seguinte corta a cauda e a cauda cortada nao muda o hash', () => {
  assert.equal(textoDaCaudaMudaOHash(76, 96), false, 'a fala seguinte entra no quadro 96');
  assert.equal(textoDaCaudaMudaOHash(76, 97), true, 'a cauda ainda aparece no quadro 96');
});

test('T03 comp. 16: mudar o arquivo que divide as palavras muda a assinatura de codigo', (t) => {
  const copia = copiarRepositorio({ comDependencias: false });
  t.after(copia.apagar);
  const modulo = pathToFileURL(path.join(copia.raiz, 'engine/render/hash_segmento.ts')).href;
  const calcular = () => {
    const r = spawnSync(process.execPath, ['--input-type=module', '-e',
      `console.log((await import(${JSON.stringify(modulo)})).assinaturaCodigoBase());`],
      { encoding: 'utf-8', env: ambienteDoFilho({ HS_RAIZ_DADOS: PASTA_DADOS_TESTE }) });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  const antes = calcular();

  appendFileSync(path.join(copia.raiz, 'engine/roteiro/palavras.ts'), '\n// outra divisão\n');

  assert.notEqual(calcular(), antes);
});
