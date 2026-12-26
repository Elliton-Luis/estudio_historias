// T02 comp. 18 e 19: a qualidade avisa o que foi estimado ou não foi medido.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { avaliarQualidadeProjeto } from '../engine/render/qualidade.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const perfil = carregarPerfil('documentario_escuro');
const roteiro = interpretarRoteiro(`
titulo: Medidas
perfil: documentario_escuro
formato: 16:9
fps: 12
== a doc_citacao 1s | texto="Um"
narrador: uma frase curta.
`);

const arquivo = (nome: string) => path.join(PASTA_DADOS_TESTE, nome);
const video = arquivo('video.mp4');
ffmpeg(['-f', 'lavfi', '-i', 'color=gray:s=320x180:r=12', '-t', '1', video]);
const silencio = arquivo('silencio.wav');
ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '1', silencio]);
const apito = arquivo('apito.wav');
ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=880:sample_rate=48000', '-t', '1', apito]);
const corrompido = arquivo('corrompido.wav');
writeFileSync(corrompido, 'isto nao e audio');
const semImagem = arquivo('sem_imagem.mp4');
ffmpeg(['-i', apito, '-c:a', 'aac', semImagem]);

function timelineComAudio(metodo: string): TimelineProjeto {
  return montarTimelineProjeto(
    roteiro,
    perfil,
    {
      modo: 'externo', arquivoAbsoluto: apito, duracao_s: 1, metodo,
      cenas: [{ id: 'a', inicio_s: 0, fim_s: 1, fala_inicio_s: 0.1, fala_fim_s: 0.9, palavras: [] }],
    },
    () => apito,
  );
}

const muda = (): TimelineProjeto => ({ ...timelineComAudio('mms_fa'), falas: [], sons: [], audio_unico: undefined });

async function itens(timeline: TimelineProjeto, audio: string, mp4 = video) {
  return (await avaliarQualidadeProjeto({
    caminhoVideoMp4: mp4, caminhoAudioWav: audio, alvo: 'previa', escalaEsperada: 1,
    roteiro, timeline, perfil, modoVoz: 'externo',
  })).itens;
}

const nomesAusentes = (lista: Awaited<ReturnType<typeof itens>>) =>
  lista.filter((i) => i.codigo === 'medicao_ausente').map((i) => `${i.status}: ${i.mensagem}`).join(' | ');

test('T02 comp. 18: alinhamento proporcional gera o aviso de sincronia estimada', async () => {
  const timeline = timelineComAudio('proporcional');

  const item = (await itens(timeline, apito)).find((i) => i.codigo === 'audio_sincronia_estimada');

  assert.equal(timeline.metodo_alinhamento, 'proporcional');
  assert.equal(item?.categoria, 'audio');
  assert.equal(item?.status, 'aviso');
  assert.equal(item?.mensagem, 'Sincronia das palavras estimada, sem alinhamento fonético. Confira as legendas ouvindo o vídeo.');
});

test('T02 comp. 18: alinhamento fonetico e timeline antiga nao geram o aviso', async () => {
  const antiga = timelineComAudio('proporcional');
  delete antiga.metodo_alinhamento;

  for (const timeline of [timelineComAudio('mms_fa'), antiga]) {
    assert.equal((await itens(timeline, apito)).some((i) => i.codigo === 'audio_sincronia_estimada'), false);
  }
});

test('T02 comp. 19: True Peak nulo em projeto com voz gera medicao_ausente', async () => {
  assert.match(nomesAusentes((await itens(timelineComAudio('mms_fa'), silencio))), /^aviso: .*True Peak/i);
});

test('T02 comp. 19: audio ilegivel aponta LUFS e True Peak', async () => {
  const ausentes = nomesAusentes((await itens(timelineComAudio('mms_fa'), corrompido)));

  assert.match(ausentes, /LUFS/i);
  assert.match(ausentes, /True Peak/i);
});

test('T02 comp. 19: projeto sem voz e com som continua a medir True Peak', async () => {
  const timeline = { ...muda(), sons: [{ arquivo: apito, inicio: 0, volume: 1 }] };

  assert.match(nomesAusentes((await itens(timeline, silencio))), /True Peak/i);
});

test('T02 comp. 19: projeto sem voz e sem som ignora LUFS e True Peak', async () => {
  assert.equal(nomesAusentes((await itens(muda(), corrompido))), '');
});

test('T02 comp. 19: brilho nulo gera medicao_ausente, mesmo sem voz e sem som', async () => {
  assert.match(nomesAusentes((await itens(muda(), silencio, semImagem))), /^aviso: .*(brilho|YAVG|lumin)/i);
});

test('T02 comp. 19: todas as medidas presentes nao geram medicao_ausente', async () => {
  assert.equal(nomesAusentes((await itens(timelineComAudio('mms_fa'), apito))), '');
});
