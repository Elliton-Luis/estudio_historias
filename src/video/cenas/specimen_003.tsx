import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = {
  descricao:
    'Cenas dedicadas do SPECIMEN #003 (4:3): planta de camara fria + despacho de radio (blueprint), CFTV alto com quadrupede ignorando vivo (cctv_high), CFTV baixo com pinca caindo e mandibula deslocada (cctv_low) e foto forense (forensic).',
  segundos: 14,
  params: {
    modo: 'cctv_low',
    tarja: 'CAM 02 // COLD ROOM COUNTER — 2:42 AM',
    pinca_em: 5.5,
    olha_em: 6.4,
    ataque_em: 7.2,
    neve_em: 9.2,
    planos: [
      ['geral', 0],
      ['mesa', 4.8],
      ['criatura', 6.8],
    ],
  },
};

const ENQUADRAMENTOS: Record<string, { x: number; y: number; s: number }> = {
  geral: { x: 510, y: 382, s: 1 },
  gavetas: { x: 280, y: 340, s: 1.48 },
  mesa: { x: 710, y: 505, s: 1.58 },
  criatura: { x: 430, y: 375, s: 1.62 },
  grade: { x: 645, y: 548, s: 1.43 },
  corredor: { x: 505, y: 444, s: 1.38 },
  investida: { x: 615, y: 430, s: 1.38 },
  chao: { x: 640, y: 615, s: 1.72 },
};

function Canideo003({ t, passo = 0, boca = 0, cabeca = 0, alcance = 0, alerta = 0 }: {
  t: number; passo?: number; boca?: number; cabeca?: number; alcance?: number; alerta?: number;
}) {
  const pulso = Math.sin(t * 5.7);
  const dorso = pulso * 2.3;
  const tinta = '#242428';
  const pele = '#929294';
  return <g strokeLinejoin="round" strokeLinecap="round">
    <path d={`M59-34l26-2 28 ${13+pulso*4} 15 3 6-9-1 12-10 4-14-4-38-11Z`} fill="#69696c" stroke={tinta} strokeWidth="3"/>
    {[true,false].map(longe => <g key={String(longe)}>
      {[-1,1].map((lado,i) => {
        const fase = t * 8.8 + (longe ? Math.PI : 0) + i * Math.PI;
        const x = lado < 0 ? -55 : 49;
        const pe = x + Math.cos(fase) * 24 * passo - (lado < 0 ? alcance * 58 : 0);
        const y = 65 - Math.max(0, Math.sin(fase)) * 21 * passo - (lado < 0 ? alcance * 70 : 0);
        const traco = `M${x} ${-9+dorso}L${x+lado*13+Math.cos(fase)*11*passo} 22L${pe+6} ${y-8}L${pe} ${y}`;
        return <g key={lado} transform={longe ? 'translate(13 -5)' : undefined}>
          <path d={traco} fill="none" stroke={tinta} strokeWidth="15"/>
          <path d={traco} fill="none" stroke={longe ? '#56565a' : pele} strokeWidth="8"/>
          {!longe && <path d={`M${pe+6} ${y-1}l-10 1-6 3m13-2-5 4`} fill="none" stroke="#b6b6b5" strokeWidth="2.5"/>}
        </g>;
      })}
      {longe && <g transform={`translate(0 ${dorso})`}>
        <path d="M-78-28-66-51-51-50-46-60-37-55-29-62-19-55-10-57 9-51 29-42 54-43 71-36 77-19 71-8 55 0 33 1 17-10 1 10-19 17-43 14-63 5-78-12Z" fill={pele} stroke={tinta} strokeWidth="4"/>
        <path d="M-72-23-53-11-29-9-15 2 1 1-8 10-20 15-42 12-63 3Z" fill="#555559"/>
        {Array.from({length:6},(_,i)=><path key={i} d={`M${-43+i*13} ${-47+Math.max(0,i-2)*4}l-9 13-2 ${17-i*2}`} fill="none" stroke="#49494d" strokeWidth="3.5"/>)}
      </g>}
    </g>)}
    <path d={`M-42-35-68-43 ${-89-alcance*25} ${-42+cabeca} ${-95-alcance*25} ${-10+cabeca} -65 5-45-5`} fill="#777779" stroke={tinta} strokeWidth="3"/>
    <g transform={`translate(${-78-alcance*25} ${-27+cabeca}) rotate(${pulso*1.4-boca*12})`}>
      <path d="M2-17 3-48-14-31-20-18M-17-22-34-52-38-18" fill="#777781" stroke="#30303a" strokeWidth="3"/>
      <path d="M12-11 1-23-26-24-45-15-63-12-74-6-69 5-51 7-38 3-15 12 7 6Z" fill={pele} stroke={tinta} strokeWidth="3"/>
      <g transform={`rotate(${-boca*59} 0 3)`}>
        <path d="M0 3-69 7-57 17-32 20-7 14Z" fill="#61616a" stroke="#25252b" strokeWidth="3"/>
        {[-58,-47,-36,-25].map((x,i)=><path key={x} d={`M${x} 11l2 ${-5-i%2*3} 3 5Z`} fill="#c4c3be"/>)}
      </g>
      {[-58,-47,-36].map((x,i)=><path key={x} d={`M${x} 4l4 ${7+i%2*4} 3-7Z`} fill="#d2d1ca"/>)}
      <path d="M-74-6l10-4 3 9-8 4Z" fill="#28282d"/>
      <path d="M-43-15q8-6 19-2l-6 9-10-1Z" fill="#303037"/>
      {alerta>0 && <ellipse cx="-37" cy="-13" rx="3.2" ry="1.75" fill="#e0ddd0" opacity={alerta*.85}/>}
      <path d="M-21-6l8 8m-8-3 3 7m-22-6-13 2" fill="none" stroke="#53535c" strokeWidth="2"/>
    </g>
  </g>;
}

