import assert from 'node:assert/strict';
import { test } from 'node:test';
import { montarPromptExterno } from '../engine/roteiro/gerador.ts';
import { nomeDoIdioma, normalizarIdioma } from '../engine/roteiro/idiomas.ts';

test('T05 comp. 1: codigo valido e normalizado', () => {
  const casos: [string | undefined, string][] = [
    ['en_US', 'en-us'],
    ['pt-BR', 'pt-br'],
    ['ja', 'ja'],
    ['fil', 'fil'],
    ['es-419', 'es-419'],
    ['zh_Hans_CN', 'zh-hans-cn'],
    ['en-abcdefgh', 'en-abcdefgh'],
    ['', 'pt-br'],
    ['   ', 'pt-br'],
    [undefined, 'pt-br'],
  ];
  for (const [entrada, esperado] of casos) assert.equal(normalizarIdioma(entrada), esperado, String(entrada));
});

test('T05 comp. 1: codigo invalido lanca a mensagem do contrato', () => {
  for (const valor of ['e', 'engl', 'english', 'português', '12', 'en-a', 'en-abcdefghi', 'en-', 'en--us', 'en us', '../x']) {
    assert.throws(() => normalizarIdioma(valor), {
      message: `Idioma inválido: "${valor}". Use um código como pt-br, en-us ou ja.`,
    });
  }
});

test('T05 comp. 6: nomeDoIdioma da o nome em portugues', () => {
  assert.equal(nomeDoIdioma('en-us'), 'Inglês (Estados Unidos)');
});

test('T05 comp. 6: o prompt mostra nome e codigo e pede falas e textos na tela nesse idioma', async (t) => {
  const casos: [string | undefined, string][] = [
    [undefined, 'Português (Brasil) (pt-br)'],
    ['en-us', 'Inglês (Estados Unidos) (en-us)'],
    ['ja', 'Japonês (ja)'],
    ['ar', 'Árabe (ar)'],
  ];
  for (const [idioma, esperado] of casos) {
    await t.test(esperado, () => {
      const prompt = montarPromptExterno({ perfilId: 'documentario_escuro', tema: 'Trens', idioma });

      assert.ok(prompt.includes(esperado), `faltou "${esperado}" no prompt`);
      assert.match(prompt, /falas[^\n]*textos na tela|textos na tela[^\n]*falas/i);
    });
  }
});

test('T05 comp. 6: sem voz padrao, o exemplo de @narrador traz <voz do idioma>', async (t) => {
  const casos: ['tts_kokoro' | 'tts_magpie', string][] = [
    ['tts_kokoro', 'ko'],
    ['tts_magpie', 'fr'],
  ];
  for (const [modoVoz, idioma] of casos) {
    await t.test(`${modoVoz} ${idioma}`, () => {
      const prompt = montarPromptExterno({ perfilId: 'documentario_escuro', tema: 'Trens', idioma, modoVoz });

      assert.match(prompt, /@narrador:[^\n"]*<voz do idioma>/);
    });
  }
});
