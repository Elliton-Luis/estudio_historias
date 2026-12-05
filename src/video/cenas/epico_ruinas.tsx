import {random, useCurrentFrame, useVideoConfig} from 'remotion';
import {txt, type Exemplo, type PropsCena} from '../lib/params.ts';
import {EspadaObs, Guerreiro} from '../componentes/guerreiro_obsidiana.tsx';

export const exemplo: Exemplo = {descricao: 'Vila em cinzas em 2D, com guerreiro de obsidiana, cenários em paralaxe e duelo fantástico.', segundos: 8, params: {modo:'revelacao'}};
const r = (t:number,a:number,b:number) => Math.max(0,Math.min(1,(t-a)/(b-a)));
const ease = (p:number) => p*p*(3-2*p);
const n = (i:number,k:string) => random(`epico-${i}-${k}`);

function Vila({t, panorama, detalhe}: {t:number;panorama:number;detalhe:boolean}) {
  return <>
    <rect width="720" height="1280" fill="url(#e-ceu)"/>
    <g transform={`translate(0 ${panorama*.32})`} filter="url(#e-longe)">
      <circle cx="538" cy="324" r="76" fill="#c1a190" opacity=".32"/>
      <path d="M-60 687 57 528 99 568 192 423 252 526 305 557 400 459 441 501 534 405 614 503 699 472 790 591V923H-60Z" fill="#676775"/>
      <path d="M-47 675 63 582 120 618 201 558 272 613 346 560 401 603 504 545 601 610 753 541V940H-47Z" fill="#55535f"/>
    </g>
    <g transform={`translate(0 ${panorama * .63})`} filter={detalhe ? undefined : 'url(#e-medio)'}>
      {Array.from({length:16},(_,i)=>{
        const x=-38 + i*53;
        const y=688+n(i,'chao')*114;
        const tam=.50+n(i,'casa')*.51;
        return <g key={i} transform={`translate(${x} ${y}) scale(${tam})`}>
          <path d="M-48-5 46-13 58 94-42 104Z" fill={i%2?'#504348':'#655253'} stroke="#40393d" strokeWidth="3"/>
          <path d="M-63 4-31-48-9-36 7-58 21-30 41-41 66 4Z" fill="#3d383e"/>
          <path d="M-61 4-31-48 14 8m-47-12 40-41 41 43M-39 20 38 72m-4-59-62 60" stroke="#92776c" opacity=".60" strokeWidth="3" fill="none"/>
          <path d="M-21 37h18v25h-18Zm39 23h19v39H18Z" fill="#302e33"/>
          {i%3!==0 && <path d={`M-25 99q-10-22 2-38l6 ${15+Math.sin(t*8+i)*10} 8-20 8 21 12 22Z`} fill="#bb8869" opacity=".75"/>}
        </g>;
      })}
      <path d="M-40 871 86 844 156 862 220 832 275 856 350 817 394 854 490 832 541 849 656 815 753 844V1380H-40Z" fill="url(#e-terra)"/>
    </g>
    <g opacity=".51" filter="url(#e-fumaca)">{Array.from({length:14},(_,i)=>{
      const h=(n(i,'altura')*325+t*(10+n(i,'sobe')*12))%385;
      return <ellipse key={i} cx={n(i,'fumaca')*790-45+h*.38} cy={757-h+panorama*.54} rx={32+h*.28} ry={14+h*.12} fill={i%2?'#67616a':'#93817d'} opacity={.16+Math.sin(h/385*Math.PI)*.44}/>;
    })}</g>
    {detalhe && <>
      <path d="M-8 909 75 879 115 902 150 851 229 922 189 944 252 971 317 938 415 967 458 932 541 947 622 879 724 901V1280H-8Z" fill="url(#e-terra)"/>
      <path d="M0 830 80 793l72-55m-113 68 52 92m-65-84 34 205m544-160 84-98 63 43m-58-67-31 208" stroke="#4f3e41" fill="none" strokeWidth="16"/>
      {Array.from({length:52},(_,i)=>{const x=n(i,'pedra-x')*720;const y=921+n(i,'pedra-y')*375;const a=5+n(i,'pedra-a')*30;return <path key={i} d={`M${x} ${y}l${a*.5} ${-a*.33} ${a*.65} ${a*.22} ${-a*.21} ${a*.29}Z`} fill={i%3===0?'#785d55':'#494047'} opacity=".7"/>;})}
    </>}
  </>;
}

