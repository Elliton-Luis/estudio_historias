import { useMemo, type CSSProperties, type ReactNode } from 'react';
import {
  AbsoluteFill,
  random,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { useFontesPerfis } from './fontes.ts';

// Paleta fixa do perfil colagem_editorial (garante consistencia independente da IA)
export const COR_COLAGEM = {
  papelMesa: '#ECE5D8',
  papelFolha: '#F1ECE1',
  papelClaro: '#FAF7F1',
  papelJornal: '#E5DEC9',
  tinta: '#1C1B19',
  tintaSuave: '#666056',
  tintaLinha: 'rgba(28, 27, 25, 0.16)',
  vermelho: '#A8231C',
  verde: '#2E6F52',
  ouro: '#9E7329',
} as const;

export type NomeCorDestaque = 'vermelho' | 'verde' | 'ouro' | 'tinta';

export function resolverCorColagem(nome?: string, padrao: string = COR_COLAGEM.vermelho): string {
  const n = (nome ?? '').trim().toLowerCase();
  if (n === 'verde' || n === 'alta' || n === 'positivo') return COR_COLAGEM.verde;
  if (n === 'vermelho' || n === 'queda' || n === 'alerta' || n === 'negativo') return COR_COLAGEM.vermelho;
  if (n === 'ouro' || n === 'dourado' || n === 'ambar') return COR_COLAGEM.ouro;
  if (n === 'tinta' || n === 'preto') return COR_COLAGEM.tinta;
  return padrao;
}

export const SOMBRA_PECA =
  'drop-shadow(0px 6px 8px rgba(28, 27, 25, 0.20)) drop-shadow(0px 1px 2px rgba(28, 27, 25, 0.16))';
export const SOMBRA_FOLHA =
  'drop-shadow(0px 16px 22px rgba(28, 27, 25, 0.24)) drop-shadow(0px 3px 5px rgba(28, 27, 25, 0.16))';

export const useFontesColagem = useFontesPerfis;

export const ESTILO_TITULO: CSSProperties = {
  fontFamily: '"ArchivoColagem", sans-serif',
  fontWeight: 800,
  fontVariationSettings: '"wght" 800, "wdth" 100',
};

export const ESTILO_CONDENSADO: CSSProperties = {
  fontFamily: '"ArchivoColagem", sans-serif',
  fontWeight: 800,
  fontVariationSettings: '"wght" 800, "wdth" 88',
};

export const ESTILO_CORPO: CSSProperties = {
  fontFamily: '"ArchivoColagem", sans-serif',
  fontWeight: 550,
  fontVariationSettings: '"wght" 550, "wdth" 100',
};

export const ESTILO_SERIF: CSSProperties = {
  fontFamily: '"DMSerifColagem", Georgia, serif',
  fontWeight: 400,
};

export const ESTILO_MONO: CSSProperties = {
  fontFamily: '"PlexMonoColagem", monospace',
  fontWeight: 700,
};

export const ESTILO_DATILO: CSSProperties = {
  fontFamily: '"SpecialEliteColagem", monospace',
  fontWeight: 400,
};

// ---------- Curvas suaves sem quique ----------

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const prog = (t: number, ini: number, dur: number) => clamp01((t - ini) / Math.max(0.001, dur));
export const power2In = (u: number) => u * u;
export const power4In = (u: number) => u * u * u * u;
export const power3Out = (u: number) => 1 - Math.pow(1 - u, 3);
export const expoOut = (u: number) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u));
export const power3InOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
export const sineInOut = (u: number) => -(Math.cos(Math.PI * u) - 1) / 2;

// ---------- Textura estatica sem emendas de fibra de papel ----------

const cacheTexturas = new Map<string, string>();

