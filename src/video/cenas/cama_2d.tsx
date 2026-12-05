import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { bool, CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Quarto em pictograma P&B minimalista: pessoa deitada na cama, respiracao lenta, e silhueta anormal parada no pe da cama, teto ou lado.',
  segundos: 5,
  params: { sombra: 'pe_da_cama', olhos: 'fechados', respiracao: true, relogio: '03:14' },
};

const B = '#f2f2f2';
const P = '#050505';

// params:
//   sombra           "nenhuma" | "pe_da_cama" | "lado" | "teto" | "olhos" (silhueta)
//   sombra_em        s em que a sombra surge / fade in (-1 = ja visivel no inicio)
//   olhos            "fechados" | "abertos" | "arregalados"
//   olhos_em         s em que os olhos abrem (-1 = mantem estado de "olhos")
//   respiracao       true (padrao) ativa leve oscilacao no peito
//   relogio          texto no criado-mudo (ex.: "03:14")
//   porta_fresta     true mostra fresta de luz vazando pela porta no fundo
//   aproxima         [ini, fim, esc] zoom sutil na cama ao longo da cena
//   distorcao        0..1 intensidade de flicker/tremor
export default function CenaCama2D({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const distorcao = num(params, 'distorcao', 0);
  const flicker = distorcao > 0 ? (random(`cama-flicker-${frame}`) - 0.5) * distorcao * 18 : 0;

  // Zoom / escala
  const ap = lista(params, 'aproxima', []);
  const zoom = ap.length === 3 ? interpolate(t, [ap[0], ap[1]], [1, ap[2]], CLAMP) : 1;

  // Respiracao
  const respira = bool(params, 'respiracao', true);
  const peitoY = respira ? Math.sin(t * 1.8) * 5 : 0;

  // Olhos da pessoa
  const olhosIni = txt(params, 'olhos', 'fechados');
  const olhosEm = num(params, 'olhos_em', -1);
  const estaAberto = olhosEm >= 0 ? t >= olhosEm : olhosIni !== 'fechados';
  const arregalado = olhosIni === 'arregalados' || (olhosEm >= 0 && t >= olhosEm + 0.4);

  // Sombra / entidade
  const sombraTipo = txt(params, 'sombra', 'nenhuma');
  const sombraEm = num(params, 'sombra_em', -1);
  const sombraOpacidade = sombraEm < 0 ? 1 : interpolate(t, [sombraEm, sombraEm + 0.4], [0, 1], CLAMP);

  const relogio = txt(params, 'relogio', '03:14');
  const portaFresta = bool(params, 'porta_fresta', true);

  return (
    <AbsoluteFill style={{ background: P, overflow: 'hidden' }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ transform: `scale(${zoom}) translate(${flicker}px, ${flicker * 0.5}px)`, transformOrigin: '540px 1150px' }}>
        {/* Linhas de piso e parede */}
        <line x1={0} y1={1480} x2={1080} y2={1480} stroke={B} strokeWidth={8} strokeLinecap="round" />
        <line x1={220} y1={420} x2={220} y2={1480} stroke={B} strokeWidth={4} strokeDasharray="14 18" strokeOpacity={0.4} />

        {/* Porta no fundo (esquerda) */}
        {portaFresta && (
          <g>
            <rect x={70} y={640} width={130} height={840} fill="none" stroke={B} strokeWidth={6} />
            <line x1={180} y1={640} x2={180} y2={1480} stroke={B} strokeWidth={8} strokeOpacity={0.8} />
            <circle cx={165} cy={1080} r={5} fill={B} />
          </g>
        )}

        {/* Criado-mudo e relogio digital */}
        <g>
          <rect x={240} y={1240} width={130} height={240} fill="none" stroke={B} strokeWidth={7} />
          <line x1={240} y1={1360} x2={370} y2={1360} stroke={B} strokeWidth={5} />
          <rect x={265} y={1185} width={80} height={50} fill={P} stroke={B} strokeWidth={5} />
          <text x={305} y={1220} fill={B} fontSize={20} fontFamily="DejaVu Sans Mono, monospace" fontWeight="bold" textAnchor="middle">
            {relogio}
          </text>
        </g>

        {/* Cama */}
        <g>
          {/* Cabeceira */}
          <line x1={375} y1={1080} x2={375} y2={1480} stroke={B} strokeWidth={14} strokeLinecap="round" />
          {/* Peseira */}
          <line x1={950} y1={1220} x2={950} y2={1480} stroke={B} strokeWidth={14} strokeLinecap="round" />
          {/* Estrado */}
          <line x1={375} y1={1340} x2={950} y2={1340} stroke={B} strokeWidth={10} />
          {/* Colchao */}
          <rect x={380} y={1240} width={560} height={100} rx={12} fill={P} stroke={B} strokeWidth={8} />

          {/* Travesseiro */}
          <ellipse cx={440} cy={1225} rx={55} ry={25} fill={P} stroke={B} strokeWidth={7} />

          {/* Pessoa dormindo */}
          {/* Cabeca */}
          <circle cx={445} cy={1200} r={32} fill={B} />
          {/* Olho da pessoa */}
          {estaAberto ? (
            arregalado ? (
              <g>
                <circle cx={456} cy={1195} r={9} fill={P} />
                <circle cx={457} cy={1195} r={3} fill={B} />
              </g>
            ) : (
              <ellipse cx={455} cy={1196} rx={7} ry={4} fill={P} />
            )
          ) : (
            <line x1={448} y1={1198} x2={462} y2={1198} stroke={P} strokeWidth={4} strokeLinecap="round" />
          )}

          {/* Cobertor sobre o corpo */}
          <path
            d={`M 470 1230 Q 520 ${1160 + peitoY} 590 ${1190 + peitoY * 0.5} Q 690 1220 930 1245 L 930 1320 L 470 1320 Z`}
            fill={P}
            stroke={B}
            strokeWidth={9}
            strokeLinejoin="round"
          />
          {/* Dobras do cobertor */}
          <path d={`M 530 1240 Q 580 ${1210 + peitoY} 640 1240`} fill="none" stroke={B} strokeWidth={5} strokeOpacity={0.6} />
          <path d={`M 660 1250 Q 720 1230 790 1255`} fill="none" stroke={B} strokeWidth={5} strokeOpacity={0.6} />
        </g>

        {/* Sombras e Entidades anormais */}
        {sombraTipo !== 'nenhuma' && (
          <g opacity={sombraOpacidade}>
            {/* 1. Silhueta esguia no pe da cama */}
            {sombraTipo === 'pe_da_cama' && (
              <g fill={B} stroke={B}>
                {/* Cabeca sem rosto esticada */}
                <ellipse cx={990} cy={680} rx={28} ry={42} />
                {/* Pescoco fino longo */}
                <line x1={990} y1={720} x2={990} y2={790} strokeWidth={14} />
                {/* Tronco desproporcionalmente comprido */}
                <line x1={990} y1={790} x2={995} y2={1180} strokeWidth={24} />
                {/* Braco direito longo que quase toca a cama */}
                <path d="M 985 810 L 930 960 L 920 1220" fill="none" strokeWidth={12} strokeLinecap="round" />
                {/* Braco esquerdo dangling */}
                <path d="M 1005 810 L 1035 970 L 1030 1240" fill="none" strokeWidth={12} strokeLinecap="round" />
                {/* Pernas compridas e finas */}
                <line x1={988} y1={1180} x2={980} y2={1480} strokeWidth={14} />
                <line x1={1002} y1={1180} x2={1015} y2={1480} strokeWidth={14} />
                {/* Dois olhos pretos vazios ou fendas */}
                <ellipse cx={982} cy={678} rx={4} ry={7} fill={P} stroke="none" />
                <ellipse cx={998} cy={678} rx={4} ry={7} fill={P} stroke="none" />
              </g>
            )}

            {/* 2. Criatura curvada ao lado da cama, a 10cm do rosto */}
            {sombraTipo === 'lado' && (
              <g fill={B} stroke={B}>
                {/* Corpo arqueado sobre a pessoa */}
                <path
                  d="M 590 1480 L 580 1150 Q 560 920 480 940 Q 430 960 460 1110"
                  fill="none"
                  strokeWidth={28}
                  strokeLinecap="round"
                />
                {/* Cabeca curvada para baixo, encarando o rosto do dorminhoco */}
                <ellipse cx={468} cy={1125} rx={30} ry={24} />
                {/* Dois olhos brancos perfurantes com fendas pretas */}
                <ellipse cx={460} cy={1132} rx={6} ry={4} fill={P} stroke="none" />
                <ellipse cx={478} cy={1132} rx={6} ry={4} fill={P} stroke="none" />
                {/* Dedos finos apoiados na beirada da cabeceira */}
                <path d="M 530 1020 L 460 1070 L 440 1140" fill="none" strokeWidth={10} strokeLinecap="round" />
              </g>
            )}

            {/* 3. Criatura contorcida no teto */}
            {sombraTipo === 'teto' && (
              <g fill={B} stroke={B}>
                {/* Linha do teto */}
                <line x1={0} y1={180} x2={1080} y2={180} stroke={B} strokeWidth={8} />
                {/* Tronco pendurado no teto */}
                <ellipse cx={680} cy={270} rx={45} ry={25} />
                {/* Cabeca invertida para baixo */}
                <circle cx={680} cy={350} r={32} />
                {/* Olhos arregalados olhando diretamente para a cama */}
                <ellipse cx={670} cy={355} rx={7} ry={10} fill={P} stroke="none" />
                <ellipse cx={690} cy={355} rx={7} ry={10} fill={P} stroke="none" />
                {/* Pernas e bracos dobrados estilo aranha cravados no teto */}
                <path d="M 645 265 L 560 210 L 520 180" fill="none" strokeWidth={14} strokeLinecap="round" />
                <path d="M 715 265 L 800 210 L 840 180" fill="none" strokeWidth={14} strokeLinecap="round" />
                <path d="M 650 280 L 590 340 L 550 240 L 530 180" fill="none" strokeWidth={12} strokeLinecap="round" />
                <path d="M 710 280 L 770 340 L 810 240 L 830 180" fill="none" strokeWidth={12} strokeLinecap="round" />
              </g>
            )}

            {/* 4. Olhos no escuro */}
            {sombraTipo === 'olhos' && (
              <g>
                <circle cx={720} cy={750} r={14} fill={B} />
                <circle cx={770} cy={750} r={14} fill={B} />
                <circle cx={720} cy={750} r={4} fill={P} />
                <circle cx={770} cy={750} r={4} fill={P} />
              </g>
            )}
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
}
