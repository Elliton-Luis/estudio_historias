// T05 comp. 10: projeto alinhado antes da task. Os nomes e os hashes do cache são os do código anterior.
import { pedidosDeAlinhamento } from './idiomas_processos_duble.ts';
import * as projeto from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { DIR_INPUT } from '../engine/caminhos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';

const sha = (...partes: (string | Buffer)[]) => {
  const hash = createHash('sha1');
  for (const parte of partes) hash.update(parte);
  return hash.digest('hex').slice(0, 12);
};
let contador = 0;

/** Deixa o projeto como o código anterior o deixava, com o método "guardado_antigo" como marca. */
async function projetoAlinhadoAntes(idioma: string, fala: string) {
  mkdirSync(DIR_INPUT, { recursive: true });
  projeto.ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '4', path.join(DIR_INPUT, 'voz.wav')]);
  const m = await projeto.orquestrador.criarProjeto({
    roteiroTexto: projeto.montarRoteiro(`Guardado ${++contador}`, [
      `idioma: ${idioma}`,
      '== ab doc_abertura | dissolve 2s | titulo="Inicio"',
      `narrador: ${fala}`,
    ]),
    modoVoz: 'externo',
    autoAvancarPrevia: false,
  });
  await projeto.previa(m);

  const pasta = projeto.pastaDe(m);
  const interm = path.join(pasta, 'intermediarios');
  const audio = path.join(pasta, projeto.ler(m.id).caminhos.audio_original!);
  const cenas = [{ id: 'ab', texto: fala, duracao_min: 2 }];
  for (const nome of readdirSync(interm).filter((n) => n.startsWith('alinhamento_'))) rmSync(path.join(interm, nome));
  const cena = { id: 'ab', inicio_s: 0, fim_s: 4, fala_inicio_s: 0, fala_fim_s: 4, palavras: fala.split(' ').map(() => null) };
  writeFileSync(
    path.join(interm, `alinhamento_${sha(readFileSync(audio), JSON.stringify(cenas))}.json`),
    JSON.stringify({ duracao_s: 4, metodo: 'guardado_antigo', cenas: [cena] }),
  );
  const arqTimeline = path.join(interm, 'timeline.json');
  const timeline = JSON.parse(readFileSync(arqTimeline, 'utf-8'));
  writeFileSync(arqTimeline, JSON.stringify({ ...timeline, metodo_alinhamento: 'guardado_antigo' }));
  const assinaturaAudio = `${statSync(audio).size}:${Math.round(statSync(audio).mtimeMs)}`;
  const perfil = JSON.stringify(carregarPerfil(m.perfil));
  projeto.mudarManifesto(m, (atual) => {
    atual.etapas.audio.hash_entrada = sha(`${projeto.textoDoRoteiro(m)}|externo|${assinaturaAudio}|${perfil}`);
  });
  pedidosDeAlinhamento.length = 0;
  return { m, metodo: () => JSON.parse(readFileSync(arqTimeline, 'utf-8')).metodo_alinhamento };
}

const AVANCOS = [
  ['previa', false],
  ['previa forcada', true],
] as const;

test('T05 comp. 10: fala em portugues e ingles mantem o alinhamento guardado', async (t) => {
  const casos: [string, string][] = [
    ['pt-br', 'não há previsão de chuva'],
    ['en-us', 'no rain is expected'],
  ];
  for (const [idioma, fala] of casos) {
    for (const [nome, forcar] of AVANCOS) {
      await t.test(`${idioma} ${nome}`, async () => {
        const { m, metodo } = await projetoAlinhadoAntes(idioma, fala);

        await projeto.orquestrador.avancarOuRetomarProjeto(`${m.perfil}/${m.id}`, { forcar });

        assert.equal(pedidosDeAlinhamento.length, 0);
        assert.equal(metodo(), 'guardado_antigo');
      });
    }
  }
});

test('T05 comp. 10: fala com letras fora do latim refaz o alinhamento guardado', async (t) => {
  for (const [nome, forcar] of AVANCOS) {
    await t.test(nome, async () => {
      const { m, metodo } = await projetoAlinhadoAntes('ru', 'сегодня идет дождь');

      await projeto.orquestrador.avancarOuRetomarProjeto(`${m.perfil}/${m.id}`, { forcar });

      assert.equal(pedidosDeAlinhamento.length, 1);
      assert.equal(metodo(), 'proporcional');
    });
  }
});
