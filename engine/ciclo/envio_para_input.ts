import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DIR_INPUT } from '../caminhos.ts';

const MAXIMO_DE_CARACTERES_DO_NOME = 200;
const NOME_RESERVADO_DO_WINDOWS = /^(con|nul|prn|aux|com[1-9]|lpt[1-9])(\.|$)/i;

// Recusa em todo sistema, antes de gravar: senão o erro do disco mostraria o caminho do computador.
export function exigirNomeDeArquivo(recebido: string): string {
  const nome = path.win32.basename(recebido);
  const invalido =
    ['', '.', '..'].includes(nome) ||
    nome.length > MAXIMO_DE_CARACTERES_DO_NOME ||
    /[. ]$/.test(nome) ||
    NOME_RESERVADO_DO_WINDOWS.test(nome);
  if (invalido) throw new Error('Nome de arquivo inválido.');
  return nome;
}

function escolherNomeLivre(nome: string): string {
  // Sem diferença de maiúsculas: no Windows, "Foto.png" e "foto.png" são o mesmo arquivo.
  const usados = new Set(readdirSync(DIR_INPUT).map((n) => n.toLowerCase()));
  const extensao = path.extname(nome);
  const base = nome.slice(0, nome.length - extensao.length);
  let candidato = nome;
  for (let sufixo = 2; usados.has(candidato.toLowerCase()); sufixo++) candidato = `${base}_${sufixo}${extensao}`;
  return candidato;
}

// Grava em input/ sem sobrescrever e devolve o nome usado.
export function gravarEmInput(nome: string, conteudo: Buffer): string {
  mkdirSync(DIR_INPUT, { recursive: true });
  const nomeLivre = escolherNomeLivre(nome);
  writeFileSync(path.join(DIR_INPUT, nomeLivre), conteudo, { flag: 'wx' });
  return nomeLivre;
}
