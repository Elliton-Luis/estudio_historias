import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Card de dado/curiosidade: icone pixelado, numero que conta ate o valor, texto curto embaixo.',
  segundos: 4,
  params: { icone: 'gota', prefixo: 'pH ', numero: 10.5, casas: 1, texto: 'água tão alcalina que queima', cor: '#e0392b' },
};

// Icones desenhados em grade 8x8 (pixel art), 1 = pixel aceso
const ICONES: Record<string, string[]> = {
  gota: ['00011000', '00111100', '01111110', '01111110', '11111111', '11111111', '01111110', '00111100'],
  termometro: ['00011000', '00100100', '00100100', '00110100', '00111100', '00111100', '01111110', '00111100'],
  ampulheta: ['11111111', '01111110', '00111100', '00011000', '00011000', '00100100', '01011010', '11111111'],
  alerta: ['00011000', '00111100', '00100100', '01011010', '01011010', '11111111', '11100111', '11111111'],
  cobra: ['00000110', '00001111', '00000110', '00111100', '01000000', '00111100', '00000010', '11111100'],
  proibido: ['00111100', '01000010', '10100001', '10010001', '10001001', '10000101', '01000010', '00111100'],
  passaro: ['00000110', '00001111', '01111110', '11111100', '01111100', '00111000', '00100100', '01100110'],
};

// params: icone (gota|termometro|ampulheta|alerta|passaro), valor (texto fixo) ou prefixo+numero+sufixo (conta), casas, texto, cor
export default function CenaFato({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cor = txt(params, 'cor', '#e0392b');
  const entrada = spring({ frame, fps, config: { damping: 11, stiffness: 140 } });
  const alvo = num(params, 'numero', NaN);
  const casas = num(params, 'casas', 0);
  const contado = Number.isNaN(alvo) ? 0 : interpolate(frame, [4, 22], [0, alvo], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const valor = Number.isNaN(alvo)
    ? txt(params, 'valor', '')
    : `${txt(params, 'prefixo', '')}${contado.toFixed(casas).replace('.', ',')}${txt(params, 'sufixo', '')}`;
  const icone = ICONES[txt(params, 'icone', 'alerta')] ?? ICONES.alerta;

  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, ${cor}55 0%, #0b0a0a 60%)`, justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ transform: `scale(${0.6 + 0.4 * entrada})`, opacity: entrada, textAlign: 'center', fontFamily: '"DejaVu Sans Condensed", sans-serif', fontWeight: 'bold' }}>
        <svg width="240" height="240" viewBox="0 0 8 8" shapeRendering="crispEdges" style={{ marginBottom: 40 }}>
          {icone.flatMap((linha, y) => [...linha].map((c, x) => (c === '1' ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={cor} /> : null)))}
        </svg>
        <div style={{ fontSize: Math.min(190, 1500 / Math.max(1, valor.length * 0.62)), color: '#fff', WebkitTextStroke: '6px #000', paintOrder: 'stroke', lineHeight: 1 }}>{valor}</div>
        <div style={{ fontSize: 62, color: '#f2e9dc', marginTop: 30, padding: '0 80px', textTransform: 'uppercase', lineHeight: 1.15 }}>
          {txt(params, 'texto', '')}
        </div>
      </div>
    </AbsoluteFill>
  );
}
