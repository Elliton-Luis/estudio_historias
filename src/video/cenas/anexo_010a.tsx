import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CenarioSuspense } from '../componentes/cenarios_suspense.tsx';
import { SpriteSuspense } from '../componentes/sprites_suspense.tsx';
import { planoAtual } from '../lib/planos.ts';
import { num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = { descricao: 'Corredor de casa antiga com lanterna portátil, cadeira com sombra e miragem humana sem sombra.', segundos: 15, params: { modo: 'contato' } };
const rampa = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const s = (p: number) => p * p * (3 - 2 * p);
const mono = 'DejaVu Sans Mono, monospace';
const planos: Record<string, string> = { geral: '0 0 960 720', porta: '95 45 770 577.5', cadeira: '310 190 550 412.5', rosto: '350 127 300 225', mao: '375 158 370 277.5', batente: '269 109 432 324' };

// params:
//   modo  contato | promessa | bicho
//   tarja texto no topo esquerdo
//   falha_pitch_em  segundo local da falha sonora de 1 s
//   salto  "modo segundo plano" para antecipação de 4 quadros
//   bicho_em  s em que a mãe começa a se deformar em criatura borrada (-1 = nunca)
//   neve_em  s em que corta para estática pesada (-1 = usa apagao padrao em promessa)
//   planos  geral | porta | cadeira | rosto | mao | batente
export default function Anexo010A({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tarja = txt(params, 'tarja', 'ANEXO #010-A // FILMADORA PORTÁTIL RECUPERADA — RESIDÊNCIA RUA 04');
  const falha = frame - Math.round(num(params, 'falha_pitch_em', -1) * fps);
  const [destino, segundo, planoFuturo] = txt(params, 'salto', '').split(/\s+/);
  const salto = falha >= 0 && falha < 4 && Number.isFinite(Number(segundo));
  const modo = salto ? destino : txt(params, 'modo', 'contato');
  const f = salto ? Math.round(Number(segundo) * fps) + falha : frame;
  const t = f / fps;
  const plano = salto ? planoFuturo : planoAtual(params, t, 'geral');
  const promessa = modo === 'promessa' || modo === 'bicho';
  const bichoEm = num(params, 'bicho_em', modo === 'bicho' ? 0 : -1);
  const bichoProg = bichoEm >= 0 && t >= bichoEm ? s(rampa(t, bichoEm, bichoEm + 1.8)) : 0;
  const inicio = Math.round(4 * fps);
  const forma = promessa || f >= inicio + 4;
  const vulto = !promessa && f >= inicio && f < inicio + 4;
  const transformacao = !promessa && f >= inicio + 4 && f < inicio + 7;
  const virada = txt(params, 'salto', '') ? (promessa ? s(rampa(t, 7.78, 8.12)) * (1 - s(rampa(t, 9.73, 10.14))) : 1 - s(rampa(t, 8.13, 9))) : 0;
  const frente = virada > .48;
  const portaEscura = txt(params, 'salto', '') && promessa ? s(rampa(t, 19, 19.55)) : 0;
  const atravessa = promessa ? s(rampa(t, 17, 19)) : 0;
  const passada = promessa && t >= 17 && t < 19 ? Math.sin((t - 17) * Math.PI * 2 / .62) * 6 : 0;
  const recua = promessa ? (.55 * s(rampa(t, 4.54, 5.11)) + .45 * s(rampa(t, 5.15, 5.76))) * (1 - .12 * atravessa) : 0;
  const miraX = frente ? 480 : 482 + Math.sin(t * 1.39) * 26 - Math.sin(t * .63) * 13;
  const miraY = frente ? 342 : 323 + Math.sin(t * 1.23) * 28;
  const pulso = promessa ? Math.max(0, 1 - Math.abs(t - 8) * 1.9) : Math.max(0, 1 - Math.abs(t - 4.25) * 1.1);
  const tremor = 2.2 + pulso * 8 + Math.sin(virada * Math.PI) * 20 + bichoProg * 9;
  const dx = (random(`an010x${f}`) - .5) * tremor;
  const dy = (random(`an010y${f}`) - .5) * tremor;
  const neveEm = num(params, 'neve_em', -1);
  const apagao = neveEm >= 0 ? t >= neveEm : promessa && t >= 19.88;
  return <AbsoluteFill style={{ background: '#040506', overflow: 'hidden' }}>
    <svg width="100%" height="100%" viewBox="0 0 960 720" style={{ transform: salto ? `scale(1.05) translateX(${falha % 2 ? -11 : 12}px)` : undefined }}>
      <defs>
        <radialGradient id="an10-lanterna" gradientUnits="userSpaceOnUse" cx={miraX} cy={miraY} r={frente ? 345 : 366} gradientTransform={`translate(0 ${miraY * -.13}) scale(1 1.13)`}><stop offset="0" stopColor="#fff"/><stop offset=".54" stopColor="#e8e8e8"/><stop offset=".86" stopColor="#262626"/><stop offset="1" stopColor="#030303"/></radialGradient>
        <radialGradient id="an10-cor" gradientUnits="userSpaceOnUse" cx={miraX} cy={miraY} r="290"><stop offset="0" stopColor="#f5d28d" stopOpacity=".37"/><stop offset="1" stopColor="#b7853e" stopOpacity="0"/></radialGradient>
        <mask id="an10-feixe"><rect width="960" height="720" fill="url(#an10-lanterna)"/></mask>
        <filter id="an10-nevoa" x="-35%" y="-35%" width="170%" height="170%"><feGaussianBlur stdDeviation="3.6"/></filter>
        <linearGradient id="an10-casaco" x2="1" y2=".4"><stop stopColor="#806b64"/><stop offset=".52" stopColor="#765253"/><stop offset="1" stopColor="#392f36"/></linearGradient>
        <linearGradient id="an10-pele" x2="1" y2=".33"><stop stopColor="#d8b897"/><stop offset=".65" stopColor="#b48a73"/><stop offset="1" stopColor="#815b52"/></linearGradient>
      </defs>
      {!apagao && <svg width="960" height="720" viewBox={frente ? planos.porta : planos[plano] ?? planos.geral}>
        <g transform={`translate(${dx + Math.sin(virada * Math.PI) * 91} ${dy - Math.sin(virada * Math.PI) * 18 + passada}) rotate(${Math.sin(t * 2) * .54 - Math.sin(virada * Math.PI) * 9} 480 360) translate(480 403) scale(${1 + atravessa * .82}) translate(-480 -403)`}>
          <rect width="960" height="720" fill="#090a0c"/>
          <g mask="url(#an10-feixe)">
            <g style={{ filter: 'brightness(1.25) sepia(.24)' }}><CenarioSuspense local="corredor"/></g>
            <rect width="960" height="720" fill="url(#an10-cor)"/>
            <path d="M100 185l53 23v97l-53-6Zm604 45 92-37v77l-92 34Z" fill="#121117"/>
            <path d="M92 170l53 23v106l-53-11Zm604 45 92-37v77l-92 34Z" fill="#5d4f47" stroke="#a98c67" strokeWidth="6"/>
            <path d="M700 267l26-35 20 8 37-36" fill="none" stroke="#1d2325" strokeWidth="5"/>
            {frente ? <g transform={`translate(${pulso * Math.sin(t * 84) * 7} 0)`}>
              <rect x="405" y="218" width="150" height="197" fill="#6d5141" stroke="#352921" strokeWidth="8"/>
              <path d="M422 234h114v65H422Zm0 84h114v78H422Z" fill="#4a3832" stroke="#9b7255" strokeWidth="3"/>
              <path d="M538 323h-15" stroke="#e0b274" strokeWidth="4"/><path d="M549 224v187" stroke="#141014" strokeWidth={3 + pulso * 4}/>
            </g> : <>
              <path d="M405 216h150v199H405Z" fill="#050608" stroke="#8d7966" strokeWidth="6"/>
              <path d="M413 405h137l12 13H401Z" fill="#64513f"/>
              <g fill="#110f14" opacity=".97"><path d="M605 445 733 489 769 565 706 536 654 477 616 470Z"/><path d="M615 407 710 412 749 443 680 438 630 438Z"/><path d="M652 442 771 470 754 484 650 464ZM633 472l133 78-6 12-147-77Z"/></g>
              <g stroke="#352820" strokeWidth="8" strokeLinejoin="round"><path d="M594 407l52 1 22 33-61 3Z" fill="#9e805e"/><path d="M604 430l-9 50m63-47 8 36m-57-28-1 58m54-59 3 56" fill="none"/><path d="M597 414l-11-54 53-5 12 54" fill="none"/><path d="M591 380l54-4m-51 15 53-5" stroke="#81684e" strokeWidth="5"/></g>
              {vulto && <g filter="url(#an10-nevoa)" opacity=".94"><path d="M421 239h116v171H420Z" fill="#5e554c" opacity=".66"/><SpriteSuspense tipo="vulto" x={480} y={422} altura={184} t={t}/><path d="M469 244q-29 55-27 126l-15 30m77-131q15 66 7 112l22 19" fill="none" stroke="#79736a" strokeWidth="5" opacity=".69"/></g>}
              {forma && portaEscura < .85 && <Miragem t={t} y={422 - recua * 17} escala={(1 - recua * .16) * (1 - atravessa * .07)} oferece={promessa ? s(rampa(t, 2.5, 4.2)) : .08} fala={promessa && t >= 0.6 && t <= 6.2} passo={promessa && t >= 4.54 && t < 5.76 ? Math.sin((t - 4.54) * Math.PI * 2 / 1.22) : 0} distorce={promessa ? s(rampa(t, 18.52, 19)) : 0} bicho={bichoProg}/>}
              {portaEscura > 0 && <path d={`M405 218h${150 * portaEscura}v197H405Z`} fill="#4e3b33" stroke="#2b2220" strokeWidth="4"/>}
            </>}
          </g>
          {virada > 0 && virada < 1 && <rect width="960" height="720" fill="#070708" opacity={Math.sin(virada * Math.PI) * .7}/>}
        </g>
      </svg>}
      {(apagao || transformacao || salto || bichoProg > 0.7) && Array.from({ length: apagao ? 44 : 5 }, (_, i) => <rect key={i} y={random(`an010ny${frame}-${i}`) * 720} width="960" height={2 + random(`an010nh${frame}-${i}`) * (apagao ? 19 : 8)} fill="#c2c5c5" opacity={.12 + random(`an010no${frame}-${i}`) * (apagao ? .58 : .34)}/>)}
      {!apagao && <g fontFamily={mono} fill="#dadbd1"><rect x="20" y="18" width="917" height="30" fill="#111117" opacity=".9"/><text x="29" y="39" fontSize="16">{tarja}</text><text x="926" y="683" textAnchor="end" fontSize="21">03:42 AM</text></g>}
    </svg>
  </AbsoluteFill>;
}

// O sprite é composto sem sombra, inclusive no corpo deformado.
function Miragem({ t, y, escala, oferece, fala, passo, distorce, bicho }: { t: number; y: number; escala: number; oferece: number; fala: boolean; passo: number; distorce: number; bicho: number }) {
  const abre = fala ? .8 + Math.abs(Math.sin(t * 16.4) * Math.cos(t * 8.7)) * 3.5 : 0;
  const inclina = Math.sin(t * 1.14) * 1.35 + bicho * Math.sin(t * 18) * 3.5;
  return <g transform={`translate(479 ${y}) scale(${escala * (1 + bicho * 0.18)})`} filter={bicho > 0.15 ? 'url(#an10-nevoa)' : undefined}>
    {bicho > 0.2 && <g opacity={bicho * 0.92}>
      {/* Silhueta escura borrada crescendo atras e deformando os membros */}
      <ellipse cx="0" cy={-110 - bicho * 35} rx={36 + bicho * 28} ry={95 + bicho * 45} fill="#08090c" />
      <path d={`M-32-125 Q${-78 - bicho * 35} -95 ${-85 - bicho * 42} ${-35 + Math.sin(t * 9) * 10} M32-125 Q${78 + bicho * 35} -95 ${85 + bicho * 42} ${-35 - Math.sin(t * 9) * 10}`} stroke="#0b0c10" strokeWidth={12 + bicho * 8} fill="none" strokeLinecap="round" />
    </g>}
    {[-1, 1].map(lado => <g key={lado} transform={`translate(${lado * 13} 0) rotate(${passo * lado * 6} 0 -70) translate(0 ${-Math.max(0, passo * lado) * 4})`}><path d="M-13-75h26L11-6H-9Z" fill={bicho > 0.5 ? '#121216' : '#36323a'}/><path d="M-9-11q-9 3-9 10h29v-10Z" fill={bicho > 0.5 ? '#141216' : '#423632'}/></g>)}
    <path d="M-34-132Q-20-149 0-145q24-1 35 15l10 57q-36 13-84-1Z" fill={bicho > 0.45 ? '#121218' : 'url(#an10-casaco)'} stroke={bicho > 0.45 ? '#292930' : '#8e6d60'} strokeWidth="1.6"/>
    <path d="M-12-143 0-126l11-17M0-124v51m-23-25h12m27-1h12" fill="none" stroke="#c59b8c" strokeWidth="2.2" opacity={0.6 * (1 - bicho)}/>
    <path d={`M-30-129q-13 11-17 44l${-3-oferece*25-bicho*35} ${11-oferece*38+bicho*20}M31-129q13 13 15 37l${8+bicho*35} ${11+bicho*15}`} stroke={bicho > 0.45 ? '#15151a' : '#7b5753'} strokeWidth={12 + bicho * 4} fill="none" strokeLinecap="round"/>
    <path d={`M${-50-oferece*25-bicho*35} ${-76-oferece*38+bicho*20}q-7-6-10-4t3 7l-11-2q-4 1 1 5l14 1q8-2 3-7Z`} fill={bicho > 0.45 ? '#1f1e24' : 'url(#an10-pele)'}/>
    <path d={`M-9-139v${-12-distorce*19-bicho*28}h18v${12+distorce*19+bicho*28}q-9 6-18 0Z`} fill={bicho > 0.45 ? '#19181d' : '#a07b67'}/>
    <g transform={`translate(0 ${-distorce * 19 - bicho * 28 + inclina}) rotate(${inclina - distorce * 4 - bicho * 8} 0 -150)`}>
      <path d="M-25-162q-7-30 14-36 27-11 39 13l-3 30-13 12h-23l-13-12Z" fill={bicho > 0.45 ? '#1a1a20' : '#9a9190'}/>
      <path d="M-19-179q18-19 38 0l1 23q-6 15-20 16-14-1-19-15Z" fill={bicho > 0.45 ? '#26252c' : 'url(#an10-pele)'}/>
      <path d="M-26-174q-1-20 16-25 26-8 36 17l-3 12q-8-17-17-18-15 11-32 14Z" fill="#bfb0a0" opacity={1 - bicho * 0.85}/>
      <path d="M-20-183q13-17 36-10M-17-190q16-10 31-8" fill="none" stroke="#e5cdb1" strokeWidth="1.35" opacity={1 - bicho}/>
      {bicho > 0.3 ? <>
        {/* Olhos brancos palidos no escuro e boca rasgada vertical */}
        <circle cx="-11" cy="-166" r={2.2 + bicho * 2} fill="#e8edf2" opacity={bicho} />
        <circle cx="11" cy="-166" r={2.2 + bicho * 2} fill="#e8edf2" opacity={bicho} />
        <ellipse cx="0" cy="-148" rx={4 + bicho * 5} ry={3 + bicho * 13} fill="#050507" />
      </> : <>
        <path d="M-16-169q4-3 10 0m12 0q4-3 10 0m-18 1-2 9 5 1m-17 0 3 3m27-3-3 3" fill="none" stroke="#795c54" strokeWidth="1.1"/>
        <path d="M-15-166q4-3 8 0m14 0q4-3 8 0" fill="none" stroke="#352e2f" strokeWidth="1.6"/>
        <path d={`M-7 ${-152 + 2 * distorce}Q0 ${-148 - 2 * distorce + abre} 7 ${-152 + 2 * distorce}Q0 ${-151 - distorce * 3 - abre} -7 ${-152 + 2 * distorce}Z`} fill="#643d42" stroke="#633d40" strokeWidth=".7"/>
      </>}
    </g>
  </g>;
}