function Brasas({t,forca=1}: {t:number;forca?:number}) {
  return <g>{Array.from({length:65},(_,i)=>{
    const a=(n(i,'vida')+t*(.07+n(i,'ritmo')*.07))%1;
    const x=(n(i,'xs')*850+t*(15+n(i,'desliza')*31))%850-65;
    const y=1200-a*(450+n(i,'ys')*655)+Math.sin(t*2+i)*19;
    const tamanho=1+n(i,'tamanho')*3.4;
    return <ellipse key={i} cx={x} cy={y} rx={tamanho} ry={tamanho*.49} fill={i%4?'#daa278':'#a9a4a2'} opacity={Math.sin(a*Math.PI)*(.18+n(i,'brasa')*.51)*forca}/>;
  })}</g>;
}

function Poeira({t,x=360,y=1010,intensidade=1}: {t:number;x?:number;y?:number;intensidade?:number}) {
  if(t<0 || t>3.5) return null;
  return <g filter="url(#e-medio)">{Array.from({length:28},(_,i)=>{
    const p=Math.max(0,t-n(i,'atraso')*.27);
    return <ellipse key={i} cx={x+(n(i,'dir')-.5)*(90+p*420)} cy={y-p*(30+n(i,'poeira')*85)} rx={p*(20+n(i,'tamp')*77)+5} ry={p*(11+n(i,'tamv')*44)+3} fill={i%2?'#a08779':'#897a75'} opacity={Math.sin(Math.PI*Math.min(1,p/3.5))*.35*intensidade}/>;
  })}</g>;
}

function Demonio({t,metade='inteiro',olhos=true}: {t:number;metade?:string;olhos?:boolean}) {
  const move=Math.sin(t*4)*4;
  return <g>
    {metade!=='baixo' && <>
      <path d="M-100-102-67-184-39-198-56-254-15-225 16-229 46-272 48-218 83-197 97-146 80-112 34-83-49-76Z" fill="#221f2c" stroke="#48424d" strokeWidth="3"/>
      <path d={`M-77-153-130-132-171 ${-85+move} -151-68-106-109-62-90M67-163l51 14 54 79-21 8-49-58-46 19`} fill="#272330" stroke="#514752" strokeWidth="3"/>
      <path d="M-52-190q55-44 103 1L27-154l-55 12Z" fill="#332934"/>
      {olhos&&<g fill="#bc5f59" stroke="#ed9b81" strokeWidth="2"><path d="M-41-187l28 10-26 1Zm54 10 28-13-2 12Z"/></g>}
    </>}
    {metade!=='cima' && <path d={`M-62-103Q-15-133 55-103l29 52 34 ${-8+move} -26 9-46-27-43-29-33 26-77 39-26-9 57-42Z`} fill="#292431" stroke="#514752" strokeWidth="3"/>}
  </g>;
}

