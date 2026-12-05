import {random, useCurrentFrame, useVideoConfig} from 'remotion';
import {lista, num, txt, type Exemplo, type PropsCena} from '../lib/params.ts';

export const exemplo: Exemplo = {descricao: 'Colosso imóvel na neblina: diretiva, diagrama e rádio, varanda, dashcam, foto e balanço em 2D.', segundos: 15, params: {modo:'varanda'}};
const fonte = 'DejaVu Sans Mono, monospace';
const r = (t:number,a:number,b:number) => Math.min(1,Math.max(0,(t-a)/(b-a)));
const ease = (p:number) => p*p*(3-2*p);
const arvores = Array.from({length:46}, (_,i) => [i*24-18, 330+random(`5-t-${i}`)*116, 18+random(`5-h-${i}`)*48]);
const ficha = ['MORPHOLOGY: STATIONARY COLOSSAL SILHOUETTE (>400M).','VECTOR: DREAD / GRIEF / EUPHORIA / PANIC.','LIMITATION: NO PURSUIT. REQUIRES HORIZON LINE-OF-SIGHT.'];

function Vale005({t, abre, evidencia=false}: {t:number; abre:number; evidencia?:boolean}) {
  const fog = ease(r(t,abre,abre+2.6));
  return <>
    <path d="M0 0H1020V510H0Z" fill="#abaeb0"/>
    <path d="M0 327 146 244 235 279 373 207 455 282 590 250 714 210 845 278 932 219 1020 268V470H0Z" fill="#8e9296"/>
    {/* A silhueta fica presa ao horizonte; somente as camadas de neblina se movem. */}
    {!evidencia && <path d="M584 350 589 244 585 165 588 95 575 39H628L624 103 634 178 626 252 625 351Z" fill="#777b80" opacity=".32" filter="url(#s5-colosso)"/>}
    <path d="M0 306 135 298 213 337 334 322 438 353 567 332 695 349 800 319 930 323 1020 298V480H0Z" fill="#696e72"/>
    {arvores.map(([x,y,h],i)=><path key={i} d={`M${x} ${y-h}l${9+h*.17} ${h}h${-18-h*.34}Z`} fill={i%2?'#42484d':'#51565b'}/>)}
    <g filter="url(#s5-bruma)" fill="#d6d7d8">
      <path d="M-30 0H1050V106Q824 128 637 91T320 101Q138 147-30 111Z" opacity=".84"/>
      <ellipse cx={620+(evidencia?0:fog*500)} cy="208" rx="379" ry="131" opacity={.98-.81*fog}/>
      <ellipse cx={570+(evidencia?0:45*Math.sin(t*.38))} cy="341" rx="565" ry="44" opacity=".7"/>
      <ellipse cx={120+(evidencia?0:((t*22)%240))} cy="273" rx="285" ry="53" opacity=".32"/>
    </g>
  </>;
}

function Busto({operadora,ativo,t}: {operadora?:boolean;ativo:boolean;t:number}) {
  const c=ativo?(operadora?'#b8d1de':'#ead4b2'):'#636974';
  return <g fill="none" stroke={c} strokeWidth="3">
    <path d="M-29 40q7-29 28-29 24 0 30 29Z"/><path d="M-16-17q1-18 17-18 19 1 19 18L17 1 7 10H-6L-14 2Z"/>
    {operadora&&<path d="M-21-10v-8q0-21 22-21 23 0 23 21V1l-12 4m-33-20v15m45-15v15"/>}
    <path d={Array.from({length:44},(_,i)=>`${i?'L':'M'}${58+i*3.2} ${13+(ativo?20*Math.sin(i*1.5+t*17)*Math.sin(i*.21+t*6):0)}`).join(' ')} strokeWidth="2"/>
  </g>;
}

