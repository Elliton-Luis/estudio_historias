import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Episodio } from '../src/roteiro/tipos.ts';
import { validarEpisodio } from '../src/roteiro/validar.ts';
import { carregarEpisodio } from '../src/roteiro/carregar.ts';
import { montarTimeline, RITMO, sonsUsados } from '../src/pipeline/timeline.ts';

const ep: Episodio = {
  serie: 'teste',
  episodio: 1,
  titulo: 'Teste',
  formato: { largura: 1080, altura: 1920, fps: 30 },
  vozes: { narrador: { voz: 'pm_alex' } },
  trilha: { som: 'drone' },
  cenas: [
    { id: 'a', tipo: 'titulo', duracao_min: 2, sons: [{ som: 'impacto', em: 1 }] },
    { id: 'b', tipo: 'corredor', falas: [{ quem: 'narrador', texto: 'um' }, { quem: 'narrador', texto: 'dois' }] },
  ],
};
const falas = { b_0: { arquivo: 'falas/b_0.wav', duracao: 2 }, b_1: { arquivo: 'falas/b_1.wav', duracao: 1 } };

test('cenas ficam em sequencia e a duracao respeita as falas', () => {
  const tl = montarTimeline(ep, falas);
  assert.equal(tl.cenas[0].inicio, 0);
  assert.equal(tl.cenas[0].duracao, 60);
  assert.equal(tl.cenas[1].inicio, 60);
  // pausaInicial + fala1 + intervalo + fala2 + pausaFinal
  const esperado = Math.round(RITMO.pausaInicial * 30) + 60 + Math.round(RITMO.intervalo * 30) + 30 + Math.round(RITMO.pausaFinal * 30);
  assert.equal(tl.cenas[1].duracao, esperado);
  assert.equal(tl.duracao, 60 + esperado);
});

test('falas e sons recebem frames absolutos', () => {
  const tl = montarTimeline(ep, falas);
  assert.equal(tl.falas[0].inicio, 60 + Math.round(RITMO.pausaInicial * 30));
  assert.equal(tl.falas[1].inicio, tl.falas[0].inicio + 60 + Math.round(RITMO.intervalo * 30));
  assert.deepEqual(tl.sons[0], { arquivo: 'sons/impacto.wav', inicio: 30, volume: 1 });
  assert.equal(tl.trilha?.arquivo, 'sons/drone.wav');
});

test('falta de audio gera erro claro', () => {
  assert.throws(() => montarTimeline(ep, {}), /b_0/);
});

test('sonsUsados inclui trilha', () => {
  assert.deepEqual(sonsUsados(ep).sort(), ['drone', 'impacto']);
});

test('validacao aponta tipo e voz inexistentes', () => {
  const ruim: Episodio = { ...ep, cenas: [{ id: 'x', tipo: 'nada', falas: [{ quem: 'fantasma', texto: 'oi' }] }] };
  const erros = validarEpisodio(ruim, ['titulo', 'corredor']);
  assert.equal(erros.length, 2);
});

test('episodio piloto (cenas em arquivos + elenco) e valido', () => {
  const { ep: piloto, arquivos } = carregarEpisodio('series/testes/terceiro_andar/ep01');
  assert.equal(piloto.cenas.length, Object.keys(arquivos.cenas).length);
  assert.deepEqual(validarEpisodio(piloto, ['titulo', 'corredor', 'vulto', 'porta', 'olho_magico', 'jornal']), []);
});

test('som com duracao "cena" termina junto com a cena', () => {
  const e: Episodio = { ...ep, cenas: [{ id: 'a', tipo: 'titulo', duracao_min: 3, sons: [{ som: 'fogo', em: 1, duracao: 'cena' }] }] };
  const tl = montarTimeline(e, {});
  assert.equal(tl.sons[0].inicio + (tl.sons[0].duracao ?? 0), tl.cenas[0].duracao);
});

test('transicao padrao e fade e estilos de legenda vem das vozes', () => {
  const e: Episodio = { ...ep, vozes: { narrador: { voz: 'pm_alex', cor: '#fff', tremor: true } } };
  const tl = montarTimeline(e, falas);
  assert.equal(tl.cenas[0].transicao, 'fade');
  assert.deepEqual(tl.estilos.narrador, { cor: '#fff', tremor: true });
});

test('estilo e herdado pelo episodio e impactos marcam o tremor', () => {
  const { ep: piloto } = carregarEpisodio('series/testes/terceiro_andar/ep01');
  assert.equal(piloto.visual3d?.modo, 'ps2');
  assert.equal(piloto.musica?.genero, 'tensa');
  const e: Episodio = { ...ep, cenas: [{ id: 'a', tipo: 'titulo', duracao_min: 3, sons: [{ som: 'batidas', em: 1 }] }] };
  const tl = montarTimeline(e, {});
  assert.equal(tl.impactos?.length, 3);
});

test('roteiro compacto vira episodio + cenas', async () => {
  const { mkdtempSync, writeFileSync, readdirSync, readFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { compilarRoteiro } = await import('../src/roteiro/compacto.ts');
  const dir = join(mkdtempSync(join(tmpdir(), 'rot-')), 'serie_x', 'ep02');
  const { mkdirSync } = await import('node:fs');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'roteiro.txt'), [
    'titulo: Teste', 'estilo: terror_ps2', 'gancho: Nao olhe | 2',
    '@a: kokoro pm_alex | grave | #fff', '@b: =a | grave+telefone | tremor',
    '== um quarto | corte 4s m.3 | olhos=sono lista=[0.3,3] txt="dois termos" | geral 0, rosto 2.5',
    '~ batidas .2 v.8 dcena', 'a (.5) [radio]: Ola, tudo bem?', 'b: Escute',
  ].join('\n'));
  assert.equal(compilarRoteiro(dir), true);
  const ep = JSON.parse(readFileSync(join(dir, 'episodio.json'), 'utf-8'));
  assert.equal(ep.episodio, 2);
  assert.deepEqual(ep.gancho, { texto: 'Nao olhe', ate: 2 });
  assert.deepEqual(ep.vozes.b, { motor: 'kokoro', voz: 'pm_alex', efeito: ['grave', 'telefone'], tremor: true });
  const cena = JSON.parse(readFileSync(join(dir, 'cenas', readdirSync(join(dir, 'cenas')).find((a) => a.endsWith('.json'))!), 'utf-8'));
  assert.equal(cena.transicao, 'corte');
  assert.equal(cena.duracao_min, 4);
  assert.equal(cena.musica, 0.3);
  assert.deepEqual(cena.params, { olhos: 'sono', lista: [0.3, 3], txt: 'dois termos', planos: [['geral', 0], ['rosto', 2.5]] });
  assert.deepEqual(cena.sons[0], { som: 'batidas', em: 0.2, volume: 0.8, duracao: 'cena' });
  assert.deepEqual(cena.falas[0], { quem: 'a', texto: 'Ola, tudo bem?', pausa_antes: 0.5, efeito: 'radio' });
  assert.equal(compilarRoteiro(dir), false); // sem mudanca: nao recompila
});
