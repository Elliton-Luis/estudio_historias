// T03 comp. 8: as medidas de qualidade rodam juntas e o relatório não muda.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import { espiao } from './processos_espiados.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const { avaliarQualidadeProjeto } = await import('../engine/render/qualidade.ts');

const perfil = carregarPerfil('documentario_escuro');
const roteiro = interpretarRoteiro(`
titulo: Paralelo
perfil: documentario_escuro
formato: 16:9
fps: 12
== a doc_citacao 4s | texto="Um"
narrador: uma frase curta.
== b doc_citacao 1s | texto="Dois"
== c doc_citacao 1s | texto="Tres"
`);
const video = path.join(PASTA_DADOS_TESTE, 'video.mp4');
ffmpeg(['-f', 'lavfi', '-i', 'color=gray:s=320x180:r=12', '-t', '4', video]);
const audio = path.join(PASTA_DADOS_TESTE, 'fala.wav');
ffmpeg(['-f', 'lavfi', '-i', "aevalsrc='if(between(t,1,2.5),0.3*sin(2*PI*440*t),0)':s=48000:d=4", audio]);
const timeline = montarTimelineProjeto(
  roteiro,
  perfil,
  {
    modo: 'externo', arquivoAbsoluto: audio, duracao_s: 4, metodo: 'proporcional',
    cenas: [
      { id: 'a', inicio_s: 0, fim_s: 3, fala_inicio_s: 1, fala_fim_s: 2.5, palavras: [] },
      { id: 'b', inicio_s: 3, fim_s: 3.5, fala_inicio_s: 3, fala_fim_s: 3, palavras: [] },
      { id: 'c', inicio_s: 3.5, fim_s: 4, fala_inicio_s: 3.5, fala_fim_s: 3.5, palavras: [] },
    ],
  },
  (s) => s,
);

test('T03 comp. 8: as medidas se sobrepoem e os itens mantem a ordem e os valores', async () => {
  espiao.maximoSimultaneos = 0;

  const r = await avaliarQualidadeProjeto({
    caminhoVideoMp4: video, caminhoAudioWav: audio, alvo: 'previa', escalaEsperada: 1,
    roteiro, timeline, perfil, modoVoz: 'externo',
  });

  assert.ok(espiao.maximoSimultaneos >= 2, `máximo de processos juntos: ${espiao.maximoSimultaneos}`);
  assert.deepEqual(r.itens.map((i) => i.codigo), [
    'roteiro_conformidade', 'video_resolucao', 'sincronia_duracao', 'video_brilho', 'audio_true_peak',
    'audio_loudness_voz', 'audio_margem_fala_fundo', 'audio_sincronia_estimada',
  ]);
  const m = r.metricas;
  assert.deepEqual([m.largura, m.altura, m.fps, m.duracao_video_s, m.duracao_audio_s], [320, 180, 12, 4, 4]);
  assert.ok([m.lufs_integrado, m.true_peak_dbtp, m.margem_fala_fundo_db, m.brilho_medio_yavg].every(Number.isFinite));
});
