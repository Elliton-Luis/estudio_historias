import { random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CenarioSuspense } from '../componentes/cenarios_suspense.tsx';
import { num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

const mono = 'DejaVu Sans Mono, monospace';
const rampa = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const exemplo: Exemplo = { descricao: 'Arquivo VHS danificado, com cartela instável e uma presença assimétrica no corredor.', segundos: 12, params: { modo: 'olhar' } };

// params:
//   modo  boletim | falha | presenca | olhar | fim
//   fase  1, 2 ou 3 (trecho do boletim)
//   voz_inicio  segundo local da primeira fala
//   voz_falha  metal | reverso | subgrave (trecho de voz de 2 s)
export default function FitaCorrompida({ params }: PropsCena) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const modo = txt(params, 'modo', 'presenca');
  const fase = num(params, 'fase', 1);
  const falha = modo === 'falha';
  const olhar = modo === 'olhar';
  const abertura = modo === 'boletim' && fase === 1 && t < 1.42;
  const fim = modo === 'fim';
  const olhoAberto = olhar && f >= 4 * fps;
  const tunel = modo === 'presenca' || olhar;
  const neve = abertura ? .74 : falha ? .57 : modo === 'presenca' && t < .42 ? .96 : fim && t < .24 ? .70 : olhar ? rampa(t, 4, 12) * .77 : 0;
  const cortes = olhoAberto ? rampa(t, 4, 10) : 0;
  const faseSprite = olhar ? 19 : Math.floor(Math.max(0, t - 11) * 8) / 8;
  const avanca = olhar ? 1 : rampa(faseSprite, 0, 19);
  const escala = .20 + avanca * 1.13;
  const pos = olhar ? [480, 531] : [480 + Math.sin(faseSprite * 1.9) * (3 + avanca * 11) * (1 - avanca), 408 + 123 * avanca];
  const corpo = olhar ? 19 : faseSprite;
  const gira = olhar ? -16 * (1 - rampa(Math.floor(t * 8) / 8, .55, 4)) : -16;
  const lampada = .70 + Math.sin(t * 11) * .03 - [4.54, 6.88, 9.08].reduce((x, m) => x + Math.max(0, .16 - Math.abs(t - m)) * 3, 0);
  const tx = (random(`fc-x${f}`) - .5) * (falha ? 39 : 4);
  const ty = falha ? (t < .27 ? -69 : 16 * Math.sin(t * 31) * (1 - t / 2)) : (random(`fc-y${f}`) - .5) * 3;
  const deformacao = (input: number) => Math.sin(corpo * 4.5 + input) * (olhar ? 2 : 7);
  const caminho = `M${-42+deformacao(1)} -140Q-37 -185 -73 -192Q-96 -204 -61 -223Q-23 -253 10 -220Q38 -240 57 -202Q79 -181 44 -156L78 -116 69 -79 112 -20 87 4 68 -51 36 -85 23 -42 43 15 17 25 -17 -31 -36 -72 -58 -62 -83 18 -107 30 -96 -32 -78 -100 -114 -64 -137 -66 -106 -107 -75 -114Z`;
  return <svg width="100%" height="100%" viewBox="0 0 960 720" style={{ display: 'block', background: '#010102' }}>
    <defs>
      <radialGradient id="fc-luz" gradientUnits="userSpaceOnUse" cx="480" cy="258" r="352" gradientTransform="translate(0,-74) scale(1,1.29)"><stop stopColor="#e0e0e0"/><stop offset=".62" stopColor="#b0b0b0"/><stop offset="1" stopColor="#050505"/></radialGradient>
      <mask id="fc-ambiente"><rect width="960" height="720" fill="url(#fc-luz)"/></mask>
      <linearGradient id="fc-sombra" x2="1" y2="1"><stop stopColor="#17181b"/><stop offset=".54" stopColor="#07090b"/><stop offset="1" stopColor="#141014"/></linearGradient>
      <filter id="fc-borda" x="-25%" y="-20%" width="150%" height="150%"><feGaussianBlur stdDeviation="2.8"/></filter>
      <clipPath id="fc-organismo"><path d={caminho}/></clipPath>
    </defs>
    {(modo === 'boletim' || falha) && !abertura && <>
      <rect width="960" height="720" fill="#242531"/>
      <g transform={`translate(${tx} ${ty})`} fontFamily={mono} fontWeight="bold">
        <path d="M49 120H912M49 617H912" stroke="#8c8196" strokeWidth="2"/>
        {[-1, 1, 0].map((cor) => <g key={cor} transform={`translate(${cor * (falha ? 8 : 1.4)} ${cor})`} fill={cor === 0 ? '#d7d4dc' : cor < 0 ? '#92687d' : '#5b6d90'} opacity={cor ? .55 : 1}>
          <text x="51" y="97" fontSize="25">{f % 113 < 7 || falha && f % 11 < 3 ? 'DEPARTAM█NTO // C°NTENÇÃ□ C_VIL' : 'DEPARTAMENTO DE DEFESA E CONTENÇÃO CIVIL'}</text>
          <text x="51" y="176" fontSize="24">ARQUIVO MORTO — CAIXA [ERRO] // FITA ?????</text>
          <text x="51" y="253" fontSize="38">DESIGNAÇÃO: ESPÉCIME #?????</text>
          {fase >= 2 && <>
            <text x="51" y="330" fontSize="26">MORFOLOGIA: NÃO CATALOGADA.</text>
            <text x="51" y="385" fontSize="26">REGRA: [ARQUIVO CORROMPIDO]</text>
            <text x="51" y="440" fontSize="26">LIMITAÇÃO: DESCONHECIDA.</text>
          </>}
          {fase >= 3 && <text x="51" y="510" fontSize="25">PROTOCOLO: NENHUM PROTOCOLO DISPONÍVEL.</text>}
          <text x="54" y="648" fontSize="17">{falha ? '[ ERRO DE INDEXAÇÃO  ▓▓▒░ ]' : 'SINAL DE REFERÊNCIA: INSTÁVEL'}</text>
        </g>)}
      </g>
    </>}
    {tunel && <>
      <g transform={olhar ? undefined : `translate(${tx} ${ty})`}>
        <rect width="960" height="720" fill="#07080a"/>
        <g mask="url(#fc-ambiente)" opacity={Math.max(.16, lampada)}>
          <g style={{ filter: 'grayscale(.85) sepia(.53) brightness(1.48)' }}><CenarioSuspense local="corredor"/></g>
          <rect x="391" y="209" width="178" height="219" fill="#0a090b"/>
          <path d="M344 160v247M618 162v234M0 492l332-117m628 117-332-117" stroke="#6c6053" opacity=".47" strokeWidth="3"/>
          {Array.from({ length: 23 }, (_, i) => <path key={i} d={`M${random(`fc-px${i}`) * 960} ${100 + random(`fc-py${i}`) * 540}l${2 + i % 7} ${7 + i % 16}`} stroke="#9a8174" strokeWidth={i % 2 ? 2 : 4} opacity=".12"/>)}
          <path d="M402 151h156l-14 9H416Z" fill="#d58b58" opacity={Math.max(.14, lampada)}/>
        </g>
        {(olhar || t >= 11) && <g transform={`translate(${pos[0]} ${pos[1]}) scale(${escala})`}>
          <g filter="url(#fc-borda)" opacity={.70 + .16 * Math.sin(corpo * 2.7)}>
            <path d={caminho} transform="translate(-5 1)" fill="#592c32" opacity=".45"/>
            <path d={caminho} transform="translate(5 0)" fill="#244337" opacity=".48"/>
            <path d={caminho} fill="url(#fc-sombra)"/>
            <path d="M-30-221Q-61-169-5-153M57-116l17 31m-149-24-30 31M-48-76l-20 30" fill="none" stroke="#85716b" strokeWidth="3" opacity={olhoAberto ? .37 : .46 + .21 * Math.sin(corpo * 2.2)}/>
          </g>
          <g clipPath="url(#fc-organismo)" opacity={olhoAberto ? .04 + cortes * .28 : .26}>
            {Array.from({ length: 17 }, (_, i) => <rect key={i} x="-145" y={-251 + random(`fc-c${corpo}-${f}-${i}`) * 291} width="270" height={1 + i % 3} fill={i % 2 ? '#6c645f' : '#4c5551'} opacity={random(`fc-r${f}-${i}`) * .64}/>)}
          </g>
          {olhar && <path d="M-53-130q-17-27 7-51t47-18q39 4 60 47l-18 30Z" fill="#232027" opacity=".66" transform={`rotate(${gira} 0 -149)`}/>}
        </g>}
      </g>
      {olhoAberto && <g fill="#d4d0ad"><ellipse cx="470" cy="358.5" rx="3.9" ry="3.1"/><ellipse cx="490" cy="361.5" rx="3.2" ry="2.7"/></g>}
      {!(modo === 'presenca' && t < .42) && f % 61 < 45 && <text x="29" y="679" fill="#9d353a" fontFamily={mono} fontSize="16">REC // 00:00:00 // SEM SINAL DE ÁUDIO EXTERNO</text>}
    </>}
    {fim && t >= 1 && t < 4 && <text x={480 + tx * 2.3} y="360" dominantBaseline="middle" textAnchor="middle" fill="#eee" fontSize="26" fontFamily={mono} fontWeight="bold">ESTE ARQUIVO NÃO DEVERIA ESTAR NA CAIXA.</text>}
    {neve > 0 && <g opacity={neve}>
      {Array.from({ length: 30 }, (_, i) => <rect key={i} y={random(`fc-ny${f}-${i}`) * 720} x={random(`fc-nx${f}-${i}`) * -95} width="1055" height={1 + random(`fc-nh${f}-${i}`) * 16} fill={i % 3 === 0 ? '#050509' : '#cfd0ce'} opacity={.15 + random(`fc-no${f}-${i}`) * .49}/>)}
      <rect y={349 + Math.sin(f * .66) * 27} width="960" height={falha ? 11 : 5} fill="#d5d0ce" opacity=".7"/>
    </g>}
  </svg>;
}
