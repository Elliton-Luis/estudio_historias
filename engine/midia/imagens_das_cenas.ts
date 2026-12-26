import type { CenaRoteiro, ImagemDaCena, ManifestoProjeto, RoteiroParsed } from '../contratos.ts';
import { buscarImagens, materializarImagemNoProjeto } from './imagens.ts';
import { localizarArquivoDoRoteiro } from './arquivo_do_roteiro.ts';

const CENAS_DE_FOTO = new Set(['doc_foto_cheia', 'doc_foto_texto']);
const IMAGEM_REMOTA = /^(https?:\/\/|data:image\/)/;

type Vinculos = Record<string, ImagemDaCena>;

export function lerImagemDaCena(cena: CenaRoteiro): string {
  return typeof cena.params.imagem === 'string' ? cena.params.imagem.trim() : '';
}

export function localizarImagemDoProjeto(imagem: string, pastaAbs: string): string | null {
  return localizarArquivoDoRoteiro(imagem, pastaAbs, 'imagem');
}

function temImagemUtilizavel(imagem: string, pastaAbs: string): boolean {
  return IMAGEM_REMOTA.test(imagem) || localizarImagemDoProjeto(imagem, pastaAbs) !== null;
}

// Sem isto a composição ainda pediria ao navegador o arquivo recusado.
function descartarImagensInutilizaveis(roteiro: RoteiroParsed, pastaAbs: string): void {
  for (const cena of roteiro.cenas) {
    const imagem = lerImagemDaCena(cena);
    if (imagem && !temImagemUtilizavel(imagem, pastaAbs)) delete cena.params.imagem;
  }
}

export function aplicarVinculosDeImagens(roteiro: RoteiroParsed, vinculos: Vinculos = {}): void {
  for (const cena of roteiro.cenas) {
    const vinculo = vinculos[cena.id];
    if (vinculo && !lerImagemDaCena(cena)) cena.params.imagem = vinculo.caminho;
  }
}

export function listarCenasSemImagem(roteiro: RoteiroParsed, pastaAbs: string): string[] {
  const temImagem = (imagem: string) => Boolean(imagem) && temImagemUtilizavel(imagem, pastaAbs);
  return roteiro.cenas
    .filter((c) => (CENAS_DE_FOTO.has(c.tipo) || c.busca_imagem) && !temImagem(lerImagemDaCena(c)))
    .map((c) => c.id);
}

// Vínculo de cena removida, com imagem escrita, com busca alterada ou sem arquivo fica de fora.
function manterVinculosValidos(roteiro: RoteiroParsed, anteriores: Vinculos, pastaAbs: string): Vinculos {
  const mantidos: Vinculos = {};
  for (const cena of roteiro.cenas) {
    const vinculo = anteriores[cena.id];
    if (!vinculo || lerImagemDaCena(cena) || vinculo.busca !== cena.busca_imagem) continue;
    if (vinculo.busca === undefined && !CENAS_DE_FOTO.has(cena.tipo)) continue;
    if (localizarImagemDoProjeto(vinculo.caminho, pastaAbs)) mantidos[cena.id] = vinculo;
  }
  return mantidos;
}

async function buscarImagemDaCena(
  cena: CenaRoteiro,
  busca: string,
  manifesto: ManifestoProjeto,
  pastaAbs: string,
): Promise<string | null> {
  const [resultado] = await buscarImagens(busca, 1);
  if (!resultado) return null;
  let caminho: string;
  try {
    caminho = await materializarImagemNoProjeto(resultado, pastaAbs, cena.id);
  } catch {
    // Sem rede o render segue sem a imagem e a próxima execução busca de novo.
    return null;
  }
  if (!caminho.startsWith('assets/') && !manifesto.assets.some((a) => a.caminho_no_projeto === caminho)) {
    const idLivre = !manifesto.assets.some((a) => a.id === `img_${cena.id}`);
    manifesto.assets.push({
      id: idLivre ? `img_${cena.id}` : `img_${cena.id}_${manifesto.assets.length}`,
      tipo: 'imagem',
      caminho_no_projeto: caminho,
      origem: `${resultado.provedor}:${resultado.titulo}`,
      licenca: resultado.licenca,
      tags: busca.toLowerCase().split(/\s+/).filter(Boolean),
      reutilizavel: true,
      automatica: true,
    });
  }
  return caminho;
}

function distribuirFotosAvulsas(
  roteiro: RoteiroParsed,
  manifesto: ManifestoProjeto,
  vinculos: Vinculos,
  pastaAbs: string,
): void {
  const usadas = new Set([
    ...roteiro.cenas.map(lerImagemDaCena),
    ...Object.values(vinculos).map((v) => v.caminho),
  ]);
  const avulsas = manifesto.assets
    .filter((a) => a.tipo === 'imagem' && !a.automatica && !usadas.has(a.caminho_no_projeto))
    .map((a) => a.caminho_no_projeto)
    .filter((caminho) => localizarImagemDoProjeto(caminho, pastaAbs));

  for (const cena of roteiro.cenas) {
    if (!CENAS_DE_FOTO.has(cena.tipo) || lerImagemDaCena(cena) || vinculos[cena.id]) continue;
    const caminho = avulsas.shift();
    if (!caminho) return;
    // Sem `busca`: se a cena tem busca_imagem, a próxima execução tenta a busca de novo.
    vinculos[cena.id] = { caminho };
  }
}

// Põe a imagem de cada cena em `cena.params.imagem`, atualiza os vínculos do manifesto
// e devolve os ids das cenas que ficaram sem imagem.
export async function resolverImagensDasCenas(
  roteiro: RoteiroParsed,
  manifesto: ManifestoProjeto,
  pastaAbs: string,
): Promise<string[]> {
  const vinculos = manterVinculosValidos(roteiro, manifesto.imagens_por_cena ?? {}, pastaAbs);
  for (const cena of roteiro.cenas) {
    const busca = cena.busca_imagem;
    if (!busca || lerImagemDaCena(cena) || vinculos[cena.id]) continue;
    const caminho = await buscarImagemDaCena(cena, busca, manifesto, pastaAbs);
    if (caminho) vinculos[cena.id] = { caminho, busca };
  }
  distribuirFotosAvulsas(roteiro, manifesto, vinculos, pastaAbs);
  manifesto.imagens_por_cena = vinculos;
  aplicarVinculosDeImagens(roteiro, vinculos);
  descartarImagensInutilizaveis(roteiro, pastaAbs);
  return listarCenasSemImagem(roteiro, pastaAbs);
}
