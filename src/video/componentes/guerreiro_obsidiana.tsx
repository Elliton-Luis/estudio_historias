import {random} from 'remotion';

type RostoProps = {perfil?: boolean; costas?: boolean; pisca?: number};
export function RostoGuerreiro({perfil, costas, pisca = 1}: RostoProps) {
  if (costas) return <g><path d="M-51 24Q-72-19-44-54Q-12-77 38-57Q69-40 52 23L36 62H-37Z" fill="#232527"/><path d="M-57 7Q-70-32-42-53Q-13-76 35-60Q58-52 59-23L48 0 28-12 15 18-9 11-23 29-40 12-54 21Z" fill="url(#e-cabelo)"/><path d="M-58-13Q-62-35-42-52Q0-80 41-55M-43-31Q-22-58 17-58M4-51Q31-68 51-36" stroke="#d69370" opacity=".81" strokeWidth="2.5" fill="none"/></g>;
  if (perfil) return <>
    <path d="M-57-23Q-55-65 5-65Q45-64 50-30L45-10 66 12 48 19 48 35 39 43 40 58 22 62 19 85-43 75-35 30Z" fill="url(#e-pele)" stroke="#282629" strokeWidth="2"/>
    <path d="M-61 12Q-73-10-55-47Q-35-68 10-68Q33-73 52-49L45-28 31-48 8-37-11-46-22-17-36 5-38 29Z" fill="url(#e-cabelo)"/>
    <path d="M-36 7q-19-18-20 4t20 16m-10-13q-5-12 6-6" fill="#8d6255" stroke="#59443b" strokeWidth="2"/>
    <path d="M-33 21Q-19 44 20 28l25-7-1 20 5 12-17 46-25 11-49-21-6-32Z" fill="url(#e-barba)"/>
    <path d="M17-11Q30-22 49-12L44-6 21-4Z" fill="#543936"/><path d="M26-5q13-4 20 0-10 7-20 3Z" fill="#bcad8d"/><ellipse cx="40" cy="-3" rx="3.8" ry={4 * pisca} fill="#e7b957"/><ellipse cx="42" cy="-3" rx="1.45" ry={3 * pisca} fill="#262327"/>
    <path d="M9 8 1 25m14-14-8 17m20-12-5 12" stroke="#793f3b" strokeWidth="2.2" opacity=".76"/>
    <path d="M37 42l10-4M-19 68Q2 101 21 88M-26 34l13 37m15-29 14 39M-46-40q25-23 59-20" stroke="#ad7357" opacity=".55" strokeWidth="2" fill="none"/>
  </>;
  return <g>
    <path d="M-55-25Q-51-66 0-68Q49-69 58-24L54 24 39 63 21 79H-20L-45 56-57 20Z" fill="url(#e-pele)" stroke="#332d2b" strokeWidth="2"/>
    <path d="M2-57Q47-59 58-24L53 22 37 63 18 67 27 31 13 20 22-5Z" fill="#573c39" opacity=".44"/>
    <path d="M-39-27Q-28-48-4-48L-18-30-20-10-45 6Z" fill="#d4a689" opacity=".45"/>
    <path d="M-59 4Q-65-6-67 4t9 29m115-28q13-15 10 5t-11 22" fill="#9b7461" stroke="#6c4b42" strokeWidth="2"/>
    <path d="M-60 13L-66-15Q-67-50-39-64Q-4-80 33-66L59-54 67-29 57 7 47-15 43-33 24-43 6-30-4-45-22-34-31-38-43-19-48 12Z" fill="url(#e-cabelo)" stroke="#523432" strokeWidth="1.8"/>
    {Array.from({length:18},(_,i)=><path key={i} d={`M${-57+i*3.3} ${-21-i%5*3}q19 ${-25-i%4*3} ${38+i%5*3} ${-31+i%8*3}`} fill="none" stroke={i%2?'#ad6b4d':'#df9c75'} opacity={.18+i%4*.06} strokeWidth="1.4"/>)}
    <path d="M-56 21Q-46 39-38 42L-24 28-2 32 19 27 41 39 55 19 54 62 43 85 25 108 7 103-7 116-25 103-46 92-56 68Z" fill="url(#e-barba)" stroke="#483435" strokeWidth="2"/>
    {Array.from({length:23},(_,i)=><path key={i} d={`M${-49+i*4.3} ${37+random(`barba-a${i}`)*16}q${-9+i%5*4} ${19+i%4*7} ${-7+i%5*4} ${39+i%4*6}`} fill="none" stroke={i%3?'#bd7957':'#382b32'} opacity={.25+i%5*.09} strokeWidth={1+i%3*.65}/>)}
    {[-1,1].map(l=><g key={l} transform={`translate(${l*27} -3) scale(${l} 1)`}><path d="M-17-6q12-6 27-7l8 5-2 4-24 1Z" fill="#513532"/><path d="M-17 2Q-3-6 13 1Q0 9-17 2Z" fill="#d3bca0" stroke="#504044" strokeWidth="1.5" transform={`scale(1 ${pisca})`}/><ellipse cx="-3" cy="2" rx="5.4" ry={5.2*pisca} fill="#dfb655"/><ellipse cx="-2" cy="2" rx="2.1" ry={4.3*pisca} fill="#232124"/><circle cx="-.7" cy=".2" r="1.15" fill="#fff0be" opacity={pisca}/><path d="M-13 11q12 4 20 1m1 4 7-1" stroke="#754f49" fill="none" strokeWidth="1.1"/></g>)}
    <path d="M-3-9-12 21l7 7 14-4-1-5-5 2-4-4 4-22" fill="#a97d69" stroke="#705048" strokeWidth="1.4"/><path d="M-14 39q12 2 26-1" stroke="#402a31" strokeWidth="2.8" fill="none"/>
    <path d="M-40 8l-6 14 2 8-7-3 5-17Zm77-37-5 9 2 3 3-4 8-10Z" fill="#6d3637" opacity=".84"/>
    {Array.from({length:13},(_,i)=><circle key={i} cx={-49+random(`rosto-x${i}`)*22} cy={8+random(`rosto-y${i}`)*24} r={.4+random(`rosto-r${i}`)*1.65} fill="#713b39" opacity=".66"/>)}
  </g>;
}

