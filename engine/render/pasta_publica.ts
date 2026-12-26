import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { DIR_FONTES } from '../caminhos.ts';
import type { TimelineProjeto } from '../contratos.ts';
import { localizarImagemDoProjeto } from '../midia/imagens_das_cenas.ts';

export function prepararPublicDirProjeto(
  timeline: TimelineProjeto,
  pastaProjeto: string,
  pastaIntermediarios: string,
): string {
  const pub = path.join(pastaIntermediarios, 'public');
  const pubFontes = path.join(pub, 'fontes');
  mkdirSync(pubFontes, { recursive: true });

  if (existsSync(DIR_FONTES)) {
    for (const arq of readdirSync(DIR_FONTES)) {
      if (!arq.endsWith('.ttf')) continue;
      const destFonte = path.join(pubFontes, arq);
      if (!existsSync(destFonte)) {
        copyFileSync(path.join(DIR_FONTES, arq), destFonte);
      }
    }
  }
  for (const c of timeline.cenas) {
    const img = typeof c.params.imagem === 'string' ? c.params.imagem.trim() : '';
    const origem = img ? localizarImagemDoProjeto(img, pastaProjeto) : null;
    if (!origem) continue;
    const destino = path.join(pub, img);
    mkdirSync(path.dirname(destino), { recursive: true });
    if (!existsSync(destino) || statSync(destino).mtimeMs < statSync(origem).mtimeMs) {
      copyFileSync(origem, destino);
    }
  }
  return pub;
}
