import { writeFileSync } from 'node:fs';
import { palavrasVisiveis, quebrarLinhas } from '../roteiro/palavras.ts';
import type { Timeline } from '../roteiro/tipos.ts';

// Gera legendas .ass (karaoke palavra a palavra) para o ffmpeg desenhar no video FINAL,
// em resolucao cheia: ficam nitidas mesmo com o video pixelado, e mudar o texto
// de uma fala nao exige renderizar a cena de novo.

const SEGURA = 10; // frames que a legenda fica depois da fala

// #rrggbb -> &H00BBGGRR (ASS)
const cor = (hex: string, alfa = 0) => {
  const h = hex.replace('#', '');
  return `&H${alfa.toString(16).padStart(2, '0').toUpperCase()}${h.slice(4, 6)}${h.slice(2, 4)}${h.slice(0, 2)}`.toUpperCase();
};
const tempo = (seg: number) => {
  const cs = Math.max(0, Math.round(seg * 100));
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
};
const escapar = (s: string) => s.replace(/[{}\\]/g, '');

export function gerarLegendasAss(tl: Timeline, saida: string, largura: number, altura: number): void {
  const fps = tl.formato.fps;
  const g = tl.legenda ?? {};
  const k = largura / tl.formato.largura;
  const tamanho = Math.round((g.tamanho ?? 80) * k);
  const maxChars = Math.floor((900 * k) / (tamanho * 0.64));
  const corTexto = g.cor ?? '#f2efe9';
  const caixa = g.caixa_alta ?? true;

  const linhasAss: string[] = [];
  tl.falas.forEach((f, idx) => {
    const estilo = tl.estilos?.[f.quem] ?? {};
    const destaque = estilo.cor ?? g.destaque ?? '#e0392b';
    const cena = tl.cenas.find((c) => f.inicio >= c.inicio && f.inicio < c.inicio + c.duracao);
    const alto = cena?.params?.legenda === 'alto';
    const pos = alto ? `{\\an8\\pos(${largura / 2},${Math.round(altura * 0.15)})}` : `{\\an2\\pos(${largura / 2},${Math.round(altura * 0.75)})}`;
    const proxima = tl.falas[idx + 1]?.inicio ?? Infinity;
    const fimFala = Math.min(f.inicio + f.duracao + SEGURA, proxima);

    const vis = palavrasVisiveis(f).map((p) => ({ ...p, texto: escapar(caixa ? p.texto.toUpperCase() : p.texto) }));
    if (!vis.length) return;
    const ls = quebrarLinhas(vis.map((p) => p.texto), maxChars);

    // um evento por palavra: a linha atual com a palavra falada em destaque, a anterior esmaecida
    vis.forEach((p, i) => {
      const li = ls.findIndex((l) => l.includes(i));
      const ini = f.inicio + p.tempo[0];
      const fim = i + 1 < vis.length ? f.inicio + vis[i + 1].tempo[0] : fimFala;
      if (fim <= ini) return;
      const anterior = li > 0 ? `{\\alpha&H99&\\fscx88\\fscy88}${ls[li - 1].map((j) => vis[j].texto).join(' ')}{\\alpha&H00&\\fscx100\\fscy100}\\N` : '';
      const atual = ls[li]
        .map((j) => {
          if (j === i) return `{\\c${cor(destaque)}\\fscx110\\fscy110}${vis[j].texto}{\\c${cor(corTexto)}\\fscx100\\fscy100}`;
          if (j > i) return `{\\alpha&HB8&}${vis[j].texto}{\\alpha&H00&}`;
          return vis[j].texto;
        })
        .join(' ');
      const tremor = estilo.tremor ? `{\\frz${((idx * 7 + i * 13) % 5) - 2}}` : '';
      linhasAss.push(`Dialogue: 0,${tempo(ini / fps)},${tempo(fim / fps)},Base,,0,0,0,,${pos}${tremor}${anterior}${atual}`);
    });
  });

  const cab = `[Script Info]
ScriptType: v4.00+
PlayResX: ${largura}
PlayResY: ${altura}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Base,${g.fonte ?? 'DejaVu Sans Condensed'},${tamanho},${cor(corTexto)},${cor(corTexto)},&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,${Math.max(2, Math.round((g.contorno ?? 3) * 1.6 * k))},${Math.round(3 * k)},2,40,40,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  writeFileSync(saida, cab + linhasAss.join('\n') + '\n');
}