// params:
//   modo  diretiva | radio | varanda | carro | foto | baixas | resumo
//   turnos  segundos locais de início das falas no diagrama
//   radio_fim  segundo local em que as ondas param
//   trecho  deslocamento temporal para extrair um trecho da dashcam
export default function Specimen005({params}: PropsCena) {
  const f=useCurrentFrame(); const {fps}=useVideoConfig(); const t=f/fps+num(params,'trecho',0);
  const modo=txt(params,'modo','varanda');
  const foto=modo==='foto'; const carro=modo==='carro';
  if(modo==='resumo') return <svg width="100%" height="100%" viewBox="0 0 1020 765" style={{background:'#142442'}} fontFamily={fonte}>
    <rect x="42" y="92" width="936" height="56" fill="#733237"/><text x="65" y="128" fill="#efe5dc" fontSize="23">FCCDB // INTERNAL LEDGER — RECORD #005</text>
    <text x="65" y="252" fill="#c9d3d8" fontSize="24">CONFIRMED CIVILIAN CASUALTIES · 1985–1994</text>
    <text x="63" y="362" fill="#ead5b2" fontWeight="bold" fontSize="86">{'52,108'.slice(0, Math.max(0, Math.floor((t-.36)*8)+1))}</text>
    <path d="M65 414H941" stroke="#889096" strokeWidth="2"/>
    {t>=2.2&&<text x="65" y="501" fill="#f0e4dc" fontSize="28">“TELL THEM IT WAS A PANIC ATTACK.”</text>}
    {t>=5.6&&<text x="65" y="642" fill="#e09595" fontSize="20">NEXT FILE: SPECIMEN #006</text>}
  </svg>;
  const texto = modo==='diretiva' ? [
    ['PUBLIC DISINFORMATION TERM','ACUTE PANIC DISORDER / SPONTANEOUS ANXIETY'],
    ['NOTICE: 1988 DIRECTIVE REVOKED','RATIONAL SELF-ASSESSMENT DURING FOG EVENTS'],
    ['NEW DIRECTIVE','YOUR EMOTIONS ARE NOT YOURS. BREAK HORIZON LINE-OF-SIGHT IMMEDIATELY.'],
  ] : [
    ['RECORD #005 CONCLUDED','NO PHYSICAL CONTACT. 100% OF RECORDED FATALITIES WERE SELF-INFLICTED.'],
    ['1988 DIRECTIVE REVIEW','2,840 FATALITIES BEFORE REVOCATION.'],
    ['CONFIRMED CIVILIAN CASUALTIES (1985–1994)', '52,108'.slice(0,Math.min(6,Math.max(0,Math.floor((t-4.2)*7)+1)))],
    ['OFFICIAL PUBLIC CAUSE','ACUTE PANIC ATTACK / UNEXPLAINED SUICIDE.'],
    ['DIRECTIVE','“THE PEOPLE CAN NEVER KNOW ABOUT THIS. TELL THEM IT’S JUST ANXIETY.”'],
  ];
  if(modo==='diretiva'||modo==='baixas') return <svg width="100%" height="100%" viewBox="0 0 1020 765" style={{background:'#142442'}}>
    <rect x="32" y="48" width="956" height="49" fill="#733237"/>
    <text x="51" y="81" fontFamily={fonte} fontWeight="bold" fontSize="23" fill="#fff">{modo==='diretiva'?'FEDERAL CONTAINMENT & CIVIL DEFENSE BUREAU':'CLASSIFIED INTERNAL LEDGER — LEVEL 5 CLEARANCE ONLY'}</text>
    <foreignObject x="54" y="123" width="917" height="568"><div style={{fontFamily:fonte,color:'#dce5f0'}}>{texto.map(([rotulo,linha],i)=>{
      const em=(modo==='diretiva'?[0,0,2.9]:[0,1.75,4.2,5.6,7])[i];
      return <div key={rotulo} style={{visibility:t>=em?'visible':'hidden',marginBottom:22}}><div style={{fontWeight:700,fontSize:21,color:'#e19494'}}>{rotulo}</div><div style={{fontWeight:700,fontSize:i===2&&modo==='baixas'?47:28,lineHeight:1.16}}>{linha}</div></div>;
    })}<div style={{fontSize:16,color:'#adbdd1',visibility:modo==='baixas'&&t>=11?'visible':'hidden'}}>NEXT FILE: SPECIMEN #006</div></div></foreignObject>
  </svg>;
  if(modo==='radio') {
    const turnos=lista(params,'turnos',[.85,6,10,15]);
    const turno=turnos.reduce((a,x,i)=>t>=x?i:a,-1);
    const ativo=t<num(params,'radio_fim',20);
    return <svg width="100%" height="100%" viewBox="0 0 1020 765" style={{background:'#080b10'}} fontFamily={fonte}>
      <g fill="#d9e3eb" fontSize="19">{ficha.map((l,i)=><text key={l} x="46" y={67+i*37}>{l}</text>)}</g>
      <g fill="none" stroke="#a3a9b2" strokeWidth="3"><path d="M56 426 91 357 157 381 213 288 259 350 310 367 372 429H922"/><path d="M210 326l8-126 26-5-1 126Z" fill="#bcbfc6"/><path d="M520 419l12-29h61l20 31m-103 2h106"/><circle cx="535" cy="430" r="9"/><circle cx="594" cy="430" r="9"/><path d="M753 427V316l79-49 77 49v109Z"/><path d="M769 420V327h122v93Z"/></g>
      {[0,1,2].map(i=><path key={i} d={`M245 ${263+i*23} 565 ${389+i*5}`} stroke="#e36a6d" strokeWidth="3" strokeDasharray="14 10" strokeDashoffset={-t*32+i*7}/>)}
      <g fill="#e88486" fontSize="19"><text x="253" y="217">&gt;400M EST. HEIGHT</text><text x="385" y="478">EXPOSURE ZONE — 12 KM RADIUS</text></g>
      <text x="746" y="237" fill="#c2ced4" fontSize="17">INDOOR SHELTER</text><text x="774" y="374" fill="#c2ced4" fontSize="15">SIGNAL BLOCKED</text>
      <g transform="translate(108 575)"><Busto ativo={turno>=0&&turno%2===0&&ativo} t={t}/><text x="-42" y="77" fill="#ead4b2" fontSize="17">CALLER // LINE 01</text></g>
      <g transform="translate(592 575)"><Busto operadora ativo={turno>=0&&turno%2===1&&ativo} t={t}/><text x="-36" y="77" fill="#b8d1de" fontSize="17">FCCDB DISPATCHER</text></g>
      <text x="48" y="717" fill="#d1d7e0" fontSize="18">AUDIO EXHIBIT #005-911 // HIGHWAY 42 OVERLOOK — 05:51 PM</text>
    </svg>;
  }
  const olharBaixo=carro && num(params,'trecho',0)===0?ease(r(t,5.88,6.12))*(1-ease(r(t,7.22,7.49))):0;
  const panico=carro?ease(r(t,3.76,4.19))*(1-olharBaixo):0;
  const sair=carro?ease(r(t,14.55,16.35)):0;
  const porta=foto?1:carro?ease(r(t,14,14.46)):0;
  const pega=ease(r(t,7.55,8.38));
  const rec1= Math.sin(Math.PI*r(t,8.88,9.55)); const rec2=Math.sin(Math.PI*r(t,10.18,11.24));
  const hx=388+87*pega+panico*Math.sin(t*32)*7;
  const hy=532+31*pega+panico*Math.cos(t*45)*6;
  const keyX=hx+18+12*(rec1+rec2);
  const keyY=hy-8+83*rec1+150*ease(r(t,10.25,10.88));
  const corrida=Math.sin(t*21);
  const neve=carro&&t>=19.55;
  return <svg width="100%" height="100%" viewBox="0 0 1020 765" style={{background:'#141617'}} fontFamily={fonte}>
    <defs><filter id="s5-colosso" x="-30%" width="160%"><feGaussianBlur stdDeviation="3.2"/></filter><filter id="s5-bruma" x="-30%" y="-40%" width="160%" height="180%"><feGaussianBlur stdDeviation="24"/></filter><clipPath id="s5-vidro"><path d="M85 118Q479 96 937 124L981 501H55Z"/></clipPath></defs>
    <g clipPath={carro?'url(#s5-vidro)':undefined}><Vale005 t={t} abre={carro?3.5:2.7} evidencia={foto}/></g>
    {!carro&&!foto&&<g stroke="#434547" strokeWidth="12" opacity=".87"><path d="M0 530H1020M0 610H1020M82 530V765M896 530V765"/></g>}
    {carro&&<>
      <path d="M0 0H1020V115Q494 78 0 121Z" fill="#262829"/>
      <path d="M0 0H54L114 470 57 507 0 396ZM950 0h70v580l-57-72-50-368Z" fill="#313437"/>
      <path d="M0 485Q410 444 1020 492V765H0Z" fill="#34373c" stroke="#737778" strokeWidth="5"/>
      <path d="M167 495h274v78H164Z" fill="#212427" stroke="#5d6266" strokeWidth="4"/>
      {[218,295,375].map(x=><path key={x} d={`M${x-19} 547a19 19 0 0 1 38 0m-19 0 10-13`} stroke="#b0b1a8" strokeWidth="2" fill="none"/>)}
      <g fill="none" stroke="#1a1c20" strokeWidth="22"><circle cx="297" cy="605" r="112"/><path d="M185 592 299 615 399 591M299 615v98"/></g><circle cx="297" cy="605" r="110" fill="none" stroke="#737579" strokeWidth="3"/>
      <circle cx="473" cy="550" r="14" fill="#1c1e20" stroke="#9a9b97" strokeWidth="4"/><path d="M467 550h13" stroke="#979b96" strokeWidth="3"/>
      {t<14.2&&<g fill="#aba8a3" stroke="#47494c" strokeWidth="4"><path d={`M93 765 162 ${586+panico*Math.sin(t*46)*10}q13-16 29-5l13 24-28 25-25 139Z`}/><path d={`M${hx+44} 765 ${hx-11} ${hy+36}l-4-28 17-13 23 7 7 19-14 17 80 227Z`}/><path d={`M${hx+2} ${hy+9}l20-8m-16 16 21-8`} fill="none"/></g>}
      {t>=7.65&&<g transform={`translate(${t>=10.88?510:keyX} ${keyY}) rotate(${pega*30+rec1*68+rec2*105})`} fill="none" stroke="#d0cec3" strokeWidth="4"><circle r="8"/><path d="M7 0h26v8h-8v-4h-8"/></g>}
      {porta>0&&<g transform={`translate(${-porta*85} 0)`}><path d="M24 322 172 389 200 700 8 739Z" fill="#55585b" stroke="#9a9b97" strokeWidth="6"/><path d="M41 366 141 407 156 478 49 451Z" fill="#868a8d"/><path d="M71 511h50" stroke="#252628" strokeWidth="8"/></g>}
      {t>=14.36&&sair<1&&<g transform={`translate(${89+sair*264} ${471-sair*37}) scale(${1.5-sair*1.1})`} opacity={1-r(sair,.84,1)}><path d="M-10-24H11L13 11H-13Z" fill="#272829"/><circle cx="5" cy="-34" r="9" fill="#595858"/><path d={`M-9 4l${-10+corrida*15} 29M8 4l${16-corrida*15} 29M-9-18l${-10-corrida*10} 19M10-18l${12+corrida*10} 17`} fill="none" stroke="#303132" strokeWidth="6"/></g>}
    </>}
    {foto&&<>
      <path d="M0 456 1020 405V765H0Z" fill="#565b5e"/><path d="M0 573 1020 470" stroke="#a4a5a1" strokeWidth="9"/>
      <path d="M264 568 330 481 483 453 598 490 682 536v75H243Z" fill="#3e4447" stroke="#272a2c" strokeWidth="6"/>
      <path d="M345 487 478 466 562 499 338 516Z" fill="#777c7e"/>
      <path d="M453 519 383 491 331 542 329 606 419 580Z" fill="#686b6d" stroke="#262829" strokeWidth="6"/>
      <path d="M418 550h37l12 41h-59Z" fill="#202327"/><path d="M427 572h19l4 5" stroke="#e6e1c4" strokeWidth="4"/><circle cx="427" cy="572" r="5" fill="none" stroke="#e6e1c4" strokeWidth="2"/>
      <path d="M657 539 1020 475v142l-363-29" fill="#dbd9bc" opacity=".55" filter="url(#s5-bruma)"/><path d="M640 547h40v32h-40Z" fill="#eee7c9"/>
      {[310,598].map(x=><circle key={x} cx={x} cy="618" r="39" fill="#242627" stroke="#626564" strokeWidth="8"/>)}
      {t<.22&&<rect width="1020" height="765" fill="#fff" opacity={1-r(t,0,.22)}/>}
    </>}
    {carro&&olharBaixo>0&&<g opacity={olharBaixo}>
      <rect width="1020" height="765" fill="#232629"/>
      <path d="M0 29Q326 146 1020 27V230Q483 323 0 197Z" fill="#383c40" stroke="#686e71" strokeWidth="6"/>
      <path d="M221 279 773 279 905 765H78Z" fill="#484b4d" stroke="#777b7c" strokeWidth="4"/>
      <path d="M253 319H743M231 375H762M208 432H782M184 500H803M157 574H826M129 649H851" stroke="#36383a" strokeWidth="10"/>
      <path d={`M143 765l32-89q61-22 164 3l35 86M668 765l23-86q83-29 158-3l38 89`} fill="#272a2d" stroke="#5d6162" strokeWidth="6"/>
      <path d="M754 247h77v111h-77Z" fill="#2c2d2d" stroke="#636667" strokeWidth="5"/><path d="M778 266v77m20-77v77" stroke="#464949" strokeWidth="4"/>
    </g>}
    <rect x="25" y="25" width="970" height="44" fill="#12161b" opacity=".82"/><text x="46" y="55" fontSize="21" fill="#e2e2dd">{foto?'EVIDENCE #005-F // HIGHWAY 42 RECOVERY — 07:10 AM':carro?'FEED B // HIGHWAY 42 DASHCAM — 05:53 PM':'FEED A // HIGH-RISE BALCONY — 05:52 PM'}</text>
    {neve&&Array.from({length:42},(_,i)=><rect key={i} x="0" y={random(`5-ny-${f}-${i}`)*765} width="1020" height={3+random(`5-h-${f}-${i}`)*21} fill={i%2?'#dadade':'#212226'} opacity=".79"/>)}
  </svg>;
}
