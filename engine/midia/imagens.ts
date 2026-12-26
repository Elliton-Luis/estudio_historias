import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ_DADOS } from '../caminhos.ts';
import type { AdaptadorImagem, ResultadoBuscaImagem } from '../contratos.ts';
import { buscarNoAcervoLocal } from './acervo.ts';

const USER_AGENT = 'EstudioHistorias2D/0.2 (https://localhost; educational documentary engine)';
const MAX_BYTES_IMAGEM = 25 * 1024 * 1024;

function limparHtml(html?: string): string {
  return (html ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

// 1. Adaptador Local (sem rede, custo zero, reutiliza imagens ja curadas em assets/)
export const adaptadorImagemLocal: AdaptadorImagem = {
  nome: 'acervo_local',
  disponivel: () => true,
  async buscar(consulta: string, limite = 6): Promise<ResultadoBuscaImagem[]> {
    return buscarNoAcervoLocal('imagem', consulta)
      .slice(0, limite)
      .map((item) => ({
        id_externo: item.id,
        titulo: path.basename(item.caminho_relativo),
        url_download: `local://${item.caminho_relativo}`,
        licenca: item.licenca,
        provedor: 'acervo_local',
      }));
  },
};

// 2. Adaptador Wikimedia Commons (API publica sem chave, filtra fotos livres CC0 / Public Domain / CC-BY)
export const adaptadorWikimedia: AdaptadorImagem = {
  nome: 'wikimedia',
  disponivel: () => true,
  async buscar(consulta: string, limite = 6): Promise<ResultadoBuscaImagem[]> {
    const endpoint = new URL('https://commons.wikimedia.org/w/api.php');
    endpoint.searchParams.set('action', 'query');
    endpoint.searchParams.set('generator', 'search');
    endpoint.searchParams.set('gsrnamespace', '6'); // File:
    endpoint.searchParams.set('gsrsearch', `${consulta} filetype:bitmap`);
    endpoint.searchParams.set('gsrlimit', String(Math.min(20, limite * 3)));
    endpoint.searchParams.set('prop', 'imageinfo');
    endpoint.searchParams.set('iiprop', 'url|size|mime|extmetadata');
    endpoint.searchParams.set('iiurlwidth', '1920');
    endpoint.searchParams.set('format', 'json');
    endpoint.searchParams.set('origin', '*');

    const resp = await fetch(endpoint, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(12_000),
    });
    if (!resp.ok) throw new Error(`Wikimedia Commons HTTP ${resp.status}`);
    const json = (await resp.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            pageid: number;
            title: string;
            imageinfo?: {
              url?: string;
              thumburl?: string;
              descriptionurl?: string;
              width?: number;
              height?: number;
              mime?: string;
              extmetadata?: Record<string, { value?: string }>;
            }[];
          }
        >;
      };
    };

    const paginas = Object.values(json.query?.pages ?? {});
    const resultados: ResultadoBuscaImagem[] = [];
    for (const p of paginas) {
      const info = p.imageinfo?.[0];
      if (!info) continue;
      const mime = info.mime ?? '';
      if (!/^image\/(jpeg|png|webp)$/i.test(mime)) continue;
      if ((info.width ?? 0) < 640 || (info.height ?? 0) < 400) continue;

      const meta = info.extmetadata ?? {};
      const licenca = limparHtml(meta.LicenseShortName?.value || meta.UsageTerms?.value || 'CC / Livre');
      if (!/(public domain|cc0|cc[- ]by)/i.test(licenca)) continue;

      const urlDownload = info.thumburl || info.url;
      if (!urlDownload) continue;

      resultados.push({
        id_externo: `wiki_${p.pageid}`,
        titulo: p.title.replace(/^File:/i, ''),
        url_download: urlDownload,
        url_pagina: info.descriptionurl,
        autor: limparHtml(meta.Artist?.value),
        licenca,
        largura: info.width,
        altura: info.height,
        provedor: 'wikimedia',
      });
      if (resultados.length >= limite) break;
    }
    return resultados;
  },
};

// 3. Adaptador Openverse (API publica sem chave para uso anônimo moderado; CC0 / Public Domain / CC-BY)
export const adaptadorOpenverse: AdaptadorImagem = {
  nome: 'openverse',
  disponivel: () => true,
  async buscar(consulta: string, limite = 6): Promise<ResultadoBuscaImagem[]> {
    const endpoint = new URL('https://api.openverse.org/v1/images/');
    endpoint.searchParams.set('q', consulta);
    endpoint.searchParams.set('license_type', 'commercial,modification');
    endpoint.searchParams.set('page_size', String(Math.min(20, limite)));

    const resp = await fetch(endpoint, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(12_000),
    });
    if (!resp.ok) throw new Error(`Openverse HTTP ${resp.status}`);
    const json = (await resp.json()) as {
      results?: {
        id: string;
        title?: string;
        url?: string;
        foreign_landing_url?: string;
        creator?: string;
        license?: string;
        license_version?: string;
        width?: number;
        height?: number;
      }[];
    };

    return (json.results ?? [])
      .filter((r) => r.url && (r.width ?? 800) >= 640)
      .slice(0, limite)
      .map((r) => ({
        id_externo: `ov_${r.id}`,
        titulo: r.title || consulta,
        url_download: r.url!,
        url_pagina: r.foreign_landing_url,
        autor: r.creator,
        licenca: `CC ${(r.license ?? 'BY').toUpperCase()} ${r.license_version ?? ''}`.trim(),
        largura: r.width,
        altura: r.height,
        provedor: 'openverse',
      }));
  },
};

