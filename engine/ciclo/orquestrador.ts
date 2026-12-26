import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { DIR_INPUT, DIR_OUTPUT, DIR_PROJETOS, RAIZ_DADOS } from '../caminhos.ts';
import type {
  EstadoEtapa,
  EtapaId,
  ManifestoProjeto,
  ModoVozProjeto,
  ProporcaoTela,
} from '../contratos.ts';
import { promoverAssetParaAcervo } from '../midia/acervo.ts';
import { resolverImagensDasCenas } from '../midia/imagens_das_cenas.ts';
import { carregarPerfil } from '../perfis_loader.ts';
import { renderizarProjeto2D } from '../render/renderizador.ts';
import {
  gerarRoteiroValidado,
  montarPromptExterno,
  normalizarCabecalhoRoteiro,
} from '../roteiro/gerador.ts';
import { normalizarIdioma } from '../roteiro/idiomas.ts';
import { extrairTextoLocucaoElevenLabs, interpretarRoteiro } from '../roteiro/parser.ts';
import { obterAdaptadorTexto } from '../roteiro/provedores_texto.ts';
import { validarRoteiroContraPerfil } from '../roteiro/validar.ts';
import { calcularAssinaturaFinal, existeVideoFinal, verificarFinalAtualizado } from './assinatura_final.ts';
import { localizarProjeto } from './id_projeto.ts';
import { carregarManifestoDaPasta, estaDentro, lerManifestoListavel } from './manifesto_seguro.ts';
import { gerarPreviaDeCena } from './previa_de_cena.ts';
import { precisaReavaliarFinal, reavaliarVideoFinal, registrarQualidade } from './qualidade_do_projeto.ts';
import {
  calcularHashAudio,
  faltaAudioExterno,
  hashTexto,
  lerRoteiroDoProjeto,
  lerTimelineEmCache,
  mixarTimelineDoProjeto,
  montarTimelineDoProjeto,
  salvarTimelineEmCache,
} from './timeline_do_projeto.ts';

const EXTS_AUDIO = new Set(['.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac']);
const EXTS_IMAGEM = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const EXTS_ROTEIRO = new Set(['.txt', '.md']);

export type InspecaoInput = {
  roteiros: string[];
  audios: string[];
  imagens: string[];
  outros: string[];
};

export function inspecionarInput(): InspecaoInput {
  mkdirSync(DIR_INPUT, { recursive: true });
  const roteiros: string[] = [];
  const audios: string[] = [];
  const imagens: string[] = [];
  const outros: string[] = [];

  for (const nome of readdirSync(DIR_INPUT).sort()) {
    if (nome === '.gitkeep' || nome.startsWith('.')) continue;
    const p = path.join(DIR_INPUT, nome);
    if (!statSync(p).isFile()) continue;
    const ext = path.extname(nome).toLowerCase();
    if (EXTS_ROTEIRO.has(ext)) roteiros.push(nome);
    else if (EXTS_AUDIO.has(ext)) audios.push(nome);
    else if (EXTS_IMAGEM.has(ext)) imagens.push(nome);
    else outros.push(nome);
  }
  return { roteiros, audios, imagens, outros };
}

function slugificar(texto: string): string {
  return (
    texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'video'
  );
}

// Link: copia o conteúdo do alvo e tira só o link. O alvo nunca muda.
function moverSeguro(origem: string, destino: string): void {
  mkdirSync(path.dirname(destino), { recursive: true });
  if (lstatSync(origem).isSymbolicLink()) {
    copyFileSync(origem, destino);
    rmSync(origem, { force: true });
    return;
  }
  try {
    renameSync(origem, destino);
  } catch {
    copyFileSync(origem, destino);
    rmSync(origem, { force: true });
  }
}

function etapasIniciais(): Record<EtapaId, EstadoEtapa> {
  const criar = (): EstadoEtapa => ({ status: 'pendente', progresso_pct: 0 });
  return {
    ingestao: criar(),
    roteiro: criar(),
    audio: criar(),
    midia: criar(),
    previa: criar(),
    qualidade: criar(),
    final: criar(),
  };
}

export function salvarManifesto(manifesto: ManifestoProjeto): void {
  manifesto.atualizado_em = new Date().toISOString();
  const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
  mkdirSync(pastaAbs, { recursive: true });
  writeFileSync(
    path.join(pastaAbs, 'manifesto.json'),
    JSON.stringify(manifesto, null, 2) + '\n',
    'utf-8',
  );
}

export function carregarManifestoPorId(idProjeto: string): ManifestoProjeto {
  const pasta = path.join(DIR_PROJETOS, localizarProjeto(idProjeto));
  return carregarManifestoDaPasta(pasta);
}

