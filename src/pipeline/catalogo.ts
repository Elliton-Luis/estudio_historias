import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { listarEpisodios } from '../roteiro/carregar.ts';

const RAIZ = path.resolve(import.meta.dirname, '../..');
const ARQUIVO = path.join(RAIZ, 'src/video/gerado/catalogo.json');

// Lista os episodios ja processados (com build/timeline.json) para o Studio
// mostrar cada um, e cada cena dele, como composicao separada.
export function atualizarCatalogo(): void {
  const episodios = [];
  for (const { serie, ep, dir } of listarEpisodios(RAIZ)) {
    const arq = path.join(dir, 'build/timeline.json');
    if (!existsSync(arq)) continue;
    const timeline = JSON.parse(readFileSync(arq, 'utf-8'));
    timeline.base = `${serie}/${ep}/build/`; // Studio usa series/ como pasta publica
    episodios.push({ id: `${serie}-${ep}`, timeline });
  }
  mkdirSync(path.dirname(ARQUIVO), { recursive: true });
  const novo = JSON.stringify({ episodios });
  const atual = existsSync(ARQUIVO) ? readFileSync(ARQUIVO, 'utf-8') : '';
  if (novo !== atual) writeFileSync(ARQUIVO, novo);
}
