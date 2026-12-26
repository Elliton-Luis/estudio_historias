// T05 comp. 13: eventos ASS gravados com o código anterior à task.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { gerarLegendasAss } from '../engine/audio/legendas_ass.ts';
import type { ProporcaoTela, TimelineProjeto } from '../engine/contratos.ts';
import { palavrasVisiveis, quebrarLinhas } from '../engine/roteiro/palavras.ts';

function eventos(texto: string, largura: number, altura: number, proporcao: ProporcaoTela): string[] {
  const pasta = mkdtempSync(path.join(tmpdir(), 'cinova_ass_'));
  const saida = path.join(pasta, 'legendas.ass');
  const fala = { id: 'a', arquivo: '', quem: 'narrador', texto, inicio: 0, duracao: 60 };
  const timeline = { formato: { proporcao, largura, altura, fps: 10 }, legenda: {}, falas: [fala] };
  gerarLegendasAss(timeline as unknown as TimelineProjeto, saida, largura, altura);
  const linhas = readFileSync(saida, 'utf-8').split('\n').filter((l) => l.startsWith('Dialogue:'));
  rmSync(pasta, { recursive: true, force: true });
  return linhas;
}

// Texto que a tela mostra: sem as marcas de estilo do ASS.
const textoVisivel = (evento: string) => evento.replace(/^(?:[^,]*,){9}/, '').replace(/\{[^}]*\}/g, '');
const palavrasDe = (texto: string) =>
  palavrasVisiveis({ id: 'a', arquivo: '', quem: 'narrador', texto, inicio: 0, duracao: 60 }).map((p) => p.texto);

test('T05 comp. 13: legenda pt-br vertical sai identica a anterior', () => {
  const esperado = [
    String.raw`Dialogue: 0,0:00:00.00,0:00:00.33,Base,,0,0,0,,{\an2\pos(540,1478)}{\c&H0049B9E8\fscx106\fscy106}Em{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}2024{\alpha&H00&} {\alpha&HB0&}a{\alpha&H00&} {\alpha&HB0&}inflação{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:00.33,0:00:00.90,Base,,0,0,0,,{\an2\pos(540,1478)}Em {\c&H0049B9E8\fscx106\fscy106}2024{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}a{\alpha&H00&} {\alpha&HB0&}inflação{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:00.90,0:00:01.15,Base,,0,0,0,,{\an2\pos(540,1478)}Em 2024 {\c&H0049B9E8\fscx106\fscy106}a{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}inflação{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:01.15,0:00:02.22,Base,,0,0,0,,{\an2\pos(540,1478)}Em 2024 a {\c&H0049B9E8\fscx106\fscy106}inflação{\c&H00FBF6F4\fscx100\fscy100}`,
    String.raw`Dialogue: 0,0:00:02.22,0:00:02.96,Base,,0,0,0,,{\an2\pos(540,1478)}{\alpha&H99&\fscx88\fscy88}Em 2024 a inflação{\alpha&H00&\fscx100\fscy100}\N{\c&H0049B9E8\fscx106\fscy106}segundo{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}o{\alpha&H00&} {\alpha&HB0&}IBGE{\alpha&H00&} {\alpha&HB0&}caiu{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:02.96,0:00:03.21,Base,,0,0,0,,{\an2\pos(540,1478)}{\alpha&H99&\fscx88\fscy88}Em 2024 a inflação{\alpha&H00&\fscx100\fscy100}\Nsegundo {\c&H0049B9E8\fscx106\fscy106}o{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}IBGE{\alpha&H00&} {\alpha&HB0&}caiu{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:03.21,0:00:03.95,Base,,0,0,0,,{\an2\pos(540,1478)}{\alpha&H99&\fscx88\fscy88}Em 2024 a inflação{\alpha&H00&\fscx100\fscy100}\Nsegundo o {\c&H0049B9E8\fscx106\fscy106}IBGE{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}caiu{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:03.95,0:00:04.52,Base,,0,0,0,,{\an2\pos(540,1478)}{\alpha&H99&\fscx88\fscy88}Em 2024 a inflação{\alpha&H00&\fscx100\fscy100}\Nsegundo o IBGE {\c&H0049B9E8\fscx106\fscy106}caiu{\c&H00FBF6F4\fscx100\fscy100}`,
    String.raw`Dialogue: 0,0:00:04.52,0:00:05.26,Base,,0,0,0,,{\an2\pos(540,1478)}{\alpha&H99&\fscx88\fscy88}segundo o IBGE caiu{\alpha&H00&\fscx100\fscy100}\N{\c&H0049B9E8\fscx106\fscy106}pouco{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}é{\alpha&H00&} {\alpha&HB0&}bom{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:05.26,0:00:05.51,Base,,0,0,0,,{\an2\pos(540,1478)}{\alpha&H99&\fscx88\fscy88}segundo o IBGE caiu{\alpha&H00&\fscx100\fscy100}\Npouco {\c&H0049B9E8\fscx106\fscy106}é{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}bom{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:05.51,0:00:07.00,Base,,0,0,0,,{\an2\pos(540,1478)}{\alpha&H99&\fscx88\fscy88}segundo o IBGE caiu{\alpha&H00&\fscx100\fscy100}\Npouco é {\c&H0049B9E8\fscx106\fscy106}bom{\c&H00FBF6F4\fscx100\fscy100}`,
  ];

  assert.deepEqual(eventos("Em 2024, a inflação — segundo o IBGE — caiu: \"pouco\" é bom?", 1080, 1920, '9:16'), esperado);
});