export function separarProjetos(): { projetos: ManifestoProjeto[]; invalidos: string[] } {
  const projetos: ManifestoProjeto[] = [];
  const invalidos: string[] = [];
  if (!existsSync(DIR_PROJETOS)) return { projetos, invalidos };
  for (const dPerfil of readdirSync(DIR_PROJETOS, { withFileTypes: true })) {
    if (!dPerfil.isDirectory()) continue;
    const pPerfil = path.join(DIR_PROJETOS, dPerfil.name);
    for (const dProj of readdirSync(pPerfil, { withFileTypes: true })) {
      const pasta = path.join(pPerfil, dProj.name);
      if (!dProj.isDirectory() || !lstatSync(path.join(pasta, 'manifesto.json'), { throwIfNoEntry: false })) continue;
      const manifesto = lerManifestoListavel(pasta);
      if (manifesto) projetos.push(manifesto);
      else invalidos.push(`${dPerfil.name}/${dProj.name}`);
    }
  }
  projetos.sort((a, b) => b.atualizado_em.localeCompare(a.atualizado_em));
  return { projetos, invalidos };
}

export function listarProjetos(): ManifestoProjeto[] {
  return separarProjetos().projetos;
}

function alocarPastaProjeto(perfilId: string, slugBase: string): { id: string; pastaAbs: string } {
  const data = new Date().toISOString().slice(0, 10);
  let sufixo = 0;
  while (true) {
    const id = sufixo === 0 ? `${data}_${slugBase}` : `${data}_${slugBase}_${sufixo + 1}`;
    const pastaAbs = path.join(DIR_PROJETOS, perfilId, id);
    if (!existsSync(pastaAbs)) {
      mkdirSync(path.join(pastaAbs, 'originais'), { recursive: true });
      return { id, pastaAbs };
    }
    sufixo++;
  }
}

export type OpcoesCriarProjeto = {
  perfilId?: string;
  proporcao?: ProporcaoTela;
  modoVoz?: ModoVozProjeto;
  tema?: string;
  roteiroTexto?: string;
  consumirInput?: boolean;
  idioma?: string;
  duracaoAlvoS?: number;
  provedorTexto?: string;
  modeloTexto?: string;
  autoAvancarPrevia?: boolean;
  aoDefinirProjeto?: (referencia: string) => void;
};

