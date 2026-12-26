// T03 comp. 3, 6, 10 e 11: cor, codificação final, placa de vídeo e grão na composição do MP4.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import { espiao } from './processos_espiados.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

delete process.env.HS_CODIFICADOR;
const PLACA = /^h264_(nvenc|qsv|amf)$/;

const { comporMp4FinalOuPrevia } = await import('../engine/render/renderizador.ts');

// Finge que a máquina tem placa: o teste de detecção passa e a codificação do vídeo falha.
beforeEach(() => {
  delete process.env.HS_CODIFICADOR;
  espiao.abertos.length = 0;
  espiao.trocarArgumentos = (_comando, args) => {
    if (!args.some((a) => PLACA.test(a))) return args;
    return args.at(-1) === '-' ? ['-version'] : ['-opcao_que_nao_existe'];
  };
});

const usosDaPlaca = () => espiao.abertos.filter((p) => p.args.some((a) => PLACA.test(a)));
const arquivo = (nome: string) => path.join(PASTA_DADOS_TESTE, nome);

const CORES = [[200, 40, 30], [30, 160, 60], [40, 60, 200], [244, 236, 216]];
const LADO = 80;

/** Clipe como o do Remotion com JPEG: quadro JPEG em faixa completa e matriz BT.601, depois H.264 CRF 0. */
function gravarClipeComoORemotion(): string {
  const quadro = arquivo('quadro.jpg');
  const fontes = CORES.flatMap((c) => ['-f', 'lavfi', '-i',
    `color=0x${c.map((v) => v.toString(16).padStart(2, '0')).join('')}:s=${LADO}x${LADO}:d=1,format=rgb24`]);
  ffmpeg([...fontes, '-filter_complex',
    'hstack=inputs=4,scale=out_range=pc:out_color_matrix=bt601,format=yuvj444p',
    '-frames:v', '1', '-q:v', '1', quadro]);
  const clipe = arquivo('clipe.mkv');
  ffmpeg(['-loop', '1', '-framerate', '12', '-i', quadro, '-frames:v', '12', '-c:v', 'libx264', '-crf', '0',
    '-pix_fmt', 'yuvj444p', '-color_range', 'pc', '-colorspace', 'bt470bg', clipe]);
  return clipe;
}

const clipeDeCores = gravarClipeComoORemotion();
const silencio = arquivo('silencio.wav');
ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '1', silencio]);

async function compor(modo: 'previa' | 'final', extras: { grao?: number; audioWav?: string; clipe?: string } = {}) {
  const saidaMp4 = arquivo(`${modo}_${Math.random().toString(36).slice(2)}.mp4`);
  await comporMp4FinalOuPrevia({
    clipes: [extras.clipe ?? clipeDeCores], audioWav: extras.audioWav ?? silencio, legendasAss: null,
    saidaMp4, pastaIntermediarios: PASTA_DADOS_TESTE, larguraAlvo: LADO * 4, alturaAlvo: LADO,
    grao: extras.grao ?? 0, modo,
  });
  return saidaMp4;
}

function sondar(video: string): Record<string, string> {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=profile,pix_fmt,color_range,color_space,color_transfer,color_primaries', '-of', 'json', video],
    { encoding: 'utf-8' });
  return JSON.parse(r.stdout).streams[0];
}

/** Lê o quadro como um player BT.709 de faixa TV. */
function lerQuadro(video: string, formato: 'rgb24' | 'gray'): Buffer {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', video, '-frames:v', '1', '-vf',
    `scale=in_color_matrix=bt709:in_range=tv:flags=accurate_rnd+full_chroma_int,format=${formato}`, '-f', 'rawvideo', '-']);
  assert.ok(r.stdout.length > 0, String(r.stderr));
  return r.stdout;
}

// O x264 grava no próprio fluxo as opções que usou.
function opcoesDoX264(video: string): Record<string, string> {
  const texto = readFileSync(video).toString('latin1');
  const linha = /x264 - core [^\0]*?options: ([^\0]*)\0/.exec(texto);
  assert.ok(linha, 'o vídeo não foi codificado pelo libx264');
  return Object.fromEntries(linha[1].split(' ').map((par) => par.split(/=(.*)/).slice(0, 2)));
}

function conferirCodificacaoFinalPadrao(video: string): void {
  const o = opcoesDoX264(video);
  assert.deepEqual(
    { rc: o.rc, crf: o.crf, maxrate: o.vbv_maxrate, bufsize: o.vbv_bufsize, subme: o.subme, lookahead: o.rc_lookahead, deblock: o.deblock },
    { rc: 'crf', crf: '18.0', maxrate: '8000', bufsize: '16000', subme: '8', lookahead: '50', deblock: '1:0:0' },
  );
  assert.equal(sondar(video).profile, 'High');
  assert.equal(sondar(video).pix_fmt, 'yuv420p');
}