test('T05 comp. 13: legenda en-us horizontal sai identica a anterior', () => {
  const esperado = [
    String.raw`Dialogue: 0,0:00:00.00,0:00:00.53,Base,,0,0,0,,{\an2\pos(960,961)}{\c&H0049B9E8\fscx106\fscy106}It's{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}a{\alpha&H00&} {\alpha&HB0&}well-known{\alpha&H00&} {\alpha&HB0&}fact{\alpha&H00&} {\alpha&HB0&}prices{\alpha&H00&} {\alpha&HB0&}don't{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:00.53,0:00:00.79,Base,,0,0,0,,{\an2\pos(960,961)}It's {\c&H0049B9E8\fscx106\fscy106}a{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}well-known{\alpha&H00&} {\alpha&HB0&}fact{\alpha&H00&} {\alpha&HB0&}prices{\alpha&H00&} {\alpha&HB0&}don't{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:00.79,0:00:01.85,Base,,0,0,0,,{\an2\pos(960,961)}It's a {\c&H0049B9E8\fscx106\fscy106}well-known{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}fact{\alpha&H00&} {\alpha&HB0&}prices{\alpha&H00&} {\alpha&HB0&}don't{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:01.85,0:00:02.47,Base,,0,0,0,,{\an2\pos(960,961)}It's a well-known {\c&H0049B9E8\fscx106\fscy106}fact{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}prices{\alpha&H00&} {\alpha&HB0&}don't{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:02.47,0:00:03.18,Base,,0,0,0,,{\an2\pos(960,961)}It's a well-known fact {\c&H0049B9E8\fscx106\fscy106}prices{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}don't{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:03.18,0:00:03.79,Base,,0,0,0,,{\an2\pos(960,961)}It's a well-known fact prices {\c&H0049B9E8\fscx106\fscy106}don't{\c&H00FBF6F4\fscx100\fscy100}`,
    String.raw`Dialogue: 0,0:00:03.79,0:00:04.32,Base,,0,0,0,,{\an2\pos(960,961)}{\c&H0049B9E8\fscx106\fscy106}fall{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}much{\alpha&H00&} {\alpha&HB0&}right{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:04.32,0:00:05.29,Base,,0,0,0,,{\an2\pos(960,961)}fall {\c&H0049B9E8\fscx106\fscy106}much{\c&H00FBF6F4\fscx100\fscy100} {\alpha&HB0&}right{\alpha&H00&}`,
    String.raw`Dialogue: 0,0:00:05.29,0:00:07.00,Base,,0,0,0,,{\an2\pos(960,961)}fall much {\c&H0049B9E8\fscx106\fscy106}right{\c&H00FBF6F4\fscx100\fscy100}`,
  ];

  assert.deepEqual(eventos("It's a well-known fact: prices don't fall (much)... right?", 1920, 1080, '16:9'), esperado);
});