function Combate({t}: {t:number}) {
  const marcha=ease(r(t,3.13,4.5));
  const defesa=ease(r(t,1.16,1.93))*(1-ease(r(t,2.14,2.74)));
  const prepara=ease(r(t,4.42,5.42));
  const arco=ease(r(t,5.4,6.18));
  const recupera=ease(r(t,6.58,7.67));
  const x=135+marcha*116+ease(r(t,5.43,6))*29-defesa*19;
  const braco=-12-defesa*46+prepara*(44-108*arco)*(1-recupera);
  const lamina=144-defesa*93+prepara*(-175+169*arco)*(1-recupera);
  const lanca=ease(r(t,1.1,2));
  const recua=ease(r(t,2.02,2.77));
  const volta=ease(r(t,5,6));
  const cai=ease(r(t,6,7.02));
  const demX=557-144*lanca+103*recua-54*volta+110*cai;
  const demY=1031-105*lanca*(1-recua)-74*Math.sin(volta*Math.PI)+30*cai;
  return <>
    <ellipse cx={x+23} cy="1047" rx="104" ry="21" fill="#2b2630" opacity=".67"/>
    <ellipse cx={demX} cy="1042" rx="83" ry="16" fill="#312831" opacity=".65"/>
    <g transform={`translate(${x} ${1038+14*defesa}) rotate(${-8*defesa+10*arco*(1-recupera)} 0 -195) scale(1.01)`}>
      <Guerreiro t={t} perfil braco={braco} lamina={lamina} passo={Math.sin(marcha*4*Math.PI)*.75}/>
    </g>
    <g transform={`translate(${demX} ${demY}) rotate(${-19*lanca*(1-recua)+86*cai}) scale(${.90-.14*cai})`} opacity={1- .92*ease(r(t,7.05,9.25))}>
      <Demonio t={t} olhos={t<6.2}/>
    </g>
    {t>=5.67&&t<6.29&&<path d="M239 748Q417 585 633 798Q437 698 239 748Z" fill="#d4c2ad" opacity={.78*Math.sin(Math.PI*r(t,5.67,6.29))}/>}
    {[2,6].map((marca,j)=>{
      const d=t-marca;
      if(d<0||d>.7) return null;
      const cx=j?445:384; const cy=j?813:737;
      return <g key={marca} opacity={1-r(d,.02,.7)}>
        <ellipse cx={cx} cy={cy} rx={49-d*60} ry="12" fill="#e5bc89" opacity={Math.max(0,1-d*7)}/>
        {Array.from({length:21},(_,i)=>{const a=n(i,`faisca-a${j}`)*Math.PI*2;const v=72+n(i,`faisca-v${j}`)*289;const dx=Math.cos(a)*v;const dy=Math.sin(a)*v;return <path key={i} d={`M${cx+dx*d} ${cy+dy*d+180*d*d}l${dx*.047} ${dy*.047}`} stroke={i%3?'#e1a475':'#ead5aa'} strokeWidth={1+n(i,'espessura')*4} strokeLinecap="round"/>;})}
      </g>;
    })}
    <Poeira t={t-2} x={165} y={1048} intensidade={.63}/>
    <Poeira t={t-6.56} x={570} y={1033} intensidade={.9}/>
  </>;
}

