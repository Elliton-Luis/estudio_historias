import type { FalaTimeline } from '../contratos.ts';

export const limparPalavra = (p: string): string =>
  p.replace(/^[“"'(¿¡—–\-]+/, '').replace(/[.,!?…;:"”')—–\-]+$/, '');

export function temposPalavras(fala: FalaTimeline): [number, number][] {
  const palavras = fala.texto.split(/\s+/).filter(Boolean);
  if (fala.palavras && fala.palavras.length === palavras.length && fala.palavras.some(Boolean)) {
    let ultimo: [number, number] = [0, 0];
    return fala.palavras.map((p) => {
      ultimo = p ?? [ultimo[1], ultimo[1]];
      return ultimo;
    });
  }
  const pesos = palavras.map((p) => p.length + 2);
  const total = pesos.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return pesos.map((w) => {
    const ini = (acc / total) * fala.duracao;
    acc += w;
    return [ini, (acc / total) * fala.duracao];
  });
}

export function palavrasVisiveis(fala: FalaTimeline): { texto: string; limpo: string; tempo: [number, number] }[] {
  const tempos = temposPalavras(fala);
  return fala.texto
    .split(/\s+/)
    .filter(Boolean)
    .map((p, i) => ({ texto: p, limpo: limparPalavra(p), tempo: tempos[i] }))
    .filter((p) => p.limpo.length > 0);
}

export function quebrarLinhas(palavras: string[], maxChars: number): number[][] {
  const res: number[][] = [];
  let atual: number[] = [];
  let n = 0;
  palavras.forEach((p, i) => {
    if (atual.length && n + p.length + 1 > maxChars) {
      res.push(atual);
      atual = [];
      n = 0;
    }
    atual.push(i);
    n += p.length + 1;
  });
  if (atual.length) res.push(atual);
  return res;
}