test('T05 comp. 12: texto sem espacos e dividido em palavras', async (t) => {
  const casos: [string, string, string[]][] = [
    ['japones', '私は東京に住んでいます', ['私', 'は', '東京', 'に', '住', 'んで', 'い', 'ます']],
    ['chines', '我们今天学习中文', ['我们', '今天', '学习', '中文']],
    ['tailandes', 'ฉันชอบกินข้าว', ['ฉัน', 'ชอบ', 'กิน', 'ข้าว']],
    ['laosiano', 'ຂ້ອຍກິນເຂົ້າ', ['ຂ້ອຍ', 'ກິນເຂົ້າ']],
    ['khmer', 'ខ្ញុំញ៉ាំបាយ', ['ខ្ញុំ', 'ញ៉ាំបាយ']],
    ['birmanes', 'ကျွန်တော်ထမင်းစားတယ်', ['ကျွန်တော်', 'ထမင်းစား', 'တယ်']],
  ];
  for (const [nome, texto, palavras] of casos) {
    await t.test(nome, () => assert.deepEqual(palavrasDe(texto), palavras));
  }
});

test('T05 comp. 12: a legenda nao cria espaco que o texto nao tem', async (t) => {
  for (const texto of ['私は東京に住んでいます', '我们今天学习中文', 'ฉันชอบกินข้าว']) {
    await t.test(texto, () => {
      const vistos = eventos(texto, 1920, 1080, '16:9').map(textoVisivel);
      assert.deepEqual([...new Set(vistos)], [texto]);
    });
  }
});

test('T05 comp. 12: texto sem espacos longo quebra em linhas sem perder nem criar caractere', () => {
  const texto = '私は東京に住んでいます'.repeat(6);

  const linhas = [...new Set(eventos(texto, 1920, 1080, '16:9').map(textoVisivel))];

  assert.ok(linhas.length >= 2, 'esperava mais de uma linha');
  assert.equal(linhas.join(''), texto);
});

test('T05 comp. 12: texto com espacos mantem a divisao e a quebra de antes', () => {
  assert.deepEqual(palavrasDe('오늘은 날씨가 좋다'), ['오늘은', '날씨가', '좋다']);
  assert.deepEqual(quebrarLinhas(['um', 'dois', 'tres'], 8), [[0, 1], [2]]);
});

test('T05 comp. 12: so o pedaco sem espaco em escrita sem espaco passa pelo segmentador', () => {
  assert.deepEqual(palavrasDe('well-known app-store 私は東京に住んでいます iPhone 15'), [
    'well-known', 'app-store', '私', 'は', '東京', 'に', '住', 'んで', 'い', 'ます', 'iPhone', '15',
  ]);
});

test('T05 comp. 12: pontuacao depois de sinal de abertura mantem a ordem do texto e nao cria espaco', async (t) => {
  for (const texto of ['彼は「…違う」と言った。', '東京「——京都」', '他说「……不对」然后走了。']) {
    await t.test(texto, () => {
      assert.equal(palavrasDe(texto).join(''), texto);

      const vistos = eventos(texto, 1920, 1080, '16:9').map(textoVisivel);
      assert.deepEqual([...new Set(vistos)], [texto]);
    });
  }
});