// Cria um projeto a partir de qualquer combinacao de entradas (input/, roteiro, tema, audio, fotos).
// Se consumirInput=true, move todos os arquivos de input/ para originais/ do projeto, deixando input/ limpo.
export async function criarProjeto(opcoes: OpcoesCriarProjeto): Promise<ManifestoProjeto> {
  const usarInput = opcoes.consumirInput !== false;
  const filaInput = usarInput ? inspecionarInput() : { roteiros: [], audios: [], imagens: [], outros: [] };

  let roteiroBruto = opcoes.roteiroTexto?.trim() ?? '';
  let nomeRoteiroInput: string | undefined;
  if (!roteiroBruto && filaInput.roteiros.length > 0) {
    nomeRoteiroInput = filaInput.roteiros[0];
    roteiroBruto = readFileSync(path.join(DIR_INPUT, nomeRoteiroInput), 'utf-8');
  }

  let perfilId = opcoes.perfilId;
  let parsedInicial = roteiroBruto
    ? interpretarRoteiro(roteiroBruto, {
        ...(perfilId ? { perfilPadrao: perfilId } : {}),
        ...(opcoes.proporcao ? { proporcaoForcada: opcoes.proporcao } : {}),
      })
    : null;
  const idiomaPedido = typeof opcoes.idioma === 'string' ? opcoes.idioma.trim() : opcoes.idioma;
  const idioma = normalizarIdioma(idiomaPedido || parsedInicial?.idioma);

  if (!perfilId) {
    perfilId = parsedInicial?.perfil ?? 'colagem_editorial';
  }
  const perfil = carregarPerfil(perfilId);
  const proporcao = opcoes.proporcao ?? parsedInicial?.formato.proporcao ?? perfil.proporcao_padrao;

  const temAudioNoInput = filaInput.audios.length > 0;
  let modoVoz: ModoVozProjeto =
    opcoes.modoVoz ??
    (temAudioNoInput
      ? 'externo'
      : parsedInicial && Object.keys(parsedInicial.vozes).length > 0
        ? parsedInicial.vozes[Object.keys(parsedInicial.vozes)[0]].provedor === 'magpie'
          ? 'tts_magpie'
          : 'tts_kokoro'
        : parsedInicial && parsedInicial.cenas.every((c) => c.falas.length === 0)
          ? 'sem_voz'
          : perfil.exige_fala_por_padrao === false && !opcoes.tema
            ? 'sem_voz'
            : 'externo');

  const baseTitulo = parsedInicial?.titulo ?? opcoes.tema ?? `Projeto ${perfil.nome}`;
  const slug = slugificar(baseTitulo);
  const { id, pastaAbs } = alocarPastaProjeto(perfil.id, slug);
  opcoes.aoDefinirProjeto?.(`${perfil.id}/${id}`);
  const pastaRel = path.relative(RAIZ_DADOS, pastaAbs).replace(/\\/g, '/');

  const manifesto: ManifestoProjeto = {
    versao: 1,
    id,
    slug,
    titulo: parsedInicial?.titulo ?? opcoes.tema?.trim() ?? perfil.nome,
    perfil: perfil.id,
    proporcao,
    modo_voz: modoVoz,
    ...(opcoes.tema ? { tema_inicial: opcoes.tema.trim() } : {}),
    idioma,
    duracao_alvo_s: opcoes.duracaoAlvoS ?? (proporcao === '16:9' ? 90 : 30),
    status: 'em_producao',
    criado_em: new Date().toISOString(),
    atualizado_em: new Date().toISOString(),
    etapas: etapasIniciais(),
    segmentos: [],
    assets: [],
    caminhos: {
      pasta_projeto: pastaRel,
      roteiro: 'roteiro.txt',
      locucao_elevenlabs: 'locucao_elevenlabs.txt',
    },
  };

  // Etapa 1: Ingestao (move arquivos de input/ para originais/, deixando input/ 100% limpo)
  manifesto.etapas.ingestao = {
    status: 'rodando',
    progresso_pct: 30,
    iniciado_em: new Date().toISOString(),
    detalhe: 'Movendo arquivos de entrada para o projeto...',
  };

  if (usarInput) {
    for (const rNome of filaInput.roteiros) {
      moverSeguro(path.join(DIR_INPUT, rNome), path.join(pastaAbs, 'originais', rNome));
    }
    for (const aNome of filaInput.audios) {
      const destRel = `originais/${aNome}`;
      moverSeguro(path.join(DIR_INPUT, aNome), path.join(pastaAbs, destRel));
      if (!manifesto.caminhos.audio_original) {
        manifesto.caminhos.audio_original = destRel;
      }
      manifesto.assets.push({
        id: `voz_${slugificar(aNome)}`,
        tipo: 'audio_voz',
        caminho_no_projeto: destRel,
        origem: `input/${aNome}`,
        reutilizavel: false,
      });
    }
    for (const imgNome of filaInput.imagens) {
      const destRel = `originais/imagens/${imgNome}`;
      moverSeguro(path.join(DIR_INPUT, imgNome), path.join(pastaAbs, destRel));
      manifesto.assets.push({
        id: `img_${slugificar(imgNome)}`,
        tipo: 'imagem',
        caminho_no_projeto: destRel,
        origem: `input/${imgNome}`,
        tags: [slugificar(path.basename(imgNome, path.extname(imgNome)))],
        reutilizavel: false,
      });
    }
    for (const oNome of filaInput.outros) {
      moverSeguro(path.join(DIR_INPUT, oNome), path.join(pastaAbs, 'originais', oNome));
    }
  }

  manifesto.etapas.ingestao = {
    status: 'concluido',
    progresso_pct: 100,
    iniciado_em: manifesto.etapas.ingestao.iniciado_em,
    concluido_em: new Date().toISOString(),
    detalhe: usarInput ? 'Arquivos ingeridos e pasta input/ limpa.' : 'Projeto criado diretamente.',
  };

  // Etapa 2: Roteiro (usa roteiro fornecido OU pesquisa/gera a partir do tema)
  manifesto.etapas.roteiro = {
    status: 'rodando',
    progresso_pct: 20,
    iniciado_em: new Date().toISOString(),
    detalhe: roteiroBruto ? 'Validando roteiro fornecido...' : 'Elaborando roteiro a partir do tema...',
  };
  salvarManifesto(manifesto);

  if (roteiroBruto) {
    const normalizado = normalizarCabecalhoRoteiro(roteiroBruto, perfil.id, proporcao, idioma);
    const parsed = interpretarRoteiro(normalizado, {
      perfilPadrao: perfil.id,
      proporcaoForcada: proporcao,
    });
    const val = validarRoteiroContraPerfil(parsed, perfil, modoVoz);
    if (!val.valido) {
      manifesto.status = 'erro';
      manifesto.etapas.roteiro = {
        status: 'erro',
        progresso_pct: 0,
        erro: val.erros.join(' | '),
        detalhe: 'Roteiro inválido para o perfil escolhido.',
      };
      writeFileSync(path.join(pastaAbs, 'roteiro.txt'), normalizado, 'utf-8');
      salvarManifesto(manifesto);
      throw new Error(`Roteiro inválido:\n${val.erros.join('\n')}`);
    }
    manifesto.titulo = parsed.titulo;
    writeFileSync(path.join(pastaAbs, 'roteiro.txt'), normalizado, 'utf-8');
    writeFileSync(
      path.join(pastaAbs, 'locucao_elevenlabs.txt'),
      extrairTextoLocucaoElevenLabs(parsed) + '\n',
      'utf-8',
    );
    manifesto.etapas.roteiro = {
      status: 'concluido',
      progresso_pct: 100,
      hash_entrada: hashTexto(normalizado),
      iniciado_em: manifesto.etapas.roteiro.iniciado_em,
      concluido_em: new Date().toISOString(),
      detalhe: `Roteiro validado (${parsed.cenas.length} cenas).`,
    };
  } else if (opcoes.tema?.trim()) {
    const promptCompleto = montarPromptExterno({
      perfilId: perfil.id,
      tema: opcoes.tema,
      duracaoAlvoS: manifesto.duracao_alvo_s,
      proporcao,
      idioma: manifesto.idioma,
      modoVoz,
    });
    writeFileSync(path.join(pastaAbs, 'prompt_roteiro.txt'), promptCompleto, 'utf-8');

    const provedorEscolhido = opcoes.provedorTexto ?? 'agente';
    if (provedorEscolhido === 'agente') {
      manifesto.status = 'aguardando_roteiro';
      manifesto.etapas.roteiro = {
        status: 'pausado',
        progresso_pct: 40,
        detalhe: `Aguardando o Agente aberto no projeto pesquisar e escrever roteiro.txt para o tema "${opcoes.tema.trim()}" (seguindo perfis/${perfil.id}/REGRAS.md).`,
      };
      salvarManifesto(manifesto);
      return manifesto;
    }

    const adaptador = obterAdaptadorTexto(provedorEscolhido);
    if (adaptador.disponivel()) {
      try {
        const gerado = await gerarRoteiroValidado(adaptador, opcoes.modeloTexto, {
          perfilId: perfil.id,
          tema: opcoes.tema,
          duracaoAlvoS: manifesto.duracao_alvo_s,
          proporcao,
          idioma: manifesto.idioma,
          modoVoz,
        });
        manifesto.titulo = gerado.roteiro.titulo;
        writeFileSync(path.join(pastaAbs, 'roteiro.txt'), gerado.textoRoteiro, 'utf-8');
        writeFileSync(path.join(pastaAbs, 'locucao_elevenlabs.txt'), gerado.textoElevenLabs + '\n', 'utf-8');
        manifesto.etapas.roteiro = {
          status: 'concluido',
          progresso_pct: 100,
          hash_entrada: hashTexto(gerado.textoRoteiro),
          iniciado_em: manifesto.etapas.roteiro.iniciado_em,
          concluido_em: new Date().toISOString(),
          detalhe: `Roteiro elaborado via ${adaptador.nome} (${gerado.roteiro.cenas.length} cenas).`,
        };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        manifesto.status = 'aguardando_roteiro';
        manifesto.etapas.roteiro = {
          status: 'pausado',
          progresso_pct: 50,
          detalhe: `Prompt pronto em prompt_roteiro.txt (geração automática indisponível: ${msg}). Cole ou edite o roteiro para continuar.`,
        };
        salvarManifesto(manifesto);
        return manifesto;
      }
    } else {
      manifesto.status = 'aguardando_roteiro';
      manifesto.etapas.roteiro = {
        status: 'pausado',
        progresso_pct: 50,
        detalhe: 'Prompt estrito do perfil gerado em prompt_roteiro.txt. Cole o roteiro aprovado para prosseguir.',
      };
      salvarManifesto(manifesto);
      return manifesto;
    }
  } else {
    throw new Error('Informe um roteiro, um tema ou coloque arquivos na pasta input/.');
  }

  // Diretriz 6: Quando houver apenas tema (ou roteiro sem audio externo ainda), interrompe o fluxo
  // para aprovacao do roteiro e fornecimento do audio ElevenLabs pelo usuario!
  if (manifesto.modo_voz === 'externo' && !manifesto.caminhos.audio_original) {
    manifesto.status = 'aguardando_audio';
    manifesto.etapas.audio = {
      status: 'pausado',
      progresso_pct: 0,
      detalhe:
        'Aguardando aprovação do roteiro e envio do áudio (ElevenLabs). Copie locucao_elevenlabs.txt, gere o áudio e envie na Cabine ou em input/.',
    };
    salvarManifesto(manifesto);
    return manifesto;
  }

  salvarManifesto(manifesto);

  if (opcoes.autoAvancarPrevia) {
    return await avancarOuRetomarProjeto(`${manifesto.perfil}/${manifesto.id}`, { ateEtapa: 'previa' });
  }
  return manifesto;
}

