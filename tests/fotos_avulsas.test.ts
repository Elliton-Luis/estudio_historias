// T02 comp. 4, 5 e 7: a foto avulsa vai para uma cena só, e a cena sem imagem é avisada.
import {
  avisosSemImagem, criar, gravarRoteiro, imagensRenderizadas, ler, mudarManifesto, previa,
} from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const CHEIA_A = '== a doc_foto_cheia | 1s';
const TEXTO_B = '== b doc_foto_texto | 1s | texto="Outra"';
const CITACAO = '== c doc_citacao | 1s | texto="Frase"';
const semImagem = (cena: string) => ({ categoria: 'video', status: 'aviso', mensagem: `Cena "${cena}" está sem imagem.` });

test('T02 comp. 4 e 7: uma foto vai so para a primeira de duas cenas, em todas as execucoes', async () => {
  const m = await criar('Uma foto', [CHEIA_A, TEXTO_B], ['unica.png']);

  const primeira = await imagensRenderizadas(m);
  const segunda = await imagensRenderizadas(m);

  const esperado = { a: 'originais/imagens/unica.png', b: undefined };
  assert.deepEqual([primeira, segunda], [esperado, esperado]);
  assert.deepEqual(avisosSemImagem(m), [semImagem('b')]);
});

test('T02 comp. 4: foto usada no roteiro por uma cena posterior nao e avulsa', async () => {
  const m = await criar('Foto ja usada', [CHEIA_A, `${TEXTO_B} imagem="originais/imagens/usada.png"`], ['usada.png']);

  const imagens = await imagensRenderizadas(m);

  assert.deepEqual(imagens, { a: undefined, b: 'originais/imagens/usada.png' });
});

test('T02 comp. 4: fotos vao na ordem e so para cenas de foto', async () => {
  const m = await criar('Ordem das fotos', [CITACAO, CHEIA_A, TEXTO_B], ['1_um.png', '2_dois.png']);

  const imagens = await imagensRenderizadas(m);

  assert.deepEqual(imagens, { c: undefined, a: 'originais/imagens/1_um.png', b: 'originais/imagens/2_dois.png' });
  assert.deepEqual(avisosSemImagem(m), []);
});

test('T02 comp. 5: cena removida perde o vinculo e libera a foto', async () => {
  const m = await criar('Cena removida', [CHEIA_A, CITACAO], ['livre.png']);
  await previa(m);
  gravarRoteiro(m, [TEXTO_B, CITACAO]);

  const imagens = await imagensRenderizadas(m);

  assert.deepEqual(imagens, { b: 'originais/imagens/livre.png', c: undefined });
  assert.deepEqual(Object.keys(ler(m.id).imagens_por_cena ?? {}), ['b']);
});

test('T02 comp. 7: imagem escrita que nao existe no disco gera o aviso', async () => {
  const m = await criar('Arquivo ausente', [`${CHEIA_A} | imagem="originais/imagens/nao_ha.png"`, CITACAO]);

  await previa(m);

  assert.deepEqual(avisosSemImagem(m), [semImagem('a')]);
});
