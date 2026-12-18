import { AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { TemaLongo } from '../tipos.ts';
import { Bonequinho } from './bonequinhos.tsx';

export type TipoCenario =
  | 'terremoto_europa'
  | 'debate_igreja'
  | 'aquino_estudo'
  | 'catedral_dialogo';

const ParticulasFlutuantes: React.FC<{ cor?: string; qtd?: number }> = ({
  cor = '#e8b949',
  qtd = 22,
}) => {
  const frame = useCurrentFrame();
  return (
    <g>
      {Array.from({ length: qtd }, (_, i) => {
        const x = random(`px-${i}`) * 1920;
        const yBase = random(`py-${i}`) * 1080;
        const vel = 0.5 + random(`pv-${i}`) * 1.1;
        const y = ((yBase - frame * vel) % 1080 + 1080) % 1080;
        const r = 2 + random(`pr-${i}`) * 3.5;
        const op = 0.18 + Math.sin(frame * 0.08 + i) * 0.14;
        return <circle key={i} cx={x} cy={y} r={r} fill={cor} opacity={Math.max(0.05, op)} />;
      })}
    </g>
  );
};

const VelaAcesa: React.FC<{ x: number; y: number; semente?: number }> = ({ x, y, semente = 0 }) => {
  const frame = useCurrentFrame();
  const tremida = Math.sin(frame * 0.42 + semente) * 2.2;
  const esc = 1 + Math.sin(frame * 0.35 + semente * 2) * 0.12;
  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle cx={0} cy={-26} r={55 * esc} fill="rgba(255, 195, 77, 0.14)" />
      <rect x={-7} y={-12} width={14} height={42} rx={3} fill="#ebe2cc" />
      <path
        d={`M 0 ${-42 - tremida} C 9 -26, 8 -14, 0 -14 C -8 -14, -9 -26, 0 ${-42 - tremida} Z`}
        fill="#ffbe3b"
      />
      <ellipse cx={0} cy={-22} rx={3} ry={6} fill="#fff6cc" />
    </g>
  );
};