// Atualiza o roteiro.txt do projeto preservando o cache dos segmentos de cenas inalteradas.
export function atualizarRoteiroProjeto(
  idProjeto: string,
  novoRoteiroTexto: string,
  novoModoVoz?: ModoVozProjeto,
): ManifestoProjeto {
  const manifesto = carregarManifestoPorId(idProjeto);
  const perfil = carregarPerfil(manifesto.perfil);
  if (novoModoVoz) manifesto.modo_voz = novoModoVoz;

  const normalizado = normalizarCabecalhoRoteiro(novoRoteiroTexto, perfil.id, manifesto.proporcao);
  const parsed = interpretarRoteiro(normalizado, {
    perfilPadrao: perfil.id,
    proporcaoForcada: manifesto.proporcao,
  });
  const val = validarRoteiroContraPerfil(parsed, perfil, manifesto.modo_voz);
  if (!val.valido) {
    throw new Error(`Roteiro inválido para "${perfil.id}":\n${val.erros.join('\n')}`);
  }

  const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
  writeFileSync(path.join(pastaAbs, 'roteiro.txt'), normalizado, 'utf-8');
  writeFileSync(
    path.join(pastaAbs, 'locucao_elevenlabs.txt'),
    extrairTextoLocucaoElevenLabs(parsed) + '\n',
    'utf-8',
  );

  manifesto.titulo = parsed.titulo;
  if (parsed.idioma) manifesto.idioma = parsed.idioma;
  manifesto.etapas.roteiro = {
    status: 'concluido',
    progresso_pct: 100,
    hash_entrada: hashTexto(normalizado),
    concluido_em: new Date().toISOString(),
    detalhe: `Roteiro atualizado (${parsed.cenas.length} cenas).`,
  };

  if (manifesto.modo_voz === 'externo' && !manifesto.caminhos.audio_original) {
    manifesto.status = 'aguardando_audio';
    manifesto.etapas.audio = {
      status: 'pausado',
      progresso_pct: 0,
      detalhe: 'Aguardando envio do áudio externo (ElevenLabs) ou troca para Fallback TTS / Sem Voz.',
    };
  } else {
    manifesto.status = 'em_producao';
  }
  salvarManifesto(manifesto);
  return manifesto;
}

