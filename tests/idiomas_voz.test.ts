import { pedidosDeSintese, type VozPedida } from './idiomas_processos_duble.ts';
import * as projeto from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

type Motor = 'tts_kokoro' | 'tts_magpie';
let contador = 0;

async function criarEAvancar(motor: Motor, cabecalho: string[]): Promise<void> {
  const m = await projeto.orquestrador.criarProjeto({
    roteiroTexto: projeto.montarRoteiro(`Voz ${++contador}`, [
      ...cabecalho,
      '== ab doc_abertura | dissolve 2s | titulo="Inicio"',
      'narrador: hello world',
    ]),
    modoVoz: motor,
    consumirInput: false,
    autoAvancarPrevia: false,
  });
  await projeto.previa(m);
}

/** Cria um projeto narrado e devolve a voz que chegou ao pedido de síntese (dublado). */
async function vozPedida(motor: Motor, cabecalho: string[]): Promise<VozPedida> {
  pedidosDeSintese.length = 0;
  await assert.rejects(criarEAvancar(motor, cabecalho), /dublê: síntese interrompida/);
  return pedidosDeSintese[0].vozes.narrador;
}

test('T05 comp. 7: Kokoro sem voz declarada usa a voz padrao e o idioma que o motor aceita', async (t) => {
  const casos: [string, string, string][] = [
    ['pt-br', 'pm_alex', 'pt-br'],
    ['pt', 'pm_alex', 'pt-br'],
    ['pt-pt', 'pm_alex', 'pt-br'],
    ['en-au', 'am_adam', 'en-us'],
    ['en-us', 'am_adam', 'en-us'],
    ['en', 'am_adam', 'en-us'],
    ['en-gb', 'bm_george', 'en-gb'],
    ['es-mx', 'em_alex', 'es'],
    ['es', 'em_alex', 'es'],
    ['fr-fr', 'ff_siwis', 'fr-fr'],
    ['fr', 'ff_siwis', 'fr-fr'],
    ['fr-ca', 'ff_siwis', 'fr-fr'],
    ['it-it', 'im_nicola', 'it'],
    ['it', 'im_nicola', 'it'],
    ['hi-in', 'hm_omega', 'hi'],
    ['hi', 'hm_omega', 'hi'],
    ['ja', 'jm_kumo', 'ja'],
    ['zh', 'zm_yunxi', 'cmn'],
    ['ja-jp', 'jm_kumo', 'ja'],
    ['zh-cn', 'zm_yunxi', 'cmn'],
    ['zh-tw', 'zm_yunxi', 'cmn'],
  ];
  for (const [idioma, voz, idiomaDoMotor] of casos) {
    await t.test(idioma, async () => {
      const pedida = await vozPedida('tts_kokoro', [`idioma: ${idioma}`]);
      assert.deepEqual([pedida.provedor, pedida.voz, pedida.idioma], ['kokoro', voz, idiomaDoMotor]);
    });
  }
});

test('T05 comp. 8: Magpie sem voz declarada usa a voz padrao do idioma', async (t) => {
  const casos: [string, string, string][] = [
    ['pt-br', 'PT-BR.Diego', 'pt-BR'],
    ['en-us', 'EN-US.Leo', 'en-US'],
    ['pt', 'PT-BR.Diego', 'pt-BR'],
    ['pt-pt', 'PT-BR.Diego', 'pt-BR'],
    ['en', 'EN-US.Leo', 'en-US'],
    ['en-gb', 'EN-US.Leo', 'en-US'],
    ['en-au', 'EN-US.Leo', 'en-US'],
    ['es', 'ES-US.Diego', 'es-US'],
    ['es-us', 'ES-US.Diego', 'es-US'],
    ['es-es', 'ES-US.Diego', 'es-US'],
  ];
  for (const [idioma, voz, idiomaDoMotor] of casos) {
    await t.test(idioma, async () => {
      const pedida = await vozPedida('tts_magpie', [`idioma: ${idioma}`]);
      assert.equal(pedida.provedor, 'magpie');
      assert.equal(pedida.voz.replace('Magpie-Multilingual.', ''), voz);
      assert.equal(pedida.idioma, idiomaDoMotor);
    });
  }
});

