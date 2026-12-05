import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Cena, Episodio, Estilo } from './tipos.ts';

const RAIZ = path.resolve(import.meta.dirname, '../..');

export function carregarEstilo(nome: string): Estilo {
  if (!/^[a-z0-9_]+$/.test(nome)) throw new Error('O estilo deve ser um nome em snake_case.');
  const arq = path.join(RAIZ, 'estilos', `${nome}.json`);
  if (!existsSync(arq)) throw new Error(`estilo "${nome}" nao existe em estilos/`);
  return JSON.parse(readFileSync(arq, 'utf-8'));
}

export const listarEstilos = () =>
  existsSync(path.join(RAIZ, 'estilos'))
    ? readdirSync(path.join(RAIZ, 'estilos')).filter((a) => a.endsWith('.json')).map((a) => a.replace('.json', '')).sort()
    : [];

// Estrutura de um episodio, cada parte num arquivo:
//   series/<serie>/elenco.json            vozes da serie
//   series/<serie>/<ep>/episodio.json     titulo, trilha, efeitos (e vozes extras)
//   series/<serie>/<ep>/cenas/NN_*.json   uma cena por arquivo, na ordem do nome
// (Compatibilidade: se nao existir a pasta cenas/, usa "cenas" de episodio.json.)

export type EpisodioCarregado = {
  ep: Episodio;
  arquivos: { episodio: string; elenco?: string; cenas: Record<string, string> }; // cena.id -> arquivo
};

const lerJson = (arq: string) => JSON.parse(readFileSync(arq, 'utf-8'));

export function carregarEpisodio(dir: string): EpisodioCarregado {
  const arqEpisodio = path.join(dir, 'episodio.json');
  const ep: Episodio = lerJson(arqEpisodio);
  const arquivos: EpisodioCarregado['arquivos'] = { episodio: arqEpisodio, cenas: {} };

  const arqElenco = path.join(dir, '..', 'elenco.json');
  if (existsSync(arqElenco)) {
    ep.vozes = { ...lerJson(arqElenco).vozes, ...(ep.vozes ?? {}) };
    arquivos.elenco = arqElenco;
  }

  const pastaCenas = path.join(dir, 'cenas');
  if (existsSync(pastaCenas)) {
    ep.cenas = readdirSync(pastaCenas)
      .filter((a) => a.endsWith('.json'))
      .sort()
      .map((a) => {
        const cena: Cena = lerJson(path.join(pastaCenas, a));
        arquivos.cenas[cena.id] = path.join(pastaCenas, a);
        return cena;
      });
  } else {
    for (const c of ep.cenas ?? []) arquivos.cenas[c.id] = arqEpisodio;
  }
  ep.vozes ??= {};

  // Estilo: o episodio herda os padroes e pode sobrescrever qualquer campo
  if (ep.estilo) {
    const e = carregarEstilo(ep.estilo);
    ep.efeitos = { ...e.efeitos, ...ep.efeitos };
    ep.visual3d = { ...e.visual3d, ...ep.visual3d };
    ep.legenda = { ...e.legenda, ...ep.legenda };
    ep.dinamica = { ...e.dinamica, ...ep.dinamica };
    ep.transicao_padrao ??= e.transicao;
    ep.pixel ??= e.pixel;
    if (e.musica || ep.musica) ep.musica = { ...e.musica, ...ep.musica };
  }
  return { ep, arquivos };
}

// Todas as pastas de episodio: series/<serie>/<ep>/episodio.json
export function listarEpisodios(raiz: string): { serie: string; ep: string; dir: string }[] {
  const series = path.join(raiz, 'series');
  if (!existsSync(series)) return [];
  const saida = [];
  for (const serie of readdirSync(series).sort()) {
    const ds = path.join(series, serie);
    if (!existsSync(ds) || !statDir(ds)) continue;
    for (const ep of readdirSync(ds).sort()) {
      const de = path.join(ds, ep);
      if (existsSync(path.join(de, 'episodio.json'))) saida.push({ serie, ep, dir: de });
    }
  }
  return saida;
}

function statDir(p: string) {
  try {
    return readdirSync(p) && true;
  } catch {
    return false;
  }
}
