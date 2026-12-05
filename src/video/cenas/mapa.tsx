import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Mapa 2D da Africa: zoom ate a Tanzania, pais em destaque piscando e um alfinete no Lago Natron.',
  segundos: 5,
  params: { zoom_em: [0.6, 2.4], pais: 'TANZÂNIA', local: 'LAGO NATRON' },
};

// Contornos simplificados (coordenadas 0..100). Para um mapa novo, acrescente uma entrada.
const MAPAS: Record<string, { contorno: string; destaque?: string; ponto: [number, number]; extra?: React.ReactNode }> = {
  africa: {
    contorno: '30,8 40,5 52,6 62,12 75,12 80,20 84,30 95,40 88,48 82,60 78,66 74,78 70,86 58,96 50,95 46,86 42,70 44,60 40,52 30,50 20,50 10,42 8,32 14,20',
    destaque: '71,57 79,59 81,64 80,69 74,71 69,69 68,62',
    ponto: [75.2, 58.6],
    extra: <ellipse cx="88" cy="80" rx="2.5" ry="6" fill="#c9a774" />,
  },
  brasil: {
    contorno: '30,10 45,6 58,12 70,16 86,26 96,34 92,46 84,56 78,66 70,76 62,84 54,94 46,90 48,80 42,72 34,66 30,56 20,52 8,46 6,36 12,26 22,20',
    destaque: '56,72 66,70 70,76 64,80 58,79',
    ponto: [68.5, 81.5],
  },
};

// params: mapa (africa | brasil), zoom_em [ini, fim] (s), zoom_max (padrao 2.7), pais, local (rotulos)
export default function CenaMapa({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const [z0, z1] = lista(params, 'zoom_em', [0.5, 2.2]);
  const k = interpolate(t, [z0, z1], [0, 1], { ...CLAMP, easing: (x) => x * x * (3 - 2 * x) });
  const escala = 1 + k * (num(params, 'zoom_max', 2.7) - 1);
  const mapa = MAPAS[txt(params, 'mapa', 'africa')] ?? MAPAS.africa;
  const NATRON = mapa.ponto;
  const cx = 50 + (NATRON[0] - 50) * k;
  const cy = 50 + (NATRON[1] - 50) * k;
  const pulso = (frame % 30) / 30;
  const rotulo = interpolate(t, [z1 - 0.2, z1 + 0.3], [0, 1], CLAMP);

  return (
    <AbsoluteFill style={{ background: '#0b1e30' }}>
      <svg width={width} height={height} viewBox="0 0 100 177.8">
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1="0" y1={i * 16} x2="100" y2={i * 16} stroke="#16324c" strokeWidth="0.25" />
        ))}
        <g transform={`translate(50 88.9) scale(${escala}) translate(${-cx} ${-cy})`}>
          <polygon points={mapa.contorno} fill={txt(params, 'mapa', 'africa') === 'brasil' ? '#5f9e57' : '#c9a774'} stroke="#2f2a1c" strokeWidth={0.6 / escala} />
          {mapa.extra}
          <polygon points={mapa.destaque ?? ''} fill="#e0392b" opacity={0.6 + 0.4 * Math.abs(Math.sin(frame / 8))} stroke="#fff" strokeWidth={0.3 / escala} />
          <circle cx={NATRON[0]} cy={NATRON[1]} r={(1.2 + pulso * 3) / escala} fill="none" stroke="#ffd23f" strokeWidth={0.5 / escala} opacity={1 - pulso} />
          <circle cx={NATRON[0]} cy={NATRON[1]} r={0.9 / escala} fill="#ffd23f" />
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          top: '58%',
          width: '100%',
          textAlign: 'center',
          opacity: rotulo,
          fontFamily: '"DejaVu Sans Condensed", sans-serif',
          fontWeight: 'bold',
          color: '#fff',
          textShadow: '0 4px 0 #000',
        }}
      >
        <div style={{ fontSize: 96, color: '#ffd23f', WebkitTextStroke: '4px #000', paintOrder: 'stroke' }}>{txt(params, 'local', '')}</div>
        <div style={{ fontSize: 52, letterSpacing: '0.3em', marginTop: 10 }}>{txt(params, 'pais', '')}</div>
      </div>
    </AbsoluteFill>
  );
}