// params:
//   modo  rosto | revelacao | perfil | salto | ameaca | duelo | brasas | combate (10 s)
export default function EpicoRuinas({params}:PropsCena) {
  const frame=useCurrentFrame(); const {fps}=useVideoConfig(); const t=frame/fps;
  const modo=txt(params,'modo','revelacao');
  const salto=modo==='salto'; const revelacao=modo==='revelacao'; const rosto=modo==='rosto'; const perfil=modo==='perfil'; const duelo=modo==='duelo'; const brasas=modo==='brasas';
  const pulo=ease(r(t,.58,3)); const ar=salto ? Math.sin(Math.PI*pulo)*355 : 0;
  const corte=1.89;
  const avanca=ease(r(t,.55,3.0));
  const susp=ease(r(t,0,corte));
  const ataque=ease(r(t,.65,corte));
  const faseCorte=r(t,corte,3.09);
  const giro=duelo ? ease(r(t,1.13,2.12)) : 0;
  const ferida=duelo&&t>=corte;
  const poeira=salto?t-3:duelo?t-3.09:brasas?t-3.5:-1;
  const combate=modo==='combate';
  const foco=combate ? (t<1.25 ? 1.17 : t>=4.35 && t<5.39 ? 1.11 : 1) : 1;
  return <svg width="100%" height="100%" viewBox={combate?`${(720-720/foco)*.36} ${(1280-1280/foco)*.72} ${720/foco} ${1280/foco}`:'0 0 720 1280'} style={{display:'block'}}>
    <defs>
      <linearGradient id="e-ceu" x2=".25" y2="1"><stop stopColor="#343643"/><stop offset=".62" stopColor="#9b827e"/><stop offset="1" stopColor="#5c4b51"/></linearGradient>
      <linearGradient id="e-terra" x2="0" y2="1"><stop stopColor="#776363"/><stop offset=".45" stopColor="#594b4d"/><stop offset="1" stopColor="#332f38"/></linearGradient>
      <linearGradient id="e-pele" x2="1" y2=".56"><stop stopColor="#c49b83"/><stop offset=".55" stopColor="#a17868"/><stop offset="1" stopColor="#685452"/></linearGradient>
      <linearGradient id="e-cabelo" x2=".75" y2="1"><stop stopColor="#c28669"/><stop offset=".5" stopColor="#905443"/><stop offset="1" stopColor="#50373a"/></linearGradient>
      <linearGradient id="e-barba" x2="1" y2=".8"><stop stopColor="#90604e"/><stop offset=".51" stopColor="#774d42"/><stop offset="1" stopColor="#47363a"/></linearGradient>
      <linearGradient id="e-ferro" x2=".85" y2=".8"><stop stopColor="#536071"/><stop offset=".33" stopColor="#292e3b"/><stop offset=".67" stopColor="#191b23"/><stop offset="1" stopColor="#3d4c62"/></linearGradient>
      <linearGradient id="e-lamina" x2="1" y2="0"><stop stopColor="#82939e"/><stop offset=".47" stopColor="#333c4b"/><stop offset=".56" stopColor="#697b8f"/><stop offset="1" stopColor="#bbc1bf"/></linearGradient>
      <radialGradient id="e-vinheta"><stop offset=".27" stopColor="#2b2531" stopOpacity="0"/><stop offset="1" stopColor="#211d2c" stopOpacity=".56"/></radialGradient>
      <filter id="e-longe"><feGaussianBlur stdDeviation="10"/></filter><filter id="e-medio"><feGaussianBlur stdDeviation="4"/></filter><filter id="e-fumaca"><feGaussianBlur stdDeviation="17"/></filter>
    </defs>
    <Vila t={t} panorama={revelacao?220*(1-ease(r(t,0,7.6))):0} detalhe={!(revelacao||rosto||perfil)}/>
    {combate && <Combate t={t}/>}
    {rosto && <g transform={`translate(${360+Math.sin(t)*2} ${1610+t*4}) scale(${4.12+t*.035})`}><Guerreiro t={t} joelho={1}/></g>}
    {revelacao && <>
      <path d={`M-8 ${923+t*9} 148 ${868+t*9} 283 ${898+t*8} 371 ${864+t*8} 531 ${924+t*7} 728 ${889+t*6}V1280H-8Z`} fill="#39333c"/>
      <g transform={`translate(360 ${1215+t*13}) scale(${1.65-t*.032})`}><Guerreiro t={t} costas joelho={1}/><path d="M-106-112-85-196 41-230 111-178 118-90 100-16 64-35 34 4-12-10-44 5-79-27-114-28Z" fill="#262630" opacity=".69"/></g>
    </>}
    {perfil && <>
      <ellipse cx="319" cy="1116" rx="213" ry="30" fill="#302c32" opacity=".56"/>
      <g transform={`translate(310 1026) scale(1.47)`}><Guerreiro t={t} perfil joelho={1-ease(r(t,5.15,6))*.32} mao={ease(r(t,3.25,4.75))*.72}/></g>
      <EspadaObs x={449-ease(r(t,3.3,4.65))*38} y={1013-ease(r(t,3.3,4.65))*142} angulo={-81+ease(r(t,3.3,4.65))*39}/>
      <path d="M0 1128Q258 1140 720 1149v131H0Z" fill="#494047" opacity=".50"/>
    </>}
    {salto && <>
      <ellipse cx={175+pulo*185} cy="1032" rx={76+ar*.14} ry="16" fill="#342e38" opacity={.65-ar*.0011}/>
      <g transform={`translate(${175+pulo*185} ${1032-ar}) rotate(${-17*Math.sin(pulo*Math.PI)} 0 -200) scale(${.82+pulo*.30})`}><Guerreiro t={t} perfil joelho={t<3 ? .64-Math.sin(pulo*Math.PI)*.27 : .66*(1-ease(r(t,3.1,4.5)))} mao={.85}/><EspadaObs x={145} y={-190} angulo={70-Math.sin(pulo*Math.PI)*50}/></g>
      <Poeira t={t-.58} x={168} y={1031} intensidade={.50}/>
    </>}
    {modo==='ameaca'&&<>
      <g transform="translate(221 1110) scale(1.28)"><Guerreiro t={t} perfil mao={.48}/><EspadaObs x={129} y={-190} angulo={129}/></g>
      {t>2.2&&<g transform={`translate(${622-115*ease(r(t,5.6,7))} ${972-112*ease(r(t,6.15,7))}) scale(${.47+ease(r(t,5.6,7))*.25})`} opacity={.45+.55*ease(r(t,2.2,4))}><Demonio t={t}/></g>}
    </>}
    {duelo&&<>
      <g transform={`translate(${233+susp*83} 1050) scale(1.08)`}><Guerreiro t={t} perfil mao={.75} golpe={giro}/></g>
      <EspadaObs x={311+giro*98} y={827-giro*70} angulo={150-giro*245}/>
      {!ferida ? <g transform={`translate(${621-ataque*229} ${931-ataque*106}) rotate(${-ataque*20}) scale(.83)`}><Demonio t={t}/></g> : <>
        <g transform={`translate(${393+faseCorte*143} ${825-82*Math.sin(faseCorte*Math.PI)+211*faseCorte*faseCorte}) rotate(${faseCorte*76}) scale(.81)`}><Demonio t={t} metade="cima" olhos={t<2.42}/></g>
        <g transform={`translate(${399+faseCorte*56} ${825+214*faseCorte*faseCorte}) rotate(${-faseCorte*37}) scale(.81)`}><Demonio t={t} metade="baixo" olhos={false}/></g>
        {t<corte+.44&&<g opacity={1-r(t,corte,corte+.44)}><path d="M185 817Q467 674 630 753Q406 728 185 817Z" fill="#cdc1ab"/>{Array.from({length:21},(_,i)=><circle key={i} cx={396+(n(i,'corte-x')-.5)*faseCorte*590} cy={787+(n(i,'corte-y')-.5)*faseCorte*400} r={1+n(i,'corte-r')*4} fill={i%3?'#4a3642':'#d2a182'}/>)}</g>}
      </>}
    </>}
    {brasas&&<>
      <g transform="translate(517 1085) rotate(79) scale(.74)"><Demonio t={0} metade="baixo" olhos={false}/></g>
      <g transform={`translate(${476+(t>3.5?8:0)} ${1062+(t>3.5?15:0)}) rotate(-83) scale(.47)`}><Demonio t={0} metade="cima" olhos={false}/></g>
      <g transform={`translate(${200+avanca*188} 1043) scale(1.15)`}><Guerreiro t={t} perfil passo={Math.sin(avanca*8*Math.PI)*.75} mao={.39} pisa={Math.sin(r(t,2.85,4.18)*Math.PI)*.93}/><EspadaObs x={128} y={-175} angulo={135}/></g>
      {t>=3 && t<4.24 && <g transform={`translate(475 ${1060-71*(1-ease(r(t,3.21,3.5)))})`}><path d="M-63-107l35-10 38 85 26 13 14 13-4 9H-17L-31-27Z" fill="url(#e-ferro)" stroke="#454751" strokeWidth="3"/><path d="M-48-79l27-8m-18 25 27-8m-18 26 24-10m-7 42 53 2" fill="none" stroke="#78808b" strokeWidth="2.6" opacity=".66"/></g>}
      {t>4.1&&<g opacity={1-r(t,5.3,6.0)} transform={`translate(360 ${667-(t-4.1)*5})`} fill="#c8b0a0" fontFamily="DejaVu Serif, serif" textAnchor="middle" letterSpacing="9"><text y="-207" fontSize="21">A VILA DE CINZAS</text></g>}
    </>}
    <Poeira t={poeira} x={brasas?432:duelo?522:365} y={1035}/><Brasas t={t+(rosto?1:0)}/><rect width="720" height="1280" fill="url(#e-vinheta)"/>
  </svg>;
}
