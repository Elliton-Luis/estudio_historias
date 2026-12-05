import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { bool, CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import {
  PacienteAranhaTeto,
  PacienteCloseRosto,
  PacienteCostas,
  PacienteVirado,
  quadroTravado,
} from '../componentes/paciente_zero.tsx';

export const exemplo: Exemplo = {
  descricao:
    'Camera de vigilancia fixa (CCTV 1998, angulo alto) num corredor comprido de hospital/predio publico a noite, com luz fluorescente falhando, carimbo de data/hora piscando e a criatura "O Paciente Zero" se aproximando em saltos.',
  segundos: 8,
  params: {
    pose: 'virada',
    hora_inicio: '03:15:14',
    interferencia: [0.0, 0.7],
    pisca: 0.7,
  },
};

function parseHora(h: string): number {
  const [hh = 3, mm = 14, ss = 22] = h.split(':').map(Number);
  return (hh || 0) * 3600 + (mm || 0) * 60 + (ss || 0);
}

function formatarHora12(totSeg: number): string {
  const s = Math.max(0, Math.floor(totSeg));
  const h = Math.floor(s / 3600) % 24;
  const m = Math.floor((s % 3600) / 60);
  const seg = s % 60;
  const sufixo = h >= 12 ? 'PM' : 'AM';
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(seg).padStart(2, '0')} ${sufixo}`;
}

// Calcula o brilho (0..1) da fluorescente do fundo piscando intermitentemente
function brilhoFluorescente(frame: number, s: number, pisca: number, apagao: number[]): number {
  if (apagao.length === 2 && s >= apagao[0] && s < apagao[1]) {
    // apagao: tela quase toda preta, so silhuetas cinzas do corredor
    return 0.14;
  }
  const bloco = Math.floor(frame / 4);
  const r = random(`cctv-luz-${bloco}`);
  const r2 = random(`cctv-luz-m-${frame}`);
  if (r < 0.12 * pisca) return 0.24 + 0.08 * r2; // apagadinha rapida (ainda mostra silhueta)
  if (r < 0.32 * pisca) return 0.48 + 0.18 * r2; // meia luz falhando
  return 0.86 + 0.14 * r2; // acesa
}

// Corredor institucional comprido visto do angulo alto da camera de seguranca fixa (1080x1920).
// Ponto de fuga em (540, 860): teto visivel no topo inclinado para baixo, piso amplo na parte inferior.
const CorredorCCTV: React.FC<{ luz: number }> = ({ luz }) => {
  // Iluminacao do fundo: corredor escuro na frente, iluminado pela fluorescente no fundo
  const fundoClaro = Math.round(32 + luz * 170);
  const fundoMedio = Math.round(18 + luz * 110);
  const paredeFrente = Math.round(24 + luz * 46);
  const paredeFundo = Math.round(28 + luz * 124);
  const pisoFrente = Math.round(16 + luz * 32);
  const pisoFundo = Math.round(24 + luz * 128);
  const tetoFrente = Math.round(18 + luz * 28);
  const tetoFundo = Math.round(26 + luz * 112);

  const rgb = (v: number) => `rgb(${v},${v},${v})`;

  // Geometria de perspectiva: quadro externo (0..1080, 0..1920) -> retangulo do fundo (370..710, 620..1030)
  const fx0 = 370;
  const fx1 = 710;
  const fy0 = 620;
  const fy1 = 1030;

  // Interpola um plano de profundidade t em [0..1] (0 = muito perto da camera, 1 = parede do fundo)
  const plano = (t: number) => {
    const k = Math.pow(t, 0.72);
    return {
      x0: interpolate(k, [0, 1], [-80, fx0]),
      x1: interpolate(k, [0, 1], [1160, fx1]),
      y0: interpolate(k, [0, 1], [-60, fy0]),
      y1: interpolate(k, [0, 1], [2040, fy1]),
    };
  };

  // Profundidades das juntas de piso, portas e luminarias
  const profsPiso = [0.08, 0.18, 0.3, 0.43, 0.56, 0.69, 0.81, 0.91];
  const profsPortas = [
    [0.16, 0.3],
    [0.44, 0.57],
    [0.68, 0.79],
  ];
  const corLinha = rgb(Math.round(14 + luz * 34));
  const corPorta = rgb(Math.round(12 + luz * 24));
  const corMarco = rgb(Math.round(28 + luz * 56));
  const corFaixa = rgb(Math.round(34 + luz * 72));

  return (
    <g>
      <defs>
        <linearGradient id="cctv-parede-esq" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor={rgb(paredeFrente)} />
          <stop offset="100%" stopColor={rgb(paredeFundo)} />
        </linearGradient>
        <linearGradient id="cctv-parede-dir" x1="100%" y1="50%" x2="0%" y2="50%">
          <stop offset="0%" stopColor={rgb(paredeFrente)} />
          <stop offset="100%" stopColor={rgb(paredeFundo)} />
        </linearGradient>
        <linearGradient id="cctv-teto" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor={rgb(tetoFrente)} />
          <stop offset="100%" stopColor={rgb(tetoFundo)} />
        </linearGradient>
        <linearGradient id="cctv-piso" x1="50%" y1="100%" x2="50%" y2="0%">
          <stop offset="0%" stopColor={rgb(pisoFrente)} />
          <stop offset="100%" stopColor={rgb(pisoFundo)} />
        </linearGradient>
        <radialGradient id="cctv-cone-luz" cx="50%" cy="37%" r="48%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.62 * luz} />
          <stop offset="40%" stopColor="#d8d8d8" stopOpacity={0.28 * luz} />
          <stop offset="100%" stopColor="#000000" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="cctv-reflexo-piso" cx="50%" cy="62%" r="36%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.34 * luz} />
          <stop offset="60%" stopColor="#bcbcbc" stopOpacity={0.12 * luz} />
          <stop offset="100%" stopColor="#000000" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* fundo base */}
      <rect x={0} y={0} width={1080} height={1920} fill="#080808" />

      {/* TETO */}
      <polygon points={`-80,-60 1160,-60 ${fx1},${fy0} ${fx0},${fy0}`} fill="url(#cctv-teto)" />
      {/* PAREDE ESQUERDA */}
      <polygon points={`-80,-60 ${fx0},${fy0} ${fx0},${fy1} -80,2040`} fill="url(#cctv-parede-esq)" />
      {/* PAREDE DIREITA */}
      <polygon points={`1160,-60 ${fx1},${fy0} ${fx1},${fy1} 1160,2040`} fill="url(#cctv-parede-dir)" />
      {/* PISO */}
      <polygon points={`-80,2040 ${fx0},${fy1} ${fx1},${fy1} 1160,2040`} fill="url(#cctv-piso)" />

      {/* PAREDE DO FUNDO (porta dupla institucional de hospital/escola) */}
      <rect x={fx0} y={fy0} width={fx1 - fx0} height={fy1 - fy0} fill={rgb(fundoMedio)} stroke={corLinha} strokeWidth={4} />
      {/* marco da porta dupla */}
      <rect x={428} y={718} width={224} height={312} fill={corPorta} stroke={corMarco} strokeWidth={7} />
      <line x1={540} y1={718} x2={540} y2={1030} stroke={corMarco} strokeWidth={5} />
      {/* visores verticais estreitos nas duas folhas da porta */}
      <rect x={464} y={756} width={38} height={122} fill="#050505" stroke={corMarco} strokeWidth={3} />
      <rect x={578} y={756} width={38} height={122} fill="#050505" stroke={corMarco} strokeWidth={3} />
      {/* barras antipanico */}
      <rect x={442} y={898} width={84} height={10} fill={rgb(Math.round(48 + luz * 95))} />
      <rect x={554} y={898} width={84} height={10} fill={rgb(Math.round(48 + luz * 95))} />

      {/* FAIXA HORIZONTAL (bate-maca / pintura institucional) NAS PAREDES LATERAIS */}
      {(() => {
        const yEsqFrente = 1120;
        const yEsqFundo = 842;
        return (
          <>
            <polygon points={`-80,${yEsqFrente} ${fx0},${yEsqFundo} ${fx0},${yEsqFundo + 24} -80,${yEsqFrente + 76}`} fill={corFaixa} opacity={0.85} />
            <polygon points={`1160,${yEsqFrente} ${fx1},${yEsqFundo} ${fx1},${yEsqFundo + 24} 1160,${yEsqFrente + 76}`} fill={corFaixa} opacity={0.85} />
            {/* rodape escuro */}
            <polygon points={`-80,1965 ${fx0},${fy1 - 14} ${fx0},${fy1} -80,2040`} fill="#0e0e0e" />
            <polygon points={`1160,1965 ${fx1},${fy1 - 14} ${fx1},${fy1} 1160,2040`} fill="#0e0e0e" />
          </>
        );
      })()}

      {/* PORTAS LATERAIS EM PERSPECTIVA (salas / enfermarias) */}
      {profsPortas.map(([t0, t1], idx) => {
        const a = plano(t0);
        const b = plano(t1);
        const topA = a.y0 + (a.y1 - a.y0) * 0.23;
        const topB = b.y0 + (b.y1 - b.y0) * 0.23;
        const visTopA = a.y0 + (a.y1 - a.y0) * 0.32;
        const visBotA = a.y0 + (a.y1 - a.y0) * 0.53;
        const visTopB = b.y0 + (b.y1 - b.y0) * 0.32;
        const visBotB = b.y0 + (b.y1 - b.y0) * 0.53;
        const mix = (u: number, v: number, p: number) => u + (v - u) * p;
        return (
          <g key={idx}>
            {/* porta esquerda */}
            <polygon points={`${a.x0},${topA} ${b.x0},${topB} ${b.x0},${b.y1} ${a.x0},${a.y1}`} fill={corPorta} stroke={corMarco} strokeWidth={4} />
            <polygon
              points={`${mix(a.x0, b.x0, 0.3)},${mix(visTopA, visTopB, 0.3)} ${mix(a.x0, b.x0, 0.72)},${mix(visTopA, visTopB, 0.72)} ${mix(a.x0, b.x0, 0.72)},${mix(visBotA, visBotB, 0.72)} ${mix(a.x0, b.x0, 0.3)},${mix(visBotA, visBotB, 0.3)}`}
              fill="#040404"
              stroke={corMarco}
              strokeWidth={2}
            />
            {/* porta direita */}
            <polygon points={`${a.x1},${topA} ${b.x1},${topB} ${b.x1},${b.y1} ${a.x1},${a.y1}`} fill={corPorta} stroke={corMarco} strokeWidth={4} />
            <polygon
              points={`${mix(a.x1, b.x1, 0.3)},${mix(visTopA, visTopB, 0.3)} ${mix(a.x1, b.x1, 0.72)},${mix(visTopA, visTopB, 0.72)} ${mix(a.x1, b.x1, 0.72)},${mix(visBotA, visBotB, 0.72)} ${mix(a.x1, b.x1, 0.3)},${mix(visBotA, visBotB, 0.3)}`}
              fill="#040404"
              stroke={corMarco}
              strokeWidth={2}
            />
          </g>
        );
      })}

      {/* GRADE DE LADRILHOS NO PISO (perspectiva) */}
      {profsPiso.map((t, i) => {
        const p = plano(t);
        return <line key={i} x1={p.x0} y1={p.y1} x2={p.x1} y2={p.y1} stroke={corLinha} strokeWidth={2.5} opacity={0.75} />;
      })}
      {[0.2, 0.4, 0.6, 0.8].map((u, i) => (
        <line
          key={i}
          x1={-80 + 1240 * u}
          y1={2040}
          x2={fx0 + (fx1 - fx0) * u}
          y2={fy1}
          stroke={corLinha}
          strokeWidth={2.5}
          opacity={0.7}
        />
      ))}

      {/* PLACAS E CONDUITE NO TETO */}
      {[0.16, 0.38, 0.62, 0.82].map((t, i) => {
        const p = plano(t);
        return <line key={i} x1={p.x0} y1={p.y0} x2={p.x1} y2={p.y0} stroke={corLinha} strokeWidth={2} opacity={0.65} />;
      })}
      <line x1={540} y1={-60} x2={540} y2={fy0} stroke={corLinha} strokeWidth={6} opacity={0.75} />

      {/* LUMINARIAS FLUORESCENTES NO TETO: duas da frente apagadas, a do FUNDO acesa/piscando */}
      {[0.24, 0.56].map((t, i) => {
        const p = plano(t);
        const w = (p.x1 - p.x0) * 0.24;
        return (
          <rect
            key={i}
            x={540 - w / 2}
            y={p.y0 - 6}
            width={w}
            height={14}
            fill={rgb(Math.round(28 + luz * 35))}
            stroke="#111"
            strokeWidth={3}
          />
        );
      })}

      {/* FLUORESCENTE DO FUNDO (unica fonte de luz) */}
      {(() => {
        const p = plano(0.92);
        const w = (p.x1 - p.x0) * 0.38;
        return (
          <g>
            <rect x={540 - w / 2 - 8} y={p.y0 - 6} width={w + 16} height={18} fill="#1f1f1f" />
            <rect
              x={540 - w / 2}
              y={p.y0 - 2}
              width={w}
              height={11}
              fill={rgb(fundoClaro)}
              opacity={0.3 + 0.7 * luz}
            />
            {luz > 0.25 && (
              <ellipse cx={540} cy={p.y0 + 10} rx={w * 1.4} ry={58} fill="#ffffff" opacity={0.35 * luz} />
            )}
          </g>
        );
      })()}

      {/* CONE DE LUZ DA FLUORESCENTE + REFLEXO NOS LADRILHOS */}
      <ellipse cx={540} cy={790} rx={480} ry={430} fill="url(#cctv-cone-luz)" />
      <ellipse cx={540} cy={1260} rx={360} ry={320} fill="url(#cctv-reflexo-piso)" />

      {/* arestas principais do corredor para reforcar leitura em baixa resolucao */}
      <line x1={-80} y1={-60} x2={fx0} y2={fy0} stroke={corLinha} strokeWidth={4} />
      <line x1={1160} y1={-60} x2={fx1} y2={fy0} stroke={corLinha} strokeWidth={4} />
      <line x1={-80} y1={2040} x2={fx0} y2={fy1} stroke={corLinha} strokeWidth={4} />
      <line x1={1160} y1={2040} x2={fx1} y2={fy1} stroke={corLinha} strokeWidth={4} />
    </g>
  );
};

// Carimbo de camera de vigilancia (1998) no canto superior, com hora piscando
const OsdCCTV: React.FC<{
  camera: string;
  data: string;
  horaStr: string;
  frame: number;
  piscaHora: boolean;
  corrompido?: boolean;
}> = ({ camera, data, horaStr, frame, piscaHora, corrompido = false }) => {
  const recOn = Math.floor(frame / 18) % 2 === 0;
  // relogio piscando (carimbo de hora piscando no canto superior)
  const horaVisivel = !piscaHora || Math.floor(frame / 15) % 4 !== 3;
  const textoHora = corrompido && random(`osd-cor-${Math.floor(frame / 3)}`) > 0.45 ? '03:15:-- AM' : horaStr;
  const partesCam = camera.split(' - ');

  const base: React.CSSProperties = {
    position: 'absolute',
    fontFamily: '"DejaVu Sans Mono", monospace',
    fontWeight: 700,
    color: '#ffffff',
    textShadow: '4px 4px 0 #000, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 0 0 10px #000',
    letterSpacing: '0.04em',
    lineHeight: 1.22,
    pointerEvents: 'none',
  };

  return (
    <>
      <div style={{ ...base, left: 86, top: 118, fontSize: 42 }}>
        <div>{partesCam[0]}</div>
        {partesCam[1] && <div style={{ fontSize: 32, opacity: 0.92 }}>{partesCam[1]}</div>}
        <div style={{ fontSize: 34, marginTop: 8, opacity: recOn ? 1 : 0.15 }}>● REC</div>
      </div>
      <div style={{ ...base, right: 86, top: 118, fontSize: 40, textAlign: 'right' }}>
        <div>{data}</div>
        <div style={{ fontSize: 44, marginTop: 6, opacity: horaVisivel ? 1 : 0.2 }}>{textoHora}</div>
      </div>
    </>
  );
};

// params:
//   pose            "vazio" | "costas" | "virada" | "aranha_teto" | "close_rosto"
//   aparece_em      s em que a criatura surge (padrao 0; util apos apagao)
//   apagao          [ini, fim] s em que a luz do fundo apaga (tela quase toda preta)
//   pisca           0..1 intensidade das falhas da luz fluorescente (padrao 0.65)
//   interferencia   [ini, fim] s de interferencia horizontal cinza cruzando a tela
//   travada_seg     intervalo (s) de atualizacao travada da criatura (padrao 2 = 1 frame a cada 2s)
//   derreter_em     s em que o sinal comeca a distorcer/derreter verticalmente (-1 = nunca)
//   neve_em         s em que o ruido branco (estatica pura) sobe ate o corte (-1 = nunca)
//   neve_dur        duracao (s) da subida do ruido branco (padrao 3)
//   corte_em        s em que a tela corta abruptamente para preto total (-1 = nunca)
//   hora_inicio     horario inicial do carimbo CCTV (ex.: "03:14:22")
//   relogio_taxa    velocidade do relogio em seg/seg (padrao 1; menor simula fita travada)
//   data            data no carimbo superior (padrao "14 NOV 1998")
//   camera          rotulo da camera (padrao "CAM 03 - CORREDOR LESTE")
//   osd             mostrar carimbo de data/hora (padrao true)
//   brilho          compensacao de brilho contra o filtro analogico (padrao 1.38)
export default function CenaCctvCorredor({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;

  const pose = txt(params, 'pose', 'vazio');
  const apareceEm = num(params, 'aparece_em', 0);
  const apagao = lista(params, 'apagao', []);
  const pisca = num(params, 'pisca', 0.65);
  const interf = lista(params, 'interferencia', []);
  const travadaSeg = num(params, 'travada_seg', 2);
  const derreterEm = num(params, 'derreter_em', -1);
  const neveEm = num(params, 'neve_em', -1);
  const neveDur = num(params, 'neve_dur', 3);
  const corteEm = num(params, 'corte_em', -1);
  const horaInicio = txt(params, 'hora_inicio', '03:14:22');
  const relogioTaxa = num(params, 'relogio_taxa', 1);
  const data = txt(params, 'data', '14 NOV 1998');
  const camera = txt(params, 'camera', 'CAM 03 - CORREDOR LESTE');
  const mostrarOsd = bool(params, 'osd', true);
  const brilho = num(params, 'brilho', 1.38);

  // Corte seco final para preto absoluto
  if (corteEm >= 0 && s >= corteEm) {
    return <AbsoluteFill style={{ background: '#000' }} />;
  }

  const luz = brilhoFluorescente(frame, s, pisca, apagao);
  const emInterf = interf.length === 2 && s >= interf[0] && s <= interf[1];
  const salto = quadroTravado(Math.max(0, frame - Math.round(apareceEm * fps)), fps, travadaSeg);
  const criaturaVisivel = pose !== 'vazio' && s >= apareceEm;

  // Distorcao vertical ("sinal derretendo") no Contato
  const derreter = derreterEm >= 0 && s >= derreterEm ? interpolate(s, [derreterEm, derreterEm + 8.5], [0, 1], CLAMP) : 0;
  const neve = neveEm >= 0 && s >= neveEm ? interpolate(s, [neveEm, neveEm + neveDur], [0.15, 1], CLAMP) : 0;

  // Relogio CCTV (no contato com derretimento, trava/corrompe)
  const segAvanco = derreter > 0.35 ? derreterEm * relogioTaxa : s * relogioTaxa;
  const horaStr = formatarHora12(parseHora(horaInicio) + segAvanco);

  const filterDerreterId = `cctv-melt-${frame}`;
  const filterNeveId = `cctv-neve-${frame}`;

  // Rasgo horizontal de interferencia (linhas cinzas cruzando a tela)
  const linhasInterf = emInterf
    ? Array.from({ length: 14 }, (_, i) => ({
        y: random(`ci-y-${frame}-${i}`) * 1900,
        h: 6 + random(`ci-h-${frame}-${i}`) * 44,
        op: 0.25 + random(`ci-o-${frame}-${i}`) * 0.65,
        cor: random(`ci-c-${frame}-${i}`) > 0.45 ? '#cfcfcf' : '#222222',
      }))
    : [];

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1080 1920"
        style={{
          filter: `brightness(${pose === 'close_rosto' ? 1.12 : brilho}) blur(${pose === 'close_rosto' ? 0 : 1.3}px)`,
        }}
      >
        <defs>
          {derreter > 0 && (
            <filter id={filterDerreterId} x="-5%" y="-10%" width="110%" height="130%">
              <feTurbulence
                type="turbulence"
                baseFrequency={`0.018 ${(0.004 + derreter * 0.007).toFixed(4)}`}
                numOctaves={2}
                seed={Math.floor(frame / 4) % 97}
                result="turb"
              />
              {/* desloca apenas o canal vertical (Y), criando o efeito de sinal derretendo para baixo */}
              <feColorMatrix
                in="turb"
                type="matrix"
                values="0 0 0 0 0.5  0 1 0 0 0  0 0 0 0 0  0 0 0 0 1"
                result="mapaY"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="mapaY"
                scale={Math.round(derreter * 340)}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          )}
          {(neve > 0 || emInterf) && (
            <filter id={filterNeveId} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.85 0.55" numOctaves={1} seed={frame % 199} />
              <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.6 0 0 0 -0.8" />
            </filter>
          )}
        </defs>

        <g
          filter={derreter > 0 ? `url(#${filterDerreterId})` : undefined}
          transform={
            derreter > 0
              ? `translate(0 ${(derreter * 130).toFixed(1)}) scale(1 ${(1 + derreter * 0.34).toFixed(3)})`
              : undefined
          }
        >
          {/* Cenario unico: corredor visto do angulo alto da camera fixa */}
          <CorredorCCTV luz={pose === 'close_rosto' ? 0.35 : luz} />

          {/* Criatura conforme a fase do roteiro */}
          {criaturaVisivel && pose === 'costas' && (
            <PacienteCostas x={540} y={1028} escala={0.62} salto={salto} luz={luz} />
          )}

          {criaturaVisivel && pose === 'virada' && (
            <PacienteVirado x={540} y={1285} escala={1.08} salto={salto} luz={luz} />
          )}

          {criaturaVisivel && pose === 'aranha_teto' && (
            <PacienteAranhaTeto salto={salto} luz={luz} />
          )}

          {criaturaVisivel && pose === 'close_rosto' && (
            <PacienteCloseRosto pulso={Math.sin(quadroTravado(frame, fps, 1.5) * 1.3)} />
          )}

          {/* Estrias verticais de sinal derretendo */}
          {derreter > 0.15 &&
            Array.from({ length: 18 }, (_, i) => {
              const x = 60 + i * 56 + (random(`dm-x-${i}`) - 0.5) * 28;
              const h = 300 + derreter * 1500 * (0.4 + random(`dm-h-${i}`) * 0.6);
              return (
                <rect
                  key={i}
                  x={x}
                  y={0}
                  width={6 + (i % 4) * 5}
                  height={h}
                  fill={i % 2 === 0 ? '#111' : '#bdbdbd'}
                  opacity={derreter * 0.22}
                />
              );
            })}
        </g>

        {/* Interferencia horizontal cinza nos saltos */}
        {emInterf && (
          <g>
            <rect x={0} y={0} width={1080} height={1920} filter={`url(#${filterNeveId})`} opacity={0.42} />
            {linhasInterf.map((l, i) => (
              <rect key={i} x={0} y={l.y} width={1080} height={l.h} fill={l.cor} opacity={l.op} />
            ))}
          </g>
        )}

        {/* Ruido branco / estatica pura subindo nos 3s finais */}
        {neve > 0 && (
          <g>
            <rect x={0} y={0} width={1080} height={1920} fill="#777" opacity={neve * 0.88} />
            <rect x={0} y={0} width={1080} height={1920} filter={`url(#${filterNeveId})`} opacity={Math.min(1, neve * 1.15)} />
          </g>
        )}
      </svg>

      {mostrarOsd && neve < 0.85 && (
        <OsdCCTV
          camera={camera}
          data={data}
          horaStr={horaStr}
          frame={frame}
          piscaHora={true}
          corrompido={derreter > 0.3}
        />
      )}
    </AbsoluteFill>
  );
}
