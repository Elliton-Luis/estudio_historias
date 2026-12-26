import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync, renameSync, rmSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

const ERROS_DE_ARQUIVO_ABERTO = new Set(['EPERM', 'EACCES', 'EBUSY']);
const PRAZO_DA_TROCA_MS = 5_000;
const INTERVALO_DA_TROCA_MS = 250;
const SOBRAS = ['.parcial', '.antigo'];

// Sem a extensão .mp4, um resto de execução interrompida não passa por entregável.
export const nomearTemporario = (destino: string): string => `${destino}.${randomUUID()}.parcial`;

const ehArquivoAberto = (e: unknown) => ERROS_DE_ARQUIVO_ABERTO.has((e as NodeJS.ErrnoException).code ?? '');

export function apagarSeLivre(arquivo: string): void {
  try {
    rmSync(arquivo, { force: true });
  } catch {
    // Em uso: a composição seguinte tenta de novo.
  }
}

export function apagarSobrasDoVideo(destino: string): void {
  const pasta = path.dirname(destino);
  const prefixo = `${path.basename(destino)}.`;
  for (const nome of readdirSync(pasta)) {
    if (nome.startsWith(prefixo) && SOBRAS.some((s) => nome.endsWith(s))) apagarSeLivre(path.join(pasta, nome));
  }
}

// O Windows não deixa escrever por cima de um arquivo aberto, mas deixa renomear o que o Node abriu.
function afastarAnteriorEColocarNovo(temporario: string, destino: string): void {
  const afastado = `${destino}.${randomUUID()}.antigo`;
  renameSync(destino, afastado);
  try {
    renameSync(temporario, destino);
  } catch (e) {
    renameSync(afastado, destino);
    throw e;
  }
  apagarSeLivre(afastado);
}

function colocarNovo(temporario: string, destino: string): void {
  try {
    renameSync(temporario, destino);
  } catch (e) {
    if (!ehArquivoAberto(e) || !existsSync(destino)) throw e;
    afastarAnteriorEColocarNovo(temporario, destino);
  }
}

export async function trocarVideoAnterior(temporario: string, destino: string): Promise<void> {
  const prazo = Date.now() + PRAZO_DA_TROCA_MS;
  for (;;) {
    try {
      colocarNovo(temporario, destino);
      return;
    } catch (e) {
      if (!ehArquivoAberto(e)) throw e;
      if (Date.now() >= prazo) {
        throw new Error('O vídeo anterior está aberto em outro programa. Feche-o e gere de novo.', { cause: e });
      }
      await esperar(INTERVALO_DA_TROCA_MS);
    }
  }
}