// Anexa um arquivo de audio externo (vindo de input/ ou de upload na Cabine) a um projeto pausado.
export function anexarAudioAoProjeto(
  idProjeto: string,
  origemAbsOuInput?: string,
  nomeArquivo?: string,
  conteudoBuffer?: Buffer,
): ManifestoProjeto {
  const manifesto = carregarManifestoPorId(idProjeto);
  const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);

  let destRel: string;
  if (conteudoBuffer && nomeArquivo) {
    const seguro = path.basename(nomeArquivo).replace(/[^a-zA-Z0-9._-]/g, '_');
    destRel = `originais/${seguro}`;
    const destAbs = path.join(pastaAbs, destRel);
    mkdirSync(path.dirname(destAbs), { recursive: true });
    writeFileSync(destAbs, conteudoBuffer);
  } else if (origemAbsOuInput) {
    if (!existsSync(origemAbsOuInput)) {
      throw new Error(`Arquivo de áudio não encontrado: ${origemAbsOuInput}`);
    }
    const seguro = path.basename(origemAbsOuInput);
    destRel = `originais/${seguro}`;
    const destAbs = path.join(pastaAbs, destRel);
    // Vale o lugar do próprio arquivo ou link, não o do alvo. A pasta usa o caminho real (nome curto do Windows).
    const lugar = path.join(realpathSync.native(path.dirname(origemAbsOuInput)), seguro);
    const dentroDeInput = existsSync(DIR_INPUT) && estaDentro(realpathSync.native(DIR_INPUT), lugar);
    if (dentroDeInput) moverSeguro(origemAbsOuInput, destAbs);
    else {
      mkdirSync(path.dirname(destAbs), { recursive: true });
      copyFileSync(origemAbsOuInput, destAbs);
    }
  } else {
    const fila = inspecionarInput();
    if (fila.audios.length === 0) {
      throw new Error('Nenhum arquivo de áudio encontrado na pasta input/.');
    }
    const arqNome = fila.audios[0];
    destRel = `originais/${arqNome}`;
    moverSeguro(path.join(DIR_INPUT, arqNome), path.join(pastaAbs, destRel));
    for (const imgNome of fila.imagens) {
      const imgRel = `originais/imagens/${imgNome}`;
      moverSeguro(path.join(DIR_INPUT, imgNome), path.join(pastaAbs, imgRel));
      manifesto.assets.push({
        id: `img_${slugificar(imgNome)}`,
        tipo: 'imagem',
        caminho_no_projeto: imgRel,
        origem: `input/${imgNome}`,
        reutilizavel: false,
      });
    }
  }

  manifesto.modo_voz = 'externo';
  manifesto.caminhos.audio_original = destRel;
  manifesto.status = 'em_producao';
  if (!manifesto.assets.some((a) => a.caminho_no_projeto === destRel)) {
    manifesto.assets.push({
      id: `voz_${slugificar(path.basename(destRel))}`,
      tipo: 'audio_voz',
      caminho_no_projeto: destRel,
      origem: 'usuario_elevenlabs',
      reutilizavel: false,
    });
  }
  manifesto.etapas.audio = { status: 'pendente', progresso_pct: 0, detalhe: 'Áudio recebido; pronto para sincronizar.' };
  salvarManifesto(manifesto);
  return manifesto;
}

