import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { carregarRoteiroLongo } from './roteiro.ts';
import type { TimelineLongo } from './tipos.ts';

const RAIZ_REPO = resolve(dirname(new URL(import.meta.url).pathname), '..');

type SyncSaida = {
  duracao_s: number;
  blocos: { id: string; inicio_s: number; fim_s: number }[];
};

function sincronizarComAudio(
  pastaProjeto: string,
  caminhoAudio: string,
  timeline: TimelineLongo,
  pastaBuild: string,
): TimelineLongo {
  const blocosJson = join(pastaBuild, 'blocos_sync.json');
  const timingsJson = join(pastaBuild, 'timings.json');

  writeFileSync(
    blocosJson,
    JSON.stringify(
      timeline.blocos.map((b) => ({ id: b.id, texto_falado: b.texto_falado })),
      null,
      2,
    ),
    'utf-8',
  );

  const pythonIa = join(RAIZ_REPO, '.venv_ia', 'bin', 'python');
  const scriptSync = join(RAIZ_REPO, 'longo', 'sincronizar.py');

  console.log(`Sincronizando roteiro com audio (${caminhoAudio})...`);
  execFileSync(pythonIa, [scriptSync, caminhoAudio, blocosJson, timingsJson], {
    stdio: 'inherit',
  });

  const sync = JSON.parse(readFileSync(timingsJson, 'utf-8')) as SyncSaida;
  const mapa = new Map(sync.blocos.map((b) => [b.id, b]));

  return {
    ...timeline,
    duracao_s: sync.duracao_s,
    audio: undefined, // o audio final e mixado via ffmpeg para manter qualidade e LUFS
    blocos: timeline.blocos.map((b) => {
      const t = mapa.get(b.id);
      return t ? { ...b, inicio_s: t.inicio_s, fim_s: t.fim_s } : b;
    }),
  };
}

function encontrarAudio(pastaProjeto: string, audioRoteiro?: string): string | undefined {
  if (audioRoteiro) {
    const p = resolve(pastaProjeto, audioRoteiro);
    if (existsSync(p)) return p;
  }
  for (const nome of ['audio.wav', 'audio.mp3', 'audio.m4a', 'voz.wav', 'voz.mp3']) {
    const p = join(pastaProjeto, nome);
    if (existsSync(p)) return p;
  }
  return undefined;
}

async function main() {
  const args = process.argv.slice(2);
  const conferir = args.includes('--conferir');
  const pastaArg = args.find((a) => !a.startsWith('--'));
  if (!pastaArg) {
    console.error('Uso: node longo/produzir.ts <pasta_projeto> [--conferir]');
    process.exit(1);
  }

  const pastaProjeto = resolve(pastaArg);
  const caminhoRoteiro = join(pastaProjeto, 'roteiro.txt');
  if (!existsSync(caminhoRoteiro)) {
    console.error(`Roteiro nao encontrado: ${caminhoRoteiro}`);
    process.exit(1);
  }

  const pastaBuild = join(pastaProjeto, 'build');
  mkdirSync(pastaBuild, { recursive: true });

  let timeline = carregarRoteiroLongo(caminhoRoteiro);
  const caminhoAudio = encontrarAudio(pastaProjeto, timeline.audio);
  if (caminhoAudio) {
    timeline = sincronizarComAudio(pastaProjeto, caminhoAudio, timeline, pastaBuild);
  } else {
    console.log(
      'Sem arquivo de audio encontrado: usando duracao estimada pelo texto.',
    );
  }

  const caminhoTimeline = join(pastaBuild, 'timeline.json');
  writeFileSync(caminhoTimeline, JSON.stringify(timeline, null, 2), 'utf-8');

  console.log('Empacotando composicao Remotion (1920x1080)...');
  const bundleLocation = await bundle({
    entryPoint: join(RAIZ_REPO, 'longo', 'video', 'raiz.tsx'),
    publicDir: pastaProjeto,
  });

  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: 'video-longo',
    inputProps: { timeline },
  });

  if (conferir) {
    const pastaFrames = join(pastaBuild, 'conferir_frames');
    mkdirSync(pastaFrames, { recursive: true });
    const arquivos: string[] = [];

    for (let i = 0; i < timeline.blocos.length; i++) {
      const b = timeline.blocos[i];
      const meioS = b.inicio_s + (b.fim_s - b.inicio_s) * 0.55;
      const frame = Math.min(
        composition.durationInFrames - 1,
        Math.max(0, Math.round(meioS * timeline.fps)),
      );
      const saida = join(pastaFrames, `${String(i + 1).padStart(2, '0')}_${b.id}.jpg`);
      await renderStill({
        composition,
        serveUrl: bundleLocation,
        output: saida,
        frame,
        imageFormat: 'jpeg',
        jpegQuality: 88,
        inputProps: { timeline },
      });
      arquivos.push(saida);
    }

    const saidaGrade = join(pastaBuild, 'conferir.jpg');
    const cols = Math.min(3, Math.max(1, Math.ceil(Math.sqrt(arquivos.length))));
    const rows = Math.ceil(arquivos.length / cols);
    execFileSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-pattern_type',
        'glob',
        '-i',
        join(pastaFrames, '*.jpg'),
        '-vf',
        `scale=640:360,tile=${cols}x${rows}`,
        '-q:v',
        '3',
        saidaGrade,
      ],
      { stdio: 'inherit' },
    );
    console.log(`Folha de contato pronta: ${saidaGrade}`);
    return;
  }

  const videoMudo = join(pastaBuild, 'video_mudo.mp4');
  console.log(
    `Renderizando ${timeline.blocos.length} blocos (${timeline.duracao_s.toFixed(1)}s)...`,
  );
  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: 'h264',
    outputLocation: videoMudo,
    inputProps: { timeline },
  });

  if (!caminhoAudio) {
    console.log(`Video (sem audio) pronto: ${videoMudo}`);
    return;
  }

  const videoFinal = join(pastaBuild, 'final.mp4');
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-i',
      videoMudo,
      '-i',
      caminhoAudio,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-af',
      'loudnorm=I=-16:TP=-1.5:LRA=11',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-ar',
      '48000',
      '-b:a',
      '192k',
      '-shortest',
      videoFinal,
    ],
    { stdio: 'inherit' },
  );
  console.log(`Video final com audio pronto: ${videoFinal}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