/** Cenario 1: Terremoto intelectual na Europa medieval (camera treme, bonequinhos em panico) */
const TerremotoEuropa: React.FC<{ titulo?: string; subtitulo?: string; tema: TemaLongo }> = ({
  titulo = 'O TERREMOTO INTELECTUAL',
  subtitulo = 'Seculo XIII • Europa',
  tema,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Tremor nos primeiros 2.5s
  const forcaTremor = interpolate(frame, [0, 20, 75], [0, 9, 1.5], {
    extrapolateRight: 'clamp',
  });
  const shakeX = Math.sin(frame * 1.9) * forcaTremor;
  const shakeY = Math.cos(frame * 2.3) * forcaTremor * 0.7;

  // Onda de choque expandindo
  const raioOnda = interpolate(frame, [10, 65], [20, 950], { extrapolateRight: 'clamp' });
  const opOnda = interpolate(frame, [10, 65], [0.7, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const entradaTexto = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 14 } });

  return (
    <AbsoluteFill style={{ backgroundColor: '#0c101a', overflow: 'hidden' }}>
      <svg width="100%" height="100%" viewBox="0 0 1920 1080">
        <g transform={`translate(${shakeX}, ${shakeY})`}>
          {/* Ceu noturno */}
          <rect width="1920" height="1080" fill="#0d1220" />
          <circle cx={960} cy={520} r={420} fill="rgba(232, 185, 73, 0.08)" />

          {/* Silhueta de torres e catedrais medievais ao fundo */}
          <path
            d="M0 780 L0 580 L140 580 L170 430 L200 580 L360 580 L360 500 L480 500 L520 350 L560 500 L720 500 L720 610 L1180 610 L1240 390 L1300 610 L1520 610 L1560 470 L1600 610 L1760 610 L1760 530 L1920 530 L1920 780 Z"
            fill="#171f33"
          />
          {/* Chao */}
          <rect x={0} y={770} width={1920} height={310} fill="#111624" />
          {/* Rachadura no chao */}
          <path
            d="M 960 770 L 920 840 L 975 910 L 930 1020"
            stroke="#e8b949"
            strokeWidth={5}
            fill="none"
            opacity={interpolate(frame, [8, 25], [0, 0.85], { extrapolateRight: 'clamp' })}
          />

          {/* Onda de choque */}
          <circle cx={960} cy={760} r={raioOnda} fill="none" stroke="#e8b949" strokeWidth={6} opacity={opOnda} />

          {/* Bonequinhos assustados correndo */}
          <Bonequinho x={340 - frame * 1.2} y={710} escala={1.25} virado={-1} papel="monge" expressao="assustado" acao="panico" semente={1} />
          <Bonequinho x={630} y={720} escala={1.3} virado={1} papel="cidadao" expressao="espantado" acao="panico" semente={2} />
          <Bonequinho x={1310} y={715} escala={1.28} virado={-1} papel="monge" expressao="assustado" acao="panico" semente={3} />
          <Bonequinho x={1580 + frame * 1.1} y={725} escala={1.2} virado={1} papel="cidadao" expressao="espantado" acao="panico" semente={4} />

          <ParticulasFlutuantes />
        </g>
      </svg>

      {/* Texto dinamico */}
      <div
        style={{
          position: 'absolute',
          top: 120,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `scale(${interpolate(entradaTexto, [0, 1], [0.85, 1])})`,
          opacity: entradaTexto,
        }}
      >
        <div
          style={{
            fontFamily: tema.fonte_corpo,
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: '0.26em',
            color: tema.destaque,
            textTransform: 'uppercase',
            marginBottom: 14,
          }}
        >
          {subtitulo}
        </div>
        <div
          style={{
            fontFamily: tema.fonte_titulo,
            fontSize: 82,
            fontWeight: 900,
            color: '#ffffff',
            textShadow: '0 8px 30px rgba(0,0,0,0.75)',
            textAlign: 'center',
          }}
        >
          {titulo}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Cenario 2: Debate na Igreja — pergaminhos de Aristoteles chegam, monges em panico e carimbo PROIBIDO */
const DebateIgreja: React.FC<{ legenda?: string; tema: TemaLongo }> = ({
  legenda = 'A reacao natural era proibir.',
  tema,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Pergaminho flutuando no centro
  const pergY = 390 + Math.sin(frame * 0.12) * 12;

  // Carimbo "PROIBIDO" bate na segunda metade
  const inicioCarimbo = 220;
  const impacto = spring({
    frame: Math.max(0, frame - inicioCarimbo),
    fps,
    config: { damping: 10, stiffness: 180 },
  });
  const mostrarCarimbo = frame >= inicioCarimbo;

  return (
    <AbsoluteFill style={{ backgroundColor: '#120f14', overflow: 'hidden' }}>
      <svg width="100%" height="100%" viewBox="0 0 1920 1080">
        {/* Fundo de salao medieval com arcos */}
        <rect width="1920" height="1080" fill="#141118" />
        {[260, 760, 1260].map((ax, i) => (
          <path
            key={i}
            d={`M ${ax} 820 L ${ax} 260 Q ${ax + 200} 80 ${ax + 400} 260 L ${ax + 400} 820 Z`}
            fill="#1b1722"
            stroke="#2a2334"
            strokeWidth={4}
          />
        ))}
        <rect x={0} y={810} width={1920} height={270} fill="#0e0b12" />

        <VelaAcesa x={240} y={660} semente={1} />
        <VelaAcesa x={1680} y={660} semente={2} />

        {/* Aristoteles (esquerda) apresentando o pergaminho */}
        <Bonequinho x={480} y={710} escala={1.5} virado={1} papel="filosofo" expressao="convicto" acao="apontando" semente={5} />

        {/* Monges (direita) assustados */}
        <Bonequinho x={1280} y={715} escala={1.45} virado={-1} papel="monge" expressao="assustado" acao="panico" semente={6} />
        <Bonequinho x={1510} y={725} escala={1.35} virado={-1} papel="monge" expressao="espantado" acao="falando" semente={7} />

        {/* Pergaminho luminoso de Aristoteles no centro */}
        <g transform={`translate(900, ${pergY}) rotate(${Math.sin(frame * 0.06) * 3})`}>
          <circle cx={0} cy={0} r={140} fill="rgba(232, 185, 73, 0.16)" />
          <rect x={-95} y={-68} width={190} height={136} rx={10} fill="#f2e2b8" stroke="#c79e46" strokeWidth={5} />
          <line x1={-60} y1={-32} x2={60} y2={-32} stroke="#7c5d28" strokeWidth={6} strokeLinecap="round" />
          <line x1={-60} y1={-4} x2={48} y2={-4} stroke="#7c5d28" strokeWidth={6} strokeLinecap="round" />
          <line x1={-60} y1={24} x2={56} y2={24} stroke="#7c5d28" strokeWidth={6} strokeLinecap="round" />
        </g>

        <ParticulasFlutuantes />
      </svg>

      {/* Carimbo PROIBIDO */}
      {mostrarCarimbo ? (
        <div
          style={{
            position: 'absolute',
            top: 280,
            left: '50%',
            transform: `translate(-50%, -50%) rotate(-10deg) scale(${interpolate(impacto, [0, 1], [2.4, 1])})`,
            border: '10px solid #e04646',
            borderRadius: 16,
            padding: '14px 42px',
            color: '#e04646',
            fontFamily: tema.fonte_titulo,
            fontSize: 74,
            fontWeight: 900,
            letterSpacing: '0.12em',
            backgroundColor: 'rgba(18, 12, 16, 0.85)',
            boxShadow: '0 12px 40px rgba(224, 70, 70, 0.35)',
            opacity: impacto,
          }}
        >
          PROIBIDO!
        </div>
      ) : null}

      {/* Barra de legenda narrativa */}
      <div
        style={{
          position: 'absolute',
          bottom: 54,
          left: 120,
          right: 120,
          textAlign: 'center',
          fontFamily: tema.fonte_corpo,
          fontSize: 36,
          fontWeight: 700,
          color: '#ffffff',
          textShadow: '0 4px 16px rgba(0,0,0,0.9)',
        }}
      >
        {legenda}
      </div>
    </AbsoluteFill>
  );
};

/** Cenario 3: Aquino no escritorio analisando Fe e Razao com balanca animada */
const AquinoEstudo: React.FC<{ titulo?: string; subtitulo?: string; tema: TemaLongo }> = ({
  titulo = 'FE + RAZAO',
  subtitulo = 'Verdades que nao se contradizem',
  tema,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Balanca oscilando ate equilibrar
  const osc = Math.sin(frame * 0.14) * interpolate(frame, [0, 90], [14, 1.5], { extrapolateRight: 'clamp' });
  const entrada = spring({ frame, fps, config: { damping: 16 } });

  return (
    <AbsoluteFill style={{ backgroundColor: '#0e131d', overflow: 'hidden' }}>
      <svg width="100%" height="100%" viewBox="0 0 1920 1080">
        <rect width="1920" height="1080" fill="#0e131d" />
        {/* Janela gotica ao fundo */}
        <path d="M 760 760 L 760 220 Q 960 40 1160 220 L 1160 760 Z" fill="#172236" stroke="#283856" strokeWidth={6} />
        <rect x={0} y={760} width={1920} height={320} fill="#121722" />

        {/* Mesa de madeira */}
        <rect x={280} y={720} width={640} height={30} rx={6} fill="#5c3e26" />
        <rect x={330} y={750} width={34} height={140} fill="#442d1b" />
        <rect x={830} y={750} width={34} height={140} fill="#442d1b" />
        <VelaAcesa x={820} y={690} semente={3} />

        {/* Tomas de Aquino lendo/estudando */}
        <Bonequinho x={560} y={620} escala={1.55} virado={1} papel="aquino" expressao="pensativo" acao="lendo" semente={8} />

        {/* Balanca da Fe e Razao a direita */}
        <g transform="translate(1360, 460)">
          <rect x={-10} y={0} width={20} height={300} rx={6} fill="#b89342" />
          <rect x={-110} y={290} width={220} height={24} rx={8} fill="#b89342" />
          <g transform={`rotate(${osc})`}>
            <line x1={-190} y1={0} x2={190} y2={0} stroke="#e8b949" strokeWidth={10} strokeLinecap="round" />
            {/* Prato esquerdo: FE */}
            <g transform={`translate(-190, 0) rotate(${-osc})`}>
              <line x1={0} y1={0} x2={-40} y2={110} stroke="#d4aa46" strokeWidth={3} />
              <line x1={0} y1={0} x2={40} y2={110} stroke="#d4aa46" strokeWidth={3} />
              <path d="M -55 110 Q 0 140 55 110 Z" fill="#e8b949" />
              <text x={0} y={172} textAnchor="middle" fill="#ffffff" fontSize={30} fontWeight="800">
                FE
              </text>
            </g>
            {/* Prato direito: RAZAO */}
            <g transform={`translate(190, 0) rotate(${-osc})`}>
              <line x1={0} y1={0} x2={-40} y2={110} stroke="#d4aa46" strokeWidth={3} />
              <line x1={0} y1={0} x2={40} y2={110} stroke="#d4aa46" strokeWidth={3} />
              <path d="M -55 110 Q 0 140 55 110 Z" fill="#e8b949" />
              <text x={0} y={172} textAnchor="middle" fill="#ffffff" fontSize={30} fontWeight="800">
                RAZAO
              </text>
            </g>
          </g>
        </g>

        <ParticulasFlutuantes />
      </svg>

      <div
        style={{
          position: 'absolute',
          top: 90,
          left: 120,
          opacity: entrada,
          transform: `translateY(${interpolate(entrada, [0, 1], [24, 0])}px)`,
        }}
      >
        <div
          style={{
            fontFamily: tema.fonte_titulo,
            fontSize: 66,
            fontWeight: 900,
            color: tema.destaque,
            letterSpacing: '-0.02em',
          }}
        >
          {titulo}
        </div>
        <div
          style={{
            fontFamily: tema.fonte_corpo,
            fontSize: 34,
            color: '#e5e9f2',
            marginTop: 8,
          }}
        >
          {subtitulo}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Cenario 4: Catedral iluminada com Aquino e Aristoteles em dialogo */
const CatedralDialogo: React.FC<{ texto?: string; destaque?: string; tema: TemaLongo }> = ({
  texto = 'Dialogo com o maior adversario.',
  tema,
}) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, 300], [1, 1.05], {
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#0b0e17', overflow: 'hidden' }}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1920 1080"
        style={{ transform: `scale(${zoom})`, transformOrigin: '50% 60%' }}
      >
        <rect width="1920" height="1080" fill="#0b0e17" />
        {/* Arcos da catedral */}
        {[180, 560, 940, 1320].map((x, i) => (
          <path
            key={i}
            d={`M ${x} 860 L ${x} 240 Q ${x + 170} 40 ${x + 340} 240 L ${x + 340} 860 Z`}
            fill="#141a2b"
            stroke="#222c46"
            strokeWidth={5}
          />
        ))}
        {/* Feixes de luz dourada */}
        <polygon points="480,0 740,0 1120,1080 620,1080" fill="rgba(232, 185, 73, 0.08)" />
        <polygon points="1040,0 1260,0 1620,1080 1140,1080" fill="rgba(232, 185, 73, 0.06)" />
        <rect x={0} y={840} width={1920} height={240} fill="#0e121e" />

        {/* Aquino (esq) e Aristoteles (dir) dialogando */}
        <Bonequinho x={720} y={720} escala={1.65} virado={1} papel="aquino" expressao="convicto" acao="falando" semente={10} />
        <Bonequinho x={1200} y={720} escala={1.65} virado={-1} papel="filosofo" expressao="pensativo" acao="falando" semente={11} />

        {/* Simbolo de conexao/dialogo no meio */}
        <circle
          cx={960}
          cy={560}
          r={24 + Math.sin(frame * 0.15) * 4}
          fill="none"
          stroke="#e8b949"
          strokeWidth={4}
          opacity={0.75}
        />

        <ParticulasFlutuantes />
      </svg>

      <div
        style={{
          position: 'absolute',
          top: 90,
          left: 140,
          right: 140,
          textAlign: 'center',
          fontFamily: tema.fonte_titulo,
          fontSize: 64,
          fontWeight: 850,
          lineHeight: 1.2,
          color: '#ffffff',
          textShadow: '0 6px 28px rgba(0,0,0,0.85)',
        }}
      >
        {texto}
      </div>
    </AbsoluteFill>
  );
};

export const RenderCenarioAnimado: React.FC<{
  cenario: TipoCenario;
  titulo?: string;
  subtitulo?: string;
  tema: TemaLongo;
}> = ({ cenario, titulo, subtitulo, tema }) => {
  switch (cenario) {
    case 'terremoto_europa':
      return <TerremotoEuropa titulo={titulo} subtitulo={subtitulo} tema={tema} />;
    case 'debate_igreja':
      return <DebateIgreja legenda={titulo} tema={tema} />;
    case 'aquino_estudo':
      return <AquinoEstudo titulo={titulo} subtitulo={subtitulo} tema={tema} />;
    case 'catedral_dialogo':
      return <CatedralDialogo texto={titulo} tema={tema} />;
  }
};