// 4. Adaptador Pexels (opcional: ativa automaticamente quando PEXELS_API_KEY estiver no .env)
export const adaptadorPexels: AdaptadorImagem = {
  nome: 'pexels',
  disponivel: () => Boolean(process.env.PEXELS_API_KEY?.trim()),
  async buscar(consulta: string, limite = 6): Promise<ResultadoBuscaImagem[]> {
    const chave = process.env.PEXELS_API_KEY?.trim();
    if (!chave) return [];
    const endpoint = new URL('https://api.pexels.com/v1/search');
    endpoint.searchParams.set('query', consulta);
    endpoint.searchParams.set('per_page', String(Math.min(20, limite)));

    const resp = await fetch(endpoint, {
      headers: { Authorization: chave, 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(12_000),
    });
    if (!resp.ok) throw new Error(`Pexels HTTP ${resp.status}`);
    const json = (await resp.json()) as {
      photos?: {
        id: number;
        alt?: string;
        url?: string;
        photographer?: string;
        width?: number;
        height?: number;
        src?: { large2x?: string; original?: string };
      }[];
    };

    return (json.photos ?? [])
      .filter((p) => p.src?.large2x || p.src?.original)
      .slice(0, limite)
      .map((p) => ({
        id_externo: `pexels_${p.id}`,
        titulo: p.alt || `Pexels ${p.id}`,
        url_download: (p.src?.large2x || p.src?.original)!,
        url_pagina: p.url,
        autor: p.photographer,
        licenca: 'Pexels License',
        largura: p.width,
        altura: p.height,
        provedor: 'pexels',
      }));
  },
};

const ORDEM_ADAPTADORES: AdaptadorImagem[] = [
  adaptadorImagemLocal,
  adaptadorPexels,
  adaptadorWikimedia,
  adaptadorOpenverse,
];

export function listarAdaptadoresImagem(): { nome: string; disponivel: boolean }[] {
  return ORDEM_ADAPTADORES.map((a) => ({ nome: a.nome, disponivel: a.disponivel() }));
}

export async function buscarImagens(
  consulta: string,
  limite = 6,
  provedorEspecifico?: string,
): Promise<ResultadoBuscaImagem[]> {
  const adaptadores = provedorEspecifico
    ? ORDEM_ADAPTADORES.filter((a) => a.nome === provedorEspecifico && a.disponivel())
    : ORDEM_ADAPTADORES.filter((a) => a.disponivel());

  const acumulados: ResultadoBuscaImagem[] = [];
  for (const ad of adaptadores) {
    try {
      const achados = await ad.buscar(consulta, limite - acumulados.length);
      acumulados.push(...achados);
      if (acumulados.length >= limite) break;
    } catch {
      // Fallback silencioso para o proximo adaptador
    }
  }
  return acumulados.slice(0, limite);
}

// Materializa uma imagem buscada para dentro do projeto (ou aponta para assets/ se ja for do acervo local).
export async function materializarImagemNoProjeto(
  item: ResultadoBuscaImagem,
  pastaProjeto: string,
  prefixoNome = 'img',
): Promise<string> {
  if (item.url_download.startsWith('local://')) {
    const relRaiz = item.url_download.slice('local://'.length);
    if (existsSync(path.join(RAIZ_DADOS, relRaiz))) {
      return relRaiz;
    }
  }

  const resp = await fetch(item.url_download, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(20_000),
  });
  if (!resp.ok) {
    throw new Error(`Falha ao baixar imagem (${resp.status}): ${item.url_download}`);
  }
  const ct = resp.headers.get('content-type') ?? '';
  if (!ct.startsWith('image/')) {
    throw new Error(`Conteúdo retornado não é imagem (${ct}).`);
  }
  const buf = Buffer.from(await resp.arrayBuffer());
  if (buf.byteLength > MAX_BYTES_IMAGEM) {
    throw new Error('Imagem excede o limite de 25 MB.');
  }

  const ext = ct.includes('png') ? '.png' : ct.includes('webp') ? '.webp' : '.jpg';
  const hash = createHash('sha1').update(buf).digest('hex').slice(0, 8);
  const slug = prefixoNome.replace(/[^a-z0-9_]/gi, '_').toLowerCase().slice(0, 24) || 'foto';
  const relProjeto = `originais/imagens/${slug}_${hash}${ext}`;
  const destinoAbs = path.join(pastaProjeto, relProjeto);
  mkdirSync(path.dirname(destinoAbs), { recursive: true });
  writeFileSync(destinoAbs, buf);
  return relProjeto;
}
