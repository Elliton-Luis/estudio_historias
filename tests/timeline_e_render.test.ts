import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { listarNomesSonsRoteiro, montarTimelineProjeto, RITMO_PADRAO } from '../engine/audio/timeline.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { decidirEscalaRender, hashSegmentoCena } from '../engine/render/renderizador.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';

test('timeline injeta foley declarativo do perfil sem nenhum if hardcoded na engine', () => {
  const perfil = carregarPerfil('colagem_editorial');
  const roteiro = interpretarRoteiro(
    `
titulo: Teste Foley
perfil: colagem_editorial
== c1 colagem_duelo | corte 4.2s | topo_titulo="DOLAR"
== c2 colagem_sintese | corte 4.6s | c1_titulo="DOLAR"
`,
  );

  const sons = listarNomesSonsRoteiro(roteiro, perfil);
  for (const esperado of ['papel_deslizando', 'papel_pousando', 'ticker_bolsa', 'carimbo_borracha', 'sino_fechamento']) {
    assert.ok(sons.includes(esperado), `esperava foley "${esperado}" em [${sons.join(', ')}]`);
  }

  const tl = montarTimelineProjeto(roteiro, perfil, { modo: 'sem_voz' }, (s) => `/sons/${s}.wav`);
  assert.equal(tl.cenas.length, 2);
  assert.equal(tl.cenas[0].inicio, 0);
  assert.equal(tl.cenas[1].inicio, tl.cenas[0].duracao);
  assert.ok(tl.sons.length >= 8);
});

test('timeline sincroniza audio unico externo (ElevenLabs) sem buracos entre cenas e preserva palavras', () => {
  const perfil = carregarPerfil('documentario_escuro');
  const roteiro = interpretarRoteiro(`
titulo: Doc ElevenLabs
perfil: documentario_escuro
formato: 16:9
== ab doc_abertura | dissolve 4s | titulo="Inicio"
narrador: Primeira frase falada.
== dd doc_dado | dissolve 5s | valor="42%" rotulo="Dado"
narrador: Segunda frase com numero.
`);

  const tl = montarTimelineProjeto(
    roteiro,
    perfil,
    {
      modo: 'externo',
      arquivoAbsoluto: '/proj/originais/elevenlabs.mp3',
      duracao_s: 10.0,
      metodo: 'mms_fa',
      cenas: [
        {
          id: 'ab',
          inicio_s: 0.0,
          fim_s: 4.5,
          fala_inicio_s: 0.2,
          fala_fim_s: 4.1,
          palavras: [[0.2, 1.1], [1.2, 2.4], [2.5, 4.1]],
        },
        {
          id: 'dd',
          inicio_s: 4.5,
          fim_s: 10.0,
          fala_inicio_s: 4.8,
          fala_fim_s: 9.6,
          palavras: [[4.8, 6.0], [6.1, 7.2], [7.3, 8.0], [8.1, 9.6]],
        },
      ],
    },
    (s) => `/sons/${s}.wav`,
  );

  assert.equal(tl.audio_unico, '/proj/originais/elevenlabs.mp3');
  assert.equal(tl.cenas[0].inicio, 0);
  assert.equal(tl.cenas[0].duracao, Math.round(4.5 * 24));
  assert.equal(tl.cenas[1].inicio, tl.cenas[0].duracao);
  assert.equal(tl.duracao, 240);
  assert.equal(tl.falas.length, 2);
  assert.equal(tl.falas[0].palavras?.length, 3);
});

test('timeline em modo TTS respeita duracao dos clipes e pausas de ritmo', () => {
  const perfil = carregarPerfil('minimalista_dados');
  const roteiro = interpretarRoteiro(`
titulo: Dados TTS
perfil: minimalista_dados
@narrador: kokoro pm_alex
== c1 doc_dado | deslizar_cima 2s | valor="10%" rotulo="Meta"
narrador: Um dado curto.
narrador: Complemento imediato.
`);

  const fps = roteiro.formato.fps;
  const tl = montarTimelineProjeto(
    roteiro,
    perfil,
    {
      modo: 'tts',
      clipes: {
        c1_0: { arquivoRelInterm: 'falas/c1_0.wav', arquivoAbsoluto: '/tmp/c1_0.wav', duracao: 2.0 },
        c1_1: { arquivoRelInterm: 'falas/c1_1.wav', arquivoAbsoluto: '/tmp/c1_1.wav', duracao: 1.5 },
      },
    },
    (s) => `/sons/${s}.wav`,
  );

  const esperado =
    Math.round(RITMO_PADRAO.pausaInicialS * fps) +
    Math.round(2.0 * fps) +
    Math.round(RITMO_PADRAO.intervaloS * fps) +
    Math.round(1.5 * fps) +
    Math.round(RITMO_PADRAO.pausaFinalS * fps);
  assert.equal(tl.cenas[0].duracao, esperado);
});

test('regra inteligente de previa usa 1.0x para trechos curtos (<=25s) e 0.5x para longos (>25s), sem colisao de hash com final', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'escala_test_'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  const perfil = carregarPerfil('documentario_escuro');
  const rotCurto = interpretarRoteiro(`
titulo: Curto
perfil: documentario_escuro
== a doc_abertura | dissolve 10s | titulo="A"
== b doc_dado | dissolve 10s | valor="1" rotulo="B"
`);
  const tlCurto = montarTimelineProjeto(rotCurto, perfil, { modo: 'sem_voz' }, (s) => s);
  const decCurta = decidirEscalaRender(tlCurto, 'previa', dir, 'base1', dir);
  assert.equal(decCurta.escala, 1, 'video <= 25s deve renderizar direto em 1.0x');

  const rotLongo = interpretarRoteiro(`
titulo: Longo
perfil: documentario_escuro
== a doc_abertura | dissolve 16s | titulo="A"
== b doc_dado | dissolve 16s | valor="1" rotulo="B"
`);
  const tlLongo = montarTimelineProjeto(rotLongo, perfil, { modo: 'sem_voz' }, (s) => s);
  const decLongaPrevia = decidirEscalaRender(tlLongo, 'previa', dir, 'base1', dir);
  assert.equal(decLongaPrevia.escala, 0.5, 'video > 25s fora do cache usa 0.5x na previa');

  const decLongaFinal = decidirEscalaRender(tlLongo, 'final', dir, 'base1', dir);
  assert.equal(decLongaFinal.escala, 1, 'render final exige sempre escala 1.0x');

  const h05 = hashSegmentoCena(tlLongo, tlLongo.cenas[0], 0.5, 'base1', dir);
  const h10 = hashSegmentoCena(tlLongo, tlLongo.cenas[0], 1.0, 'base1', dir);
  assert.notEqual(h05, h10, 'segmento 0.5x nunca pode ter o mesmo hash de segmento 1.0x');

  // Se a cena "a" ja estiver em cache 1.0x, sobram apenas 16s fora do cache (<=25s), entao a previa ja faz "b" em 1.0x!
  writeFileSync(path.join(dir, `a_e100_${h10}.mkv`), 'cache_simulado');
  const decIncremental = decidirEscalaRender(tlLongo, 'previa', dir, 'base1', dir);
  assert.equal(decIncremental.escala, 1, 'quando so 1 cena de 16s mudou, renderiza direto em 1.0x');
});
