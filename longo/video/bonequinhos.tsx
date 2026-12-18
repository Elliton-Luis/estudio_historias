import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export type PapelBonequinho = 'filosofo' | 'monge' | 'aquino' | 'cidadao';
export type ExpressaoBonequinho = 'neutro' | 'assustado' | 'pensativo' | 'convicto' | 'espantado';
export type AcaoBonequinho = 'parado' | 'andando' | 'falando' | 'apontando' | 'lendo' | 'panico';

type PropsBonequinho = {
  x: number;
  y: number;
  escala?: number;
  virado?: 1 | -1;
  papel?: PapelBonequinho;
  expressao?: ExpressaoBonequinho;
  acao?: AcaoBonequinho;
  semente?: number;
};

const CORES_PAPEL: Record<PapelBonequinho, { roupa: string; detalhe: string; pele: string; cabelo: string }> = {
  filosofo: { roupa: '#d9d2c5', detalhe: '#c99a3b', pele: '#f0c4a0', cabelo: '#b8b2a6' },
  monge: { roupa: '#3b2c24', detalhe: '#8a6b48', pele: '#ecc19c', cabelo: '#4a3525' },
  aquino: { roupa: '#1f2430', detalhe: '#e8b949', pele: '#f2c8a4', cabelo: '#3a2a1d' },
  cidadao: { roupa: '#2c3e55', detalhe: '#7da0c4', pele: '#e9bc96', cabelo: '#2a221c' },
};

/**
 * Bonequinho 2D estilizado com respiracao, piscada, gestos e expressoes
 * derivados 100% de useCurrentFrame().
 */
