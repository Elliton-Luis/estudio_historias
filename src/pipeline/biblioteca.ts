import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';

// Biblioteca de sons e musicas reais livres (CC0/dominio publico) em assets/biblioteca/.
// Referencia por caminho sem extensao: "porta/rangido_longo" (sons) ou "tensa/faixa" (musicas).
const RAIZ = path.resolve(import.meta.dirname, '../..');
export const BIBLIOTECA = path.join(RAIZ, 'assets/biblioteca');

export const ehDaBiblioteca = (nome: string) => nome.includes('/');

export function acharNaBiblioteca(tipo: 'sons' | 'musicas', id: string): string {
  const dir = path.join(BIBLIOTECA, tipo, path.dirname(id));
  const base = path.basename(id);
  const achado = existsSync(dir) ? readdirSync(dir).find((a) => a.replace(/\.[^.]+$/, '') === base) : undefined;
  if (!achado) throw new Error(`"${id}" nao encontrado em assets/biblioteca/${tipo}/`);
  return path.join(dir, achado);
}

// Converte (uma vez) para wav 44.1 kHz estereo dentro do build
export function prepararDaBiblioteca(tipo: 'sons' | 'musicas', id: string, destino: string): void {
  if (existsSync(destino)) return;
  mkdirSync(path.dirname(destino), { recursive: true });
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', acharNaBiblioteca(tipo, id), '-ar', '44100', '-ac', '2', destino], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`falha ao converter ${id}`);
}
