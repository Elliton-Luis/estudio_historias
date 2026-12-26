import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { executarProcesso } from '../ambiente/processos.ts';
import { ambienteDoPython, exigirPython } from '../ambiente/python.ts';
import { DIR_ASSETS, DIR_ENGINE } from '../caminhos.ts';
import { localizarArquivoDoRoteiro } from '../midia/arquivo_do_roteiro.ts';
import { IDIOMA_PADRAO } from '../roteiro/idiomas.ts';
import { dividirPalavras, dividirTextoSemEspacos, marcaDoAlinhamento } from '../roteiro/palavras.ts';
import { completarVozesDasFalas } from './vozes_das_falas.ts';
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
export async function resolverArquivoSom(nomeSom: string, pastaProjeto?: string): Promise<string> {
  if (pastaProjeto) {
    const localProj = path.join(pastaProjeto, 'originais', `${nomeSom}.wav`);
    if (existsSync(localProj)) return localProj;
  }
  const emAssets = path.join(DIR_ASSETS, 'sons', `${nomeSom}.wav`);
  if (existsSync(emAssets)) return emAssets;

  const r = await executarProcesso(exigirPython('principal'), [path.join(DIR_ENGINE, 'audio/sfx.py'), nomeSom], {
    env: ambienteDoPython(),
  });
  if (r.codigo !== 0 || !existsSync(emAssets)) {
    throw new Error(`Não foi possível resolver ou sintetizar o som "${nomeSom}": ${r.erro}`);
  }
  return emAssets;
}

export async function prepararAudioVoz(
  roteiro: RoteiroParsed,
  modoVoz: ModoVozProjeto,
  pastaProjeto: string,
  pastaIntermediarios: string,
  caminhoAudioExternoAbs?: string,
  idioma: string = IDIOMA_PADRAO,
): Promise<ResultadoAudioVoz> {
  mkdirSync(pastaIntermediarios, { recursive: true });

  if (modoVoz === 'sem_voz') {
    return { modo: 'sem_voz' };
  }

  if (modoVoz === 'externo') {
    const arqAudio =
      caminhoAudioExternoAbs ??
      (roteiro.audio_externo
        ? (localizarArquivoDoRoteiro(roteiro.audio_externo, pastaProjeto, 'audio') ?? undefined)
        : undefined);
    if (!arqAudio || !existsSync(arqAudio)) {
      throw new Error('Modo de voz externo selecionado, mas nenhum arquivo de áudio foi encontrado no projeto.');
    }

    const payloadCenas = roteiro.cenas.map((c) => ({
      id: c.id,
      texto: c.falas.map((f) => f.texto).join(' ').trim(),
      duracao_min: c.duracao_min ?? 2.5,
    }));
    const comPalavras = payloadCenas.map((c) => ({ ...c, palavras: dividirPalavras(c.texto, idioma) }));
    // A lista só entra no hash quando muda a divisão, para manter o cache dos textos com espaços.
    const assinaturaCenas = payloadCenas.map((c) => ({ ...c, palavras: dividirTextoSemEspacos(c.texto, idioma) }));
    const hashAudio = createHash('sha1')
      .update(readFileSync(arqAudio))
      .update(JSON.stringify(assinaturaCenas))
      .update(marcaDoAlinhamento(payloadCenas.map((c) => c.texto)))
      .digest('hex')
      .slice(0, 12);

    const arqCache = path.join(pastaIntermediarios, `alinhamento_${hashAudio}.json`);
    if (!existsSync(arqCache)) {
      const arqCenasIn = path.join(pastaIntermediarios, 'cenas_alinhar.json');
      writeFileSync(arqCenasIn, JSON.stringify(comPalavras, null, 2), 'utf-8');
      const r = await executarProcesso(
        exigirPython('ia'),
        [path.join(DIR_ENGINE, 'audio/alinhar.py'), '--unico', arqAudio, arqCenasIn, arqCache],
        { env: ambienteDoPython() },
      );
      if (r.codigo !== 0 || !existsSync(arqCache)) {
        throw new Error(`Falha ao alinhar áudio externo com o roteiro: ${r.erro || r.saida}`);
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
  const vozes = completarVozesDasFalas(roteiro, provedorPadrao, idioma);
  const cenas = roteiro.cenas.map((c) => ({
    ...c,
    falas: c.falas.map((f) => ({ ...f, palavras: dividirPalavras(f.texto, idioma) })),
  }));

  const arqEntradaTts = path.join(pastaIntermediarios, 'tts_entrada.json');
  writeFileSync(
    arqEntradaTts,
    JSON.stringify({ vozes, cenas }, null, 2),
    'utf-8',
  );
  const r = await executarProcesso(
    exigirPython('principal'),
    [path.join(DIR_ENGINE, 'audio/tts.py'), arqEntradaTts, pastaIntermediarios],
    { env: ambienteDoPython() },
  );
  if (r.codigo !== 0) {
    throw new Error(`Falha na síntese TTS (${provedorPadrao}): ${r.erro || r.saida}`);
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