export function obterTexturaPapelColagem(chave: string, corBase: string, intensidade = 1): string {
  const hit = cacheTexturas.get(chave);
  if (hit) return hit;
  if (typeof document === 'undefined') return '';

  const S = 540;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = corBase;
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 34; i++) {
    const cx = random(`${chave}-mx-${i}`) * S;
    const cy = random(`${chave}-my-${i}`) * S;
    const r = 38 + random(`${chave}-mr-${i}`) * 100;
    const claro = random(`${chave}-mc-${i}`) > 0.52;
    const alpha = (0.013 + random(`${chave}-ma-${i}`) * 0.016) * intensidade;
    const cor0 = claro ? `rgba(250, 247, 241, ${alpha * 1.4})` : `rgba(102, 96, 86, ${alpha})`;
    for (const ox of [-S, 0, S]) {
      if (cx + ox + r < 0 || cx + ox - r > S) continue;
      for (const oy of [-S, 0, S]) {
        if (cy + oy + r < 0 || cy + oy - r > S) continue;
        const g = ctx.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r);
        g.addColorStop(0, cor0);
        g.addColorStop(1, 'rgba(102, 96, 86, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  for (let i = 0; i < 1600; i++) {
    const px = random(`${chave}-px-${i}`) * S;
    const py = random(`${chave}-py-${i}`) * S;
    const tam = 0.8 + random(`${chave}-pt-${i}`) * 1.3;
    const a = (0.016 + random(`${chave}-pa-${i}`) * 0.022) * intensidade;
    ctx.fillStyle =
      random(`${chave}-pc-${i}`) > 0.5
        ? `rgba(250, 247, 241, ${a * 1.3})`
        : `rgba(102, 96, 86, ${a})`;
    ctx.fillRect(px, py, tam, tam);
  }

  ctx.lineCap = 'round';
  for (let i = 0; i < 1000; i++) {
    const x0 = random(`${chave}-fx-${i}`) * S;
    const y0 = random(`${chave}-fy-${i}`) * S;
    const ang = random(`${chave}-fa-${i}`) * Math.PI * 2;
    const comp = 5 + random(`${chave}-fl-${i}`) * 17;
    const curv = (random(`${chave}-fk-${i}`) - 0.5) * 5.5;
    const dx1 = Math.cos(ang) * comp;
    const dy1 = Math.sin(ang) * comp;
    const dxm = dx1 / 2 - Math.sin(ang) * curv;
    const dym = dy1 / 2 + Math.cos(ang) * curv;
    const alpha = (0.028 + random(`${chave}-fo-${i}`) * 0.048) * intensidade;
    const tipo = random(`${chave}-ft-${i}`);
    ctx.strokeStyle =
      tipo < 0.62
        ? `rgba(102, 96, 86, ${alpha})`
        : tipo < 0.86
          ? `rgba(250, 247, 241, ${alpha * 1.65})`
          : `rgba(28, 27, 25, ${alpha * 0.45})`;
    ctx.lineWidth = 0.55 + random(`${chave}-fw-${i}`) * 0.7;
    for (const ox of [-S, 0, S]) {
      if (x0 + ox + comp < 0 || x0 + ox - comp > S) continue;
      for (const oy of [-S, 0, S]) {
        if (y0 + oy + comp < 0 || y0 + oy - comp > S) continue;
        ctx.beginPath();
        ctx.moveTo(x0 + ox, y0 + oy);
        ctx.quadraticCurveTo(x0 + ox + dxm, y0 + oy + dym, x0 + ox + dx1, y0 + oy + dy1);
        ctx.stroke();
      }
    }
  }

  const url = canvas.toDataURL('image/png');
  cacheTexturas.set(chave, url);
  return url;
}

export function useTexturasColagem() {
  const texMesa = useMemo(() => obterTexturaPapelColagem('col-mesa', COR_COLAGEM.papelMesa, 1.0), []);
  const texFolha = useMemo(() => obterTexturaPapelColagem('col-folha', COR_COLAGEM.papelFolha, 1.0), []);
  const texClaro = useMemo(() => obterTexturaPapelColagem('col-claro', COR_COLAGEM.papelClaro, 0.88), []);
  const texJornal = useMemo(() => obterTexturaPapelColagem('col-jornal', COR_COLAGEM.papelJornal, 1.05), []);
  return { texMesa, texFolha, texClaro, texJornal };
}

export function clipRecorteColagem(semente: string, amp = 1.0): string {
  const pts: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const xp = i * 10;
    const yp = (i === 0 || i === 10 ? 0.7 : random(`${semente}-t-${i}`) * 1.3) * amp;
    pts.push(`${xp.toFixed(1)}% ${yp.toFixed(2)}%`);
  }
  for (let i = 1; i < 6; i++) {
    const yp = i * 16.6;
    const xp = 100 - random(`${semente}-r-${i}`) * 0.8 * amp;
    pts.push(`${xp.toFixed(2)}% ${yp.toFixed(1)}%`);
  }
  for (let i = 10; i >= 0; i--) {
    const xp = i * 10;
    const yp = 100 - (i === 0 || i === 10 ? 0.7 : random(`${semente}-b-${i}`) * 1.3) * amp;
    pts.push(`${xp.toFixed(1)}% ${yp.toFixed(2)}%`);
  }
  for (let i = 5; i >= 1; i--) {
    const yp = i * 16.6;
    const xp = random(`${semente}-l-${i}`) * 0.8 * amp;
    pts.push(`${xp.toFixed(2)}% ${yp.toFixed(1)}%`);
  }
  return `polygon(${pts.join(', ')})`;
}

