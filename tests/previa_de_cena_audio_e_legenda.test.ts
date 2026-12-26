// T02 comp. 13: a prévia de uma cena leva o trecho de áudio e as legendas dela, e não de outra.
import { ffmpeg, orquestrador, pastaDe } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { before, test } from 'node:test';
import type { ManifestoProjeto } from '../engine/contratos.ts';

// Um segundo por cena, cada uma com frequência e palavras próprias; a fala começa 0,25 s depois da cena.
const CENAS = [
  { id: 'a', hertz: 300, texto: 'alfa primeira' },
  { id: 'b', hertz: 1000, texto: 'bravo segunda' },
  { id: 'c', hertz: 3000, texto: 'charlie terceira' },
];

let projeto: ManifestoProjeto;

/** Grava o alinhamento no cache que o motor lê, para o teste não rodar o alinhador em Python. */
function gravarAlinhamento(pasta: string, audio: string): void {
  const pedido = CENAS.map((c) => ({ id: c.id, texto: c.texto, duracao_min: 1 }));
  const hash = createHash('sha1').update(readFileSync(audio)).update(JSON.stringify(pedido)).digest('hex').slice(0, 12);
  const cenas = CENAS.map((c, i) => ({
    id: c.id, inicio_s: i, fim_s: i + 1, fala_inicio_s: i + 0.25, fala_fim_s: i + 0.75,
    palavras: [[i + 0.25, i + 0.5], [i + 0.5, i + 0.75]],
  }));
  mkdirSync(path.join(pasta, 'intermediarios'), { recursive: true });
  writeFileSync(
    path.join(pasta, 'intermediarios', `alinhamento_${hash}.json`),
    JSON.stringify({ duracao_s: 3, metodo: 'mms_fa', cenas }),
  );
}

before(async () => {
  projeto = await orquestrador.criarProjeto({
    roteiroTexto: [
      'titulo: Trecho certo', 'perfil: documentario_escuro', 'formato: 16:9', 'fps: 12',
      ...CENAS.flatMap((c) => [`== ${c.id} doc_citacao | 1s | texto="Frase"`, `narrador: ${c.texto}`]),
    ].join('\n'),
    modoVoz: 'externo',
    consumirInput: false,
  });
  const pasta = pastaDe(projeto);
  const audio = path.join(pasta, 'originais', 'voz.wav');
  const tons = CENAS.flatMap((c) => ['-f', 'lavfi', '-i', `sine=frequency=${c.hertz}:sample_rate=48000:duration=1`]);
  ffmpeg([...tons, '-filter_complex', 'concat=n=3:v=0:a=1', audio]);
  orquestrador.anexarAudioAoProjeto(projeto.id, audio);
  gravarAlinhamento(pasta, audio);
  await orquestrador.avancarOuRetomarProjeto(projeto.id, { ateEtapa: 'previa', somenteCenaId: 'b' });
});

/** Frequência dominante do miolo do áudio, pela contagem de cruzamentos do zero. */
function frequenciaDoAudio(video: string): number {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', video, '-ss', '0.2', '-t', '0.6', '-vn',
    '-ac', '1', '-ar', '48000', '-f', 's16le', '-'], { maxBuffer: 4 << 20 });
  const amostras = Array.from({ length: r.stdout.length / 2 }, (_, i) => r.stdout.readInt16LE(i * 2));
  const subidas = amostras.filter((v, i) => i > 0 && v >= 0 && amostras[i - 1] < 0).length;
  return subidas / (amostras.length / 48000);
}

test('T02 comp. 13: o audio da previa e o trecho da cena escolhida, que nao e a primeira', () => {
  const hertz = frequenciaDoAudio(path.join(pastaDe(projeto), 'intermediarios/previa_cena.mp4'));

  assert.ok(Math.abs(hertz - 1000) < 50, `esperado o tom de 1000 Hz da cena b, medido ${hertz} Hz`);
});

test('T02 comp. 13: a legenda sai no tempo relativo a cena e sem a fala de outra cena', () => {
  const ass = readFileSync(path.join(pastaDe(projeto), 'intermediarios/legendas.ass'), 'utf-8');

  const falas = ass.split('\n').filter((l) => l.startsWith('Dialogue:'));
  const inicios = falas.map((l) => l.split(',')[1]);
  const textos = falas.map((l) => l.replace(/^.*?,,0,0,0,,/, '').replace(/\{[^}]*\}|\\N/g, '').toLowerCase());

  assert.deepEqual(inicios, ['0:00:00.25', '0:00:00.50']);
  assert.deepEqual(textos, ['bravo segunda', 'bravo segunda']);
});
