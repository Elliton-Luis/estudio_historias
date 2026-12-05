import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { bool, CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = {
  descricao:
    'Laboratorio de contencao magnetica (suspense sci-fi): capsula de vidro com aneis magneticos, idoso, alma luminosa presa, cientista que consegue ver, entidade do outro mundo e apagao final.',
  segundos: 6,
  params: {
    estado: 'cacada',
    visao: 'alma',
    medo: true,
    monstro_em: 0,
    monstro_perto: [0.3, 0.85],
    expressao: 'pena',
    planos: [
      ['geral', 0],
      ['idoso', 2],
      ['cientista', 4],
    ],
  },
};

const PLANOS_LAB: Record<string, [number, number, number]> = {
  geral: [540, 960, 1],
  capsula: [540, 930, 1.48],
  idoso: [540, 935, 2.25],
  monstro: [540, 560, 1.45],
  teto: [540, 440, 1.5],
  fundo: [620, 520, 1.65],
};

// Entidade do outro mundo: silhueta sombria esguia saindo de uma fenda espacial,
// bracos longos de fumaca/osso, cabeca alongada com tres pontos palidos frios.
const MonstroOutroMundo: React.FC<{
  progresso: number; // 0..1 aproximacao
  frame: number;
  olharCamera?: boolean;
  opacidade?: number;
}> = ({ progresso, frame, olharCamera = false, opacidade = 1 }) => {
  const flutuacao = Math.sin(frame * 0.05) * 12;
  const esc = 0.74 + progresso * 0.34;
  const yBase = 685 - progresso * 30 + flutuacao;
  const xBase = olharCamera ? 640 : 540 + Math.sin(frame * 0.03) * 16;
  const olhoShiftX = olharCamera ? 0 : -14 + progresso * 8;
  const olhoShiftY = olharCamera ? 0 : 12;

  return (
    <g opacity={opacidade}>
      {/* fenda rasgada no ar */}
      <g transform={`translate(${xBase} ${yBase - 30})`}>
        <ellipse cx={0} cy={0} rx={165 + progresso * 75} ry={340 + progresso * 90} fill="#140724" opacity={0.78} filter="url(#ca-blur-lg)" />
        <path
          d={`M 0 ${-310 - progresso * 70} Q ${48 + Math.sin(frame * 0.08) * 14} -120 ${28 + progresso * 14} 40 Q ${-22} 190 0 ${310 + progresso * 60} Q ${-54 - Math.cos(frame * 0.07) * 14} 110 ${-36 - progresso * 12} -50 Q ${12} -180 0 ${-310 - progresso * 70} Z`}
          fill="#05020a"
          stroke="#7248b8"
          strokeWidth={5}
          opacity={0.85}
          filter="url(#ca-blur-md)"
        />
      </g>

      {/* corpo etereo sombrio emergindo da fenda */}
      <g transform={`translate(${xBase} ${yBase}) scale(${esc})`}>
        {/* manto de sombra e nevoa */}
        <path
          d="M -125 -80 Q -195 110 -165 360 Q -40 420 0 380 Q 60 420 175 350 Q 205 110 125 -80 Q 55 -190 0 -190 Q -55 -190 -125 -80 Z"
          fill="url(#ca-monstro-grad)"
          opacity={0.92}
          filter="url(#ca-blur-sm)"
        />
        {/* bracos compridos cercando a capsula */}
        <path
          d={`M -105 -20 Q -255 ${40 + Math.sin(frame * 0.06) * 18} -245 ${260 + progresso * 90} L -205 ${275 + progresso * 90} Q -205 85 -78 28 Z`}
          fill="#080412"
          opacity={0.9}
        />
        <path
          d={`M 105 -20 Q 255 ${40 + Math.cos(frame * 0.06) * 18} 245 ${260 + progresso * 90} L 205 ${275 + progresso * 90} Q 205 85 78 28 Z`}
          fill="#080412"
          opacity={0.9}
        />
        {/* dedos longos como garras de sombra */}
        {[-1, 1].map((lado) => (
          <g key={lado} transform={`translate(${lado * 225} ${268 + progresso * 90})`}>
            {[0, 1, 2, 3].map((d) => (
              <path
                key={d}
                d={`M 0 0 Q ${lado * (-18 - d * 10)} ${52 + d * 10} ${lado * (-48 - d * 14)} ${96 + d * 6}`}
                stroke="#1c1130"
                strokeWidth={8 - d}
                fill="none"
                strokeLinecap="round"
              />
            ))}
          </g>
        ))}

        {/* pescoco fino e cabeca alongada inclinada */}
        <g transform={`translate(0 -185) rotate(${olharCamera ? -4 : 11 + Math.sin(frame * 0.04) * 3})`}>
          <path d="M -32 40 Q -26 -25 -18 -70 L 18 -70 Q 26 -25 32 40 Z" fill="#090514" />
          <path
            d="M -64 -155 Q -74 -85 -42 -42 Q 0 -18 42 -42 Q 74 -85 64 -155 Q 48 -235 0 -240 Q -48 -235 -64 -155 Z"
            fill="#07040f"
            stroke="#543888"
            strokeWidth={3}
            opacity={0.96}
          />
          {/* tres olhos palidos frios em triangulo assimetrico */}
          <g filter="url(#ca-brilho)" transform={`translate(${olhoShiftX} ${olhoShiftY})`}>
            <ellipse cx={-26} cy={-122} rx={9} ry={5} fill="#e8dcff" />
            <ellipse cx={26} cy={-118} rx={9} ry={5} fill="#e8dcff" />
            <ellipse cx={2} cy={-152} rx={6} ry={4} fill="#c8b4ff" opacity={0.85} />
          </g>
        </g>
      </g>
    </g>
  );
};

// Idoso dentro da capsula (corpo fisico)
const IdosoFisico: React.FC<{ vivo: boolean; frame: number; luz: number }> = ({ vivo, frame, luz }) => {
  const resp = vivo ? Math.sin(frame * 0.08) * 3.5 : 0;
  const tombo = vivo ? 0 : 12;
  const pele = vivo ? '#d6b69b' : '#9ca5a8';
  const roupa = '#c7d3d8';
  return (
    <g transform="translate(540 1055)" opacity={0.35 + 0.65 * luz}>
      {/* encosto/maca inclinada dentro da capsula */}
      <rect x={-105} y={-230} width={210} height={470} rx={36} fill="#1d2b33" stroke="#3c525e" strokeWidth={5} />
      <rect x={-82} y={-205} width={164} height={115} rx={24} fill="#2a3c47" />
      {/* corpo com roupa hospitalar */}
      <path
        d={`M -74 -58 Q -84 ${30 + resp} -70 225 L 70 225 Q 84 ${30 + resp} 74 -58 Q 34 -88 0 -84 Q -34 -88 -74 -58 Z`}
        fill={roupa}
      />
      {/* sombra da dobra do jaleco e cobertor */}
      <rect x={-76} y={76} width={152} height={156} rx={18} fill="#7e949e" opacity={0.85} />
      {/* bracos pousados */}
      <path d="M -72 -44 Q -96 48 -64 128 L -42 122 Q -66 50 -48 -32 Z" fill={roupa} />
      <path d="M 72 -44 Q 96 48 64 128 L 42 122 Q 66 50 48 -32 Z" fill={roupa} />
      {/* eletrodos no peito */}
      <circle cx={-28} cy={-8} r={7} fill="#50d6ff" opacity={vivo ? 0.9 : 0.25} />
      <circle cx={28} cy={-8} r={7} fill="#50d6ff" opacity={vivo ? 0.9 : 0.25} />
      {/* cabeca do idoso */}
      <g transform={`translate(0 -122) rotate(${tombo})`}>
        <ellipse cx={0} cy={0} rx={48} ry={58} fill={pele} />
        {/* cabelo branco fino nas laterais */}
        <path d="M -46 -18 Q -52 -52 -24 -60 Q 0 -64 24 -60 Q 52 -52 46 -18 Q 36 -44 0 -46 Q -36 -44 -46 -18 Z" fill="#e6eaee" />
        {/* olhos fechados e rugas */}
        <path d="M -26 -6 Q -16 0 -6 -6 M 6 -6 Q 16 0 26 -6" stroke="#473c36" strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d="M -14 24 Q 0 28 14 24" stroke="#6b564a" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
};

// Alma luminosa do idoso: silhueta eterea translucida presa dentro dos aneis magneticos,
// com expressao humana de angustia/medo pressionando as maos no vidro, ou subindo livre.
const AlmaIdoso: React.FC<{
  progressoSubida: number; // 0 = saindo do corpo, 1 = flutuando na capsula
  medo: boolean;
  fuga: number; // 0 = preso, 0..1 = subindo livre pelo teto
  frame: number;
}> = ({ progressoSubida, medo, fuga, frame }) => {
  const tremorX = medo && fuga === 0 ? (random(`al-x-${Math.floor(frame / 2)}`) - 0.5) * 6 : 0;
  const flutua = Math.sin(frame * 0.09) * 9;
  const y = 1010 - progressoSubida * 130 - fuga * 1150 + flutua;
  const x = 540 + tremorX + Math.sin(frame * 0.06) * (fuga > 0 ? 18 : 5);
  const op = fuga > 0 ? interpolate(fuga, [0, 0.75, 1], [0.92, 0.82, 0], CLAMP) : interpolate(progressoSubida, [0, 0.25, 1], [0, 0.82, 0.92], CLAMP);

  return (
    <g transform={`translate(${x} ${y})`} opacity={op} filter="url(#ca-brilho)">
      {/* rastro de luz quando sobe livre */}
      {fuga > 0 && (
        <ellipse cx={0} cy={145} rx={52} ry={250 * Math.min(1, fuga * 2)} fill="url(#ca-alma-rastro)" opacity={0.78} />
      )}
      {/* aura sutil */}
      <ellipse cx={0} cy={-25} rx={110} ry={175} fill="url(#ca-alma-aura)" opacity={0.48} />

      {/* tronco humano etereo alongado, se dissolvendo em nevoa na base */}
      <path
        d="M -54 -36 Q -64 42 -42 150 Q -12 195 0 185 Q 14 195 42 150 Q 64 42 54 -36 Q 26 -58 0 -56 Q -26 -58 -54 -36 Z"
        fill="url(#ca-alma-corpo)"
        opacity={0.78}
      />
      {/* bracos finos; se com medo, antebracos erguidos e dedos abertos pressionando o vidro */}
      {medo && fuga === 0 ? (
        <g>
          <path d="M -50 -24 Q -92 14 -106 -38 L -88 -46 Q -78 -4 -38 -22 Z" fill="#ccf6ff" opacity={0.76} />
          <path d="M 50 -24 Q 92 14 106 -38 L 88 -46 Q 78 -4 38 -22 Z" fill="#ccf6ff" opacity={0.76} />
          {/* maos espalmadas com dedos contra o vidro */}
          {[-1, 1].map((lado) => (
            <g key={lado} transform={`translate(${lado * 98} -52)`}>
              <ellipse cx={0} cy={0} rx={15} ry={19} fill="#eefcff" opacity={0.88} />
              {[-10, -3, 4, 11].map((dx, i) => (
                <line key={i} x1={dx} y1={-12} x2={dx * 1.35} y2={-32 + Math.abs(i - 1.5) * 4} stroke="#eefcff" strokeWidth={5} strokeLinecap="round" opacity={0.85} />
              ))}
            </g>
          ))}
        </g>
      ) : (
        <g>
          <path d="M -50 -20 Q -72 42 -58 106" stroke="#bceeff" strokeWidth={18} strokeLinecap="round" fill="none" opacity={0.62} />
          <path d="M 50 -20 Q 72 42 58 106" stroke="#bceeff" strokeWidth={18} strokeLinecap="round" fill="none" opacity={0.62} />
        </g>
      )}

      {/* pescoco e rosto humano etereo do idoso */}
      <rect x={-14} y={-68} width={28} height={26} rx={10} fill="#d2f7ff" opacity={0.75} />
      <g transform="translate(0 -100)">
        <path d="M -38 -10 Q -40 -52 0 -54 Q 40 -52 38 -10 Q 35 34 16 48 Q 0 56 -16 48 Q -35 34 -38 -10 Z" fill="#e4fbff" opacity={0.88} />
        {/* cabelo branco etereo nas temporas */}
        <path d="M -37 -16 Q -42 -48 -18 -54 Q 0 -58 18 -54 Q 42 -48 37 -16 Q 28 -38 0 -40 Q -28 -38 -37 -16 Z" fill="#ffffff" opacity={0.7} />
        {/* olhos mais sutis e humanos */}
        <ellipse cx={-14} cy={-6} rx={7} ry={medo && fuga === 0 ? 5.5 : 4} fill="#184358" opacity={0.85} />
        <ellipse cx={14} cy={-6} rx={7} ry={medo && fuga === 0 ? 5.5 : 4} fill="#184358" opacity={0.85} />
        <circle cx={-13} cy={-7} r={2.2} fill="#ffffff" />
        <circle cx={15} cy={-7} r={2.2} fill="#ffffff" />
        {medo && fuga === 0 ? (
          <>
            {/* sobrancelhas tensas inclinadas para cima no centro (angustia/medo real) */}
            <path d="M -25 -16 Q -14 -20 -5 -24 M 5 -24 Q 14 -20 25 -16" stroke="#22556e" strokeWidth={3.5} fill="none" strokeLinecap="round" />
            <path d="M -10 22 Q 0 15 10 22" stroke="#22556e" strokeWidth={3.5} fill="none" strokeLinecap="round" />
          </>
        ) : (
          <path d="M -10 20 Q 0 25 10 20" stroke="#28637d" strokeWidth={3} fill="none" strokeLinecap="round" />
        )}
      </g>
    </g>
  );
};

// Close cinematografico na Dra. Clara (a cientista que consegue ver)
const PlanoCientista: React.FC<{
  expressao: string; // foco | choque | pena | medo
  energia: number; // 0..1
  frame: number;
}> = ({ expressao, energia, frame }) => {
  const pisca = frame % 115 > 110;
  const resp = Math.sin(frame * 0.06) * 4;
  const luzCor = energia > 0.1 ? '#64ebff' : '#d94848';
  const luzOp = energia > 0.1 ? 0.34 : 0.24;
  const pupila = expressao === 'choque' || expressao === 'medo' ? 14 : 18;
  const olhoAbertura = pisca ? 0.12 : expressao === 'choque' || expressao === 'medo' ? 1.15 : 1;

  // sobrancelhas conforme a emocao
  const sobEsq =
    expressao === 'pena'
      ? 'M 335 765 Q 395 745 450 725'
      : expressao === 'choque' || expressao === 'medo'
        ? 'M 330 732 Q 392 708 452 728'
        : 'M 335 746 Q 392 738 450 746';
  const sobDir =
    expressao === 'pena'
      ? 'M 745 765 Q 685 745 630 725'
      : expressao === 'choque' || expressao === 'medo'
        ? 'M 750 732 Q 688 708 628 728'
        : 'M 745 746 Q 688 738 630 746';

  const boca =
    expressao === 'choque' || expressao === 'medo'
      ? <ellipse cx={540} cy={1075} rx={34} ry={22} fill="#3d1e22" />
      : expressao === 'pena'
        ? <path d="M 488 1086 Q 540 1058 592 1086" stroke="#784246" strokeWidth={10} fill="none" strokeLinecap="round" />
        : <path d="M 494 1074 Q 540 1078 586 1074" stroke="#784246" strokeWidth={9} fill="none" strokeLinecap="round" />;

  return (
    <g>
      {/* fundo escuro da sala de controle */}
      <rect x={0} y={0} width={1080} height={1920} fill={energia > 0.1 ? '#091620' : '#050609'} />
      <radialGradient id="ci-luz-rosto" cx="50%" cy="46%" r="55%">
        <stop offset="0%" stopColor={luzCor} stopOpacity={luzOp} />
        <stop offset="100%" stopColor="#000000" stopOpacity={0} />
      </radialGradient>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#ci-luz-rosto)" />

      {/* equipamentos desfocados atras dela */}
      <rect x={60} y={420} width={220} height={420} rx={16} fill="#10212b" opacity={0.7} />
      <circle cx={140} cy={520} r={10} fill={energia > 0.1 ? '#4de6ff' : '#b82525'} opacity={0.8} />
      <circle cx={180} cy={520} r={10} fill={energia > 0.1 ? '#ffd27d' : '#261010'} opacity={0.7} />

      <g transform={`translate(0 ${resp})`}>
        {/* cabelo preso atras */}
        <ellipse cx={540} cy={720} rx={295} ry={370} fill="#17141a" />
        {/* jaleco branco iluminado de frente */}
        <path d="M 110 1920 Q 175 1370 365 1290 L 715 1290 Q 905 1370 970 1920 Z" fill={energia > 0.1 ? '#bdd1db' : '#4a4e57'} />
        <path d="M 380 1290 L 540 1560 L 700 1290 Z" fill={energia > 0.1 ? '#20323e' : '#151820'} />
        <path d="M 355 1290 L 495 1600 L 430 1620 L 305 1330 Z" fill={energia > 0.1 ? '#d7e8f0' : '#5e626c'} />
        <path d="M 725 1290 L 585 1600 L 650 1620 L 775 1330 Z" fill={energia > 0.1 ? '#d7e8f0' : '#5e626c'} />

        {/* pescoco */}
        <rect x={465} y={1150} width={150} height={190} rx={45} fill={energia > 0.1 ? '#bd9884' : '#6c5852'} />

        {/* rosto */}
        <path
          d="M 300 760 Q 290 480 540 465 Q 790 480 780 760 Q 770 1070 635 1175 Q 540 1235 445 1175 Q 310 1070 300 760 Z"
          fill={energia > 0.1 ? '#d6b09a' : '#7c6660'}
        />
        {/* sombra lateral dramatica */}
        <path d="M 650 510 Q 780 650 770 860 Q 740 1090 610 1185 Q 720 1030 710 770 Q 705 600 650 510 Z" fill="#0d1822" opacity={0.38} />
        {/* franja / contorno do cabelo */}
        <path d="M 275 760 Q 270 430 540 418 Q 810 430 805 760 Q 765 570 615 535 Q 485 520 355 595 Q 300 645 275 760 Z" fill="#1e1a24" />

        {/* olhos expressivos refletindo a capsula */}
        {[
          [400, 820],
          [680, 820],
        ].map(([ex, ey], i) => (
          <g key={i} transform={`translate(${ex} ${ey}) scale(1 ${olhoAbertura})`}>
            <ellipse cx={0} cy={0} rx={58} ry={34} fill="#eef4f7" />
            <circle cx={0} cy={0} r={28} fill="#364a56" />
            <circle cx={0} cy={0} r={pupila} fill="#0b1014" />
            {/* reflexo brilhante da capsula/alma nos olhos */}
            <circle cx={-12} cy={-10} r={9} fill={energia > 0.1 ? '#a8f6ff' : '#ff8a8a'} opacity={0.9} />
            <circle cx={14} cy={8} r={4} fill="#ffffff" opacity={0.7} />
            {/* palpebra superior */}
            <path d="M -60 -4 Q 0 -46 60 -4" stroke="#241c1d" strokeWidth={8} fill="none" strokeLinecap="round" />
          </g>
        ))}

        {/* lagrima discreta quando sente pena */}
        {expressao === 'pena' && (
          <path d="M 358 848 Q 350 886 356 916" stroke="#b8f4ff" strokeWidth={7} strokeLinecap="round" opacity={0.72} />
        )}

        {/* sobrancelhas */}
        <path d={sobEsq} stroke="#231c22" strokeWidth={13} fill="none" strokeLinecap="round" />
        <path d={sobDir} stroke="#231c22" strokeWidth={13} fill="none" strokeLinecap="round" />

        {/* nariz sutil */}
        <path d="M 540 855 L 526 968 Q 540 982 558 968" stroke="#997260" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.75} />

        {/* boca */}
        {boca}
      </g>

      {/* reflexo leve do vidro da sala de controle na frente dela */}
      <polygon points="0,0 320,0 120,1920 0,1920" fill={luzCor} opacity={0.07} />
      <line x1={0} y1={1640} x2={1080} y2={1640} stroke="#2c4452" strokeWidth={14} opacity={0.6} />
    </g>
  );
};

// Plano dos dois cientistas diante do vidro: Marcos tranquilo sem ver nada, Clara paralisada
const PlanoColegas: React.FC<{ energia: number; frame: number }> = ({ energia, frame }) => {
  const luzCor = energia > 0.1 ? '#5ce4ff' : '#a82626';
  const resp = Math.sin(frame * 0.06) * 3;
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#07121a" />
      <radialGradient id="col-luz" cx="50%" cy="30%" r="65%">
        <stop offset="0%" stopColor={luzCor} stopOpacity={0.3} />
        <stop offset="100%" stopColor="#000" stopOpacity={0} />
      </radialGradient>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#col-luz)" />
      {/* moldura do vidro grande da sala de observacao com a capsula desfocada atras */}
      <rect x={45} y={130} width={990} height={960} rx={12} fill="#0b1d29" stroke="#2c4350" strokeWidth={14} />
      <g opacity={0.55} filter="url(#ca-blur-sm)">
        <rect x={420} y={280} width={240} height={580} rx={22} fill="rgba(80,220,255,0.16)" stroke="#55c8e0" strokeWidth={6} />
        {[380, 560, 740].map((y) => (
          <rect key={y} x={395} y={y} width={290} height={16} rx={6} fill="#5ce4ff" opacity={energia > 0.1 ? 0.8 : 0.15} />
        ))}
      </g>

      {/* MARCOS (direita): olhando a prancheta, cetico, nao ve nada */}
      <g transform={`translate(765 ${970 + resp}) scale(1.32)`}>
        <path d="M -165 680 Q -145 210 -60 150 L 70 150 Q 155 210 175 680 Z" fill="#a8bbc4" />
        <path d="M -55 150 L 0 330 L 65 150 Z" fill="#1e2d36" />
        <circle cx={0} cy={50} r={86} fill="#c49d86" />
        <path d="M -86 35 Q -84 -54 0 -58 Q 84 -54 86 35 Q 50 -20 0 -22 Q -50 -20 -86 35 Z" fill="#2c2a2e" />
        {/* olhando para baixo para a prancheta */}
        <path d="M -38 56 Q -24 62 -10 56 M 10 56 Q 24 62 38 56" stroke="#221c1a" strokeWidth={6} fill="none" />
        <path d="M -18 96 Q 0 100 18 96" stroke="#6c4b3c" strokeWidth={5} fill="none" strokeLinecap="round" />
        <rect x={-110} y={290} width={175} height={220} rx={10} fill="#36444c" transform="rotate(-14 -20 400)" />
        <rect x={-95} y={310} width={145} height={180} rx={4} fill="#d8dfe2" transform="rotate(-14 -20 400)" />
      </g>

      {/* CLARA (esquerda): imovel, olhar fixo para frente, vendo o impossivel */}
      <g transform={`translate(315 ${990 - resp}) scale(1.32)`}>
        <ellipse cx={0} cy={50} rx={104} ry={120} fill="#18151d" />
        <path d="M -155 680 Q -135 210 -55 155 L 55 155 Q 135 210 155 680 Z" fill="#c7dce6" />
        <path d="M -48 155 L 0 320 L 48 155 Z" fill="#1b2b36" />
        <ellipse cx={0} cy={55} rx={78} ry={96} fill="#d6b09a" />
        <path d="M -80 35 Q -76 -52 0 -54 Q 76 -52 80 35 Q 45 -18 0 -22 Q -45 -18 -80 35 Z" fill="#1e1a24" />
        {/* olhos bem abertos encarando a capsula */}
        <circle cx={-28} cy={46} r={12} fill="#eef6fa" />
        <circle cx={28} cy={46} r={12} fill="#eef6fa" />
        <circle cx={-28} cy={46} r={6.5} fill="#101820" />
        <circle cx={28} cy={46} r={6.5} fill="#101820" />
        <path d="M -16 98 Q 0 92 16 98" stroke="#754748" strokeWidth={5} fill="none" strokeLinecap="round" />
      </g>

      {/* console na base */}
      <rect x={0} y={1680} width={1080} height={240} fill="#152129" stroke="#2d414e" strokeWidth={8} />
      {[180, 260, 340, 740, 820, 900].map((x, i) => (
        <circle key={x} cx={x} cy={1750} r={14} fill={energia > 0.1 && (frame + i * 9) % 40 < 25 ? (i % 2 ? '#50e4ff' : '#ffd27d') : '#2a3338'} />
      ))}
    </g>
  );
};

