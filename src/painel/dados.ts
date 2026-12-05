// Coleta tudo o que o painel mostra, lendo direto dos arquivos do projeto.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { carregarEpisodio, listarEpisodios } from '../roteiro/carregar.ts';
import type { Timeline, Voz } from '../roteiro/tipos.ts';

export const RAIZ = path.resolve(import.meta.dirname, '../..');
const rel = (p: string) => path.relative(RAIZ, p);
const idStudio = (s: string) => s.replace(/[^a-zA-Z0-9-]/g, '-');

export type DadosCena = {
  ordem: number;
  id: string;
  tipo: string;
  arquivo: string;
  transicao: string;
  segundos: number | null;
  params: Record<string, unknown>;
  falas: { quem: string; texto: string; audio: string | null; efeito?: unknown }[];
  sons: { som: string; em: number; volume: number; audio: string }[];
  clipe: string | null;
  studio: string;
};

export type DadosEpisodio = {
  serie: string;
  pasta: string;
  dir: string;
  titulo: string;
  numero: number;
  arquivo: string;
  trilha?: { som: string; volume?: number };
  segundos: number | null;
  video: string | null;
  rascunho: string | null;
  studio: string;
  cenas: DadosCena[];
  erro?: string;
};

export function coletarEpisodios(): DadosEpisodio[] {
  return listarEpisodios(RAIZ).map(({ serie, ep: pasta, dir }) => {
    const idEp = idStudio(`${serie}-${pasta}`);
    try {
      const { ep, arquivos } = carregarEpisodio(dir);
      const build = path.join(dir, 'build');
      const tl: Timeline | null = existsSync(path.join(build, 'timeline.json'))
        ? JSON.parse(readFileSync(path.join(build, 'timeline.json'), 'utf-8'))
        : null;
      const manifesto: Record<string, { arquivo: string }> = existsSync(path.join(build, 'falas.json'))
        ? JSON.parse(readFileSync(path.join(build, 'falas.json'), 'utf-8'))
        : {};
      const clipes = existsSync(path.join(build, 'cenas')) ? readdirSync(path.join(build, 'cenas')) : [];
      const fps = tl?.formato.fps ?? 24;
      const nomeVideo = `${ep.serie}_ep${String(ep.episodio).padStart(2, '0')}`;

      return {
        serie,
        pasta,
        dir: rel(dir),
        titulo: ep.titulo,
        numero: ep.episodio,
        arquivo: rel(arquivos.episodio),
        trilha: ep.trilha,
        segundos: tl ? tl.duracao / fps : null,
        video: existsSync(path.join(dir, `${nomeVideo}.mp4`)) ? rel(path.join(dir, `${nomeVideo}.mp4`)) : null,
        rascunho: existsSync(path.join(dir, `${nomeVideo}_rascunho.mp4`)) ? rel(path.join(dir, `${nomeVideo}_rascunho.mp4`)) : null,
        studio: `${idEp}-completo`,
        cenas: ep.cenas.map((c, i) => {
          const ct = tl?.cenas.find((x) => x.id === c.id);
          const clipe = clipes.filter((a) => a.startsWith(`${c.id}_`) && a.endsWith('.mp4') && !a.includes('parcial')).sort()[0];
          return {
            ordem: i + 1,
            id: c.id,
            tipo: c.tipo,
            arquivo: rel(arquivos.cenas[c.id]),
            transicao: c.transicao ?? 'fade',
            segundos: ct ? ct.duracao / fps : null,
            params: c.params ?? {},
            falas: (c.falas ?? []).map((f, k) => {
              const m = manifesto[`${c.id}_${k}`];
              return { quem: f.quem, texto: f.texto, efeito: f.efeito, audio: m ? rel(path.join(build, m.arquivo)) : null };
            }),
            sons: (c.sons ?? []).map((s) => ({ som: s.som, em: s.em ?? 0, volume: s.volume ?? 1, audio: `assets/sons/${s.som}.wav` })),
            clipe: clipe ? rel(path.join(build, 'cenas', clipe)) : null,
            studio: `${idEp}-${String(i + 1).padStart(2, '0')}-${idStudio(c.id)}`,
          };
        }),
      };
    } catch (e) {
      return { serie, pasta, dir: rel(dir), titulo: pasta, numero: 0, arquivo: '', segundos: null, video: null, rascunho: null, studio: '', cenas: [], erro: String(e) };
    }
  });
}

export type DadosPersonagem = Voz & { nome: string; amostra: string | null };

export function coletarElencos(eps: DadosEpisodio[]): { serie: string; arquivo: string; personagens: DadosPersonagem[] }[] {
  const series = path.join(RAIZ, 'series');
  if (!existsSync(series)) return [];
  return readdirSync(series)
    .filter((s) => existsSync(path.join(series, s, 'elenco.json')))
    .map((serie) => {
      const arq = path.join(series, serie, 'elenco.json');
      const vozes: Record<string, Voz> = JSON.parse(readFileSync(arq, 'utf-8')).vozes ?? {};
      return {
        serie,
        arquivo: rel(arq),
        personagens: Object.entries(vozes).map(([nome, v]) => {
          // amostra: a primeira fala ja gerada desse personagem em qualquer episodio
          const fala = eps.filter((e) => e.serie === serie).flatMap((e) => e.cenas.flatMap((c) => c.falas)).find((f) => f.quem === nome && f.audio);
          return { nome, ...v, amostra: fala?.audio ?? null };
        }),
      };
    });
}