// params:
//   modo       "blueprint" | "cctv_high" | "cctv_low" | "forensic"
//   tarja      carimbo no topo ou rodape
//   entra_em   s em que #003 emerge da ventilacao (modo cctv_high)
//   gaveta_em  s em que Drawer 04 desliza aberta (modo cctv_high)
//   pinca_em   s em que a pinca cirurgica cai no azulejo (modo cctv_low)
//   olha_em    s em que o funcionario levanta a cabeca por reflexo (modo cctv_low)
//   ataque_em  s em que a mandibula desloca e #003 avanca (modo cctv_low)
//   neve_em    s em que corta para estatica pesada (-1 = nunca)
//   planos     cortes de camera
export default function CenaSpecimen003({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const modo = txt(params, 'modo', 'blueprint');
  const tarja = txt(params, 'tarja', 'AUDIO EXHIBIT #003-RAD // COUNTY MORGUE — 2:39 AM');
  const entraEm = num(params, 'entra_em', 1.2);
  const gavetaEm = num(params, 'gaveta_em', 5.8);
  const pincaEm = num(params, 'pinca_em', 5.5);
  const olhaEm = num(params, 'olha_em', 6.4);
  const ataqueEm = num(params, 'ataque_em', 7.2);
  const neveEm = num(params, 'neve_em', -1);

  if (neveEm >= 0 && t >= neveEm) {
    return (
      <AbsoluteFill style={{ background: '#050506' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          {Array.from({ length: 42 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`s3-nv-y-${frame}-${i}`) * 765}
              width={1020}
              height={4 + random(`s3-nv-h-${frame}-${i}`) * 26}
              fill="#e4e4e4"
              opacity={0.22 + random(`s3-nv-o-${frame}-${i}`) * 0.58}
            />
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  const plano = planoAtual(params, t, 'geral');
  const cam = ENQUADRAMENTOS[plano] ?? ENQUADRAMENTOS.geral;

  if (modo === 'blueprint') {
    const prog = interpolate(t, [0.5, 9.5], [0, 1], CLAMP);
    const guardAtivo = t < 6.5 || (t >= 11.2 && t < 14.5);
    const opAtivo = !guardAtivo && t < 17.5;
    const p1 = (t * 2.1) % 1;

    return (
      <AbsoluteFill style={{ background: '#020203', overflow: 'hidden' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
            <rect x="0" y="0" width="1020" height="765" fill="#030304" />

            {/* Planta baixa da camara fria */}
            <rect x="195" y="160" width="630" height="395" fill="none" stroke="#c9d1d9" strokeWidth="4" />
            {/* Gavetas refrigeradas 01-12 a esquerda */}
            {Array.from({ length: 6 }, (_, i) => (
              <rect
                key={i}
                x="205"
                y={185 + i * 56}
                width="115"
                height="46"
                fill={i === 1 ? '#3b1518' : '#11161d'}
                stroke={i === 1 ? '#ff453a' : '#6e7681'}
                strokeWidth="2.5"
              />
            ))}
            <text x="262" y="268" textAnchor="middle" fill="#ff453a" fontFamily="'DejaVu Sans Mono', monospace" fontSize="13" fontWeight="bold">
              DRAWER 04
            </text>

            {/* Mesa de autopsia no centro */}
            <rect x="465" y="295" width="145" height="90" fill="#161b22" stroke="#c9d1d9" strokeWidth="3" />
            {/* Ponto verde imovel atras da mesa (LIVING SUBJECT) */}
            <circle cx="645" cy="340" r="10" fill="#3fb950" />
            <text x="645" y="370" textAnchor="middle" fill="#3fb950" fontFamily="'DejaVu Sans Mono', monospace" fontSize="12">
              LIVING SUBJECT
            </text>

            {/* Grade de ventilacao inferior + linha vermelha indo reto para Drawer 04 */}
            <rect x="475" y="535" width="90" height="22" fill="#1f242c" stroke="#ff453a" strokeWidth="2" />
            <path
              d="M 520 535 L 520 455 L 365 455 L 365 264 L 320 264"
              fill="none"
              stroke="#ff3b30"
              strokeWidth="4"
              strokeDasharray="10 6"
            />
            <circle
              cx={prog < 0.4 ? 520 : prog < 0.75 ? interpolate(prog, [0.4, 0.75], [520, 365]) : interpolate(prog, [0.75, 1], [365, 320])}
              cy={prog < 0.4 ? interpolate(prog, [0, 0.4], [535, 455]) : prog < 0.75 ? 455 : interpolate(prog, [0.75, 1], [455, 264])}
              r="11"
              fill="#ff3b30"
            />

            {/* Indicadores discretos de radio embaixo */}
            <g transform="translate(195, 620)" fontFamily="'DejaVu Sans Mono', monospace" fontSize="15" fontWeight="bold">
              <circle cx="0" cy="-5" r={guardAtivo ? 7 + p1 * 6 : 6} fill={guardAtivo ? '#ffd23f' : '#30363d'} />
              <text x="18" y="0" fill="#ffd23f">UNIT 04 // MORGUE</text>
            </g>
            <g transform="translate(625, 620)" fontFamily="'DejaVu Sans Mono', monospace" fontSize="15" fontWeight="bold">
              <circle cx="0" cy="-5" r={opAtivo ? 7 + p1 * 6 : 6} fill={opAtivo ? '#9ecae1' : '#30363d'} />
              <text x="18" y="0" fill="#9ecae1">FCCDB DISPATCH</text>
            </g>
          </g>

          <g transform="translate(46, 52)" fontFamily="'DejaVu Sans Mono', monospace" fontSize="17" fontWeight="bold">
            <text x="0" y="0" fill="#ffffff">MORPHOLOGY: PALE HAIRLESS QUADRUPED (~1.8M). UNHINGING JAW.</text>
            <text x="0" y="28" fill="#ff453a">VECTOR: INFILTRATES MORGUES TO CONSUME COLD HUMAN REMAINS.</text>
            <text x="0" y="56" fill="#c9d1d9">LIMITATION: IGNORES LIVING TISSUE UNLESS EYE CONTACT OCCURS.</text>
          </g>

          <rect x="36" y="695" width="948" height="36" fill="rgba(0,0,0,0.85)" />
          <text x="48" y="720" fill="#ff453a" fontFamily="'DejaVu Sans Mono', monospace" fontSize="19" fontWeight="bold">
            {tarja}
          </text>
        </svg>
      </AbsoluteFill>
    );
  }

  if (modo === 'cctv_high') {
    const pisca = random(`s3-fl-${Math.floor(frame / 4)}`) < 0.12 ? 0.58 : 0.96;
    const prog = t >= entraEm ? interpolate(t, [entraEm, entraEm + 4.2], [0, 1], CLAMP) : 0;
    const emerge = interpolate(t, [entraEm, entraEm + .82], [0, 1], CLAMP);
    const alcance = interpolate(t, [gavetaEm - .55, gavetaEm + .08, gavetaEm + 1.2], [0, 1, .57], CLAMP);
    const passo = interpolate(prog, [0, .15, .84, 1], [0, 1, 1, 0], CLAMP);
    const cx = interpolate(prog, [0, 1], [670, 480]) + alcance * 80;
    const cy = interpolate(prog, [0, 1], [615, 370]) - emerge * 28;
    const gavetaAberta = t >= gavetaEm ? interpolate(t, [gavetaEm, gavetaEm + 1.1], [0, 1], CLAMP) : 0;

    return (
      <AbsoluteFill style={{ background: '#070708', overflow: 'hidden', filter: 'grayscale(100%) contrast(1.06)' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765" opacity={pisca}>
          <defs>
            <filter id="s3-blur" x="-30%" y="-30%" width="160%" height="160%">
               <feGaussianBlur stdDeviation="1.45" />
            </filter>
          </defs>
          <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
            <rect x="0" y="0" width="1020" height="765" fill="#2c2c31" />
            <polygon points="0,410 1020,314 1020,765 0,765" fill="#44444b" />
            <path d="M25 474H990M25 552H990M25 630H990M25 708H990" stroke="#65656b" opacity=".28" fill="none" />
            <g transform="translate(587 642)">
              <path d="M-15 28H144L166-15H11Z" fill="#101013" stroke="#53535d" strokeWidth="5" />
              <g transform={`translate(${emerge * 68} ${emerge * 17}) rotate(${emerge * 15} 90 9)`} opacity={1-emerge*.35}>
                <path d="M-15 28H144L166-15H11Z" fill="#3b3b43" stroke="#72727b" strokeWidth="3" />
                {[0,1,2,3,4,5,6].map(i=><path key={i} d={`M${3+i*20} 21l19-28`} stroke="#19191d" strokeWidth="4"/>)}
              </g>
            </g>

            {/* Parede de gavetas refrigeradas a esquerda */}
            <rect x="85" y="135" width="240" height="395" fill="#3c3c42" stroke="#18181b" strokeWidth="6" />
            {[0, 1, 2, 3].map((row) => (
              <g key={row}>
                <rect x="105" y={160 + row * 86} width="200" height="72" fill="#4f4f57" stroke="#222226" strokeWidth="3" />
                <circle cx="285" cy={196 + row * 86} r="6" fill="#18181b" />
              </g>
            ))}
            {/* Drawer 04 deslizando aberta */}
            {gavetaAberta > 0 && (
              <g><rect x={305} y={246} width={110 * gavetaAberta} height="68" fill="#696972" stroke="#222" strokeWidth="3" /><path d={`M${305+gavetaAberta*110} 252v56m-3-32h-12`} stroke="#b3b3b7" strokeWidth="3" /></g>
            )}

            {/* Mesa de inox e silhueta branca tremendo EMBAIXO da mesa */}
            <g transform="translate(690, 465)">
              {/* Silhueta branca encolhida e tremendo embaixo da mesa */}
              <g transform={`translate(${95 + Math.sin(frame * 1.9) * 3.2}, ${112 + Math.cos(frame * 2.3) * 1.8})`}>
                <circle cx="0" cy="-26" r="18" fill="#f0f0f4" opacity="0.92" />
                <path d="M -26 52 Q -24 -6 0 -10 Q 24 -6 26 52 Z" fill="#e6e6ec" opacity="0.92" />
              </g>
              <rect x="-25" y="0" width="245" height="22" fill="#82828c" stroke="#222" strokeWidth="3" />
              <rect x="-8" y="22" width="14" height="145" fill="#4f4f58" />
              <rect x="190" y="22" width="14" height="145" fill="#4f4f58" />
            </g>

            {/* #003 como lobo extremamente magrelo/esqueletico passando reto sem hesitar */}
            {t >= entraEm && (
              <g opacity={emerge*.92}>
                <ellipse cx={cx} cy={cy+55} rx="110" ry="22" fill="#17171c" opacity=".52" />
                <g transform={`translate(${cx}, ${cy}) rotate(${22*alcance-13*(1-emerge)}) scale(${.87+emerge*.13} ${.22+emerge*.78})`} filter="url(#s3-blur)">
                  <Canideo003 t={t} passo={passo} alcance={alcance} cabeca={-alcance*6} boca={.055+alcance*.13} />
                </g>
              </g>
            )}
          </g>

          <g transform="translate(36, 52)">
            <rect x="-12" y="-32" width="840" height="44" fill="rgba(0,0,0,0.82)" />
            <text x="0" y="0" fill="#ffffff" fontFamily="'DejaVu Sans Mono', monospace" fontSize="20" fontWeight="bold">
              {tarja}
            </text>
          </g>
        </svg>
      </AbsoluteFill>
    );
  }

  if (modo === 'cctv_low') {
    const pincaCaiu = t >= pincaEm;
    const queda = interpolate(t, [pincaEm - .42, pincaEm], [0, 1], CLAMP);
    const quique = interpolate(t, [pincaEm, pincaEm + .21, pincaEm + .36], [1, .65, 0], CLAMP);
    const pincaY = 430 + 235 * queda * queda - 28 * Math.sin(quique * Math.PI);
    const virou = interpolate(t, [olhaEm, olhaEm + .32], [0, 1], CLAMP);
    const recuo = interpolate(t, [olhaEm + .32, Math.max(olhaEm + .33, ataqueEm), Math.max(olhaEm + .54, ataqueEm + .22)], [0, 1, 0], CLAMP);
    const mandibulaAbre = interpolate(t, [ataqueEm, ataqueEm + .22, ataqueEm + .69, ataqueEm + 1.08], [0, 1, .88, .25], CLAMP);
    const avanca = interpolate(t, [ataqueEm, ataqueEm + .31, ataqueEm + .72], [0, .17, 1], CLAMP);
    const comendoProg = interpolate(t, [0, Math.max(.1, pincaEm - .55)], [0, 1], CLAMP);
    const mastiga = 1 - interpolate(t, [pincaEm - .20, pincaEm + .09], [0, 1], CLAMP);
    const dogX = 365 + 222 * avanca - recuo * 35;
    const dogY = 391 + 62 * avanca - Math.sin(avanca * Math.PI) * 35;
    const escala = 1.16;

    return (
      <AbsoluteFill style={{ background: '#070708', overflow: 'hidden', filter: 'grayscale(100%) contrast(1.06)' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          <defs>
            <filter id="s3-blur2" x="-30%" y="-30%" width="160%" height="160%">
               <feGaussianBlur stdDeviation="1.35" />
            </filter>
          </defs>
          <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
            <rect x="0" y="0" width="1020" height="765" fill="#2a2a30" />
            <polygon points="0,418 1020,424 1020,765 0,765" fill="#44444a" />
            <path d="M0 486H1020M0 567H1020M0 648H1020M0 729H1020" stroke="#646469" opacity=".26" fill="none" />

            {/* Bandeja aberta da Gaveta 04 ao fundo com cadaver sendo devorado */}
            <g transform="translate(115, 365)">
              <rect x="0" y="0" width="235" height="20" fill="#6f6f78" stroke="#222" strokeWidth="3" />
              {comendoProg < 0.92 && (
                <path
                  d={`M ${25 + comendoProg * 95} -16 L 195 -16 L 195 0 L ${25 + comendoProg * 95} 0 Z`}
                  fill="#b8b8c2"
                  opacity={1 - comendoProg * 0.85}
                />
              )}
            </g>

            <path d={`M${dogX-101} ${dogY+64*escala+35*Math.sin(avanca*Math.PI)}h202l-27 12h-158Z`} opacity=".44" fill="#1c1c20" />
            <g transform={`translate(${dogX} ${dogY}) rotate(${recuo*12-9*Math.sin(avanca*Math.PI)}) scale(${(virou < .5 ? 1 : -1)*escala*(.43+.57*Math.abs(1-2*virou))} ${escala})`} filter="url(#s3-blur2)">
              <Canideo003 t={t} passo={avanca > 0 && avanca < 1 ? .94 : mastiga*.10} boca={.06 + mandibulaAbre*.94 + (.5+.5*Math.sin(t*10))*mastiga*.20} cabeca={Math.sin(t*9)*6*mastiga - virou*13 + recuo*10} alcance={avanca*.44} alerta={virou} />
            </g>

            {/* Mesa de inox e silhueta branca do guarda embaixo da mesa tremendo */}
            <g transform="translate(765, 565)">
              <g transform={`translate(${Math.sin(t * 15) * 2 + avanca*37}, ${6-22*virou+51*avanca}) rotate(${-virou*15+avanca*42} -8 -18)`}>
                <circle cx="-8" cy="-18" r="24" fill="#f0f0f4" opacity="0.92" />
                <path d="M -42 125 Q -42 12 -8 6 Q 26 12 26 125 Z" fill="#e6e6ec" opacity="0.92" />
              </g>
              <rect x="-155" y="-125" width="305" height="24" fill="#82828c" stroke="#222" strokeWidth="3" />
              <rect x="-135" y="-101" width="16" height="260" fill="#4f4f58" />
              <rect x="120" y="-101" width="16" height="260" fill="#4f4f58" />
            </g>

            {/* Pinca cirurgica caindo */}
            <g transform={`translate(${650 + queda*13 + (pincaCaiu ? 8*(1-quique) : 0)},${pincaY}) rotate(${queda*174 + (pincaCaiu ? 61*(1-quique) : 0)})`} fill="none" stroke="#d2d2dc" strokeWidth="3">
              <path d="M-13 -3 12 2 24 9M-13 4 12 2 25 -1"/><ellipse cx="-17" cy="-5" rx="5" ry="3"/><ellipse cx="-17" cy="6" rx="5" ry="3"/>
            </g>
          </g>

          <g transform="translate(36, 52)">
            <rect x="-12" y="-32" width="840" height="44" fill="rgba(0,0,0,0.82)" />
            <text x="0" y="0" fill="#ffffff" fontFamily="'DejaVu Sans Mono', monospace" fontSize="20" fontWeight="bold">
              {tarja}
            </text>
          </g>
        </svg>
      </AbsoluteFill>
    );
  }

  // modo === 'forensic' (Foto 35mm 6:05 AM)
  const flashDecay = interpolate(t, [0, 0.35], [0.85, 0], CLAMP);
  return (
    <AbsoluteFill style={{ background: '#0a0a0b', overflow: 'hidden', filter: 'grayscale(100%) contrast(1.4)' }}>
      <svg width="100%" height="100%" viewBox="0 0 1020 765">
        <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
          <rect x="0" y="0" width="1020" height="765" fill="#242426" />
          <polygon points="0,555 1020,555 1020,765 0,765" fill="#3a3a3d" />

          {/* Gaveta 04 aberta e completamente vazia (lencol branco dobrado, zero sangue) */}
          <rect x="130" y="135" width="280" height="420" fill="#3d3d42" stroke="#18181a" strokeWidth="8" />
          <rect x="155" y="235" width="230" height="85" fill="#18181b" />
          <polygon points="385,235 535,285 535,365 385,320" fill="#6f6f76" stroke="#222" strokeWidth="3" />
          {/* Lencol branco dobrado */}
          <polygon points="415,275 495,295 495,335 415,315" fill="#d8d8de" />

          {/* Pinca e cracha no chao ao lado da mesa */}
          <rect x="595" y="610" width="46" height="32" rx="3" fill="#dcdce2" stroke="#1c1c1e" strokeWidth="2" />
          <line x1="665" y1="628" x2="710" y2="638" stroke="#e4e4ea" strokeWidth="5" strokeLinecap="round" />
        </g>

        {flashDecay > 0 && <rect x="0" y="0" width="1020" height="765" fill="#ffffff" opacity={flashDecay} />}

        <g transform="translate(36, 52)">
          <rect x="-12" y="-32" width="840" height="44" fill="rgba(0,0,0,0.82)" />
          <text x="0" y="0" fill="#ffffff" fontFamily="'DejaVu Sans Mono', monospace" fontSize="20" fontWeight="bold">
            {tarja}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
}