export function caminhoBordaRasgadaH(largura: number, yBase: number, amp: number, semente: string): string {
  const passos = 64;
  const pts: string[] = [`M 0 0`, `L ${largura} 0`];
  for (let i = passos; i >= 0; i--) {
    const px = (i / passos) * largura;
    const grosso = (random(`${semente}-g-${Math.floor(i / 3)}`) - 0.5) * amp;
    const fino = (random(`${semente}-f-${i}`) - 0.5) * (amp * 0.45);
    pts.push(`L ${px.toFixed(1)} ${(yBase + grosso + fino).toFixed(1)}`);
  }
  pts.push('Z');
  return pts.join(' ');
}

function caminhoFolhaEntrada(largura: number, altura: number, semente: string): string {
  const passos = 70;
  const pts: string[] = [];
  for (let i = 0; i <= passos; i++) {
    const py = (i / passos) * altura;
    const px = 22 + (random(`${semente}-g-${Math.floor(i / 3)}`) - 0.5) * 14 + (random(`${semente}-f-${i}`) - 0.5) * 7;
    pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  pts.push(`L ${largura} ${altura}`, `L ${largura} 0`, 'Z');
  return pts.join(' ');
}

// ---------- Envelope padrao de cena em folha de papel ----------

export const MesaColagem: React.FC<{
  entrada?: 'direita' | 'esquerda' | 'baixo' | 'nenhuma';
  duracaoFrames: number;
  tiraTexto?: string;
  destaqueTira?: string;
  corDestaqueTira?: string;
  semente: string;
  children: ReactNode;
}> = ({
  entrada = 'direita',
  duracaoFrames,
  tiraTexto,
  destaqueTira,
  corDestaqueTira,
  semente,
  children,
}) => {
  useFontesColagem();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const ehHorizontal = width > height;
  const t = frame / fps;
  const durS = Math.max(1, duracaoFrames / fps);
  const { texMesa, texFolha, texClaro } = useTexturasColagem();
  const pathEntrada = useMemo(() => caminhoFolhaEntrada(1180, 2040, `folha-${semente}`), [semente]);

  const pFolha = entrada === 'nenhuma' ? 1 : power3Out(prog(t, 0, 0.46));
  const dx = entrada === 'direita' ? 1160 * (1 - pFolha) : entrada === 'esquerda' ? -1160 * (1 - pFolha) : 0;
  const dy = entrada === 'baixo' ? 1940 * (1 - pFolha) : 0;
  const rot = entrada === 'direita' ? 2.5 * (1 - pFolha) : entrada === 'esquerda' ? -2.5 * (1 - pFolha) : 0;
  const escCam = 1 + 0.032 * sineInOut(prog(t, 0, durS));

  // Tira opcional de legenda de papel (para videos mudos ou reforco editorial; dividida por ;)
  const frases = useMemo(
    () => (tiraTexto ?? '').split(';').map((s) => s.trim()).filter(Boolean),
    [tiraTexto],
  );
  const janelaFrase = frases.length ? (durS - 0.35) / frases.length : 0;
  const idxFrase =
    frases.length > 0 && t >= 0.16 && t < durS - 0.15
      ? Math.min(frases.length - 1, Math.floor((t - 0.16) / Math.max(0.4, janelaFrase)))
      : -1;
  const fraseAtiva = idxFrase >= 0 ? frases[idxFrase] : null;
  const tIniFrase = 0.16 + Math.max(0, idxFrase) * janelaFrase;
  const pTira = fraseAtiva ? power3Out(prog(t, tIniFrase, 0.14)) : 0;
  const rotTira = idxFrase % 2 === 0 ? -1.0 : 1.0;

  const termosDestaque = useMemo(
    () =>
      new Set(
        (destaqueTira ?? '')
          .toLowerCase()
          .split(/[,;\s]+/)
          .map((x) => x.replace(/[.,!?;:"'()]/g, '').trim())
          .filter(Boolean),
      ),
    [destaqueTira],
  );
  const corTira = resolverCorColagem(corDestaqueTira, COR_COLAGEM.vermelho);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COR_COLAGEM.papelMesa,
        backgroundImage: texMesa ? `url(${texMesa})` : undefined,
        overflow: 'hidden',
      }}
    >
      <AbsoluteFill
        style={{
          transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${escCam.toFixed(4)})`,
          transformOrigin: '540px 900px',
        }}
      >
        <svg
          width={1180}
          height={2040}
          viewBox="0 0 1180 2040"
          style={{
            position: 'absolute',
            left: -60,
            top: -60,
            filter: pFolha < 0.99 ? 'drop-shadow(-22px 10px 28px rgba(28,27,25,0.25))' : undefined,
          }}
        >
          <defs>
            {texFolha && (
              <pattern id={`pat-folha-${semente}`} patternUnits="userSpaceOnUse" width={540} height={540}>
                <image href={texFolha} width={540} height={540} />
              </pattern>
            )}
          </defs>
          <path d={pathEntrada} fill={texFolha ? `url(#pat-folha-${semente})` : COR_COLAGEM.papelFolha} />
        </svg>

        <div
          style={
            ehHorizontal
              ? {
                  position: 'absolute',
                  left: (width - 1080) / 2,
                  top: (height - 1920) / 2 + 60,
                  width: 1080,
                  height: 1920,
                  transform: 'scale(0.82)',
                  transformOrigin: '540px 840px',
                }
              : { position: 'absolute', inset: 0 }
          }
        >
          {children}
        </div>
      </AbsoluteFill>

      {/* Vinheta leve nas bordas */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(28, 27, 25, 0) 58%, rgba(28, 27, 25, 0.17) 100%)',
        }}
      />

      {/* Tira de papel de narracao visual (quando legenda_tira e fornecida) */}
      {fraseAtiva && (
        <div
          style={{
            position: 'absolute',
            left: 90,
            right: 90,
            top: 1326,
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              filter: SOMBRA_PECA,
              opacity: pTira,
              transformOrigin: 'center center',
              transform: `rotate(${rotTira}deg) scale(${(0.92 + 0.08 * pTira).toFixed(4)})`,
              maxWidth: 880,
            }}
          >
            <div
              style={{
                backgroundColor: COR_COLAGEM.papelClaro,
                backgroundImage: texClaro ? `url(${texClaro})` : undefined,
                padding: '14px 28px 16px 28px',
                clipPath: clipRecorteColagem(`tira-${semente}-${idxFrase}`),
                ...ESTILO_TITULO,
                fontSize: fraseAtiva.length > 30 ? 44 : 52,
                lineHeight: 1.12,
                color: COR_COLAGEM.tinta,
                textAlign: 'center',
              }}
            >
              {fraseAtiva.split(/\s+/).map((pal, wi, arr) => {
                const limpa = pal.toLowerCase().replace(/[.,!?;:"'()]/g, '');
                const ehNumeroOuPct = /[+-]?\d+[,.]?\d*%?/.test(pal);
                const marcar = termosDestaque.has(limpa) || (termosDestaque.size === 0 && ehNumeroOuPct);
                return (
                  <span key={wi} style={marcar ? { color: corTira } : undefined}>
                    {pal}
                    {wi < arr.length - 1 ? ' ' : ''}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- Carimbo de borracha reutilizavel com ajuste automatico de largura ----------

export function CarimboColagem({
  texto,
  cor,
  idFiltro,
}: {
  texto: string;
  cor: string;
  idFiltro: string;
}) {
  const limpo = texto.trim().toUpperCase().slice(0, 26);
  const tamanhoFonte = limpo.length > 18 ? 40 : limpo.length > 14 ? 46 : 54;
  const largura = Math.min(760, Math.max(360, Math.round(limpo.length * tamanhoFonte * 0.66 + 88)));
  const altura = 114;
  const off = 9;

  return (
    <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`} style={{ overflow: 'visible', display: 'block' }}>
      <defs>
        <filter id={`tinta-${idFiltro}`} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.04 0.06" numOctaves={3} seed={23} result="p" />
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves={3} seed={51} result="q" />
          <feBlend in="p" in2="q" mode="multiply" result="pq" />
          <feComponentTransfer in="pq">
            <feFuncR type="discrete" tableValues="0 0 0.35 1 1 1 1 1 1" />
            <feFuncG type="discrete" tableValues="0 0 0.35 1 1 1 1 1 1" />
            <feFuncB type="discrete" tableValues="0 0 0.35 1 1 1 1 1 1" />
            <feFuncA type="table" tableValues="1 1" />
          </feComponentTransfer>
        </filter>
        <filter id={`disp-${idFiltro}`} x="-4%" y="-8%" width="108%" height="116%">
          <feTurbulence type="turbulence" baseFrequency="0.075" numOctaves={2} seed={37} result="d" />
          <feDisplacementMap in="SourceGraphic" in2="d" scale="1.3" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <mask id={`mask-${idFiltro}`} maskContentUnits="userSpaceOnUse">
          <rect x={-10} y={-10} width={largura + 20} height={altura + 20} fill="#ffffff" filter={`url(#tinta-${idFiltro})`} />
        </mask>
      </defs>
      <g mask={`url(#mask-${idFiltro})`} filter={`url(#disp-${idFiltro})`}>
        <rect x={1.5} y={1.5} width={largura - 3} height={altura - 3} rx={4} fill="none" stroke={cor} strokeWidth={3} />
        <rect
          x={off + 3.5}
          y={off + 3.5}
          width={largura - (off + 3.5) * 2}
          height={altura - (off + 3.5) * 2}
          rx={2.5}
          fill="none"
          stroke={cor}
          strokeWidth={6.5}
        />
        <text
          x={largura / 2}
          y={altura / 2 + tamanhoFonte * 0.36}
          textAnchor="middle"
          fill={cor}
          style={{
            ...ESTILO_CONDENSADO,
            fontSize: tamanhoFonte,
            letterSpacing: '1.5px',
            textTransform: 'uppercase',
          }}
        >
          {limpo}
        </text>
      </g>
    </svg>
  );
}

// ---------- Gravuras vetoriais editoriais para recortes de jornal ----------

export function GravuraJornal({ icone }: { icone: string }) {
  const tipo = icone.trim().toLowerCase();
  const c = COR_COLAGEM;

  return (
    <svg width={160} height={160} viewBox="0 0 160 160">
      <defs>
        <pattern id={`reticula-${tipo}`} width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.1" fill="rgba(28,27,25,0.22)" />
        </pattern>
      </defs>
      <rect x={8} y={8} width={144} height={144} fill={`url(#reticula-${tipo})`} />

      {tipo === 'banco' ? (
        <g>
          <polygon points="80,22 22,54 138,54" fill={c.tinta} />
          <rect x={26} y={54} width={108} height={9} fill={c.ouro} />
          {[36, 62, 88, 114].map((x) => (
            <rect key={x} x={x} y={65} width={10} height={56} fill={c.tinta} />
          ))}
          <rect x={22} y={122} width={116} height={12} fill={c.tinta} />
        </g>
      ) : tipo === 'grafico' ? (
        <g>
          <rect x={28} y={96} width={20} height={38} fill={c.tintaSuave} />
          <rect x={58} y={78} width={20} height={56} fill={c.tinta} />
          <rect x={88} y={58} width={20} height={76} fill={c.tinta} />
          <rect x={118} y={36} width={20} height={98} fill={c.verde} />
          <path d="M26 84 L64 62 L96 46 L130 24" stroke={c.vermelho} strokeWidth={5} fill="none" strokeLinecap="round" />
        </g>
      ) : tipo === 'industria' ? (
        <g>
          <rect x={24} y={82} width={112} height={54} fill={c.tinta} />
          <polygon points="24,82 52,62 52,82 80,62 80,82 108,62 108,82" fill={c.tinta} />
          <rect x={114} y={34} width={16} height={50} fill={c.vermelho} />
          {[38, 66, 94].map((x) => (
            <rect key={x} x={x} y={98} width={16} height={18} fill={c.papelClaro} />
          ))}
        </g>
      ) : tipo === 'documento' ? (
        <g>
          <rect x={36} y={22} width={88} height={116} fill={c.papelClaro} stroke={c.tinta} strokeWidth={4} />
          {[44, 62, 80, 98].map((y) => (
            <line key={y} x1={50} y1={y} x2={110} y2={y} stroke={c.tinta} strokeWidth={4} />
          ))}
          <circle cx={98} cy={116} r={13} fill={c.vermelho} />
        </g>
      ) : (
        /* Padrao: coletiva / anuncio oficial */
        <g>
          <circle cx={80} cy={46} r={19} fill={c.tinta} />
          <path d="M44 104 C44 77, 116 77, 116 104 Z" fill={c.tinta} />
          <path d="M77 80 L83 80 L85 102 L80 107 L75 102 Z" fill={c.vermelho} />
          <rect x={28} y={104} width={104} height={10} fill={c.tinta} />
          <rect x={38} y={114} width={84} height={38} fill={c.tinta} opacity={0.88} />
          <path d="M62 104 Q58 88 64 84" stroke={c.papelClaro} strokeWidth={3} fill="none" />
          <circle cx={65} cy={83} r={4} fill={c.ouro} />
          <path d="M80 104 L80 82" stroke={c.papelClaro} strokeWidth={3} fill="none" />
          <circle cx={80} cy={80} r={4} fill={c.ouro} />
          <path d="M98 104 Q102 88 96 84" stroke={c.papelClaro} strokeWidth={3} fill="none" />
          <circle cx={95} cy={83} r={4} fill={c.ouro} />
        </g>
      )}
    </svg>
  );
}
