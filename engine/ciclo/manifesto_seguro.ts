import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { DIR_ASSETS, DIR_OUTPUT, RAIZ_DADOS } from '../caminhos.ts';
import type { ManifestoProjeto } from '../contratos.ts';

// O que a engine grava com nome fixo na pasta, mesmo sem o manifesto citar.
const GRAVADOS_PELA_ENGINE = [
  'originais',
  'originais/imagens',
  'intermediarios',
  'manifesto.json',
  'recados.md',
  'audio_final.wav',
  'qualidade.json',
  'prompt_roteiro.txt',
];
const NOME_SIMPLES = /^(?!\.\.?$)[^\\/:\0]+$/;

function recusar(): never {
  throw new Error('Manifesto do projeto inválido.');
}

export function estaDentro(pasta: string, alvo: string): boolean {
  const relativo = path.relative(pasta, alvo);
  return relativo !== '' && relativo !== '..' && !relativo.startsWith(`..${path.sep}`) && !path.isAbsolute(relativo);
}

export function ehCaminhoAbsoluto(caminho: string): boolean {
  return /^([\\/]|[a-z]:)|\0/i.test(caminho);
}

function resolverRelativo(base: string, caminho: unknown): string {
  if (typeof caminho !== 'string' || ehCaminhoAbsoluto(caminho)) recusar();
  return path.resolve(base, caminho.replace(/\\/g, '/'));
}

// Link ou junção para fora levaria a leitura, a gravação ou a exclusão para fora do projeto.
function recusarLinkParaFora(pasta: string, alvo: string): void {
  const pastaReal = realpathSync.native(pasta);
  let atual = pasta;
  for (const parte of path.relative(pasta, alvo).split(path.sep)) {
    atual = path.join(atual, parte);
    const estado = lstatSync(atual, { throwIfNoEntry: false });
    if (!estado) return;
    if (estado.isSymbolicLink() && (!existsSync(atual) || !estaDentro(pastaReal, realpathSync.native(atual)))) {
      recusar();
    }
  }
}

function exigirDentro(pasta: string, caminho: unknown): void {
  const alvo = resolverRelativo(pasta, caminho);
  if (!estaDentro(pasta, alvo)) recusar();
  recusarLinkParaFora(pasta, alvo);
}

// A engine procura a imagem na pasta do projeto e depois na raiz dos dados: na raiz, só vale o acervo.
function exigirImagemPermitida(pasta: string, caminho: unknown): void {
  exigirDentro(pasta, caminho);
  if (existsSync(resolverRelativo(pasta, caminho))) return;
  const naRaiz = resolverRelativo(RAIZ_DADOS, caminho);
  if (existsSync(naRaiz) && !estaDentro(DIR_ASSETS, naRaiz)) recusar();
}

function validarSaidaFinal(caminho: unknown): void {
  const saida = resolverRelativo(RAIZ_DADOS, caminho);
  if (!estaDentro(DIR_OUTPUT, saida)) recusar();
  const ehLink = lstatSync(saida, { throwIfNoEntry: false })?.isSymbolicLink();
  const existente = [saida, path.dirname(saida)].find((c) => existsSync(c));
  if (ehLink && !existsSync(saida)) recusar();
  if (!existente || !existsSync(DIR_OUTPUT)) return;
  const real = realpathSync.native(existente);
  const raizReal = realpathSync.native(DIR_OUTPUT);
  if (real !== raizReal && !estaDentro(raizReal, real)) recusar();
}

function validarManifesto(manifesto: ManifestoProjeto, pastaAbs: string): ManifestoProjeto {
  const { pasta_projeto, output_final_mp4, ...doProjeto } = manifesto?.caminhos ?? recusar();
  for (const nome of [manifesto.id, manifesto.perfil]) {
    if (typeof nome !== 'string' || !NOME_SIMPLES.test(nome)) recusar();
  }
  const declarada = resolverRelativo(RAIZ_DADOS, pasta_projeto);
  const pastaReal = realpathSync.native(pastaAbs);
  if (!existsSync(declarada) || realpathSync.native(declarada) !== pastaReal) recusar();

  for (const nome of GRAVADOS_PELA_ENGINE) exigirDentro(pastaAbs, nome);
  for (const caminho of Object.values(doProjeto)) if (caminho) exigirDentro(pastaAbs, caminho);
  for (const asset of manifesto.assets ?? []) exigirDentro(pastaAbs, asset.caminho_no_projeto);
  for (const segmento of manifesto.segmentos ?? []) {
    if (segmento.miniatura) exigirDentro(pastaAbs, segmento.miniatura);
  }
  for (const vinculo of Object.values(manifesto.imagens_por_cena ?? {})) {
    exigirImagemPermitida(pastaAbs, vinculo.caminho);
  }
  if (output_final_mp4) validarSaidaFinal(output_final_mp4);
  return manifesto;
}

// A mensagem do JSON.parse cita o conteúdo lido: ela nunca sai daqui.
function lerManifesto(pastaAbs: string): ManifestoProjeto {
  const arquivo = path.join(pastaAbs, 'manifesto.json');
  recusarLinkParaFora(pastaAbs, arquivo);
  try {
    return JSON.parse(readFileSync(arquivo, 'utf-8')) as ManifestoProjeto;
  } catch {
    recusar();
  }
}

export function carregarManifestoDaPasta(pastaAbs: string): ManifestoProjeto {
  return validarManifesto(lerManifesto(pastaAbs), pastaAbs);
}

function temCamposObrigatorios(manifesto: ManifestoProjeto): boolean {
  const { titulo, proporcao, status, atualizado_em, caminhos, etapas, segmentos, assets } = manifesto;
  const textos = [titulo, proporcao, status, atualizado_em, caminhos.roteiro];
  return textos.every((t) => typeof t === 'string') && Boolean(etapas) && Array.isArray(segmentos) && Array.isArray(assets);
}

// Para as listas: null quando o projeto não pode entrar, em vez de derrubar os outros.
export function lerManifestoListavel(pastaAbs: string): ManifestoProjeto | null {
  try {
    const manifesto = carregarManifestoDaPasta(pastaAbs);
    return temCamposObrigatorios(manifesto) ? manifesto : null;
  } catch {
    return null;
  }
}
