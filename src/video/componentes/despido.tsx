// "O Usurpador de Pele" (ou O Despido): criatura biologica grotesca de laboratorio medico em P&B
// de alto contraste (iluminacao cirurgica estourada de cima + liquidos pretos tipo piche).
// Bloco reutilizavel (nao e cena).

// 1) Tronco emaciado + bracos invertidos + costelas excessivas + dedos de osso exposto sobre a mesa
export const DespidoTronco: React.FC<{ frame: number }> = ({ frame }) => {
  const brilhoUmido = 0.86 + 0.14 * Math.sin(frame * 0.07);
  return (
    <g>
      <defs>
        <linearGradient id="dp-pele-tronco" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#262626" />
          <stop offset="28%" stopColor="#b0b0b0" />
          <stop offset="50%" stopColor="#f2f2f2" />
          <stop offset="72%" stopColor="#9e9e9e" />
          <stop offset="100%" stopColor="#202020" />
        </linearGradient>
        <radialGradient id="dp-piche" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#040404" />
          <stop offset="70%" stopColor="#0e0e0e" />
          <stop offset="100%" stopColor="#303030" stopOpacity={0} />
        </radialGradient>
        <filter id="dp-organico" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>

      <g filter="url(#dp-organico)">
        {/* manchas de secrecao escura (piche) sob o tronco (deixando o metal claro sob a mao esquerda para leitura dos dedos) */}
        <ellipse cx={540} cy={920} rx={330} ry={560} fill="url(#dp-piche)" opacity={0.78} />
        <path d="M 760 990 Q 860 1050 845 1230 Q 780 1290 725 1170 Z" fill="#0b0b0b" opacity={0.72} />

        {/* BRACOS MUITO LONGOS COM COTOVELOS INVERTIDOS */}
        <path d="M 355 470 L 210 740 L 268 1175 L 306 1170 L 266 752 L 385 520 Z" fill="url(#dp-pele-tronco)" stroke="#141414" strokeWidth={4} />
        <ellipse cx={228} cy={746} rx={32} ry={26} fill="#dadada" stroke="#181818" strokeWidth={3} />
        <path d="M 725 470 L 870 740 L 812 1175 L 774 1170 L 814 752 L 695 520 Z" fill="url(#dp-pele-tronco)" stroke="#141414" strokeWidth={4} />
        <ellipse cx={852} cy={746} rx={32} ry={26} fill="#dadada" stroke="#181818" strokeWidth={3} />

        {/* MAOS COM DEDOS TERMINANDO EM PONTAS DE OSSO EXPOSTO ESCURECIDAS COMO CARVAO */}
        {[
          { cx: 288, lado: -1 },
          { cx: 792, lado: 1 },
        ].map(({ cx, lado }) => (
          <g key={cx} transform={`translate(${cx} 1180)`}>
            <ellipse cx={0} cy={22} rx={38} ry={48} fill="#b6b6b6" stroke="#181818" strokeWidth={4} />
            {[-28, -12, 4, 20, 34].map((dx, i) => {
              const comp = 138 + (i === 2 ? 36 : i === 1 || i === 3 ? 18 : -16);
              const tipX = dx + lado * (i * 5 - 8);
              return (
                <g key={i}>
                  <path d={`M ${dx} 42 L ${tipX} ${42 + comp * 0.56}`} stroke="#d0d0d0" strokeWidth={13} strokeLinecap="round" />
                  <path
                    d={`M ${tipX - 6} ${40 + comp * 0.54} L ${tipX + lado * 4} ${48 + comp} L ${tipX + 6} ${40 + comp * 0.54} Z`}
                    fill="#080808"
                    stroke="#efefef"
                    strokeWidth={2.5}
                  />
                </g>
              );
            })}
          </g>
        ))}

        {/* TRONCO EXTREMAMENTE EMACIADO E ALONGADO */}
        <path
          d="M 355 440 Q 305 680 342 980 Q 372 1260 398 1580 L 682 1580 Q 708 1260 738 980 Q 775 680 725 440 Q 620 385 540 390 Q 460 385 355 440 Z"
          fill="url(#dp-pele-tronco)"
          stroke="#101010"
          strokeWidth={5}
        />

        {/* ESTERNO FINO E 16 PARES DE COSTELAS SALIENTES PRESSIONANDO A PELE FINA */}
        <line x1={540} y1={430} x2={540} y2={1195} stroke="#ffffff" strokeWidth={13} opacity={0.82 * brilhoUmido} />
        <line x1={540} y1={430} x2={540} y2={1195} stroke="#1a1a1a" strokeWidth={3} opacity={0.7} />
        {Array.from({ length: 16 }, (_, i) => {
          const y = 468 + i * 44;
          const w = 165 - Math.abs(i - 6) * 5.5;
          return (
            <g key={i}>
              <path d={`M 532 ${y + 9} Q ${540 - w * 0.58} ${y + 22} ${540 - w} ${y + 4}`} stroke="#0c0c0c" strokeWidth={11} fill="none" strokeLinecap="round" opacity={0.88} />
              <path d={`M 548 ${y + 9} Q ${540 + w * 0.58} ${y + 22} ${540 + w} ${y + 4}`} stroke="#0c0c0c" strokeWidth={11} fill="none" strokeLinecap="round" opacity={0.88} />
              <path d={`M 532 ${y} Q ${540 - w * 0.58} ${y + 12} ${540 - w} ${y - 4}`} stroke="#f2f2f2" strokeWidth={9.5} fill="none" strokeLinecap="round" opacity={0.9 * brilhoUmido} />
              <path d={`M 548 ${y} Q ${540 + w * 0.58} ${y + 12} ${540 + w} ${y - 4}`} stroke="#f2f2f2" strokeWidth={9.5} fill="none" strokeLinecap="round" opacity={0.9 * brilhoUmido} />
            </g>
          );
        })}

        {/* RASGOS E SUTURAS GROSSEIRAS COM ARAME */}
        <path d="M 410 610 Q 455 770 432 950" stroke="#080808" strokeWidth={15} fill="none" />
        <path d="M 668 720 Q 635 880 658 1060" stroke="#080808" strokeWidth={13} fill="none" />
        {Array.from({ length: 10 }, (_, i) => (
          <line key={`s1-${i}`} x1={404 + (i % 2) * 8} y1={625 + i * 32} x2={456} y2={632 + i * 32} stroke="#dadada" strokeWidth={4} />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`s2-${i}`} x1={628} y1={735 + i * 34} x2={676} y2={742 + i * 34} stroke="#dadada" strokeWidth={4} />
        ))}

        {/* INCISAO ABDOMINAL ESCURA */}
        <ellipse cx={540} cy={1360} rx={110} ry={175} fill="#060606" stroke="#c8c8c8" strokeWidth={5} />
        <ellipse cx={470} cy={580} rx={22} ry={90} fill="#ffffff" opacity={0.28 * brilhoUmido} />
        <ellipse cx={615} cy={760} rx={18} ry={110} fill="#ffffff" opacity={0.24 * brilhoUmido} />
      </g>
    </g>
  );
};

