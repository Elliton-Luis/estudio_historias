import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = { descricao: 'Anexo #009-A: tomografia axial pulsante e vigilância residencial com pupilas assimétricas.', segundos: 9, params: { modo: 'tomografia' } };
const mono = 'DejaVu Sans Mono, monospace';
const progresso = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], CLAMP);
const suave = (p: number) => p * p * (3 - 2 * p);

// params:
//   modo  engate | boletim | tomografia | quarto | sala | encerramento | stop
//   planos  cortes digitais sobre a gravação fixa
//   falha_pitch_em  segundo local de início da falha de tom (1 s)
//   salto  "modo segundo plano" — quadro futuro inserido por 4 frames no início da falha
export default function CenaAnexo009A({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const salto = txt(params, 'salto', '').split(/\s+/);
  const df = frame - Math.round(num(params, 'falha_pitch_em', -1) * fps);
  const falha = salto.length === 3 && Number.isFinite(Number(salto[1])) && df >= 0 && df < 4;
  const modo = falha ? salto[0] : txt(params, 'modo', 'tomografia');
  const tempo = falha ? (Math.round(Number(salto[1]) * fps) + df) / fps : t;
  const plano = falha ? salto[2] : planoAtual(params, t, 'geral');
  return <AbsoluteFill style={{ background: '#020305', overflow: 'hidden' }}>
    <AbsoluteFill style={falha ? { transform: `translateX(${df % 2 ? -12 : 17}px) scale(1.035)`, filter: 'saturate(.54) contrast(1.2)' } : {}}>
      <Imagem modo={modo} t={tempo} plano={plano} frame={frame} />
    </AbsoluteFill>
    {falha && <AbsoluteFill style={{ background: 'linear-gradient(transparent 26%, #b6c9c998 26.4%, transparent 27.5%, transparent 66%, #10141bd9 66%, #10141bd9 72%, transparent 72%)', transform: `translateY(${df * 11}px)` }} />}
  </AbsoluteFill>;
}

const ficha = [
  [0, 'DESIGNAÇÃO', 'ESPÉCIME #009'],
  [2.5, 'MORFOLOGIA', 'PARASITA FILAMENTOSO SOBRE O CÓRTEX. SEM SINAIS EXTERNOS DURANTE O SONO.'],
  [5, 'REGRA', 'IMPLANTA VONTADES NA FASE REM. ALIMENTA-SE QUANDO ELAS SÃO EXECUTADAS.'],
  [8.5, 'LIMITAÇÃO', 'NÃO CONTROLA O CORPO. DEPENDE DE ADESÃO VOLUNTÁRIA.'],
  [11.5, 'PROTOCOLO', 'ANOTE SEUS PLANOS ANTES DE DORMIR. AO ACORDAR, RECUSE IMPULSOS QUE NÃO CONSTEM NO REGISTRO.'],
] as const;

function Imagem({ modo, t, plano, frame }: { modo: string; t: number; plano: string; frame: number }) {
  if (modo === 'stop') return <AbsoluteFill style={{ background: '#000' }} />;
  if (modo === 'boletim' || modo === 'encerramento') {
    const fim = modo === 'encerramento';
    return <AbsoluteFill style={{ color: '#eee', background: 'linear-gradient(140deg,#14254f,#0a1635 76%)', padding: '38px 55px', fontFamily: mono, justifyContent: 'space-between', textShadow: '1px 0 #a74d64, -1px 0 #3766bc', transform: `translateX(${Math.sin(t * 11) * (fim ? 2.4 : 0.7)}px)` }}>
      <div style={{ fontSize: 26, borderBottom: '2px solid #8192ab', paddingBottom: 12 }}>DEFESA E CONTENÇÃO CIVIL / ARQUIVO MORTO</div>
      <div style={{ display: 'grid', gap: fim ? 32 : 15, margin: fim ? '0 6px' : '10px 0' }}>
        {fim ? <><strong style={{ fontSize: 49 }}>FIM DO REGISTRO #009</strong><div style={{ fontSize: 27 }}>DESAPARECIMENTOS SEM CAUSA APARENTE TÊM ALTA CORRELAÇÃO COM ESTE ESPÉCIME.</div><div style={{ fontSize: 27 }}>SE ACORDAR COM UMA VONTADE INEXPLICÁVEL, IMOBILIZE-SE POR 2 HORAS.</div><strong style={{ fontSize: 30, color: '#bdd7ff' }}>PRÓXIMO ARQUIVO: ESPÉCIME #010</strong></> : ficha.map(([em, rotulo, texto]) => <div key={rotulo} style={{ visibility: t >= em ? 'visible' : 'hidden', lineHeight: 1.15 }}><b style={{ fontSize: 20, color: '#91b7eb' }}>{rotulo} // </b><span style={{ fontSize: 27, fontWeight: 700 }}>{texto}</span></div>)}
      </div>
      <div style={{ color: '#9eb4d4', borderTop: '2px solid #60779c', paddingTop: 8, fontSize: 18 }}>REPRODUÇÃO INTERNA · {fim ? 'FIM DA CÓPIA' : 'CASO #409'}</div>
    </AbsoluteFill>;
  }
  const neve = modo === 'engate' || (modo === 'sala' && t >= 25.45);
  return <svg width="100%" height="100%" viewBox="0 0 960 720" style={{ position: 'absolute' }}>
    <defs>
      <radialGradient id="an9-luz"><stop stopColor="#c8aa76" stopOpacity=".7"/><stop offset="1" stopColor="#8d7044" stopOpacity="0"/></radialGradient>
      <radialGradient id="an9-osso"><stop stopColor="#767a78"/><stop offset=".83" stopColor="#565a5b"/><stop offset=".94" stopColor="#151719"/><stop offset=".98" stopColor="#dcded8"/><stop offset="1" stopColor="#2a2c2d"/></radialGradient>
      <linearGradient id="an9-pele" x2="1" y2="1"><stop stopColor="#be9a7f"/><stop offset=".57" stopColor="#94705c"/><stop offset="1" stopColor="#4f3938"/></linearGradient>
      <pattern id="an9-assoalho" width="84" height="38" patternUnits="userSpaceOnUse"><rect width="84" height="38" fill="#30363a"/><path d="M0 37H84 M12 17H65 M22 29H77" stroke="#171c20" opacity=".6"/></pattern>
      <filter id="an9-filamento" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.1"/></filter>
    </defs>
    <rect width="960" height="720" fill="#070a0c"/>
    {neve ? <g>{Array.from({ length: 42 }, (_, i) => <rect key={i} x={0} y={random(`an9y-${frame}-${i}`) * 720} width="960" height={1 + random(`an9e-${frame}-${i}`) * 13} fill="#bfc4c9" opacity={random(`an9o-${frame}-${i}`) * (modo === 'engate' ? .22 : .67)}/>)}</g> : <>
      {modo === 'tomografia' && <Tomografia t={t} plano={plano} />}
      {modo === 'quarto' && <Quarto t={t} plano={plano} />}
      {modo === 'sala' && <Sala t={t} plano={plano} />}
      <rect x="23" y="22" width="914" height="35" fill="#050708" opacity=".86"/>
      <text x="35" y="46" fill="#d1d8ce" fontSize="18" fontFamily={mono}>ANEXO #009-A // MONITORAMENTO CLÍNICO E RESIDENCIAL — CASO #409</text>
      {modo !== 'tomografia' && <text x="927" y="685" fill="#e3e4d9" textAnchor="end" fontFamily={mono} fontSize="23">{modo === 'quarto' ? `05:12:${String(Math.floor(t)).padStart(2, '0')}` : `05:19:${String(Math.floor(t)).padStart(2, '0')}`}</text>}
    </>}
    <rect x="0" y="706" width="960" height="7" fill="#b5bcca" opacity={.12 + random(`an9trk${frame}`) * .18}/>
  </svg>;
}

function Tomografia({ t, plano }: { t: number; plano: string }) {
  const fase = ((t - .25) % 1 + 1) % 1;
  const pulso = Math.exp(-fase * 8) * (1 - Math.exp(-(1 - fase) * 25));
  const contracao = 1 - pulso * .061 + Math.sin(t * 2.1) * .011;
  const ecg = Array.from({ length: 151 }, (_, i) => {
    const p = ((fase - (150 - i) / 55) % 1 + 1) % 1;
    const ag = (c: number, w: number) => Math.exp(-((p - c) ** 2) / w);
    return `${i ? 'L' : 'M'}${647 + i * 1.73},${528 - 58 * ag(.025, .00050) + 17 * ag(.08, .0004) - 14 * ag(.28, .006)}`;
  }).join(' ');
  return <>
    <rect x="27" y="72" width="906" height="604" rx="33" fill="#252928" stroke="#444844" strokeWidth="6"/>
    <rect x="45" y="85" width="869" height="573" rx="23" fill="#0f1714"/>
    <svg x="66" y="102" width="544" height="522" viewBox={plano === 'detalhes' ? '73 65 368 356' : '0 0 520 500'}>
      <rect width="520" height="500" fill="#131615"/>
      <path d="M260 22C145 12 67 74 56 202c-14 134 66 273 204 275 139 1 217-141 203-274C451 76 374 15 260 22Z" fill="url(#an9-osso)" stroke="#b5b9b6" strokeWidth="5"/>
      <path d="M254 56C146 46 93 129 89 220c-10 120 63 217 156 222l10-96-8-90 11-92Zm11 0c105-9 160 73 165 164 8 121-63 219-153 221l-11-94 9-91-11-91Z" fill="#939695" stroke="#383c3b" strokeWidth="4"/>
      {[0, 1].map((lado) => <g key={lado} transform={lado ? 'translate(520 0) scale(-1 1)' : undefined}>
        {Array.from({ length: 18 }, (_, i) => {
          const a = -1.64 + i * .182;
          const x = 254 - Math.cos(a) * (150 + random(`an9sx${lado}-${i}`) * 15);
          const y = 247 + Math.sin(a) * (172 + random(`an9sy${lado}-${i}`) * 12);
          return <path key={i} d={`M${x} ${y} q27 -14 30 4 t34 13 q20 -8 31 4`} fill="none" stroke={i % 2 ? '#5e6262' : '#707474'} strokeWidth={3 + i % 3} opacity=".84"/>;
        })}
        <path d="M253 212q-40-33-60-5 16 39 59 29l-10 38 12 15Z" fill="#343a39"/>
        <g filter="url(#an9-filamento)" transform={`translate(260 250) scale(${contracao} ${contracao}) translate(-260 -250)`}>
          {Array.from({ length: 15 }, (_, i) => {
            const a = -1.37 + i * .195;
            const x = 250 - Math.cos(a) * (114 + random(`an9ra${lado}-${i}`) * 44);
            const y = 249 + Math.sin(a) * (158 + random(`an9rb${lado}-${i}`) * 28);
            const esp = Math.sin(t * 2.7 + i) * 3.4;
            const d = `M${250 - i % 4 * 8} ${209 + i * 5.5} Q${195 + esp} ${243 + (y - 249) * .28} ${x + 37} ${y + 10} T${x} ${y + esp}`;
            return <g key={i}><path d={d} stroke="#c3c6bc" strokeWidth="5" opacity=".36" fill="none"/><path d={d} stroke="#161a1a" strokeWidth={1.15 + pulso * 1.3} opacity=".9" fill="none"/><path d={`M${x + 34} ${y + 10}q-18 ${i % 2 ? -23 : 21} -31 ${i % 2 ? -17 : 16}`} fill="none" stroke="#292b2a" strokeWidth="1.2"/></g>;
          })}
        </g>
      </g>)}
      {Array.from({ length: 85 }, (_, i) => <circle key={i} cx={70 + random(`an9px${i}`) * 379} cy={49 + random(`an9py${i}`) * 395} r={.6 + i % 4 * .6} fill="#c7ceca" opacity=".12"/>)}
    </svg>
    <g fontFamily={mono} fill="#b3c7b9"><text x="646" y="160" fontSize="23">TC / AXIAL</text><text x="646" y="192" fontSize="19">CORTE 18 · CÓRTEX</text><text x="646" y="457" fontSize="16">ECG  /  060 BPM</text></g>
    <rect x="642" y="474" width="269" height="90" fill="#091510" stroke="#557063"/>
    {[495, 518, 541].map(y => <path key={y} d={`M643 ${y}h267`} stroke="#233c31"/>)}
    <path d={ecg} stroke="#9fd8ad" fill="none" strokeWidth="2.3"/>
    <circle cx="895" cy="452" r={5 + pulso * 2} fill="#b7f9cc" opacity={.35 + pulso * .65}/>
  </>;
}

function Rosto({ olhos, t, sorriso = 0, sangue = 0 }: { olhos: number; t: number; sorriso?: number; sangue?: number }) {
  return <g>
    <path d="M-63-26Q-69 20-52 39L-41 74Q-27 91 0 97Q28 92 45 73L57 39Q71 7 62-26Q37-65-7-61Q-47-59-63-26Z" fill="url(#an9-pele)" stroke="#433135" strokeWidth="2"/>
    <path d="M-64 17Q-80-27-49-53Q-19-78 22-67Q62-68 70-15L64 19L54 1L42-27Q18-19-29-35L-55-8Z" fill="#242226"/>
    <path d="M-48-45Q-10-70 35-51M-56-31q18-24 46-23M23-62q20 5 30 21" fill="none" stroke="#554a44" strokeWidth="2" opacity=".58"/>
    {[-1, 1].map((lado) => <g key={lado} transform={`translate(${lado * 29} 23)`}>
      <path d="M-22-11Q-8-19 18-13" fill="none" stroke="#49332f" strokeWidth="4"/>
      {olhos > .23 ? <g transform={`scale(1 ${olhos})`}><path d="M-22 0Q0-15 21 0Q0 13-22 0Z" fill="#d5cbaf" stroke="#423035" strokeWidth="2"/><circle cx="0" cy="0" r="8.6" fill="#62684d"/><circle cx="0" cy="0" r={lado > 0 ? 7.75 : 1.7} fill="#101218"/><circle cx="-2.7" cy="-3.5" r="1.45" fill="#eee6c8" opacity=".87"/></g> : <><ellipse cx={Math.sin(t * 9 + lado) * 8} cy={Math.cos(t * 12) * 1.5} rx="8" ry="4" fill="#d3ae87" opacity=".35"/><path d="M-22-1Q0 7 21-1" fill="none" stroke="#4e3431" strokeWidth="2"/></>}
    </g>)}
    <path d="M2 28L-7 55Q-1 61 10 56" fill="none" stroke="#6e4940" strokeWidth="2.8"/>
    <ellipse cx="12" cy="56" rx="3.1" ry="1.7" fill="#523134"/>
    <path d={`M-20 ${75 - sorriso * 5}Q1 ${72 + sorriso * 11} 24 ${74 - sorriso * 5}`} stroke="#563438" strokeWidth="3" fill="none"/>
    {sangue > 0 && <path pathLength="1" strokeDasharray="1" strokeDashoffset={1 - sangue} d="M12 56q5 9 3 18q-1 10 5 17" fill="none" stroke="#67232d" strokeWidth="3.1" strokeLinecap="round"/>}
  </g>;
}

function Quarto({ t, plano }: { t: number; plano: string }) {
  const senta = suave(progresso(t, 10.15, 11.32));
  const olhos = suave(progresso(t, 10, 10.17));
  const frio = t < 10 ? Math.sin(t * 12) * (Math.sin(t * 2) ** 6) : 0;
  const x = 359 + senta * 43;
  const y = 340 - senta * 138 + frio * 2;
  const close = plano === 'olhos';
  const janela = close ? `${x - 140} ${y - 97} 280 210` : plano === 'leito' ? '118 38 735 551.25' : '0 0 960 720';
  return <svg width="960" height="720" viewBox={janela}>
    <rect width="960" height="720" fill="#424548"/>
    <path d="M0 477H960V720H0Z" fill="url(#an9-assoalho)"/>
    <path d="M0 0H152V482L0 559Z" fill="#272b31"/>
    <rect x="666" y="106" width="230" height="285" fill="#161e29" stroke="#656667" strokeWidth="10"/>
    <path d="M777 111V386M672 246H892" stroke="#3d4650" strokeWidth="8"/>
    <path d="M661 101q43 34 23 292h-42q3-157 19-292M901 101q-42 42-26 292h45q0-171-19-292" fill="#363238"/>
    <ellipse cx="192" cy="355" rx="333" ry="420" fill="url(#an9-luz)" opacity={.68 + Math.sin(t * 13) * .027}/>
    <path d="M105 461h121v152H105Z" fill="#4c3930"/><path d="M99 459h135v18H99Z" fill="#786052"/>
    <path d="M167 398v60m-26 0h54" stroke="#81725f" strokeWidth="7"/><path d="M148 343h36l21 58h-77Z" fill="#bea67a"/>
    <g transform="translate(810 449)"><path d="M0 25v79m-30 0h60" stroke="#707472" strokeWidth="8"/><circle r="46" fill="#1d2629" stroke="#888b7d" strokeWidth="4"/><g transform={`rotate(${t * 385})`} fill="#676c68">{[0,120,240].map(a => <path key={a} transform={`rotate(${a})`} d="M0 0q-18-7-13-33 25-15 23 5Z"/>)}</g><circle r="12" fill="#a09b83"/><circle r="39" fill="none" stroke="#636861" strokeWidth="2"/></g>
    <path d="M206 370Q217 347 267 347H596L744 510V615H212Z" fill="#544039" stroke="#1e2026" strokeWidth="9"/>
    <path d="M263 385H605L720 506Q718 547 684 554H242L221 509Z" fill="#72776c"/>
    <path d="M270 355q39-55 146-24l23 60-156 26Z" fill="#c4bb9c" stroke="#80785f" strokeWidth="6"/>
    <path d={`M${x+14} ${y+65}Q${x+61} ${y+77} 467 ${405 - senta * 59}Q532 410 575 469L483 497L${x-55} ${424 - senta * 47}Z`} fill="#535d62"/>
    <g transform={`translate(${x} ${y}) rotate(${-16 + senta * 16 + frio * 1.1}) scale(${.82 + senta * .08})`}><Rosto olhos={olhos} t={t}/>{t < 11 && <ellipse cx="43" cy="36" rx="2" ry={3.5 + Math.sin(t * 3)} fill="#e6d8b9" opacity=".58"/>}</g>
    <path d={`M254 473Q339 ${448 + frio * 4} 450 ${449 + frio * 5}L${590 + senta * 76} ${421 + senta * 58}L724 506L680 551L237 546Z`} fill="#49575c" stroke="#626c67" strokeWidth="4"/>
    {[0,1,2,3,4].map(i => <path key={i} d={`M${280+i*53} 529q-10 -22 ${24 + i*8} ${-59 + frio * 3}`} stroke="#899289" strokeWidth="2" opacity=".44" fill="none"/>)}
    {senta > .1 && <path d={`M454 ${477-senta*58}Q510 462 526 499L512 586Q512 600 561 604L552 620H486L477 574L482 525Z`} fill="#3a4348" opacity={senta}/>}
  </svg>;
}

function Chaves({ x, y, giro = 0 }: { x: number; y: number; giro?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${giro})`} fill="none" strokeLinecap="round">
    <circle r="6" stroke="#bbc0b3" strokeWidth="2.3"/><path d="M-3 5v18l4-2v4m5-19 8 16-4 2 2 4" stroke="#c6bb9c" strokeWidth="3.2"/><path d="M6 5 9 19" stroke="#393c3d" strokeWidth="4.5"/>
  </g>;
}

function Caderno({ t }: { t: number }) {
  const risco = progresso(t, 7, 7.47);
  const linhas = [
    { texto: 'Eu preciso ir agora.', y: 119, largura: 148, ini: 8, fim: 10.37 },
    { texto: 'Preciso dirigir até', y: 145, largura: 140, ini: 11.5, fim: 13.71 },
    { texto: 'a divisa.', y: 171, largura: 66, ini: 14.75, fim: 16 },
  ];
  const linhaAtiva = linhas.find(({ ini, fim }) => t >= ini - .18 && t <= fim);
  const escrevendo = (t >= 6.82 && t <= 7.48) || !!linhaAtiva;
  const tremor = Math.sin(t * 32) * .85;
  const pontaX = linhaAtiva ? 150 + progresso(t, linhaAtiva.ini, linhaAtiva.fim) * linhaAtiva.largura : 142 + 171 * risco;
  const pontaY = linhaAtiva ? linhaAtiva.y - 4 + tremor : 45 + risco * 37 + tremor;
  return <>
    <path d="M5 11 138 4 320 13v176l-180 9L5 184Z" fill="#2a2629" stroke="#211d20" strokeWidth="5"/>
    <path d="M11 8 140 2v188L12 177Z" fill="#b2a17e"/>
    <path d="M140 2 312 13v168l-172 9Z" fill="#d0be98"/>
    <path d="M140 3v185" stroke="#796c54" strokeWidth="2.3"/>
    {[42,68,94,120,146,172].map(y => <path key={y} d={`M22 ${y-2}l107 7m22 0h151`} stroke="#817b6f" opacity=".32"/>)}
    <text x="27" y="31" fontSize="15" fontFamily={mono} fill="#605b4e">ANTES DE DORMIR</text>
    <g fill="#362c3b" fontFamily="cursive, serif" fontStyle="italic">
      <text x="151" y="48" fontSize="14" textLength="148" lengthAdjust="spacingAndGlyphs">NÃO SAIR DE CASA</text>
      <text x="151" y="67" fontSize="14" textLength="150" lengthAdjust="spacingAndGlyphs">ANTES DAS 07:00.</text>
      <text x="151" y="86" fontSize="14" textLength="149" lengthAdjust="spacingAndGlyphs">NÃO PEGAR A ESTRADA.</text>
      {risco > 0 && <path d="M142 45q88 10 171 37" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - risco} fill="none" stroke="#312535" strokeWidth="3.1"/>}
      {linhas.map(({ texto, y, largura, ini, fim }, i) => <g key={y}>
        <clipPath id={`an9-tinta${i}`}><rect x="148" y={y-21} width={(largura + 4) * progresso(t, ini, fim)} height="26"/></clipPath>
        <text x="150" y={y} fontSize="20" textLength={largura} lengthAdjust="spacingAndGlyphs" clipPath={`url(#an9-tinta${i})`} transform={`rotate(${i % 2 ? .9 : -.6} 150 ${y})`}>{texto}</text>
      </g>)}
    </g>
    {escrevendo && <g transform={`translate(${pontaX} ${pontaY})`}>
      <path d="M21-14q13-21 38-16l57-28 22 22-52 50-42 8q-17-2-14-13-20 4-22-4-2-8 13-19Z" fill="url(#an9-pele)" stroke="#624d44" strokeWidth="2"/>
      <path d="M76-25l25-21 35 15-25 34-31 7Z" fill="#414951"/>
      <path d="M0 0l49-53" stroke="#29313d" strokeWidth="5" strokeLinecap="round"/>
      <path d="M0 0 6-6" stroke="#302631" strokeWidth="2"/>
    </g>}
  </>;
}

function Sala({ t, plano }: { t: number; plano: string }) {
  const entrar = suave(progresso(t, 1, 4.18));
  const ir = suave(progresso(t, 17.75, 20));
  const sair = suave(progresso(t, 21.75, 23.19));
  const dobra = suave(progresso(t, 4.35, 6.8)) * (1 - suave(progresso(t, 15.7, 16.45)));
  const inicioPasso = t >= 21.75 ? 21.75 : t >= 17.75 ? 17.75 : 1;
  const passo = ((t >= 1 && t < 4.18) || (t >= 17.75 && t < 20) || (t >= 21.75 && t < 23.19)) ? Math.cos((t - inicioPasso - .15) * Math.PI / .62) : 0;
  const hx = -110 + 433 * entrar + 417 * ir + 54 * sair;
  const hy = 262 + dobra * 55 - ir * 52 - sair * 17 + Math.abs(passo) * 7;
  const esc = 1 - .27 * ir - .14 * sair;
  const porta = suave(progresso(t, 20, 21.4)) * (1 - suave(progresso(t, 22.55, 23.5)));
  const levanta = suave(progresso(t, 14.14, 14.58)) * (1 - suave(progresso(t, 16.8, 17.55)));
  const estende = suave(progresso(t, 19.32, 19.95)) * (1 - suave(progresso(t, 21.35, 21.75)));
  const sangue = progresso(t, 16, 17.42);
  const sorriso = suave(progresso(t, 16.04, 16.85));
  const close = plano === 'rosto';
  const janela = close ? `${hx-154} ${hy-93} 308 231` : plano === 'mesa' ? '100 126 680 510' : plano === 'porta' ? '369 64 576 432' : '0 0 960 720';
  const folhaPorta = <g transform={`translate(687 100) skewY(${-porta*28}) scale(${1 - porta * .75} 1)`}>
    <rect width="186" height="366" fill="#645448" stroke="#342e2e" strokeWidth="6"/>
    <path d="M17 15h151v143H17Zm0 168h151v156H17Z" fill="#51443e" stroke="#817260" strokeWidth="3"/>
    <circle cx="161" cy="231" r="6" fill="#c2ae83"/><path d="M157 221h-22" stroke="#bda382" strokeWidth="6" strokeLinecap="round"/>
  </g>;
  if (plano === 'papel') return <svg width="960" height="720" viewBox="-39 -50 398 298.5">
    <rect x="-39" y="-50" width="398" height="299" fill="#574a41"/>
    <ellipse cx="138" cy="100" rx="240" ry="170" fill="url(#an9-luz)" opacity=".7"/>
    <g transform="rotate(-4 160 100)"><Caderno t={t}/></g>
  </svg>;
  return <svg width="960" height="720" viewBox={janela}>
    <rect width="960" height="720" fill="#45474a"/>
    <path d="M0 490 960 430V720H0Z" fill="url(#an9-assoalho)"/>
    <path d="M0 82h202v414l-202 51Z" fill="#33383d"/>
    <path d="M432 120h108v141H432Z" fill="#202731" stroke="#876b58" strokeWidth="9"/>
    <path d="M446 227l22-42 19 23 18-47 25 67Z" fill="#6f7771" opacity=".53"/>
    <ellipse cx="259" cy="398" rx="300" ry="320" fill="url(#an9-luz)" opacity=".56"/>
    <rect x="682" y="94" width="199" height="378" fill="#111e2b" stroke="#776255" strokeWidth="11"/>
    <path d="M686 455l191-4 23 71h-240Z" fill="#657086" opacity={porta * .64}/>
    <path d="M697 439V253L858 202v240Z" fill="#131826"/>
    <path d="M700 367 852 339m-96 24v77m47-91v88" stroke="#454755" strokeWidth="5"/>
    {t < 22.55 && folhaPorta}
    {t < 23.4 && <g transform={`translate(${hx} ${hy}) scale(${esc})`} opacity={1 - suave(progresso(t, 22.92, 23.4))}>
      <path d={`M-36 217 -${39 + passo*22} ${334-Math.max(0, passo)*15}l-29 11q-10 11 11 12h42l29-129m10-9  ${33-passo*25} ${118-Math.max(0,-passo)*15} 40 11v10h-57l-43-104`} fill="#293039" stroke="#1d232a" strokeWidth="5"/>
      <path d="M-55 100q54-25 107 0l23 134q-82 29-150 1Z" fill="#3f4952" stroke="#232932" strokeWidth="4"/>
      <path d="M-29 92 1 134l27-42M1 134v106M-50 199l28 9m55-9l27-13" fill="none" stroke="#687275" strokeWidth="4"/>
      <path d={`M-49 109q-24 13-43 79l${18+dobra*35} ${40-dobra*32}`} fill="none" stroke="#4d5459" strokeWidth="24" strokeLinecap="round"/>
      <path d={`M49 113q20 20 26 65L${93+estende*45} ${210-levanta*99-estende*44}`} fill="none" stroke="#4a535b" strokeWidth="24" strokeLinecap="round"/>
      <circle cx={93+estende*45} cy={210-levanta*99-estende*44} r="9" fill="#9d795d"/>
      <Chaves x={97+estende*45} y={216-levanta*99-estende*44} giro={Math.sin(t * 9) * (12 * levanta + 3)}/>
      <g transform={`rotate(${dobra * 8} 0 30)`}><Rosto olhos={1} t={t} sorriso={sorriso} sangue={sangue}/></g>
    </g>}
    {t >= 22.55 && folhaPorta}
    {t >= 19.38 && t < 20.27 && <g opacity={Math.min(estende * 1.23, 1) * (1 - progresso(t, 20.05, 20.27))}><path d={`M${hx+40} ${hy+121}Q${hx+67} ${hy+145} 838 332`} fill="none" stroke="#4a535b" strokeWidth="15" strokeLinecap="round"/><ellipse cx="840" cy="331" rx="10" ry="7" fill="#9d795d"/><Chaves x={844} y={331} giro={-80 + progresso(t, 19.55, 19.85) * 57}/></g>}
    <path d="M116 532h24v134h-24Zm341-10h19v131h-19Z" fill="#413635"/>
    <path d="M104 501h332l92 48H141Z" fill="#7d6552" stroke="#3c3332" strokeWidth="4"/>
    <path d="M141 549h387v18H141Z" fill="#53413c"/>
    <g transform="translate(239 505) scale(.46 .19)"><Caderno t={t}/></g>
    {plano === 'porta' && <text x="885" y="413" fill="#a3a9ae" fontFamily={mono} textAnchor="end" fontSize="12" opacity=".6">ACESSO RUA</text>}
  </svg>;
}
