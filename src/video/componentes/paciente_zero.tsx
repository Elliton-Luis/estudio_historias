// "O Paciente Zero" (ou A Dobra): entidade humanoide em P&B de baixissima resolucao.
// Roupa folgada cinza-clara / pele flacida, sem rosto definido (cavidade escura como manequim derretido),
// articulacoes invertidas nos joelhos e cotovelos; nas fases proximas, caminha de quatro com o tronco
// virado para cima (estilo "aranha") pelo teto e paredes, movendo-se apenas nas travadas da camera.
// Bloco reutilizavel (nao e cena).

export const quadroTravado = (frame: number, fps: number, intervaloSeg = 2): number => {
  const passo = Math.max(1, Math.round(fps * intervaloSeg));
  return Math.floor(frame / passo);
};

// 1) Figura parada no fundo do corredor, de costas para a camera.
//    Roupa folgada cinza-clara / pele flacida caida, ombros desnivelados, bracos longos demais.
export const PacienteCostas: React.FC<{
  x: number;
  y: number;
  escala?: number;
  salto?: number;
  luz?: number;
}> = ({ x, y, escala = 1, salto = 0, luz = 1 }) => {
  const tombo = salto % 2 === 0 ? -1.5 : 3;
  const contrai = salto >= 2 ? 1.03 : 1;
  const op = Math.max(0.28, Math.min(1, luz * 1.15));

  return (
    <g transform={`translate(${x} ${y}) scale(${escala * contrai} ${escala})`} opacity={op}>
      <defs>
        <linearGradient id="pz-costas-pano" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#bdbdbd" />
          <stop offset="55%" stopColor="#8c8c8c" />
          <stop offset="100%" stopColor="#4c4c4c" />
        </linearGradient>
      </defs>

      {/* sombra alongada no piso vinda da fluorescente atras */}
      <ellipse cx={0} cy={8} rx={48} ry={14} fill="#000" opacity={0.82} />
      <polygon points="-26,6 26,6 68,125 -68,125" fill="#000" opacity={0.48} />

      {/* pernas magras saindo da barra da roupa, joelhos levemente tortos para fora */}
      <path d="M -20 -138 L -30 -70 L -18 6 L -7 6 L -15 -68 L -5 -138 Z" fill="#686868" />
      <path d="M 20 -138 L 30 -70 L 18 6 L 7 6 L 15 -68 L 5 -138 Z" fill="#5e5e5e" />

      {/* bracos compridos demais pendendo ao lado com cotovelos sutilmente invertidos */}
      <path d="M -40 -280 L -60 -192 L -46 -98 L -34 -102 L -45 -190 L -27 -268 Z" fill="#9a9a9a" />
      <path d="M 40 -274 L 62 -186 L 48 -92 L 36 -96 L 47 -184 L 28 -262 Z" fill="#8d8d8d" />

      {/* roupa folgada / avental cinza-claro caindo flacido dos ombros caidos */}
      <path
        d="M -42 -282 Q -56 -215 -48 -126 Q -24 -114 0 -124 Q 26 -112 50 -128 Q 56 -215 44 -276 Q 20 -298 0 -296 Q -22 -298 -42 -282 Z"
        fill="url(#pz-costas-pano)"
      />
      {/* dobras verticais suaves do tecido flacido */}
      <path d="M -22 -276 Q -28 -202 -18 -124" stroke="#464646" strokeWidth={5} fill="none" opacity={0.7} />
      <path d="M 4 -286 Q 10 -206 2 -124" stroke="#3c3c3c" strokeWidth={6} fill="none" opacity={0.68} />
      <path d="M 24 -272 Q 30 -200 22 -128" stroke="#484848" strokeWidth={4.5} fill="none" opacity={0.62} />

      {/* nuca e cabeca lisa de costas, levemente tombada */}
      <g transform={`translate(0 -296) rotate(${tombo})`}>
        <rect x={-12} y={-28} width={24} height={32} fill="#727272" />
        <ellipse cx={0} cy={-60} rx={28} ry={39} fill="#a8a8a8" />
        <path d="M -18 -84 Q 0 -95 18 -84 Q 22 -54 11 -28 Q 0 -24 -11 -28 Q -22 -54 -18 -84 Z" fill="#6a6a6a" opacity={0.65} />
      </g>
    </g>
  );
};