// 2) Cavidade abdominal aberta: tecido fibroso cinzento, relogio infantil, aliancas, maxilares e pinca mexendo
export const DespidoCavidade: React.FC<{ frame: number }> = ({ frame }) => {
  const mexe = Math.sin(frame * 0.09) * 26;
  const mexeY = Math.cos(frame * 0.07) * 18;
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#8a8a8a" />
      <radialGradient id="cav-luz" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.55} />
        <stop offset="65%" stopColor="#777777" stopOpacity={0.25} />
        <stop offset="100%" stopColor="#141414" stopOpacity={0.85} />
      </radialGradient>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#cav-luz)" />

      {[-1, 1].map((lado) =>
        [0, 1, 2].map((i) => (
          <path
            key={`${lado}-${i}`}
            d={`M ${540 + lado * 120} ${220 + i * 75} Q ${540 + lado * 340} ${250 + i * 85} ${540 + lado * 480} ${180 + i * 70}`}
            stroke="#e8e8e8"
            strokeWidth={24}
            fill="none"
            opacity={0.7}
          />
        )),
      )}

      {/* GRANDE CAVIDADE ABDOMINAL ABERTA */}
      <path
        d="M 225 460 Q 140 940 245 1420 Q 540 1620 835 1420 Q 940 940 855 460 Q 540 310 225 460 Z"
        fill="#080808"
        stroke="#d8d8d8"
        strokeWidth={18}
      />
      {Array.from({ length: 14 }, (_, i) => {
        const y = 460 + i * 72;
        return (
          <g key={i} opacity={0.62}>
            <path d={`M 210 ${y} Q 340 ${y + 28} 430 ${y - 12}`} stroke="#545454" strokeWidth={12} fill="none" />
            <path d={`M 870 ${y} Q 740 ${y - 24} 650 ${y + 18}`} stroke="#4a4a4a" strokeWidth={12} fill="none" />
          </g>
        );
      })}

      {/* RELOGIO DE PULSO INFANTIL */}
      <g transform={`translate(${415 + mexe * 0.25} ${835 + mexeY * 0.2}) rotate(-24)`}>
        <rect x={-16} y={-115} width={32} height={230} rx={8} fill="#787878" stroke="#111" strokeWidth={4} />
        <circle cx={0} cy={0} r={46} fill="#f2f2f2" stroke="#222" strokeWidth={7} />
        <line x1={0} y1={0} x2={0} y2={-28} stroke="#0a0a0a" strokeWidth={6} strokeLinecap="round" />
        <line x1={0} y1={0} x2={22} y2={12} stroke="#0a0a0a" strokeWidth={5} strokeLinecap="round" />
        <circle cx={0} cy={0} r={5} fill="#0a0a0a" />
      </g>

      {/* DUAS ALIANCAS METALICAS */}
      <g transform={`translate(${645 - mexe * 0.2} ${740 + mexeY * 0.25})`}>
        <ellipse cx={0} cy={0} rx={36} ry={24} fill="none" stroke="#f6f6f6" strokeWidth={11} transform="rotate(18)" />
        <ellipse cx={58} cy={42} rx={32} ry={22} fill="none" stroke="#e4e4e4" strokeWidth={10} transform="rotate(-32 58 42)" />
      </g>

      {/* PEDACO DE MAXILAR HUMANO INTACTO COM DENTES */}
      <g transform="translate(555 1140) rotate(14)">
        <path d="M -125 -15 Q 0 78 125 -15 L 110 42 Q 0 128 -110 42 Z" fill="#cccccc" stroke="#181818" strokeWidth={5} />
        {[-84, -56, -28, 0, 28, 56, 84].map((dx, i) => (
          <rect
            key={i}
            x={dx - 11}
            y={-22 + Math.abs(i - 3) * 4}
            width={22}
            height={36}
            rx={4}
            fill="#f8f8f8"
            stroke="#1a1a1a"
            strokeWidth={3}
          />
        ))}
      </g>

      {/* PINCA METALICA CIRURGICA MEXENDO NA CAVIDADE */}
      <g transform={`translate(${545 + mexe} ${850 + mexeY}) rotate(-32)`}>
        <polygon points="0,0 560,-42 560,-18 14,16" fill="#ececec" stroke="#141414" strokeWidth={4} />
        <polygon points="0,12 560,24 560,48 14,28" fill="#c8c8c8" stroke="#141414" strokeWidth={4} />
        <circle cx={6} cy={12} r={14} fill="#080808" opacity={0.8} />
      </g>
    </g>
  );
};