export const Bonequinho: React.FC<PropsBonequinho> = ({
  x,
  y,
  escala = 1,
  virado = 1,
  papel = 'cidadao',
  expressao = 'neutro',
  acao = 'parado',
  semente = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = CORES_PAPEL[papel];

  // Respiracao / bounce continuo
  const freq = acao === 'andando' ? 0.35 : acao === 'panico' ? 0.5 : 0.14;
  const ampY = acao === 'andando' ? 8 : acao === 'panico' ? 6 : 3;
  const bobY = Math.sin(frame * freq + semente) * ampY;
  const tilt =
    acao === 'panico'
      ? Math.sin(frame * 0.45 + semente) * 5
      : acao === 'andando'
        ? Math.sin(frame * 0.35 + semente) * 3
        : Math.sin(frame * 0.08 + semente) * 1.2;

  // Piscada a cada ~90 frames
  const cicloPiscada = (frame + semente * 17) % 95;
  const escalaOlhoY = cicloPiscada > 90 ? 0.12 : 1;

  // Movimento dos bracos
  const bracoDirAng =
    acao === 'apontando'
      ? -65 + Math.sin(frame * 0.18) * 6
      : acao === 'falando'
        ? -25 + Math.sin(frame * 0.32 + semente) * 22
        : acao === 'panico'
          ? -120 + Math.sin(frame * 0.5 + semente) * 18
          : acao === 'lendo'
            ? -35
            : Math.sin(frame * 0.12 + semente) * 6;

  const bracoEsqAng =
    acao === 'panico'
      ? 120 + Math.cos(frame * 0.5 + semente) * 18
      : acao === 'lendo'
        ? 35
        : acao === 'falando'
          ? 18 + Math.cos(frame * 0.28 + semente) * 14
          : -Math.sin(frame * 0.12 + semente) * 6;

  // Movimento das pernas
  const pernaEsq = acao === 'andando' || acao === 'panico' ? Math.sin(frame * 0.38 + semente) * 18 : 0;
  const pernaDir = acao === 'andando' || acao === 'panico' ? -Math.sin(frame * 0.38 + semente) * 18 : 0;

  // Entrada elastica
  const entrada = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 130 },
  });
  const esc = escala * interpolate(entrada, [0, 1], [0.75, 1], { easing: Easing.out(Easing.cubic) });

  // Boca
  const falandoAberta = acao === 'falando' ? Math.abs(Math.sin(frame * 0.45)) * 7 : 0;

  return (
    <g transform={`translate(${x}, ${y + bobY}) scale(${esc * virado}, ${esc}) rotate(${tilt})`}>
      {/* Sombra no chao */}
      <ellipse cx={0} cy={125} rx={44} ry={10} fill="rgba(0,0,0,0.42)" />

      {/* Pernas */}
      <g transform={`translate(-14, 72) rotate(${pernaEsq})`}>
        <rect x={-7} y={0} width={14} height={48} rx={7} fill="#161922" />
      </g>
      <g transform={`translate(14, 72) rotate(${pernaDir})`}>
        <rect x={-7} y={0} width={14} height={48} rx={7} fill="#161922" />
      </g>

      {/* Braco esquerdo (fundo) */}
      <g transform={`translate(-30, 8) rotate(${bracoEsqAng})`}>
        <rect x={-7} y={0} width={14} height={52} rx={7} fill={c.roupa} stroke="rgba(0,0,0,0.25)" strokeWidth={2} />
        <circle cx={0} cy={52} r={8} fill={c.pele} />
      </g>

      {/* Corpo / Tunica */}
      <path
        d="M -34 2 C -38 42, -42 78, -36 86 L 36 86 C 42 78, 38 42, 34 2 Z"
        fill={c.roupa}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth={2}
      />
      {/* Detalhe / Faixa / Escapulario */}
      {papel === 'aquino' ? (
        <path d="M -16 4 L 16 4 L 12 84 L -12 84 Z" fill="#f2efe9" opacity={0.92} />
      ) : null}
      {papel === 'filosofo' ? (
        <path d="M -32 8 L 28 54 L 20 64 L -34 22 Z" fill={c.detalhe} opacity={0.85} />
      ) : null}
      {papel === 'monge' ? (
        <line x1={-35} y1={52} x2={35} y2={52} stroke={c.detalhe} strokeWidth={5} />
      ) : null}

      {/* Braco direito (frente) */}
      <g transform={`translate(30, 8) rotate(${bracoDirAng})`}>
        <rect x={-7} y={0} width={14} height={52} rx={7} fill={c.roupa} stroke="rgba(0,0,0,0.25)" strokeWidth={2} />
        <circle cx={0} cy={52} r={8} fill={c.pele} />
        {acao === 'lendo' ? (
          <g transform="translate(-8, 44)">
            <rect x={-18} y={-12} width={36} height={24} rx={3} fill="#f4ebd4" stroke="#b39252" strokeWidth={2} />
            <line x1={0} y1={-12} x2={0} y2={12} stroke="#b39252" strokeWidth={2} />
          </g>
        ) : null}
      </g>

      {/* Cabeca */}
      <g transform="translate(0, -34)">
        <circle cx={0} cy={0} r={34} fill={c.pele} />

        {/* Cabelo / Barba */}
        {papel === 'filosofo' ? (
          <>
            <path d="M -34 -6 C -34 -38, 34 -38, 34 -6 C 24 -22, -24 -22, -34 -6 Z" fill={c.cabelo} />
            <path d="M -26 10 C -22 38, 22 38, 26 10 C 14 20, -14 20, -26 10 Z" fill={c.cabelo} />
          </>
        ) : papel === 'monge' || papel === 'aquino' ? (
          <path d="M -34 -4 C -36 -28, -18 -35, 0 -35 C 18 -35, 36 -28, 34 -4 C 28 -18, -28 -18, -34 -4 Z" fill={c.cabelo} />
        ) : (
          <path d="M -34 -6 C -32 -38, 32 -38, 34 -6 Z" fill={c.cabelo} />
        )}

        {/* Olhos */}
        <g transform={`translate(-10, -2) scale(1, ${escalaOlhoY})`}>
          <circle cx={0} cy={0} r={expressao === 'espantado' || expressao === 'assustado' ? 6 : 4.5} fill="#14161f" />
          <circle cx={1.5} cy={-1.5} r={1.5} fill="#ffffff" />
        </g>
        <g transform={`translate(14, -2) scale(1, ${escalaOlhoY})`}>
          <circle cx={0} cy={0} r={expressao === 'espantado' || expressao === 'assustado' ? 6 : 4.5} fill="#14161f" />
          <circle cx={1.5} cy={-1.5} r={1.5} fill="#ffffff" />
        </g>

        {/* Sobrancelhas por expressao */}
        {expressao === 'assustado' || expressao === 'espantado' ? (
          <>
            <line x1={-18} y1={-14} x2={-4} y2={-18} stroke="#221a14" strokeWidth={3} strokeLinecap="round" />
            <line x1={6} y1={-18} x2={20} y2={-14} stroke="#221a14" strokeWidth={3} strokeLinecap="round" />
          </>
        ) : expressao === 'convicto' ? (
          <>
            <line x1={-18} y1={-14} x2={-3} y2={-11} stroke="#221a14" strokeWidth={3.2} strokeLinecap="round" />
            <line x1={7} y1={-11} x2={22} y2={-14} stroke="#221a14" strokeWidth={3.2} strokeLinecap="round" />
          </>
        ) : expressao === 'pensativo' ? (
          <>
            <line x1={-17} y1={-12} x2={-4} y2={-12} stroke="#221a14" strokeWidth={2.8} strokeLinecap="round" />
            <line x1={7} y1={-16} x2={20} y2={-13} stroke="#221a14" strokeWidth={2.8} strokeLinecap="round" />
          </>
        ) : null}

        {/* Boca */}
        {expressao === 'assustado' || expressao === 'espantado' ? (
          <ellipse cx={2} cy={15} rx={6} ry={8} fill="#1e1312" />
        ) : acao === 'falando' ? (
          <ellipse cx={2} cy={14} rx={7} ry={2.5 + falandoAberta} fill="#1e1312" />
        ) : expressao === 'convicto' ? (
          <path d="M -6 14 Q 3 21 12 13" fill="none" stroke="#1e1312" strokeWidth={3} strokeLinecap="round" />
        ) : (
          <line x1={-5} y1={15} x2={9} y2={15} stroke="#1e1312" strokeWidth={2.8} strokeLinecap="round" />
        )}
      </g>
    </g>
  );
};
