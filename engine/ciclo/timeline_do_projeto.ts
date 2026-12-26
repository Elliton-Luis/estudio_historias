import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { prepararAudioVoz, resolverArquivoSom } from '../audio/adaptadores_voz.ts';
import { mixarAudioProjeto } from '../audio/mixagem.ts';
import { listarNomesSonsRoteiro, montarTimelineProjeto } from '../audio/timeline.ts';
import type { ManifestoProjeto, PerfilVideo, RoteiroParsed, TimelineProjeto } from '../contratos.ts';
import { localizarArquivoDoRoteiro } from '../midia/arquivo_do_roteiro.ts';
import { normalizarIdioma } from '../roteiro/idiomas.ts';
import { dividirTextoSemEspacos, marcaDoAlinhamento } from '../roteiro/palavras.ts';
import { interpretarRoteiro } from '../roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../roteiro/validar.ts';

export const hashTexto = (s: string): string => createHash('sha1').update(s).digest('hex').slice(0, 12);

export function lerRoteiroDoProjeto(
  manifesto: ManifestoProjeto,
  perfil: PerfilVideo,
  pastaAbs: string,
): { textoRoteiro: string; roteiro: RoteiroParsed } {
  const textoRoteiro = readFileSync(path.join(pastaAbs, manifesto.caminhos.roteiro), 'utf-8');
  const roteiro = interpretarRoteiro(textoRoteiro, {
    perfilPadrao: perfil.id,
    proporcaoForcada: manifesto.proporcao,
  });
  // O idioma editado direto no roteiro.txt vale; sem a linha, o do manifesto fica.
  if (roteiro.idioma) manifesto.idioma = roteiro.idioma;
  const val = validarRoteiroContraPerfil(roteiro, perfil, manifesto.modo_voz);
  if (!val.valido) {
    throw new Error(`Validação do roteiro falhou:\n${val.erros.join('\n')}`);
  }
  return { textoRoteiro, roteiro };
}

export function faltaAudioExterno(manifesto: ManifestoProjeto, roteiro: RoteiroParsed): boolean {
  return manifesto.modo_voz === 'externo' && !manifesto.caminhos.audio_original && !roteiro.audio_externo;
}

function localizarAudioOriginal(
  manifesto: ManifestoProjeto,
  roteiro: RoteiroParsed,
  pastaAbs: string,
): string | undefined {
  const doManifesto = manifesto.caminhos.audio_original;
  if (doManifesto) return path.join(pastaAbs, doManifesto);
  if (!roteiro.audio_externo) return undefined;
  return localizarArquivoDoRoteiro(roteiro.audio_externo, pastaAbs, 'audio') ?? undefined;
}

export function calcularHashAudio(
  textoRoteiro: string,
  roteiro: RoteiroParsed,
  manifesto: ManifestoProjeto,
  perfil: PerfilVideo,
  pastaAbs: string,
): string {
  const audio = localizarAudioOriginal(manifesto, roteiro, pastaAbs);
  const assinaturaAudio =
    audio && existsSync(audio) ? `${statSync(audio).size}:${Math.round(statSync(audio).mtimeMs)}` : 'sem_arq';
  const marca = marcaDoAlinhamento(roteiro.cenas.flatMap((c) => c.falas.map((f) => f.texto)));
  return hashTexto(`${textoRoteiro}|${manifesto.modo_voz}|${assinaturaAudio}|${JSON.stringify(perfil)}${marca}`);
}

export function lerTimelineEmCache(
  manifesto: ManifestoProjeto,
  hashAudioIn: string,
  roteiro: RoteiroParsed,
  pastaAbs: string,
): TimelineProjeto | null {
  const arqCache = path.join(pastaAbs, 'intermediarios', 'timeline.json');
  const valido =
    manifesto.etapas.audio.status === 'concluido' &&
    manifesto.etapas.audio.hash_entrada === hashAudioIn &&
    existsSync(path.join(pastaAbs, 'audio_final.wav')) &&
    existsSync(arqCache);
  if (!valido) return null;

  const timeline = JSON.parse(readFileSync(arqCache, 'utf-8')) as TimelineProjeto;
  if (manifesto.modo_voz === 'externo' && !timeline.metodo_alinhamento) return null;
  // As imagens resolvidas depois do cache entram pelos params do roteiro.
  timeline.cenas.forEach((ct, idx) => {
    if (roteiro.cenas[idx]) ct.params = roteiro.cenas[idx].params;
  });
  return timeline;
}

export async function montarTimelineDoProjeto(
  manifesto: ManifestoProjeto,
  roteiro: RoteiroParsed,
  perfil: PerfilVideo,
  pastaAbs: string,
): Promise<TimelineProjeto> {
  const idioma = normalizarIdioma(manifesto.idioma);
  const resVoz = await prepararAudioVoz(
    roteiro,
    manifesto.modo_voz,
    pastaAbs,
    path.join(pastaAbs, 'intermediarios'),
    localizarAudioOriginal(manifesto, roteiro, pastaAbs),
    idioma,
  );
  const arquivosDosSons = new Map<string, string>();
  for (const som of listarNomesSonsRoteiro(roteiro, perfil)) {
    arquivosDosSons.set(som, await resolverArquivoSom(som, pastaAbs));
  }
  const timeline = montarTimelineProjeto(roteiro, perfil, resVoz, (som) => arquivosDosSons.get(som)!);
  for (const fala of timeline.falas) {
    const termos = dividirTextoSemEspacos(fala.texto, idioma);
    if (termos) fala.termos = termos;
  }
  return timeline;
}

export async function mixarTimelineDoProjeto(
  timeline: TimelineProjeto,
  roteiro: RoteiroParsed,
  perfil: PerfilVideo,
  pastaAbs: string,
  saidaWav: string,
): Promise<void> {
  const musica = roteiro.musica?.arquivo;
  const musicaAbs = musica ? (localizarArquivoDoRoteiro(musica, pastaAbs, 'audio') ?? undefined) : undefined;
  await mixarAudioProjeto(
    timeline,
    path.join(pastaAbs, 'intermediarios'),
    saidaWav,
    musicaAbs,
    perfil.qualidade.lufs_alvo_com_voz,
  );
}

export function salvarTimelineEmCache(timeline: TimelineProjeto, pastaAbs: string): void {
  writeFileSync(path.join(pastaAbs, 'intermediarios', 'timeline.json'), JSON.stringify(timeline, null, 2), 'utf-8');
}