// Executa ou retoma o pipeline incrementalmente a partir da ultima etapa pendente/alterada.
export async function avancarOuRetomarProjeto(
  idProjeto: string,
  opcoes: { ateEtapa?: 'previa' | 'final'; forcar?: boolean; somenteCenaId?: string } = {},
): Promise<ManifestoProjeto> {
  const ateEtapa = opcoes.ateEtapa ?? 'previa';
  if (opcoes.somenteCenaId && ateEtapa === 'final') {
    throw new Error('A prévia de uma cena não vale para o vídeo final.');
  }
  const manifesto = carregarManifestoPorId(idProjeto);
  if (opcoes.somenteCenaId) {
    await gerarPreviaDeCena(manifesto, opcoes.somenteCenaId);
    salvarManifesto(manifesto);
    return manifesto;
  }
  const perfil = carregarPerfil(manifesto.perfil);
  const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
  const pastaInterm = path.join(pastaAbs, 'intermediarios');
  mkdirSync(pastaInterm, { recursive: true });

  const arqRoteiro = path.join(pastaAbs, manifesto.caminhos.roteiro);
  if (!existsSync(arqRoteiro)) {
    manifesto.status = 'aguardando_roteiro';
    salvarManifesto(manifesto);
    return manifesto;
  }

  try {
    const { textoRoteiro, roteiro } = lerRoteiroDoProjeto(manifesto, perfil, pastaAbs);

    manifesto.titulo = roteiro.titulo;
    manifesto.etapas.roteiro = {
      status: 'concluido',
      progresso_pct: 100,
      hash_entrada: hashTexto(textoRoteiro),
      concluido_em: manifesto.etapas.roteiro.concluido_em ?? new Date().toISOString(),
      detalhe: `Roteiro válido (${roteiro.cenas.length} cenas).`,
    };

    if (faltaAudioExterno(manifesto, roteiro)) {
      manifesto.status = 'aguardando_audio';
      manifesto.etapas.audio = {
        status: 'pausado',
        progresso_pct: 0,
        detalhe: 'Aguardando envio do áudio externo (ElevenLabs).',
      };
      salvarManifesto(manifesto);
      return manifesto;
    }

    manifesto.status = 'em_producao';
    manifesto.intermediarios_limpos = false;
    salvarManifesto(manifesto);

    // ---------- ETAPA MIDIA (resolve imagens locais / acervo / busca sem chave) ----------
    manifesto.etapas.midia = {
      status: 'rodando',
      progresso_pct: 20,
      iniciado_em: new Date().toISOString(),
      detalhe: 'Verificando imagens das cenas e acervo local...',
    };
    salvarManifesto(manifesto);
    const cenasSemImagem = await resolverImagensDasCenas(roteiro, manifesto, pastaAbs);
    manifesto.etapas.midia = {
      status: 'concluido',
      progresso_pct: 100,
      concluido_em: new Date().toISOString(),
      detalhe: `Mídia verificada (${manifesto.assets.filter((a) => a.tipo === 'imagem').length} imagem(ns) no projeto).`,
    };
    salvarManifesto(manifesto);
    // Calculada antes do render: uma mudança durante o render deixa o vídeo final como antigo.
    const assinaturaFinal = ateEtapa === 'final' ? calcularAssinaturaFinal(manifesto) : '';

    // ---------- ETAPA AUDIO (sincronia ElevenLabs ou TTS + foley do perfil + mixagem 48 kHz) ----------
    const hashAudioIn = calcularHashAudio(textoRoteiro, roteiro, manifesto, perfil, pastaAbs);
    const audioFinalAbs = path.join(pastaAbs, 'audio_final.wav');
    let timeline = opcoes.forcar ? null : lerTimelineEmCache(manifesto, hashAudioIn, roteiro, pastaAbs);
    if (!timeline) {
      manifesto.etapas.audio = {
        status: 'rodando',
        progresso_pct: 25,
        iniciado_em: new Date().toISOString(),
        detalhe:
          manifesto.modo_voz === 'externo'
            ? 'Alinhando áudio externo palavra a palavra...'
            : manifesto.modo_voz === 'sem_voz'
              ? 'Montando foley tátil do perfil...'
              : `Sintetizando falas via ${manifesto.modo_voz}...`,
      };
      salvarManifesto(manifesto);

      timeline = await montarTimelineDoProjeto(manifesto, roteiro, perfil, pastaAbs);
      salvarTimelineEmCache(timeline, pastaAbs);

      manifesto.etapas.audio.progresso_pct = 70;
      manifesto.etapas.audio.detalhe = 'Mixando master 48 kHz (voz + foley + sidechain)...';
      salvarManifesto(manifesto);

      await mixarTimelineDoProjeto(timeline, roteiro, perfil, pastaAbs, audioFinalAbs);

      manifesto.caminhos.audio_final = 'audio_final.wav';
      manifesto.etapas.audio = {
        status: 'concluido',
        progresso_pct: 100,
        hash_entrada: hashAudioIn,
        concluido_em: new Date().toISOString(),
        detalhe: `Áudio 48 kHz pronto (${(timeline.duracao / timeline.formato.fps).toFixed(1)}s).`,
      };
      salvarManifesto(manifesto);
    }

    // ---------- ETAPA PREVIA OU FINAL ----------
    const hashRenderIn = hashTexto(JSON.stringify({ tlCenas: timeline.cenas, audioH: hashAudioIn, modo: ateEtapa }));
    let caminhoVideoAvaliado: string;
    let escalaAvaliada = 1;

    if (ateEtapa === 'previa') {
      const previaAbs = path.join(pastaInterm, 'previa.mp4');
      manifesto.etapas.previa = {
        status: 'rodando',
        progresso_pct: 10,
        iniciado_em: new Date().toISOString(),
        detalhe: 'Iniciando renderização incremental de prévia...',
      };
      salvarManifesto(manifesto);

      const resRender = await renderizarProjeto2D({
        timeline,
        pastaProjeto: pastaAbs,
        pastaIntermediarios: pastaInterm,
        audioFinalWav: audioFinalAbs,
        saidaMp4: previaAbs,
        modo: 'previa',
        aoProgresso: ({ progresso_pct, detalhe, segmentos }) => {
          manifesto.etapas.previa.progresso_pct = progresso_pct;
          manifesto.etapas.previa.detalhe = detalhe;
          if (segmentos) manifesto.segmentos = segmentos;
          salvarManifesto(manifesto);
        },
      });

      escalaAvaliada = resRender.escalaUsada;
      caminhoVideoAvaliado = previaAbs;
      manifesto.segmentos = resRender.segmentos;
      manifesto.caminhos.previa_mp4 = 'intermediarios/previa.mp4';
      if (existsSync(resRender.folhaContatoAbs)) {
        manifesto.caminhos.folha_contato = 'intermediarios/conferir.jpg';
      }
      manifesto.etapas.previa = {
        status: 'concluido',
        progresso_pct: 100,
        hash_entrada: hashRenderIn,
        concluido_em: new Date().toISOString(),
        detalhe: `Prévia concluída em escala ${resRender.escalaUsada}x (${resRender.segmentos.length} segmentos).`,
      };
      salvarManifesto(manifesto);
    } else {
      const nomeMp4Final = `${manifesto.id}.mp4`;
      const outputFinalAbs = path.join(DIR_OUTPUT, perfil.id, nomeMp4Final);
      manifesto.etapas.final = {
        status: 'rodando',
        progresso_pct: 10,
        iniciado_em: new Date().toISOString(),
        detalhe: 'Iniciando renderização definitiva 100% lossless...',
      };
      salvarManifesto(manifesto);

      const resFinal = await renderizarProjeto2D({
        timeline,
        pastaProjeto: pastaAbs,
        pastaIntermediarios: pastaInterm,
        audioFinalWav: audioFinalAbs,
        saidaMp4: outputFinalAbs,
        modo: 'final',
        aoProgresso: ({ progresso_pct, detalhe, segmentos }) => {
          manifesto.etapas.final.progresso_pct = progresso_pct;
          manifesto.etapas.final.detalhe = detalhe;
          if (segmentos) manifesto.segmentos = segmentos;
          salvarManifesto(manifesto);
        },
      });

      escalaAvaliada = 1;
      caminhoVideoAvaliado = outputFinalAbs;
      manifesto.segmentos = resFinal.segmentos;
      manifesto.caminhos.output_final_mp4 = path.relative(RAIZ_DADOS, outputFinalAbs).replace(/\\/g, '/');
      if (existsSync(resFinal.folhaContatoAbs)) {
        manifesto.caminhos.folha_contato = 'intermediarios/conferir.jpg';
      }
      manifesto.etapas.final = {
        status: 'concluido',
        progresso_pct: 100,
        hash_entrada: assinaturaFinal,
        concluido_em: new Date().toISOString(),
        detalhe: `MP4 definitivo 100% gerado em ${manifesto.caminhos.output_final_mp4}.`,
      };
      salvarManifesto(manifesto);
    }

    // ---------- ETAPA QUALIDADE (Diretriz 7: validacao automatica por perfil; nao aprova sozinho) ----------
    manifesto.etapas.qualidade = {
      status: 'rodando',
      progresso_pct: 40,
      iniciado_em: new Date().toISOString(),
      detalhe: 'Executando verificações técnicas e critérios do perfil...',
    };
    salvarManifesto(manifesto);

    await registrarQualidade(manifesto, {
      caminhoVideoMp4: caminhoVideoAvaliado,
      alvo: ateEtapa,
      escalaEsperada: escalaAvaliada,
      roteiro,
      timeline,
      perfil,
      cenasSemImagem,
    });
    manifesto.status = 'em_revisao';
    salvarManifesto(manifesto);
    return manifesto;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    manifesto.status = 'erro';
    const etapaAtiva = (Object.keys(manifesto.etapas) as EtapaId[]).find(
      (k) => manifesto.etapas[k].status === 'rodando',
    );
    if (etapaAtiva) {
      manifesto.etapas[etapaAtiva].status = 'erro';
      manifesto.etapas[etapaAtiva].erro = msg;
      manifesto.etapas[etapaAtiva].detalhe = msg;
    }
    salvarManifesto(manifesto);
    throw e;
  }
}