// Docstrings das funcoes de efeito em sfx.py
export function coletarSons(): { nome: string; descricao: string; audio: string | null; sintetizado: boolean }[] {
  const fonte = readFileSync(path.join(RAIZ, 'src/audio/sfx.py'), 'utf-8');
  const registrados = [...fonte.matchAll(/^\s+"(\w+)": \w+,$/gm)].map((m) => m[1]);
  const docs: Record<string, string> = {};
  for (const m of fonte.matchAll(/def (\w+)\(\) -> np\.ndarray:\n\s+"""([^"]+)"""/g)) docs[m[1]] = m[2].trim();
  const pasta = path.join(RAIZ, 'assets/sons');
  const arquivos = existsSync(pasta) ? readdirSync(pasta).filter((a) => a.endsWith('.wav')).map((a) => a.replace('.wav', '')) : [];
  const nomes = [...new Set([...registrados, ...arquivos])].sort();
  return nomes.map((nome) => ({
    nome,
    descricao: docs[nome] ?? (registrados.includes(nome) ? '' : 'arquivo proprio em assets/sons/'),
    audio: arquivos.includes(nome) ? `assets/sons/${nome}.wav` : null,
    sintetizado: registrados.includes(nome),
  }));
}

// Comentario acima de cada efeito em efeitos_voz.py
export function coletarEfeitosVoz(): { nome: string; descricao: string; amostras: string[] }[] {
  const fonte = readFileSync(path.join(RAIZ, 'src/audio/efeitos_voz.py'), 'utf-8');
  const pastaAm = path.join(RAIZ, 'assets/vozes/amostras');
  const amostras = existsSync(pastaAm) ? readdirSync(pastaAm).filter((a) => a.endsWith('.wav')) : [];
  return [...fonte.matchAll(/# ([^\n]+)\n\s+"(\w+)":/g)].map((m) => ({
    nome: m[2],
    descricao: m[1],
    amostras: amostras.filter((a) => a.endsWith(`_${m[2]}.wav`)).map((a) => `assets/vozes/amostras/${a}`),
  }));
}

export function coletarAmostrasVoz(): { pasta: string; arquivos: string[] }[] {
  const base = path.join(RAIZ, 'assets/vozes/amostras');
  if (!existsSync(base)) return [];
  const grupos = [{ pasta: 'geral', arquivos: readdirSync(base).filter((a) => a.endsWith('.wav')).map((a) => `assets/vozes/amostras/${a}`) }];
  for (const sub of readdirSync(base)) {
    const p = path.join(base, sub);
    if (!sub.includes('.') && existsSync(p))
      grupos.push({ pasta: sub, arquivos: readdirSync(p).filter((a) => a.endsWith('.wav')).map((a) => `assets/vozes/amostras/${sub}/${a}`) });
  }
  return grupos;
}

// Descricao e params documentados de cada tipo de cena
export function coletarPecas(): { tipo: string; descricao: string; params: string[]; arquivo: string; studio: string }[] {
  const pasta = path.join(RAIZ, 'src/video/cenas');
  return readdirSync(pasta)
    .filter((a) => a.endsWith('.tsx'))
    .sort()
    .map((a) => {
      const fonte = readFileSync(path.join(pasta, a), 'utf-8');
      const tipo = a.replace('.tsx', '');
      const descricao = fonte.match(/descricao:\s*'([^']+)'/)?.[1] ?? '';
      const bloco = fonte.match(/\/\/ params:?([\s\S]*?)\nexport default/)?.[1] ?? '';
      const params = bloco
        .split('\n')
        .map((l) => l.replace(/^\s*\/\/\s?/, '').trim())
        .filter(Boolean);
      return { tipo, descricao, params, arquivo: `src/video/cenas/${a}`, studio: `peca-${idStudio(tipo)}` };
    });
}

export function coletarEstilos(): { nome: string; arquivo: string; descricao: string; modo3d: string; musica: string; transicao: string }[] {
  const pasta = path.join(RAIZ, 'estilos');
  if (!existsSync(pasta)) return [];
  return readdirSync(pasta)
    .filter((a) => a.endsWith('.json'))
    .sort()
    .map((a) => {
      const e = JSON.parse(readFileSync(path.join(pasta, a), 'utf-8'));
      return {
        nome: a.replace('.json', ''),
        arquivo: `estilos/${a}`,
        descricao: e.descricao ?? '',
        modo3d: e.visual3d?.modo ?? 'moderno',
        musica: e.musica ? `${e.musica.genero} · ${e.musica.bpm} bpm` : '—',
        transicao: e.transicao ?? 'fade',
      };
    });
}
