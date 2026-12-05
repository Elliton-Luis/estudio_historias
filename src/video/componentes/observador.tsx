// "O Observador de Estatica": humanoide esguio de carvao fosco, pescoco a 45 graus, bracos alem dos joelhos,
// dedos de galho seco, olhos brancos redondos sem pupila e sorriso vertical (so de perto).
// Bloco reutilizavel (nao e cena). Movimento em saltos: use quadroSalto() para "cortar" quadros.

export const quadroSalto = (frame: number, passo = 2) => frame - (frame % passo); // 30 fps -> 15 fps

export const Observador: React.FC<{ x: number; y: number; altura?: number; sorriso?: number; contorno?: string; olhos?: boolean }> = ({ x, y, altura = 900, sorriso = 0, contorno = '#4a4a4a', olhos = true }) => {
  const e = altura / 900; // desenho base: 900 px de altura, pes em y=0
  const corpo = '#0d0d0d';
  const dedos = (bx: number, by: number, lado: number) =>
    [0, 1, 2, 3].map((i) => `M ${bx} ${by} L ${bx + lado * (6 + i * 7)} ${by + 70 + i * 6} L ${bx + lado * (10 + i * 9)} ${by + 95 + i * 4}`).join(' ');
  return (
    <g transform={`translate(${x} ${y}) scale(${e})`}>
      <g stroke={contorno} strokeWidth={5} fill={corpo} strokeLinejoin="round">
        {/* pernas finas */}
        <path d="M -30 0 L -22 -380 L -6 -380 L -12 0 Z" />
        <path d="M 30 0 L 22 -380 L 6 -380 L 14 0 Z" />
        {/* tronco estreito */}
        <path d="M -40 -370 Q -52 -560 -58 -680 L 58 -680 Q 52 -560 40 -370 Z" />
        {/* bracos longos, passam dos joelhos */}
        <path d="M -58 -670 Q -92 -480 -88 -240 L -74 -240 Q -74 -470 -44 -640 Z" />
        <path d="M 58 -670 Q 92 -480 88 -240 L 74 -240 Q 74 -470 44 -640 Z" />
        {/* pescoco inclinado 45 graus e cabeca */}
        <g transform="translate(0 -680) rotate(-45)">
          <rect x={-10} y={-90} width={20} height={95} />
          <ellipse cx={0} cy={-150} rx={50} ry={68} fill="#2a2a2a" />
          {olhos && (
            <>
              <circle cx={-20} cy={-165} r={13} fill="#ffffff" stroke="none" />
              <circle cx={20} cy={-165} r={13} fill="#ffffff" stroke="none" />
            </>
          )}
          {sorriso > 0 && <path d={`M -14 -128 Q 0 ${-128 + 120 * sorriso} 14 -128`} fill="#f2f2f2" stroke="none" opacity={sorriso} />}
        </g>
      </g>
      <path d={`${dedos(-81, -245, -1)} ${dedos(81, -245, 1)}`} stroke={contorno} strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d={`${dedos(-81, -245, -1)} ${dedos(81, -245, 1)}`} stroke={corpo} strokeWidth={3} fill="none" strokeLinecap="round" />
    </g>
  );
};

// Rosto em alto contraste (subliminar e close final): cinza liso, olhos brancos, sorriso vertical alem da mandibula
export const RostoObservador: React.FC<{ tam?: number; sorriso?: number }> = ({ tam = 600, sorriso = 1 }) => (
  <g>
    <ellipse cx={0} cy={0} rx={tam * 0.62} ry={tam * 0.85} fill="#3b3b3b" />
    <circle cx={-tam * 0.24} cy={-tam * 0.18} r={tam * 0.13} fill="#fff" />
    <circle cx={tam * 0.24} cy={-tam * 0.18} r={tam * 0.13} fill="#fff" />
    <path d={`M ${-tam * 0.12} ${tam * 0.18} Q 0 ${tam * (0.18 + 1.1 * sorriso)} ${tam * 0.12} ${tam * 0.18}`} fill="#fff" />
  </g>
);