// params:
//   estado         "preparando" | "ativo" | "morte" | "cacada" | "apagao" | "escuro"
//   visao          "normal" (so o corpo fisico) | "alma" (revela alma luminosa e monstro)
//   alma_em        s em que a alma emerge do corpo (-1 = ja visivel em morte/cacada)
//   medo           true = alma encolhida batendo as maos no vidro com medo
//   monstro_em     s em que a entidade do outro mundo aparece (-1 = nunca; 0 = ja presente)
//   monstro_perto  [de, ate] (0..1) aproximacao da entidade ao longo da cena
//   desliga_em     s em que a energia apaga e a alma sobe livre (-1 = nunca)
//   final_coisa    true = laboratorio no escuro, capsula vazia, mas a coisa continua la olhando
//   expressao      "foco" | "choque" | "pena" | "medo" (para o plano "cientista")
//   planos         [["geral",0],["capsula",2]]  geral | capsula | idoso | cientista | colegas | monstro | teto | fundo
export default function CenaCapsulaAlma({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const durSeg = duracao / fps;

  const estado = txt(params, 'estado', 'ativo');
  const visao = txt(params, 'visao', 'normal');
  const verAlma = visao === 'alma';
  const almaEm = num(params, 'alma_em', -1);
  const medo = bool(params, 'medo', false);
  const monstroEm = num(params, 'monstro_em', -1);
  const monstroPerto = lista(params, 'monstro_perto', [0.25, 0.75]);
  const desligaEm = num(params, 'desliga_em', -1);
  const finalCoisa = bool(params, 'final_coisa', false);
  const expressao = txt(params, 'expressao', 'foco');

  const plano = planoAtual(params, s);

  // Nivel de energia eletrica / campo magnetico (1 = ligado, 0 = apagado)
  const desligou = estado === 'escuro' || (desligaEm >= 0 && s >= desligaEm);
  const energia =
    estado === 'escuro'
      ? 0
      : estado === 'preparando'
        ? 0.45
        : desligaEm >= 0
          ? interpolate(s, [desligaEm, desligaEm + 0.55], [1, 0], CLAMP)
          : 1;

  const vivo = estado === 'preparando' || estado === 'ativo';
  const almaSubida = !verAlma || vivo || finalCoisa
    ? 0
    : almaEm >= 0
      ? interpolate(s, [almaEm, almaEm + 2.2], [0, 1], CLAMP)
      : 1;
  const fuga = desligaEm >= 0 && verAlma && !finalCoisa ? interpolate(s, [desligaEm + 0.15, desligaEm + 3.4], [0, 1], CLAMP) : 0;

  const temMonstro = verAlma && (finalCoisa || (monstroEm >= 0 && s >= monstroEm));
  const m0 = monstroPerto[0] ?? 0.25;
  const m1 = monstroPerto[1] ?? 0.75;
  const monstroP = finalCoisa
    ? interpolate(s, [0, durSeg], [m0, m1], CLAMP)
    : monstroEm >= 0
      ? interpolate(s, [monstroEm, Math.max(monstroEm + 0.5, durSeg)], [m0, m1], CLAMP)
      : 0;

  const pulsoMag = 0.85 + 0.15 * Math.sin(frame * 0.18);
  const [cx, cy, zoom] = PLANOS_LAB[plano] ?? PLANOS_LAB.geral;

  return (
    <AbsoluteFill style={{ background: '#03070b' }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <defs>
          <filter id="ca-brilho" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="12" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="ca-blur-sm" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <filter id="ca-blur-md" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
          <filter id="ca-blur-lg" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="28" />
          </filter>

          <linearGradient id="ca-parede" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={desligou ? '#06090f' : '#0f2533'} />
            <stop offset="100%" stopColor={desligou ? '#030508' : '#08141d'} />
          </linearGradient>
          <linearGradient id="ca-metal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1b262e" />
            <stop offset="45%" stopColor="#4c6270" />
            <stop offset="100%" stopColor="#141d24" />
          </linearGradient>
          <linearGradient id="ca-cobre" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5a381c" />
            <stop offset="50%" stopColor="#c98b4b" />
            <stop offset="100%" stopColor="#422610" />
          </linearGradient>
          <radialGradient id="ca-halo-mag" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#58eaff" stopOpacity={0.42 * energia * pulsoMag} />
            <stop offset="60%" stopColor="#1c7da0" stopOpacity={0.14 * energia} />
            <stop offset="100%" stopColor="#000" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="ca-emergencia" cx="50%" cy="18%" r="68%">
            <stop offset="0%" stopColor="#c42424" stopOpacity={desligou ? 0.28 : 0} />
            <stop offset="100%" stopColor="#000" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="ca-alma-aura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff4cf" stopOpacity={0.9} />
            <stop offset="50%" stopColor="#6beeff" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#6beeff" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="ca-alma-corpo" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#a6f4ff" />
            <stop offset="100%" stopColor="#5bc8e8" stopOpacity={0.25} />
          </linearGradient>
          <linearGradient id="ca-alma-rastro" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#fff2c2" stopOpacity={0.85} />
            <stop offset="100%" stopColor="#58eaff" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="ca-monstro-grad" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#090412" />
            <stop offset="70%" stopColor="#170c29" />
            <stop offset="100%" stopColor="#090412" stopOpacity={0} />
          </linearGradient>
        </defs>

        {plano === 'cientista' ? (
          <PlanoCientista expressao={expressao} energia={energia} frame={frame} />
        ) : plano === 'colegas' ? (
          <PlanoColegas energia={energia} frame={frame} />
        ) : (
          <g transform={`translate(540 960) scale(${zoom}) translate(${-cx} ${-cy})`}>
            {/* SALA DO LABORATORIO */}
            <rect x={-300} y={-200} width={1680} height={1580} fill="url(#ca-parede)" />
            {/* paineis metalicos nas paredes */}
            {Array.from({ length: 10 }, (_, i) => (
              <line key={i} x1={-200 + i * 165} y1={-100} x2={-200 + i * 165} y2={1380} stroke={desligou ? '#0d131a' : '#183445'} strokeWidth={3} />
            ))}
            {[280, 620, 960, 1280].map((y) => (
              <line key={y} x1={-300} y1={y} x2={1380} y2={y} stroke={desligou ? '#0d131a' : '#183445'} strokeWidth={3} />
            ))}

            {/* luzes frias do teto */}
            {[220, 540, 860].map((x) => (
              <rect key={x} x={x - 110} y={95} width={220} height={22} rx={8} fill={desligou ? '#1a1214' : '#b8e8f5'} opacity={desligou ? 0.6 : 0.75} />
            ))}
            {/* luz vermelha fraca de emergencia no apagao */}
            {desligou && (
              <>
                <circle cx={220} cy={220} r={14} fill="#ff3636" filter="url(#ca-brilho)" opacity={0.7 + 0.3 * Math.sin(frame * 0.14)} />
                <circle cx={860} cy={220} r={14} fill="#ff3636" filter="url(#ca-brilho)" opacity={0.7 + 0.3 * Math.sin(frame * 0.14)} />
                <rect x={-300} y={-200} width={1680} height={2320} fill="url(#ca-emergencia)" />
              </>
            )}

            {/* piso do laboratorio */}
            <rect x={-300} y={1340} width={1680} height={820} fill={desligou ? '#040609' : '#09131a'} />
            {Array.from({ length: 12 }, (_, i) => (
              <line key={i} x1={540} y1={1340} x2={-1200 + i * 320} y2={2160} stroke={desligou ? '#0e141a' : '#162b38'} strokeWidth={3} />
            ))}

            {/* cabos de alta tensao ligando a capsula ao gerador */}
            <path d="M 330 1440 Q 170 1480 -200 1560" stroke="#11181e" strokeWidth={30} fill="none" />
            <path d="M 750 1440 Q 910 1480 1280 1560" stroke="#11181e" strokeWidth={30} fill="none" />
            <path d="M 420 460 Q 340 240 160 -150" stroke="#141e26" strokeWidth={24} fill="none" />
            <path d="M 660 460 Q 740 240 920 -150" stroke="#141e26" strokeWidth={24} fill="none" />

            {/* O MONSTRO DO OUTRO MUNDO (atras da capsula, so visivel quando visao=alma) */}
            {temMonstro && (
              <MonstroOutroMundo
                progresso={monstroP}
                frame={frame}
                olharCamera={finalCoisa}
                opacidade={finalCoisa ? 0.94 : Math.min(0.95, 0.25 + monstroP * 0.85)}
              />
            )}

            {/* HALO DO CAMPO MAGNETICO */}
            {energia > 0.02 && <ellipse cx={540} cy={920} rx={420} ry={540} fill="url(#ca-halo-mag)" />}

            {/* CAPSULA MAGNETICA CENTRAL */}
            {/* base e topo metalicos */}
            <rect x={315} y={1345} width={450} height={135} rx={16} fill="url(#ca-metal)" stroke="#0d141a" strokeWidth={6} />
            <rect x={385} y={1388} width={310} height={54} rx={8} fill="#081016" />
            <text
              x={540}
              y={1425}
              textAnchor="middle"
              fontFamily="DejaVu Sans Mono"
              fontWeight="bold"
              fontSize={30}
              fill={energia > 0.1 ? '#58eaff' : '#a83232'}
            >
              {energia > 0.1 ? `CAMPO ${(12.4 * energia).toFixed(1)} T` : 'ENERGIA OFF'}
            </text>

            {/* cilindro de vidro da capsula */}
            <rect
              x={345}
              y={485}
              width={390}
              height={860}
              rx={28}
              fill={energia > 0.1 ? `rgba(70, 210, 255, ${(0.08 + 0.06 * pulsoMag) * energia})` : 'rgba(110, 140, 160, 0.05)'}
              stroke={desligou ? '#3c4d57' : '#85d9eb'}
              strokeWidth={7}
            />

            {/* corpo fisico do idoso dentro da capsula */}
            <IdosoFisico vivo={vivo} frame={frame} luz={desligou ? 0.35 : 1} />

            {/* alma luminosa do idoso (so na visao da Dra. Clara) */}
            {verAlma && !vivo && !finalCoisa && (almaSubida > 0 || fuga > 0) && (
              <AlmaIdoso progressoSubida={almaSubida} medo={medo} fuga={fuga} frame={frame} />
            )}

            {/* 3 ANEIS ELETROMAGNETICOS COM BOBINAS DE COBRE AO REDOR DA CAPSULA */}
            {[635, 925, 1215].map((y, idx) => (
              <g key={y}>
                {/* aro metalico + cobre */}
                <rect x={306} y={y - 18} width={468} height={36} rx={14} fill="url(#ca-metal)" stroke="#0e161d" strokeWidth={4} />
                <rect x={324} y={y - 12} width={52} height={24} rx={6} fill="url(#ca-cobre)" />
                <rect x={704} y={y - 12} width={52} height={24} rx={6} fill="url(#ca-cobre)" />
                {/* anel de luz ciano do campo magnetico */}
                {energia > 0.05 && (
                  <rect
                    x={384}
                    y={y - 5}
                    width={312}
                    height={10}
                    rx={5}
                    fill="#78f2ff"
                    opacity={(0.65 + 0.35 * Math.sin(frame * 0.22 + idx * 1.6)) * energia}
                    filter="url(#ca-brilho)"
                  />
                )}
              </g>
            ))}

            {/* particulas/linhas de campo magnetico circulando na capsula */}
            {energia > 0.1 &&
              Array.from({ length: 12 }, (_, i) => {
                const ang = frame * 0.06 + i * 0.55;
                const px = 540 + Math.cos(ang) * (155 + (i % 3) * 16);
                const py = 560 + ((frame * 2.5 + i * 68) % 720);
                return <circle key={i} cx={px} cy={py} r={3.5} fill="#b2f8ff" opacity={0.55 * energia} />;
              })}

            {/* faiscas onde as garras do monstro tocam o campo magnetico */}
            {temMonstro && !finalCoisa && energia > 0.1 && monstroP > 0.45 && (
              <g filter="url(#ca-brilho)">
                {[345, 735].map((x, k) => {
                  const ativo = random(`sp-${k}-${Math.floor(frame / 3)}`) > 0.45;
                  if (!ativo) return null;
                  const sy = 760 + random(`spy-${k}-${Math.floor(frame / 3)}`) * 220;
                  return <circle key={k} cx={x} cy={sy} r={14} fill="#d6fcff" opacity={0.85} />;
                })}
              </g>
            )}

            {/* tampa superior da capsula */}
            <rect x={320} y={405} width={440} height={88} rx={16} fill="url(#ca-metal)" stroke="#0d141a" strokeWidth={6} />
            <rect x={370} y={435} width={340} height={24} rx={8} fill="url(#ca-cobre)" />

            {/* reflexos no vidro */}
            <rect x={372} y={515} width={22} height={800} fill="#ffffff" opacity={0.12} />
            <rect x={406} y={515} width={8} height={800} fill="#ffffff" opacity={0.08} />

            {/* silhuetas dos dois cientistas no primeiro plano (so visivel no plano geral) */}
            <g opacity={0.85}>
              <path d="M 40 1940 Q 95 1620 190 1580 L 250 1580 Q 330 1630 370 1940 Z" fill="#060c12" />
              <circle cx={215} cy={1495} r={62} fill="#060c12" />
              <path d="M 730 1940 Q 785 1630 865 1585 L 925 1585 Q 1010 1630 1055 1940 Z" fill="#060c12" />
              <circle cx={895} cy={1500} r={62} fill="#060c12" />
            </g>

            {/* flash breve no instante em que a energia cai */}
            {desligaEm >= 0 && Math.abs(s - desligaEm) < 0.14 && (
              <rect x={-300} y={-200} width={1680} height={2320} fill="#b8f8ff" opacity={0.32} />
            )}
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
}
