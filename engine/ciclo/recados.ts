import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ_DADOS } from '../caminhos.ts';
import { carregarManifestoPorId } from './orquestrador.ts';

export type Recado = { numero: number; criado_em: string; alvo: string; texto: string; resolvido: boolean };

export const ARQUIVO_DE_RECADOS = 'recados.md';
const MAXIMO_DE_CARACTERES_DO_TEXTO = 1000;
// Folga para um nome de arquivo de 255 caracteres mais o prefixo "arquivo:".
const MAXIMO_DE_CARACTERES_DO_ALVO = 300;
const ALVO_VALIDO = /^(geral|roteiro|video:\d{2,}:[0-5]\d|(cena|arquivo):[^|\r\n\u2028\u2029]+)$/;
const LINHA_DE_RECADO = /^- \[([ xX])\] #(\d+) (\d{4}-\d{2}-\d{2} \d{2}:\d{2}) \| ([^|]+) \| (.*)$/;
const QUEBRA_DE_LINHA = /\r\n|[\r\n\u2028\u2029]/g;
const CARACTERE_DE_CONTROLE = /\p{Cc}/gu;

export class ErroRecadoNaoEncontrado extends Error {
  constructor() {
    super('Recado não encontrado.');
    this.name = 'ErroRecadoNaoEncontrado';
  }
}

function localizarArquivo(idProjeto: string): string {
  const manifesto = carregarManifestoPorId(idProjeto);
  return path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto, ARQUIVO_DE_RECADOS);
}

const lerConteudo = (arquivo: string): string => (existsSync(arquivo) ? readFileSync(arquivo, 'utf-8') : '');

// Linha escrita à mão fora do formato não é recado.
function interpretarLinha(linha: string): Recado | null {
  const partes = linha.replace(/^\uFEFF/, '').replace(/\r$/, '').match(LINHA_DE_RECADO);
  if (!partes) return null;
  const [, marca, numero, criado_em, alvo, texto] = partes;
  // Fora deste intervalo o próximo número deixaria de ser exato: a linha conta como fora do formato.
  if (Number(numero) < 1 || Number(numero) >= Number.MAX_SAFE_INTEGER) return null;
  const limpar = (valor: string) => valor.replace(CARACTERE_DE_CONTROLE, ' ');
  return { numero: Number(numero), criado_em, alvo: limpar(alvo), texto: limpar(texto), resolvido: marca !== ' ' };
}

function interpretarRecados(conteudo: string): Recado[] {
  return conteudo.split('\n').map(interpretarLinha).filter((recado) => recado !== null);
}

export function listarRecados(idProjeto: string): Recado[] {
  const recados = interpretarRecados(lerConteudo(localizarArquivo(idProjeto)));
  return recados.sort((a, b) => Number(a.resolvido) - Number(b.resolvido));
}

function formatarHoraLocal(data: Date): string {
  const doisDigitos = (numero: number) => String(numero).padStart(2, '0');
  const dia = `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;
  return `${dia} ${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}`;
}

function validarAlvo(alvo: unknown): string {
  if (typeof alvo !== 'string' || alvo.length > MAXIMO_DE_CARACTERES_DO_ALVO || !ALVO_VALIDO.test(alvo) || /\p{Cc}/u.test(alvo)) {
    throw new Error('Alvo do recado inválido.');
  }
  return alvo;
}

function validarTexto(texto: unknown): string {
  const emUmaLinha =
    typeof texto === 'string' ? texto.replace(QUEBRA_DE_LINHA, ' ').replace(CARACTERE_DE_CONTROLE, ' ').trim() : '';
  if (!emUmaLinha) throw new Error('Escreva o texto do recado.');
  if (emUmaLinha.length > MAXIMO_DE_CARACTERES_DO_TEXTO) {
    throw new Error(`O recado aceita no máximo ${MAXIMO_DE_CARACTERES_DO_TEXTO} caracteres.`);
  }
  return emUmaLinha;
}

// Leitura e gravação síncronas: dois pedidos no mesmo servidor nunca se intercalam.
export function adicionarRecado(idProjeto: string, alvo: unknown, texto: unknown): Recado {
  const recado = { alvo: validarAlvo(alvo), texto: validarTexto(texto), resolvido: false };
  const arquivo = localizarArquivo(idProjeto);
  const conteudo = lerConteudo(arquivo);
  const numero = interpretarRecados(conteudo).reduce((maior, r) => Math.max(maior, r.numero), 0) + 1;
  const criado_em = formatarHoraLocal(new Date());
  const separador = conteudo && !conteudo.endsWith('\n') ? '\n' : '';
  const linha = `- [ ] #${numero} ${criado_em} | ${recado.alvo} | ${recado.texto}\n`;
  writeFileSync(arquivo, `${conteudo}${separador}${linha}`, 'utf-8');
  return { numero, criado_em, ...recado };
}

export function resolverRecado(idProjeto: string, numero: number): Recado {
  const arquivo = localizarArquivo(idProjeto);
  const linhas = lerConteudo(arquivo).split('\n');
  let resolvido: Recado | null = null;
  const novasLinhas = linhas.map((linha) => {
    const recado = interpretarLinha(linha);
    if (recado?.numero !== numero) return linha;
    resolvido = { ...recado, resolvido: true };
    return linha.replace('- [ ]', '- [x]');
  });
  if (!resolvido) throw new ErroRecadoNaoEncontrado();
  writeFileSync(arquivo, novasLinhas.join('\n'), 'utf-8');
  return resolvido;
}