// Aprova o projeto: garante render 100% definitivo em output/, promove assets reutilizaveis e
// elimina APENAS intermediarios descartaveis (preservando roteiro, originais, audio_final e manifesto).
export async function aprovarProjeto(
  idProjeto: string,
  opcoes: { idsAssetsReutilizaveis?: string[]; forcarAprovacao?: boolean } = {},
): Promise<ManifestoProjeto> {
  let manifesto = carregarManifestoPorId(idProjeto);
  const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);

  // Só aprova um MP4 final feito com as entradas atuais; sem MP4 final, gera um antes.
  if (!existeVideoFinal(manifesto)) {
    manifesto = await avancarOuRetomarProjeto(idProjeto, { ateEtapa: 'final' });
    if (!existeVideoFinal(manifesto)) {
      throw new Error(
        'O projeto ainda não tem vídeo final. Resolva a pendência e gere o vídeo antes de aprovar.',
      );
    }
  } else {
    verificarFinalAtualizado(manifesto);
    if (precisaReavaliarFinal(manifesto)) {
      await reavaliarVideoFinal(manifesto);
      salvarManifesto(manifesto);
    }
  }

  if (!manifesto.qualidade?.aprovavel && !opcoes.forcarAprovacao) {
    throw new Error(
      'O relatório de qualidade apontou falhas técnicas. Corrija-as ou confirme forcarAprovacao explícito.',
    );
  }

  // Atualiza marcacao de reutilizavel se o usuario selecionou na Cabine
  if (opcoes.idsAssetsReutilizaveis) {
    const selecionados = new Set(opcoes.idsAssetsReutilizaveis);
    for (const a of manifesto.assets) {
      if (a.tipo !== 'audio_voz') {
        a.reutilizavel = selecionados.has(a.id);
      }
    }
  }

  // Promove apenas assets marcados como reutilizaveis para assets/
  for (const a of manifesto.assets) {
    if (a.reutilizavel && !a.promovido_em_assets) {
      const promovido = promoverAssetParaAcervo(pastaAbs, a);
      if (promovido) a.promovido_em_assets = promovido;
    }
  }

  // Elimina APENAS intermediarios descartaveis (*.mkv, previa.mp4, falas_norm, public temp, etc.)
  const pastaInterm = path.join(pastaAbs, 'intermediarios');
  if (existsSync(pastaInterm)) {
    rmSync(pastaInterm, { recursive: true, force: true });
  }

  delete manifesto.caminhos.previa_mp4;
  delete manifesto.caminhos.folha_contato;
  for (const seg of manifesto.segmentos) {
    delete seg.miniatura;
  }

  manifesto.intermediarios_limpos = true;
  manifesto.status = 'aprovado';
  manifesto.aprovado_em = new Date().toISOString();
  salvarManifesto(manifesto);
  return manifesto;
}
