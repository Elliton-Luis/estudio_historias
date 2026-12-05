import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { bool, CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Rua deserta em pictograma P&B: poste com cone de luz, pessoa caminhando e segunda sombra deformada no asfalto.',
  segundos: 5,
  params: { pessoa: 'andando', segunda_sombra: true, poste_pisca: 0.3, entidade: 'atras' },
};

const B = '#f2f2f2';
const P = '#050505';
const CHAO = 1440;

// params:
//   pessoa           "andando" | "parado" | "cabeca_baixa" | "nenhuma"
//   pessoa_x         posicao horizontal da pessoa (px, padrao 480)
//   pessoa_anda      [ini, fim, x0, x1] deslocamento da pessoa ao longo da cena
//   segunda_sombra   true projeta uma segunda sombra esticada e com garras atras da pessoa
//   entidade         "nenhuma" | "atras" | "poste" | "esquina"
//   entidade_em      s em que a entidade surge (-1 = ja presente)
//   poste            true (padrao) mostra o poste de luz
//   poste_pisca      0..1 probabilidade da lampada piscar
//   poste_x          posicao x do poste (padrao 280)
//   aproxima         [ini, fim, esc] zoom lento
//   distorcao        0..1 flicker da fita
export default function CenaRua2D({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const distorcao = num(params, 'distorcao', 0);
  const flicker = distorcao > 0 ? (random(`rua-flicker-${frame}`) - 0.5) * distorcao * 18 : 0;

  // Zoom
  const ap = lista(params, 'aproxima', []);
  const zoom = ap.length === 3 ? interpolate(t, [ap[0], ap[1]], [1, ap[2]], CLAMP) : 1;

  // Pessoa
  const anda = lista(params, 'pessoa_anda', []);
  const px = anda.length === 4 ? interpolate(t, [anda[0], anda[1]], [anda[2], anda[3]], CLAMP) : num(params, 'pessoa_x', 480);
  const estaAndando = (anda.length === 4 && t >= anda[0] && t <= anda[1]) || txt(params, 'pessoa', 'andando') === 'andando';
  const pose = txt(params, 'pessoa', 'andando');
  const passo = estaAndando ? Math.sin(t * 7.5) : 0;

  // Poste e Iluminacao
  const temPoste = bool(params, 'poste', true);
  const posteX = num(params, 'poste_x', 280);
  const piscaProb = num(params, 'poste_pisca', 0);
  const falhaLuz = piscaProb > 0 && random(`luz-poste-${Math.floor(frame / 4)}`) < piscaProb;
  const luzOpacidade = falhaLuz ? 0.15 : 0.85;

  // Segunda Sombra e Entidade
  const temSegundaSombra = bool(params, 'segunda_sombra', false);
  const entidade = txt(params, 'entidade', 'nenhuma');
  const entidadeEm = num(params, 'entidade_em', -1);
  const entidadeVisivel = entidadeEm < 0 ? true : t >= entidadeEm;

  return (
    <AbsoluteFill style={{ background: P, overflow: 'hidden' }}>
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{
          transform: `scale(${zoom}) translate(${flicker}px, ${flicker * 0.5}px)`,
          transformOrigin: '540px 1400px',
        }}
      >
        {/* Asfalto e Calcada */}
        <line x1={0} y1={CHAO} x2={1080} y2={CHAO} stroke={B} strokeWidth={8} strokeLinecap="round" />
        {/* Linha tracejada da rua */}
        <line x1={0} y1={1620} x2={1080} y2={1620} stroke={B} strokeWidth={6} strokeDasharray="50 40" strokeOpacity={0.5} />
        {/* Cordao da calcada */}
        <line x1={0} y1={1430} x2={1080} y2={1430} stroke={B} strokeWidth={4} strokeOpacity={0.3} />

        {/* Poste de luz com cone */}
        {temPoste && (
          <g>
            {/* Cone de luz semi-transparente */}
            <polygon
              points={`${posteX + 80},580 ${posteX - 240},${CHAO} ${posteX + 440},${CHAO}`}
              fill={B}
              opacity={luzOpacidade * 0.08}
            />
            {/* Linhas externas do facho de luz */}
            <line x1={posteX + 80} y1={580} x2={posteX - 240} y2={CHAO} stroke={B} strokeWidth={2} strokeDasharray="8 8" opacity={luzOpacidade * 0.35} />
            <line x1={posteX + 80} y1={580} x2={posteX + 440} y2={CHAO} stroke={B} strokeWidth={2} strokeDasharray="8 8" opacity={luzOpacidade * 0.35} />

            {/* Estrutura do poste */}
            <line x1={posteX} y1={CHAO} x2={posteX} y2={620} stroke={B} strokeWidth={14} strokeLinecap="round" />
            {/* Braco curvo da luminaria */}
            <path d={`M ${posteX} 640 Q ${posteX} 560 ${posteX + 70} 560 L ${posteX + 85} 580`} fill="none" stroke={B} strokeWidth={10} strokeLinecap="round" />
            {/* Lampada / Luminaria */}
            <rect x={posteX + 55} y={575} width={45} height={18} rx={6} fill={falhaLuz ? P : B} stroke={B} strokeWidth={4} />
          </g>
        )}

        {/* Sombras no asfalto */}
        {pose !== 'nenhuma' && (
          <g>
            {/* 1. Sombra normal do protagonista projetada para a direita */}
            <ellipse
              cx={px + 90}
              cy={CHAO + 15}
              rx={110}
              ry={18}
              fill={B}
              opacity={0.2}
              transform={`rotate(6, ${px + 90}, ${CHAO + 15})`}
            />

            {/* 2. SEGUNDA SOMBRA: anômala, esticada, com dedos e membros pontudos */}
            {temSegundaSombra && (
              <g opacity={0.55}>
                {/* Sombra monstruosa esticada no chao vindo de tras do personagem */}
                <path
                  d={`M ${px - 30} ${CHAO + 12} Q ${px - 140} ${CHAO + 20} ${px - 320} ${CHAO + 16} Q ${px - 420} ${CHAO + 10} ${px - 480} ${CHAO + 15}`}
                  fill="none"
                  stroke={B}
                  strokeWidth={22}
                  strokeLinecap="round"
                />
                {/* Cabeca da sombra deformada */}
                <ellipse cx={px - 480} cy={CHAO + 14} rx={34} ry={20} fill={B} />
                {/* Garras / Dedos longos da sombra arrastando no asfalto */}
                <path d={`M ${px - 280} ${CHAO + 18} L ${px - 220} ${CHAO + 42}`} stroke={B} strokeWidth={7} strokeLinecap="round" />
                <path d={`M ${px - 260} ${CHAO + 18} L ${px - 190} ${CHAO + 36}`} stroke={B} strokeWidth={7} strokeLinecap="round" />
                <path d={`M ${px - 240} ${CHAO + 18} L ${px - 170} ${CHAO + 28}`} stroke={B} strokeWidth={7} strokeLinecap="round" />
              </g>
            )}
          </g>
        )}

        {/* Protagonista de palito estilizado */}
        {pose !== 'nenhuma' && (
          <g transform={`translate(${px}, ${CHAO})`}>
            {/* Cabeca */}
            <circle
              cx={pose === 'cabeca_baixa' ? 15 : 0}
              cy={pose === 'cabeca_baixa' ? -260 : -280}
              r={30}
              fill={B}
            />
            {/* Olho tenso */}
            <circle
              cx={pose === 'cabeca_baixa' ? 22 : 8}
              cy={pose === 'cabeca_baixa' ? -262 : -282}
              r={4}
              fill={P}
            />
            {/* Tronco */}
            <line
              x1={0}
              y1={-250}
              x2={pose === 'cabeca_baixa' ? -10 : 0}
              y2={-120}
              stroke={B}
              strokeWidth={12}
              strokeLinecap="round"
            />
            {/* Bracos */}
            <path
              d={
                pose === 'cabeca_baixa'
                  ? 'M -5 -230 L -25 -150 M -5 -230 L 25 -155'
                  : `M 0 -230 L ${-30 - 20 * passo} -150 M 0 -230 L ${30 + 20 * passo} -150`
              }
              fill="none"
              stroke={B}
              strokeWidth={10}
              strokeLinecap="round"
            />
            {/* Pernas caminhando */}
            <path
              d={`M 0 -120 L ${-25 + 32 * passo} 0 M 0 -120 L ${25 - 32 * passo} 0`}
              fill="none"
              stroke={B}
              strokeWidth={12}
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Entidade perseguidora */}
        {entidade !== 'nenhuma' && entidadeVisivel && (
          <g>
            {/* 1. Parada a 15 metros atras da pessoa */}
            {entidade === 'atras' && (
              <g transform={`translate(${px - 340}, ${CHAO})`} fill={B} stroke={B}>
                {/* Cabeca fina sem feicoes */}
                <ellipse cx={0} cy={-340} rx={22} ry={38} />
                {/* Pescoco fino */}
                <line x1={0} y1={-305} x2={0} y2={-250} strokeWidth={12} />
                {/* Tronco esguio */}
                <line x1={0} y1={-250} x2={-5} y2={-120} strokeWidth={22} />
                {/* Bracos compridos abaixo dos joelhos */}
                <path d="M -10 -240 L -45 -120 L -40 -30" fill="none" strokeWidth={10} strokeLinecap="round" />
                <path d="M 10 -240 L 40 -120 L 42 -25" fill="none" strokeWidth={10} strokeLinecap="round" />
                {/* Pernas compridas */}
                <line x1={-8} y1={-120} x2={-15} y2={0} strokeWidth={12} />
                <line x1={8} y1={-120} x2={12} y2={0} strokeWidth={12} />
                {/* Duas fendas oculares pretas vazias */}
                <ellipse cx={-6} cy={-342} rx={3} ry={6} fill={P} stroke="none" />
                <ellipse cx={6} cy={-342} rx={3} ry={6} fill={P} stroke="none" />
              </g>
            )}

            {/* 2. Escondida no topo do poste ou atras da coluna */}
            {entidade === 'poste' && (
              <g transform={`translate(${posteX}, 550)`} fill={B} stroke={B}>
                <ellipse cx={-40} cy={-20} rx={26} ry={20} />
                <ellipse cx={-48} cy={-22} rx={5} ry={4} fill={P} stroke="none" />
                <ellipse cx={-32} cy={-22} rx={5} ry={4} fill={P} stroke="none" />
                {/* Membros contorcidos agarrados ao poste */}
                <path d="M -30 -10 L 0 20 L 0 80" fill="none" strokeWidth={10} strokeLinecap="round" />
                <path d="M -50 -10 L -20 40 L 0 60" fill="none" strokeWidth={8} strokeLinecap="round" />
              </g>
            )}

            {/* 3. Espiando na beirada da tela (esquina) */}
            {entidade === 'esquina' && (
              <g transform="translate(1020, 1100)" fill={B} stroke={B}>
                <ellipse cx={-20} cy={-60} rx={35} ry={50} />
                <ellipse cx={-32} cy={-65} rx={7} ry={12} fill={P} stroke="none" />
                <path d="M -20 -15 L -60 80 L -80 280" fill="none" strokeWidth={14} strokeLinecap="round" />
              </g>
            )}
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
}