// 2) Metade do corredor: tronco ainda de costas, mas a CABECA esta virada 180 graus para tras,
//    encarando a lente com a cavidade facial negra. Joelhos e cotovelos visivelmente invertidos.
export const PacienteVirado: React.FC<{
  x: number;
  y: number;
  escala?: number;
  salto?: number;
  luz?: number;
}> = ({ x, y, escala = 1, salto = 0, luz = 1 }) => {
  const inclinaCabeca = -10 + (salto % 3) * 8;
  const op = Math.max(0.32, Math.min(1, luz * 1.15));

  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`} opacity={op}>
      <defs>
        <linearGradient id="pz-vir-pano" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#c4c4c4" />
          <stop offset="50%" stopColor="#949494" />
          <stop offset="100%" stopColor="#4f4f4f" />
        </linearGradient>
        <radialGradient id="pz-vir-cab" cx="48%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#cfcfcf" />
          <stop offset="70%" stopColor="#969696" />
          <stop offset="100%" stopColor="#4c4c4c" />
        </radialGradient>
        <radialGradient id="pz-vir-cav" cx="50%" cy="48%" r="54%">
          <stop offset="0%" stopColor="#020202" />
          <stop offset="70%" stopColor="#090909" />
          <stop offset="100%" stopColor="#585858" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* sombra projetada para a frente */}
      <ellipse cx={0} cy={12} rx={74} ry={20} fill="#000" opacity={0.82} />
      <polygon points="-46,8 46,8 124,185 -124,185" fill="#000" opacity={0.44} />

      {/* pernas com JOELHOS INVERTIDOS dobrando para tras/fora */}
      <path d="M -24 -158 L -52 -86 L -20 10 L -6 10 L -32 -84 L -8 -155 Z" fill="#6c6c6c" />
      <path d="M 24 -158 L 52 -86 L 20 10 L 6 10 L 32 -84 L 8 -155 Z" fill="#626262" />
      <ellipse cx={-44} cy={-86} rx={10} ry={12} fill="#8a8a8a" />
      <ellipse cx={44} cy={-86} rx={10} ry={12} fill="#7d7d7d" />

      {/* bracos compridos e magros com COTOVELOS INVERTIDOS */}
      <path d="M -46 -318 L -102 -224 L -68 -108 L -53 -114 L -82 -222 L -34 -304 Z" fill="#9c9c9c" />
      <path d="M 46 -312 L 104 -218 L 70 -102 L 55 -108 L 84 -216 L 34 -298 Z" fill="#8e8e8e" />
      {/* dedos compridos pendentes */}
      <path d="M -64 -110 l -13 34 M -58 -109 l -4 38 M -52 -110 l 5 32" stroke="#666666" strokeWidth={4} strokeLinecap="round" />
      <path d="M 66 -104 l 13 34 M 60 -103 l 4 38 M 54 -104 l -5 32" stroke="#5e5e5e" strokeWidth={4} strokeLinecap="round" />

      {/* tronco de costas: roupa folgada cinza-clara com ombros caidos e pregas flacidas */}
      <path
        d="M -48 -324 Q -68 -245 -56 -148 Q -28 -132 -2 -144 Q 26 -130 56 -150 Q 68 -242 48 -318 Q 22 -346 0 -344 Q -24 -346 -48 -324 Z"
        fill="url(#pz-vir-pano)"
      />
      <path d="M -28 -316 Q -34 -232 -22 -148" stroke="#424242" strokeWidth={7} fill="none" opacity={0.7} />
      <path d="M 2 -334 Q 6 -240 -2 -146" stroke="#363636" strokeWidth={8} fill="none" opacity={0.75} />
      <path d="M 28 -312 Q 34 -230 22 -150" stroke="#424242" strokeWidth={6} fill="none" opacity={0.68} />
      <ellipse cx={-20} cy={-284} rx={16} ry={22} fill="#666" opacity={0.45} />
      <ellipse cx={20} cy={-280} rx={16} ry={22} fill="#5e5e5e" opacity={0.45} />

      {/* pescoco retorcido 180 graus */}
      <g transform={`translate(0 -340) rotate(${inclinaCabeca})`}>
        <path d="M -16 8 Q -20 -16 -12 -42 L 12 -42 Q 20 -16 16 8 Z" fill="#707070" />
        <path d="M -13 -8 L 13 -22 M -13 -22 L 11 -34" stroke="#2c2c2c" strokeWidth={4} opacity={0.8} />

        {/* CABECA VIRADA 180 GRAUS ENCARANDO A LENTE: manequim derretido cinza-claro */}
        <path
          d="M -34 -94 Q -40 -58 -24 -34 Q -5 -22 9 -26 Q 31 -35 36 -68 Q 39 -108 16 -122 Q -17 -126 -34 -94 Z"
          fill="url(#pz-vir-cab)"
        />
        {/* cavidade escura profunda onde ficaria a face */}
        <path
          d="M -22 -92 Q -28 -70 -18 -50 Q -3 -38 14 -45 Q 26 -60 21 -86 Q 10 -106 -9 -103 Z"
          fill="url(#pz-vir-cav)"
        />
        <path
          d="M -15 -88 Q -20 -70 -12 -56 Q -2 -47 9 -52 Q 17 -63 14 -82 Q 6 -96 -6 -94 Z"
          fill="#030303"
        />
      </g>
    </g>
  );
};

// 3) Tres metros da camera: agachado NO TETO E PAREDES LATERAIS, tronco virado para cima
//    (estilo "aranha" / ponte invertida), membros longos com articulacoes invertidas cravados nas
//    paredes/teto e a cabeca lisa pendurada encarando a lente.
export const PacienteAranhaTeto: React.FC<{
  salto?: number;
  luz?: number;
}> = ({ salto = 0, luz = 1 }) => {
  // a cada travada de 2 segundos, avanca/contorce de forma seca (sem movimento fluido)
  const passo = Math.min(salto, 5);
  const esc = 0.94 + passo * 0.085;
  const dy = passo * 24;
  const tilt = (passo % 2 === 0 ? -1 : 1) * (2.2 + passo * 0.7);
  const op = Math.max(0.35, Math.min(1, luz * 1.15));

  return (
    <g transform={`translate(540 ${415 + dy}) rotate(${tilt}) scale(${esc}) translate(-540 -415)`} opacity={op}>
      <defs>
        <linearGradient id="pz-ar-tronco" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#6e6e6e" />
          <stop offset="45%" stopColor="#bcbcbc" />
          <stop offset="100%" stopColor="#585858" />
        </linearGradient>
        <radialGradient id="pz-ar-cab" cx="48%" cy="44%" r="58%">
          <stop offset="0%" stopColor="#cecece" />
          <stop offset="68%" stopColor="#929292" />
          <stop offset="100%" stopColor="#3c3c3c" />
        </radialGradient>
        <radialGradient id="pz-ar-cav" cx="50%" cy="48%" r="55%">
          <stop offset="0%" stopColor="#020202" />
          <stop offset="72%" stopColor="#070707" />
          <stop offset="100%" stopColor="#505050" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* sombra projetada no teto atras da criatura */}
      <ellipse cx={540} cy={310} rx={310} ry={115} fill="#000" opacity={0.78} />

      {/* MEMBRO SUPERIOR ESQUERDO (braco fino com cotovelo invertido dobrado para cima, mao na parede esq.) */}
      <path d="M 426 378 L 246 210 L 106 462 L 136 474 L 260 250 L 442 408 Z" fill="#a2a2a2" />
      <path d="M 110 462 l -44 38 M 120 468 l -28 56 M 132 472 l -8 58 M 140 468 l 14 48" stroke="#767676" strokeWidth={9} strokeLinecap="round" />

      {/* MEMBRO SUPERIOR DIREITO (cotovelo invertido, mao cravada na parede direita) */}
      <path d="M 654 378 L 842 218 L 976 476 L 946 488 L 826 256 L 638 408 Z" fill="#949494" />
      <path d="M 972 476 l 42 40 M 962 482 l 24 56 M 948 486 l 4 58 M 940 482 l -16 46" stroke="#6c6c6c" strokeWidth={9} strokeLinecap="round" />

      {/* MEMBRO INFERIOR ESQUERDO (perna fina com joelho invertido cravado no teto/parede esq.) */}
      <path d="M 458 326 L 292 132 L 176 266 L 204 282 L 304 172 L 470 352 Z" fill="#7c7c7c" />
      <circle cx={294} cy={150} r={18} fill="#9e9e9e" />

      {/* MEMBRO INFERIOR DIREITO (perna com joelho invertido cravado no teto/parede dir.) */}
      <path d="M 622 326 L 794 140 L 906 274 L 878 288 L 780 178 L 610 352 Z" fill="#747474" />
      <circle cx={788} cy={156} r={18} fill="#949494" />

      {/* TRONCO VIRADO PARA CIMA (arco estilo aranha, roupa folgada cinza-clara pendendo em pregas) */}
      <path
        d="M 412 356 Q 540 294 668 356 Q 684 426 640 480 Q 596 520 554 504 Q 540 526 518 506 Q 478 524 438 480 Q 396 426 412 356 Z"
        fill="url(#pz-ar-tronco)"
      />
      {/* tecido folgado/pele flacida caindo pela gravidade */}
      <path d="M 446 364 Q 452 442 464 494" stroke="#3c3c3c" strokeWidth={10} fill="none" opacity={0.78} />
      <path d="M 504 342 Q 512 434 500 508" stroke="#323232" strokeWidth={12} fill="none" opacity={0.82} />
      <path d="M 574 342 Q 568 434 580 506" stroke="#363636" strokeWidth={11} fill="none" opacity={0.78} />
      <path d="M 630 364 Q 624 442 612 492" stroke="#3c3c3c" strokeWidth={9} fill="none" opacity={0.72} />
      {/* costelas/ombros sob o pano */}
      <path d="M 476 378 Q 540 352 604 378" stroke="#7c7c7c" strokeWidth={12} fill="none" opacity={0.65} />

      {/* PESCOCO ESTICADO PARA BAIXO E CABECA PENDURADA DE PONTA-CABECA ENCARANDO A LENTE */}
      <g transform={`translate(540 496) rotate(${passo % 2 === 0 ? 5 : -6})`}>
        <path d="M -26 -16 Q -32 42 -22 96 L 22 96 Q 32 42 26 -16 Z" fill="#6e6e6e" />
        <path d="M -20 18 Q 0 30 20 18 M -18 50 Q 0 62 18 50" stroke="#2c2c2c" strokeWidth={5} fill="none" opacity={0.72} />

        {/* cabeca ovalada derretida de ponta-cabeca */}
        <path
          d="M -72 134 Q -80 208 -48 258 Q -8 280 22 268 Q 68 250 76 190 Q 82 122 40 94 Q -26 84 -72 134 Z"
          fill="url(#pz-ar-cab)"
        />
        {/* cavidade escura sem rosto fundida suavemente */}
        <path
          d="M -46 146 Q -56 194 -34 232 Q -6 254 28 238 Q 52 212 46 162 Q 28 124 -12 126 Z"
          fill="url(#pz-ar-cav)"
        />
        <path
          d="M -34 158 Q -40 192 -24 220 Q -3 236 20 222 Q 36 200 32 168 Q 18 140 -10 142 Z"
          fill="#030303"
        />
      </g>
    </g>
  );
};

// 4) O Contato: rosto liso e sem feicoes preenchendo 80% da lente da camera,
//    tao perto que fica desfocado em tons de cinza-claro e preto.
export const PacienteCloseRosto: React.FC<{
  pulso?: number;
}> = ({ pulso = 0 }) => {
  const esc = 1 + pulso * 0.035;
  return (
    <g transform={`translate(540 940) scale(${esc}) translate(-540 -940)`}>
      <defs>
        <radialGradient id="pz-pele" cx="46%" cy="38%" r="62%">
          <stop offset="0%" stopColor="#d8d8d8" />
          <stop offset="48%" stopColor="#a6a6a6" />
          <stop offset="82%" stopColor="#5e5e5e" />
          <stop offset="100%" stopColor="#181818" />
        </radialGradient>
        <radialGradient id="pz-cavidade" cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor="#000000" />
          <stop offset="72%" stopColor="#050505" />
          <stop offset="92%" stopColor="#1e1e1e" />
          <stop offset="100%" stopColor="#525252" stopOpacity={0} />
        </radialGradient>
        <filter id="pz-desfoque" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="11" />
        </filter>
        <filter id="pz-desfoque-leve" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      <g filter="url(#pz-desfoque)">
        {/* ombros / roupa folgada cinza-clara saindo fora do enquadramento na base */}
        <path d="M -80 1980 Q 120 1560 320 1520 L 760 1520 Q 980 1560 1160 1980 Z" fill="#828282" />
        <path d="M 320 1440 L 760 1440 L 720 1740 L 360 1740 Z" fill="#646464" />

        {/* cabeca enorme de manequim derretido ocupando ~80% da lente */}
        <path
          d="M 110 720 Q 90 250 510 190 Q 960 220 970 760 Q 980 1260 770 1520 Q 540 1660 300 1510 Q 115 1270 110 720 Z"
          fill="url(#pz-pele)"
        />
        {/* assimetria de massa derretida nas bochechas/testa */}
        <ellipse cx={270} cy={620} rx={120} ry={260} fill="#cecece" opacity={0.42} />
        <ellipse cx={810} cy={700} rx={110} ry={290} fill="#828282" opacity={0.48} />
        <path d="M 240 1180 Q 380 1420 530 1460 Q 710 1430 830 1200" stroke="#4a4a4a" strokeWidth={46} fill="none" opacity={0.6} />

        {/* grande cavidade escura irregular no lugar da face */}
        <path
          d="M 255 690 Q 225 930 335 1170 Q 495 1345 685 1235 Q 845 1070 815 745 Q 760 515 535 505 Q 310 515 255 690 Z"
          fill="url(#pz-cavidade)"
        />
      </g>

      {/* nucleo escuro bem definido da cavidade para manter impacto imediato */}
      <g filter="url(#pz-desfoque-leve)">
        <path
          d="M 295 720 Q 272 930 368 1130 Q 512 1275 672 1180 Q 792 1035 765 770 Q 710 572 530 564 Q 348 572 295 720 Z"
          fill="#020202"
          opacity={0.96}
        />
        <path d="M 410 1140 Q 405 1290 422 1380" stroke="#141414" strokeWidth={28} strokeLinecap="round" opacity={0.6} />
        <path d="M 615 1120 Q 625 1270 605 1350" stroke="#141414" strokeWidth={22} strokeLinecap="round" opacity={0.55} />
      </g>
    </g>
  );
};