export function EspadaObs ({x,y,angulo=0}: {x:number;y:number;angulo?:number}) {
  return <g transform={`translate(${x} ${y}) rotate(${angulo})`}>
    <path d="M-12-23-11-231 0-271 12-230 12-22Z" fill="url(#e-lamina)" stroke="#343b49" strokeWidth="2.5"/><path d="M0-241v211m-8-196-1 187" stroke="#929faa" opacity=".61" strokeWidth="1.5"/>
    <path d="M-36-27-19-30-5-22H8l13-8 14 2-12 12H-21Z" fill="#2d3543" stroke="#75848c" strokeWidth="2"/><path d="M-6-19H6V28H-6Z" fill="#55433a"/><path d="M-7-10 7-16m-14 16 14-6M-7 11l14-7m-14 17 14-7" stroke="#9d8170" strokeWidth="2"/><circle cy="29" r="8" fill="#5e697a" stroke="#283341" strokeWidth="2"/>
  </g>;
}

export function Guerreiro({t, costas = false, perfil = false, joelho=0, passo=0, golpe=0, mao=0, pisa=0, braco, lamina}: {t:number; costas?:boolean; perfil?:boolean; joelho?:number; passo?:number; golpe?:number; mao?:number; pisa?:number; braco?:number; lamina?:number}) {
  const cabeca = -422+joelho*129;
  const tronco = cabeca+83;
  const respiracao = Math.sin(t*2.1)*2.3;
  const pisca = Math.max(.08,Math.min(1,Math.abs(t%4.2-2.88)*19));
  return <g>
    {[-1,1].map(l=><g key={l} transform={`translate(${l*47} ${tronco+155}) rotate(${l * (passo*15 + joelho*25) + (l===1 ? -21*pisa : 0)})`}>
      <path d={`M-34-25H33L31 ${112-joelho*30} 22 ${163-joelho*45}H-25L-32 ${110-joelho*32}Z`} fill="#48413e" stroke="#302e33" strokeWidth="3"/>
      <path d={`M-30 ${62-joelho*19}H28L29 ${143-joelho*40} 37 ${163-joelho*44} 61 ${171-joelho*44} 59 ${186-joelho*43}H-38L-36 ${143-joelho*40}Z`} fill="url(#e-ferro)" stroke="#424954" strokeWidth="2.6"/>
      <path d={`M-29 ${83-joelho*22}l54 8m-55 12 55 8m-51 14 51 5m-54 36 83 1`} fill="none" stroke="#667484" strokeWidth="2" opacity=".48"/>
    </g>)}
    <g transform={`translate(0 ${tronco+respiracao})`}>
      <path d="M-72-18-91 134-105 174-62 166-47 187-15 164 19 182 47 162 77 183 108 161 83 123 70-18Z" fill="#514039" stroke="#322b2b" strokeWidth="4"/>
      <path d="M-30-56h60l17 45-48 29-46-29Z" fill="#866151"/>
      <path d="M-79-9-58-36-27-27 0-11 29-27 63-33 87-5 100 74 83 114 54 130 50 163 21 144 0 160-22 143-54 163-58 130-82 109-99 79Z" fill={costas?'#20242c':'url(#e-ferro)'} stroke="#25272b" strokeWidth="3.6"/>
      <path d="M-82-11-59-34-22-22 0-8 33-27 63-28 83-5 73 49 0 66-73 48Z" fill="#3b4352" opacity={costas?.21:.64}/>
      <path d="M-73 9-46 26-22 29 0 41 21 29 47 27 75 9m-162 46L0 82l86-27m-171 27L0 105l85-23m-152 35L0 126l70-10M0-7v127" fill="none" stroke="#74869a" strokeWidth="2.3" opacity={costas?.27:.68}/>
      <path d="M-66 127h132l-6 23H-60Z" fill="#51453e" stroke="#28282d" strokeWidth="3"/><path d="M-13 127h26v23h-26Z" fill="#5e6a78" stroke="#9b9a91" strokeWidth="2"/>
      {[-1,1].map(l=><g key={l} transform={`translate(${l*81} -8) scale(${l} 1) rotate(${l===1 ? braco ?? (-mao*34+golpe*123) : passo*12})`}>
        <path d="M-8 4q32-17 48 17l-7 60 5 41-7 34-23 11-18-22 2-38-9-25Z" fill={costas?'#262525':'url(#e-pele)'} stroke="#393033" strokeWidth="3"/>
        <path d="M3 29Q27 32 26 51L18 76M4 99l16 10m-15 11 10 17" stroke="#bd9277" strokeWidth="2.4" fill="none" opacity={costas?.11:.53}/>
        <path d="M-14 6 5-31l18 15 22-10-4 38 9 23-34-6-21 10Z" fill="url(#e-ferro)" stroke="#596778" strokeWidth="2.6"/>
        <path d="M8-17l7 30 24 6M37 43l-9 12-29-1m4 20 30 1-2 12-31 2Z" stroke="#605048" strokeWidth="6" fill="none"/>
        <path d="M20 87l19-8 5 14-11 48-17 4 5-20Z" fill="url(#e-ferro)" stroke="#68788a" strokeWidth="2"/>
        {l===1 && typeof lamina==='number' && <EspadaObs x={15} y={155} angulo={lamina-(braco ?? (-mao*34+golpe*123))}/>}
        <path d="M-3 145q-5 11 4 22l16 8 15-13-5-15-13-7Z" fill={costas?'#2b2826':'#aa816c'} stroke="#634a41" strokeWidth="2"/>
        <path d="M4 153l8 14m0-17 8 13m0-15 5 10" stroke="#735449" strokeWidth="1.4"/>
      </g>)}
    </g>
    <g transform={`translate(${perfil?6:0} ${cabeca+respiracao})`}><RostoGuerreiro perfil={perfil} costas={costas} pisca={pisca}/></g>
  </g>;
}