test('T05 comp. 9: idioma sem voz padrao da erro antes da sintese', async (t) => {
  const casos: [Motor, string, string][] = [
    ['tts_kokoro', 'ko-kr', 'Kokoro'],
    ['tts_kokoro', 'sw', 'Kokoro'],
    ['tts_magpie', 'fr-fr', 'Magpie'],
    ['tts_magpie', 'ja', 'Magpie'],
  ];
  for (const [motor, idioma, nome] of casos) {
    await t.test(`${nome} ${idioma}`, async () => {
      pedidosDeSintese.length = 0;
      await assert.rejects(
        async () => {
          const m = await projeto.orquestrador.criarProjeto({
            roteiroTexto: projeto.montarRoteiro(`Sem voz ${++contador}`, [
              `idioma: ${idioma}`,
              '== ab doc_abertura | dissolve 2s | titulo="Inicio"',
              'narrador: hello world',
            ]),
            modoVoz: motor,
            consumirInput: false,
            autoAvancarPrevia: false,
          });
          await projeto.previa(m);
        },
        {
          message: `O ${nome} não tem voz padrão para "${idioma}". Declare "@narrador: ..." no roteiro ou use áudio externo.`,
        },
      );
      assert.equal(pedidosDeSintese.length, 0);
    });
  }
});

test('T05 comp. 9: voz declarada vence e recebe o idioma do projeto', async () => {
  const pedida = await vozPedida('tts_kokoro', ['idioma: ja-jp', '@narrador: kokoro pf_dora']);
  assert.deepEqual([pedida.voz, pedida.idioma], ['pf_dora', 'ja']);
});

test('T05 comp. 9: voz declarada com idioma proprio mantem o seu', async () => {
  const pedida = await vozPedida('tts_kokoro', ['idioma: en-us', '@narrador: kokoro ff_siwis | idioma fr-fr']);
  assert.deepEqual([pedida.voz, pedida.idioma], ['ff_siwis', 'fr-fr']);
});

test('T05 comp. 9: voz declarada permite idioma sem voz padrao', async () => {
  const pedida = await vozPedida('tts_kokoro', ['idioma: ko-kr', '@narrador: kokoro pm_santa']);
  assert.equal(pedida.voz, 'pm_santa');
});

test('T05 comp. 7: kokoro ou magpie sem nome de voz usa a voz padrao do idioma', async (t) => {
  const casos: [Motor, string, string, string, string][] = [
    ['tts_kokoro', '@narrador: kokoro', 'ja-jp', 'jm_kumo', 'ja'],
    ['tts_kokoro', '@narrador: kokoro', 'en-us', 'am_adam', 'en-us'],
    ['tts_magpie', '@narrador: magpie', 'en-us', 'EN-US.Leo', 'en-US'],
    ['tts_magpie', '@narrador: magpie', 'es-es', 'ES-US.Diego', 'es-US'],
  ];
  for (const [motor, declaracao, idioma, voz, idiomaDoMotor] of casos) {
    await t.test(`${declaracao} ${idioma}`, async () => {
      const pedida = await vozPedida(motor, [`idioma: ${idioma}`, declaracao]);
      assert.equal(pedida.voz.replace('Magpie-Multilingual.', ''), voz);
      assert.equal(pedida.idioma, idiomaDoMotor);
    });
  }
});

test('T05 comp. 9: motor sem nome de voz em idioma sem voz padrao da erro antes da sintese', async () => {
  pedidosDeSintese.length = 0;

  await assert.rejects(criarEAvancar('tts_kokoro', ['idioma: ko', '@narrador: kokoro']), {
    message: 'O Kokoro não tem voz padrão para "ko". Declare "@narrador: ..." no roteiro ou use áudio externo.',
  });

  assert.equal(pedidosDeSintese.length, 0);
});