// 3) Close extremo fotografico do rosto costurado da criatura (iluminacao cirurgica dura de cima,
//    sombreamento organico nas bochechas/orbitas, grampos, olhos humanos saltados com espasmo, boca rasgada)
export const DespidoRosto: React.FC<{
  espasmoOlho?: number; // 0 = olhando torto; 1 = olho esquerdo da espasmo e foca na lente
  aberturaBoca?: number; // 0..1 (final abrindo em angulo impossivel)
  peleNova?: boolean; // true no encerramento: nova camada de pele fresca mal encaixada
  frame: number;
}> = ({ espasmoOlho = 0, aberturaBoca = 0, peleNova = false, frame }) => {
  const tremor = Math.sin(frame * 0.4) * (espasmoOlho > 0.1 && espasmoOlho < 0.9 ? 14 : 0);
  const olhoEsqX = -20 + espasmoOlho * 26 + tremor;
  const olhoEsqY = -12 + espasmoOlho * 14;
  const olhoDirX = 20;
  const olhoDirY = 10;
  const abre = aberturaBoca * 215;

  return (
    <g>
      <defs>
        <radialGradient id="dp-rosto-pele" cx="50%" cy="28%" r="64%">
          <stop offset="0%" stopColor="#f5f5f5" />
          <stop offset="42%" stopColor="#bcbcbc" />
          <stop offset="76%" stopColor="#5e5e5e" />
          <stop offset="100%" stopColor="#121212" />
        </radialGradient>
        <radialGradient id="dp-orbita-dura" cx="50%" cy="46%" r="55%">
          <stop offset="0%" stopColor="#020202" />
          <stop offset="68%" stopColor="#0a0a0a" />
          <stop offset="92%" stopColor="#3c3c3c" stopOpacity={0.75} />
          <stop offset="100%" stopColor="#888888" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="dp-globo" cx="42%" cy="35%" r="58%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="64%" stopColor="#cccccc" />
          <stop offset="100%" stopColor="#424242" />
        </radialGradient>
        <filter id="dp-rosto-blur" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="2.8" />
        </filter>
      </defs>

      <rect x={0} y={0} width={1080} height={1920} fill="#0a0a0a" />

      <g filter="url(#dp-rosto-blur)">
        {/* pescoco emaciado com frestas negras e grampos cirurgicos */}
        <path d="M 355 1290 L 315 1920 L 765 1920 L 725 1290 Z" fill="#545454" />
        <path d="M 315 1350 Q 540 1445 765 1350 Q 750 1445 540 1515 Q 330 1445 315 1350 Z" fill="#050505" />
        {Array.from({ length: 13 }, (_, i) => {
          const x = 335 + i * 34;
          const y = 1368 + Math.sin((i / 12) * Math.PI) * 58;
          return <rect key={i} x={x} y={y - 26} width={9} height={58} rx={3} fill="#e6e6e6" stroke="#111" strokeWidth={2} transform={`rotate(${(i - 6) * 3} ${x} ${y})`} />;
        })}

        {/* CRANIO ALONGADO COM PELE FACIAL ESTICADA A FORCA */}
        <path
          d="M 180 650 Q 170 190 540 165 Q 910 190 900 650 Q 892 1130 755 1370 Q 540 1485 325 1370 Q 188 1130 180 650 Z"
          fill="url(#dp-rosto-pele)"
        />

        {/* sombras fotograficas duras nas cavidades temporais e bochechas encovadas (luz cirurgica de cima) */}
        <path d="M 184 520 Q 250 780 230 1050 Q 195 880 184 520 Z" fill="#121212" opacity={0.8} />
        <path d="M 896 520 Q 830 780 850 1050 Q 885 880 896 520 Z" fill="#121212" opacity={0.8} />
        <path d="M 240 830 Q 330 920 355 1030 Q 260 980 240 830 Z" fill="#1e1e1e" opacity={0.68} />
        <path d="M 840 830 Q 750 920 725 1030 Q 820 980 840 830 Z" fill="#1e1e1e" opacity={0.68} />
        {/* linhas de tensao na pele esticada */}
        <path d="M 210 560 Q 320 510 420 540 M 870 560 Q 760 510 660 540" stroke="#3c3c3c" strokeWidth={6} fill="none" opacity={0.65} />

        {/* frestas negras e grampos nas temporas */}
        <path d="M 180 480 L 245 555 L 188 645 Z" fill="#050505" />
        <path d="M 900 490 L 835 565 L 892 655 Z" fill="#050505" />
        {[495, 555, 615].map((y) => (
          <g key={y}>
            <rect x={182} y={y} width={50} height={8} fill="#ebebeb" />
            <rect x={848} y={y} width={50} height={8} fill="#ebebeb" />
          </g>
        ))}

        {/* Se peleNova=true (encerramento): retalho de pele fresca sangrenta mal encaixada */}
        {peleNova && (
          <g>
            <path
              d="M 215 560 Q 255 275 555 255 Q 845 285 880 595 Q 852 830 792 940 Q 670 865 540 935 Q 410 865 275 945 Q 202 800 215 560 Z"
              fill="#cccccc"
              opacity={0.58}
            />
            <path
              d="M 275 945 Q 410 865 540 935 Q 670 865 792 940"
              stroke="#0a0a0a"
              strokeWidth={22}
              fill="none"
              opacity={0.88}
            />
            {[290, 415, 535, 655, 768].map((x, i) => (
              <path key={i} d={`M ${x} ${895 + (i % 2) * 28} Q ${x - 8} ${1090} ${x + 6} ${1280 + i * 32}`} stroke="#070707" strokeWidth={18 - (i % 3) * 3} strokeLinecap="round" opacity={0.88} />
            ))}
          </g>
        )}

        {/* ORBITAS PROFUNDAS E OLHOS HUMANOS SALTADOS SEM PALPEBRAS */}
        {[
          { cx: 365, cy: 645, px: olhoEsqX, py: olhoEsqY, r: 86 },
          { cx: 715, cy: 658, px: olhoDirX, py: olhoDirY, r: 84 },
        ].map((o, idx) => (
          <g key={idx} transform={`translate(${o.cx} ${o.cy})`}>
            <ellipse cx={0} cy={6} rx={o.r + 44} ry={o.r + 32} fill="url(#dp-orbita-dura)" />
            <circle cx={0} cy={0} r={o.r} fill="url(#dp-globo)" />
            <path d={`M ${-o.r + 10} -14 Q -42 -20 -26 -8 M ${o.r - 10} 18 Q 44 22 30 10`} stroke="#383838" strokeWidth={3} fill="none" />
            <circle cx={o.px} cy={o.py} r={31} fill="#363636" stroke="#111" strokeWidth={3.5} />
            <circle cx={o.px} cy={o.py} r={15} fill="#030303" />
            <circle cx={o.px - 8} cy={o.py - 9} r={5.5} fill="#ffffff" />
          </g>
        ))}

        {/* SEM NARIZ: DUAS FENDAS VERTICAIS SANGRANDO LIQUIDO PRETO */}
        <ellipse cx={506} cy={855} rx={11} ry={56} fill="#040404" transform="rotate(-6 506 855)" />
        <ellipse cx={574} cy={855} rx={11} ry={56} fill="#040404" transform="rotate(6 574 855)" />
        <path d="M 504 898 Q 496 995 508 1065" stroke="#080808" strokeWidth={12} strokeLinecap="round" />
        <path d="M 576 898 Q 584 985 572 1055" stroke="#080808" strokeWidth={10} strokeLinecap="round" />

        {/* BOCA SEM LABIOS RASGADA ATE AS BOCHECHAS COM DUAS FILEIRAS DE DENTES DESALINHADOS */}
        <g>
          <path
            d={`M 235 1072 Q 540 ${1006 - abre * 0.14} 845 1072 Q 805 ${1215 + abre} 540 ${1265 + abre * 1.18} Q 275 ${1215 + abre} 235 1072 Z`}
            fill="#040404"
          />
          {/* cantos rasgados sangrando */}
          <path d="M 235 1072 Q 202 1066 190 1085 M 845 1072 Q 878 1066 890 1085" stroke="#080808" strokeWidth={14} strokeLinecap="round" />
          {/* fileira superior irregular */}
          {Array.from({ length: 12 }, (_, i) => {
            const x = 285 + i * 44;
            const h = 42 + ((i * 19) % 28);
            const y = 1048 + Math.abs(i - 5.5) * 4.5;
            return <rect key={`du-${i}`} x={x} y={y} width={31} height={h} rx={5} fill="#e4e4e4" stroke="#121212" strokeWidth={3} transform={`rotate(${((i * 7) % 13) - 6} ${x + 15} ${y})`} />;
          })}
          {/* segunda fileira atras */}
          {Array.from({ length: 9 }, (_, i) => {
            const x = 335 + i * 48;
            const y = 1072 + Math.abs(i - 4) * 4;
            return <rect key={`du2-${i}`} x={x} y={y} width={26} height={36} rx={4} fill="#7e7e7e" stroke="#0a0a0a" strokeWidth={2.5} />;
          })}
          {/* fileira inferior */}
          {Array.from({ length: 11 }, (_, i) => {
            const x = 304 + i * 45;
            const h = 42 + ((i * 23) % 26);
            const y = 1178 + abre - Math.abs(i - 5) * 3.5;
            return <rect key={`dl-${i}`} x={x} y={y - h} width={31} height={h} rx={5} fill="#dcdcdc" stroke="#121212" strokeWidth={3} transform={`rotate(${((i * 9) % 13) - 6} ${x + 15} ${y})`} />;
          })}
        </g>
      </g>
    </g>
  );
};
