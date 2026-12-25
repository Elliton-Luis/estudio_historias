import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DIR_ASSETS, DIR_ENGINE, PYTHON_VENV, PYTHON_VENV_IA } from '../caminhos.ts';
import type { ModoVozProjeto, RoteiroParsed } from '../contratos.ts';

export type AlinhamentoCenaUnico = {
  id: string;
  inicio_s: number;
  fim_s: number;
  fala_inicio_s: number;
  fala_fim_s: number;
  palavras: ([number, number] | null)[];
};

export type ResultadoAudioUnico = {
  modo: 'externo';
  arquivoAbsoluto: string;
  duracao_s: number;
  metodo: string;
  cenas: AlinhamentoCenaUnico[];
};

export type ClipeFalaTts = {
  arquivoRelInterm: string;
  arquivoAbsoluto: string;
  duracao: number;
  palavras?: ([number, number] | null)[];
};

export type ResultadoAudioClipes = {
  modo: 'tts';
  clipes: Record<string, ClipeFalaTts>;
};

export type ResultadoAudioSemVoz = {
  modo: 'sem_voz';
};

export type ResultadoAudioVoz = ResultadoAudioUnico | ResultadoAudioClipes | ResultadoAudioSemVoz;

// Resolve um efeito sonoro para um caminho .wav absoluto (acervo assets/sons/ ou sintese sfx.py).
export function resolverArquivoSom(nomeSom: string, pastaProjeto?: string): string {
  if (pastaProjeto) {
    const localProj = path.join(pastaProjeto, 'originais', `${nomeSom}.wav`);
    if (existsSync(localProj)) return localProj;
  }
  const emAssets = path.join(DIR_ASSETS, 'sons', `${nomeSom}.wav`);
  if (existsSync(emAssets)) return emAssets;

  const py = existsSync(PYTHON_VENV) ? PYTHON_VENV : 'python3';
  const r = spawnSync(py, [path.join(DIR_ENGINE, 'audio/sfx.py'), nomeSom], { encoding: 'utf-8' });
  if (r.status !== 0 || !existsSync(emAssets)) {
    throw new Error(`Não foi possível resolver ou sintetizar o som "${nomeSom}": ${r.stderr || ''}`);
  }
  return emAssets;
}

export function prepararAudioVoz(
  roteiro: RoteiroParsed,
  modoVoz: ModoVozProjeto,
  pastaProjeto: string,
  pastaIntermediarios: string,
  caminhoAudioExternoAbs?: string,
): ResultadoAudioVoz {
  mkdirSync(pastaIntermediarios, { recursive: true });

  if (modoVoz === 'sem_voz') {
    return { modo: 'sem_voz' };
  }

  if (modoVoz === 'externo') {
    const arqAudio =
      caminhoAudioExternoAbs ??
      (roteiro.audio_externo ? path.join(pastaProjeto, roteiro.audio_externo) : undefined);
    if (!arqAudio || !existsSync(arqAudio)) {
      throw new Error('Modo de voz externo selecionado, mas nenhum arquivo de áudio foi encontrado no projeto.');
    }

    const payloadCenas = roteiro.cenas.map((c) => ({
      id: c.id,
      texto: c.falas.map((f) => f.texto).join(' ').trim(),
      duracao_min: c.duracao_min ?? 2.5,
    }));
    const hashAudio = createHash('sha1')
      .update(readFileSync(arqAudio))
      .update(JSON.stringify(payloadCenas))
      .digest('hex')
      .slice(0, 12);

    const arqCache = path.join(pastaIntermediarios, `alinhamento_${hashAudio}.json`);
    if (!existsSync(arqCache)) {
      const arqCenasIn = path.join(pastaIntermediarios, 'cenas_alinhar.json');
      writeFileSync(arqCenasIn, JSON.stringify(payloadCenas, null, 2), 'utf-8');
      const py = existsSync(PYTHON_VENV_IA)
        ? PYTHON_VENV_IA
        : existsSync(PYTHON_VENV)
          ? PYTHON_VENV
          : 'python3';
      const r = spawnSync(
        py,
        [path.join(DIR_ENGINE, 'audio/alinhar.py'), '--unico', arqAudio, arqCenasIn, arqCache],
        { encoding: 'utf-8' },
      );
      if (r.status !== 0 || !existsSync(arqCache)) {
        throw new Error(`Falha ao alinhar áudio externo com o roteiro: ${r.stderr || r.stdout}`);
      }
    }

    const lido = JSON.parse(readFileSync(arqCache, 'utf-8')) as {
      duracao_s: number;
      metodo: string;
      cenas: AlinhamentoCenaUnico[];
    };
    return {
      modo: 'externo',
      arquivoAbsoluto: arqAudio,
      duracao_s: lido.duracao_s,
      metodo: lido.metodo,
      cenas: lido.cenas,
    };
  }

  // Fallback TTS (Kokoro local ou NVIDIA Magpie)
  const totalFalas = roteiro.cenas.reduce((acc, c) => acc + c.falas.length, 0);
  if (totalFalas === 0) {
    return { modo: 'sem_voz' };
  }

  const provedorPadrao = modoVoz === 'tts_magpie' ? 'magpie' : 'kokoro';
  const vozes = { ...roteiro.vozes };
  for (const c of roteiro.cenas) {
    for (const f of c.falas) {
      if (!vozes[f.quem]) {
        vozes[f.quem] =
          provedorPadrao === 'magpie'
            ? { provedor: 'magpie', voz: 'Magpie-Multilingual.PT-BR.Diego', idioma: 'pt-BR' }
            : { provedor: 'kokoro', voz: 'pm_alex', velocidade: 1.05, idioma: 'pt-br' };
      }
    }
  }

  const arqEntradaTts = path.join(pastaIntermediarios, 'tts_entrada.json');
  writeFileSync(
    arqEntradaTts,
    JSON.stringify({ vozes, cenas: roteiro.cenas }, null, 2),
    'utf-8',
  );
  const py = existsSync(PYTHON_VENV) ? PYTHON_VENV : 'python3';
  const r = spawnSync(py, [path.join(DIR_ENGINE, 'audio/tts.py'), arqEntradaTts, pastaIntermediarios], {
    encoding: 'utf-8',
  });
  if (r.status !== 0) {
    throw new Error(`Falha na síntese TTS (${provedorPadrao}): ${r.stderr || r.stdout}`);
  }

  const manifestoFalas = JSON.parse(
    readFileSync(path.join(pastaIntermediarios, 'falas.json'), 'utf-8'),
  ) as Record<string, { arquivo: string; duracao: number; palavras?: ([number, number] | null)[] }>;

  const clipes: Record<string, ClipeFalaTts> = {};
  for (const [k, v] of Object.entries(manifestoFalas)) {
    clipes[k] = {
      arquivoRelInterm: v.arquivo,
      arquivoAbsoluto: path.join(pastaIntermediarios, v.arquivo),
      duracao: v.duracao,
      palavras: v.palavras,
    };
  }
  return { modo: 'tts', clipes };
}
