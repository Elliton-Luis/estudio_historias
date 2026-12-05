import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, lista, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Recorte de jornal antigo sob uma lanterna. A camera aproxima e um circulo vermelho marca o detalhe.',
  segundos: 8,
  params: {
    jornal: 'O VIGILANTE',
    data: 'Sexta-feira, 14 de agosto de 1987',
    manchete: 'Incêndio no Edifício Aurora deixa três mortos',
    linha_fina: 'Fogo tomou o terceiro andar durante a madrugada; moradores relatam batidas nas portas',
    legenda_foto: 'Segundo os bombeiros, as chamas começaram no',
    destaque: 'apartamento 313',
  },
};

const PAPEL = '#d6cbb0';
const TINTA = '#1d1a14';

// Foto de jornal: predio em chamas a noite, retícula de impressao.
function Foto({ largura, altura }: { largura: number; altura: number }) {
  const janelas = [];
  for (let andar = 0; andar < 6; andar++)
    for (let c = 0; c < 7; c++) {
      const fogo = andar === 3;
      const acesa = fogo || random(`jan-${andar}-${c}`) < 0.15;
      janelas.push(
        <rect
          key={`${andar}-${c}`}
          x={170 + c * 75}
          y={altura - 90 - andar * 72}
          width={42}
          height={46}
          fill={fogo ? '#e8e0c8' : acesa ? '#9b9580' : '#2a2620'}
        />,
      );
    }
  return (
    <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`}>
      <defs>
        <pattern id="reticula" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="1.6" fill="rgba(0,0,0,0.35)" />
        </pattern>
        <filter id="desfoque"><feGaussianBlur stdDeviation="3.5" /></filter>
        <radialGradient id="clarao" cx="50%" cy="45%" r="45%">
          <stop offset="0%" stopColor="#f0e6cc" />
          <stop offset="100%" stopColor="#3a352b" />
        </radialGradient>
      </defs>
      <rect width={largura} height={altura} fill="#3a352b" />
      <ellipse cx={largura / 2} cy={altura * 0.38} rx={largura * 0.45} ry={altura * 0.32} fill="url(#clarao)" opacity="0.5" />
      {/* fumaca */}
      {Array.from({ length: 9 }, (_, i) => (
        <ellipse key={i} cx={260 + i * 45 + random(`fx${i}`) * 40} cy={120 - i * 8} rx={90 + random(`fr${i}`) * 50} ry={55} fill="#14120e" opacity="0.55" />
      ))}
      <rect x={140} y={70} width={560} height={altura - 70} fill="#191612" />
      {janelas}
      {/* chamas saindo das janelas do 3o andar: blocos organicos desfocados */}
      <g filter="url(#desfoque)">
        {Array.from({ length: 7 }, (_, c) => {
          const x = 191 + c * 75;
          const y = altura - 90 - 3 * 72 + 10;
          const h = 70 + random(`fh${c}`) * 90;
          const d = (random(`fd${c}`) - 0.5) * 40;
          return (
            <g key={c}>
              <path d={`M ${x - 26} ${y} C ${x - 34} ${y - h * 0.5}, ${x + d - 10} ${y - h * 0.7}, ${x + d} ${y - h} C ${x + d + 12} ${y - h * 0.6}, ${x + 36} ${y - h * 0.4}, ${x + 26} ${y} Z`} fill="#e9e0c6" opacity="0.8" />
              <path d={`M ${x - 12} ${y} C ${x - 14} ${y - h * 0.3}, ${x + d / 2} ${y - h * 0.5}, ${x + d / 2} ${y - h * 0.62} C ${x + 14} ${y - h * 0.3}, ${x + 16} ${y - h * 0.2}, ${x + 12} ${y} Z`} fill="#fffaf0" />
            </g>
          );
        })}
      </g>
      <rect width={largura} height={altura} fill="url(#reticula)" />
    </svg>
  );
}

// Linhas cinzas no lugar do texto corrido
function Colunas({ largura, linhas, semente }: { largura: number; linhas: number; semente: string }) {
  return (
    <div style={{ display: 'flex', gap: 28 }}>
      {[0, 1, 2].map((c) => (
        <div key={c} style={{ flex: 1 }}>
          {Array.from({ length: linhas }, (_, i) => (
            <div
              key={i}
              style={{
                height: 9,
                marginBottom: 9,
                background: 'rgba(29,26,20,0.55)',
                width: `${i % 9 === 8 ? 40 + random(`${semente}${c}${i}`) * 40 : 92 + random(`${semente}${c}${i}`) * 8}%`,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

// params: jornal, data, manchete, linha_fina, legenda_foto, destaque, circulo [ini, fim] (0..1 da cena)
export default function CenaJornal({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const p = frame / duracao;

  const zoom = interpolate(p, [0, 1], [1.0, 1.75], { easing: (t) => t * t * (3 - 2 * t) });
  const [c0, c1] = lista(params, 'circulo', [0.45, 0.75]);
  const circulo = interpolate(p, [c0, c1], [0, 1], CLAMP);
  const lanternaX = 50 + Math.sin(frame / 37) * 6;
  const lanternaY = interpolate(p, [0, 1], [38, 66]) + Math.cos(frame / 29) * 3;
  const tremula = 0.9 + random(`lant-${Math.floor(frame / 2)}`) * 0.1;
  const entrada = interpolate(frame, [0, fps * 0.5], [0, 1], CLAMP);

  // borda queimada irregular
  const pontos: string[] = [];
  const N = 60;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const jag = 1 - random(`borda-${i}`) * 0.035;
    pontos.push(`${50 + Math.cos(a) * 75 * jag}% ${50 + Math.sin(a) * 75 * jag}%`);
  }

  const larguraPapel = 960;

  return (
    <AbsoluteFill style={{ background: '#060403', opacity: entrada }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: '34% 66%' }}>
        <div
          style={{
            position: 'absolute',
            left: (width - larguraPapel) / 2,
            top: 170,
            width: larguraPapel,
            height: 1560,
            background: PAPEL,
            color: TINTA,
            padding: '44px 46px',
            boxSizing: 'border-box',
            transform: 'rotate(-2.2deg)',
            clipPath: `polygon(${pontos.join(',')})`,
            boxShadow: 'inset 0 0 120px rgba(70,40,10,0.65)',
            fontFamily: '"DejaVu Serif", Georgia, serif',
          }}
        >
          <div style={{ borderBottom: `4px double ${TINTA}`, textAlign: 'center', paddingBottom: 12 }}>
            <div style={{ fontSize: 104, fontWeight: 'bold', letterSpacing: '0.04em' }}>{txt(params, 'jornal', 'O VIGILANTE')}</div>
            <div style={{ fontSize: 22, letterSpacing: '0.12em', marginTop: 6 }}>
              ANO XXXII · Nº 9.114 · {txt(params, 'data', '').toUpperCase()}
            </div>
          </div>
          <div style={{ fontSize: 76, fontWeight: 'bold', lineHeight: 1.04, marginTop: 26, textTransform: 'uppercase', fontFamily: '"DejaVu Serif Condensed", "DejaVu Serif", serif' }}>
            {txt(params, 'manchete', '')}
          </div>
          <div style={{ fontSize: 31, fontStyle: 'italic', marginTop: 18, lineHeight: 1.3 }}>{txt(params, 'linha_fina', '')}</div>
          <div style={{ marginTop: 26, border: `2px solid ${TINTA}` }}>
            <Foto largura={larguraPapel - 96} altura={520} />
          </div>
          <div style={{ fontSize: 27, fontStyle: 'italic', marginTop: 12, position: 'relative' }}>
            {txt(params, 'legenda_foto', '')}{' '}
            <span style={{ position: 'relative', fontWeight: 'bold' }}>
              {txt(params, 'destaque', '')}
              <svg style={{ position: 'absolute', left: -26, top: -22, overflow: 'visible' }} width="290" height="80">
                <ellipse
                  cx="145"
                  cy="38"
                  rx="140"
                  ry="34"
                  fill="none"
                  stroke="#a3120f"
                  strokeWidth="5"
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - circulo}
                  transform="rotate(-3 145 38)"
                />
              </svg>
            </span>
            .
          </div>
          <div style={{ marginTop: 30 }}>
            <Colunas largura={larguraPapel} linhas={18} semente="col" />
          </div>
        </div>
      </AbsoluteFill>
      {/* lanterna: so um circulo de luz quente sobre o papel */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle ${width * 0.62}px at ${lanternaX}% ${lanternaY}%, rgba(255,200,120,${0.05 * tremula}) 0%, rgba(0,0,0,0.35) 45%, rgba(0,0,0,0.93) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
}
