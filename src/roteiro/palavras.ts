import type { FalaTimeline } from './tipos.ts';

// Logica de legenda compartilhada: Studio (React) e video final (ASS via ffmpeg).

// Remove pontuacao das pontas: o texto flui sem "." e "..." travando a leitura.
export const limpar = (p: string) => p.replace(/^[“"'(¿¡—–\-]+/, '').replace(/[.,!?…;:"”')—–\-]+$/, '');

// Tempo (frames relativos) de cada palavra: alinhamento real se houver; senao, proporcional ao tamanho.
export function temposPalavras(fala: FalaTimeline): [number, number][] {
  const palavras = fala.texto.split(/\s+/).filter(Boolean);
  if (fala.palavras && fala.palavras.length === palavras.length && fala.palavras.some(Boolean)) {
    let ultimo: [number, number] = [0, 0];
    return fala.palavras.map((p) => (ultimo = p ?? [ultimo[1], ultimo[1]]));
  }
  const pesos = palavras.map((p) => p.length + 2);
  const total = pesos.reduce((a, b) => a + b, 0);
  let acc = 0;
  return pesos.map((w) => {
    const ini = (acc / total) * fala.duracao;
    acc += w;
    return [ini, (acc / total) * fala.duracao];
  });
}

// Palavras visiveis (sem pontuacao) com seus tempos
export function palavrasVisiveis(fala: FalaTimeline) {
  const tempos = temposPalavras(fala);
  return fala.texto
    .split(/\s+/)
    .filter(Boolean)
    .map((p, i) => ({ texto: limpar(p), tempo: tempos[i] }))
    .filter((p) => p.texto);
}

// Quebra em linhas pelo numero de caracteres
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