for (const modo of ['previa', 'final'] as const) {
  test(`T03 comp. 3: ${modo} converte para BT.709 faixa TV e a cor chapada difere no maximo 4`, async () => {
    const video = await compor(modo);

    const { color_range, color_space, color_transfer, color_primaries } = sondar(video);
    assert.deepEqual([color_range, color_space, color_transfer, color_primaries], ['tv', 'bt709', 'bt709', 'bt709']);
    const quadro = lerQuadro(video, 'rgb24');
    const lidas = CORES.map((_, i) => {
      const inicio = ((LADO / 2) * LADO * 4 + i * LADO + LADO / 2) * 3;
      return [...quadro.subarray(inicio, inicio + 3)];
    });
    const maiorDiferenca = Math.max(...lidas.flatMap((cor, i) => cor.map((v, k) => Math.abs(v - CORES[i][k]))));
    assert.ok(maiorDiferenca <= 4, `cores lidas ${JSON.stringify(lidas)}`);
  });
}

// O erro do arredondamento rápido depende da versão do FFmpeg: confere a opção pedida, não só a cor.
test('T03 comp. 3: previa e final pedem arredondamento preciso na conversao de cor', async (t) => {
  for (const modo of ['previa', 'final'] as const) {
    await t.test(modo, async () => {
      await compor(modo);

      const { args } = espiao.abertos.filter((p) => p.args.includes('-vf')).at(-1)!;
      const flags = /(?:^|,)scale=[^,]*\bflags=([^:,]+)/.exec(args[args.indexOf('-vf') + 1])?.[1].split('+') ?? [];
      assert.deepEqual(['lanczos', 'accurate_rnd', 'full_chroma_int'].filter((f) => !flags.includes(f)), []);
    });
  }
});

test('T03 comp. 11: o final usa libx264 slow CRF 18 com teto de 8 Mbps, sem tune grain e sem placa', async () => {
  const video = await compor('final', { grao: 0.2 });

  conferirCodificacaoFinalPadrao(video);
  assert.deepEqual(usosDaPlaca(), []);
});

test('T03 comp. 11: a previa continua libx264 veryfast CRF 20', async () => {
  const o = opcoesDoX264(await compor('previa'));

  assert.deepEqual([o.crf, o.subme, o.rc_lookahead], ['20.0', '2', '10']);
});

test('T03 comp. 11: HS_CODIFICADOR=gpu tenta a placa com 8M e, se falhar, volta para o padrao', async () => {
  process.env.HS_CODIFICADOR = 'gpu';

  const video = await compor('final');

  const tentativa = usosDaPlaca().find((p) => p.args.at(-1) !== '-');
  assert.ok(tentativa, 'a placa não foi tentada');
  const valorDe = (opcao: string) => tentativa.args[tentativa.args.indexOf(opcao) + 1];
  assert.deepEqual(['-b:v', '-maxrate', '-bufsize'].map(valorDe), ['8M', '8M', '16M']);
  conferirCodificacaoFinalPadrao(video);
});

test('T03 comp. 6: falha do FFmpeg na composicao mantem a mensagem de cada modo', async () => {
  const audioWav = arquivo('nao_existe.wav');

  await assert.rejects(async () => compor('previa', { audioWav }), /^Error: FFmpeg falhou ao compor prévia: /);
  await assert.rejects(async () => compor('final', { audioWav }), /^Error: FFmpeg falhou na composição definitiva: /);
});

test('T03 comp. 10: os quatro perfis tem grao 0', () => {
  const graos = ['arquivo_historico', 'colagem_editorial', 'documentario_escuro', 'minimalista_dados'].map(
    (id) => carregarPerfil(id).grao_1080p,
  );

  assert.deepEqual(graos, [0, 0, 0, 0]);
});

test('T03 comp. 10: a engine continua a aplicar o grao de um perfil que o pedir', async () => {
  const cinza = arquivo('cinza.mkv');
  ffmpeg(['-f', 'lavfi', '-i', `color=gray:s=${LADO * 4}x${LADO}:r=12:d=1`, '-c:v', 'libx264', '-crf', '0', cinza]);
  const tonsDistintos = async (grao: number) => new Set(lerQuadro(await compor('previa', { grao, clipe: cinza }), 'gray')).size;

  assert.equal(await tonsDistintos(0), 1);
  assert.ok((await tonsDistintos(0.5)) > 5);
});
