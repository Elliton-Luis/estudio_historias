import type { ReactNode } from 'react';
import { AbsoluteFill, random, useCurrentFrame } from 'remotion';

// "Analog horror": fita VHS velha em preto e branco sobre o episodio inteiro.
// Linhas tortas (deslocamento horizontal), rajadas de distorcao, rolagem vertical, faixa de tracking,
// neve, scanlines e brilho instavel. forca 0..1; picos = trechos (frames) com distorcao extra.
export type Pico = { de: number; ate: number; forca: number };

// cor=true: VHS colorido (aberracao cromatica, cor saturada e vazando); osd: "TOPO|ESQ_BAIXO|DATA|HORA" sobreposto
export const FiltroAnalogico: React.FC<{ forca: number; picos: Pico[]; cor?: boolean; osd?: string; aberracao?: boolean; crt?: boolean; proporcao43?: boolean; children: ReactNode }> = ({ forca, picos, cor = false, osd, aberracao = false, crt = false, proporcao43 = false, children }) => {
  const frame = useCurrentFrame();
  const extra = picos.reduce((m, p) => (frame >= p.de && frame < p.ate ? Math.max(m, p.forca) : m), 0);
  const f = Math.min(1.5, forca + extra);
  const bloco = Math.floor(frame / 5);
  const rajada = random(`an-raj-${bloco}`) > 1 - (0.05 + 0.25 * extra);
  const deslocamento = 6 + 22 * f + (rajada ? 90 + 120 * extra : 0);
  const faixas = 0.015 + 0.03 * random(`an-fx-${frame}`) + (rajada ? 0.06 : 0);
  // rolagem vertical rara (perda de sincronia)
  const rolo = Math.floor(frame / 24);
  const rolando = random(`an-rolo-${rolo}`) > 1 - 0.04 * f - 0.15 * extra;
  const dy = rolando ? ((frame % 24) / 24) * 1920 * (random(`an-rolo-d-${rolo}`) > 0.5 ? 1 : -1) * 0.35 : 0;
  const brilho = 0.95 + random(`an-br-${frame}`) * 0.12 * f;
  const faixaY = ((frame * 9) % 2400) - 300;
  const id = `analogico-${frame}`;

  const conteudo = (
    <>
      <AbsoluteFill
        style={{
          filter: cor
            ? `url(#${id}) saturate(${1.35 + 0.3 * f}) contrast(${1.12 + 0.15 * f}) brightness(${brilho}) sepia(0.12) blur(${0.7 + 0.5 * f}px)`
            : `url(#${id}) grayscale(1) contrast(${1.25 + 0.2 * f}) brightness(${brilho}) blur(${0.8 + 0.6 * f}px)`,
          transform: `translateY(${dy}px)`,
        }}
      >
        {children}
      </AbsoluteFill>
      {/* faixa de tracking (topo/base e rolagem) */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: faixaY, height: 90 + 60 * f, background: 'linear-gradient(transparent, rgba(255,255,255,0.16), rgba(0,0,0,0.35), transparent)', mixBlendMode: 'screen' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 18, background: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.22) 0 4px, transparent 4px 10px)', opacity: 0.35 + 0.25 * f, transform: `translateX(${(random(`an-top-${frame}`) - 0.5) * 40}px)` }} />
      {/* neve nas rajadas */}
      {rajada && (
        <svg width="100%" height="100%" style={{ position: 'absolute', opacity: 0.25 + 0.4 * extra, mixBlendMode: 'screen' }}>
          <filter id={`neve-${frame}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.9 0.05" numOctaves={1} seed={frame} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#neve-${frame})`} />
        </svg>
      )}
      {rajada && <div style={{ position: 'absolute', left: 0, right: 0, top: random(`an-ly-${frame}`) * 1900, height: 10 + 30 * random(`an-lh-${frame}`), background: 'rgba(255,255,255,0.7)' }} />}
      {osd && <Osd texto={osd} frame={frame} />}
      {crt && (
        <>
          <AbsoluteFill style={{ boxShadow: 'inset 0 0 70px 20px rgba(0,0,0,0.75)', borderRadius: proporcao43 ? 40 : 70 }} />
          <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0.06) 0%, transparent 55%)' }} />
          <div style={{ position: 'absolute', inset: -40, border: '50px solid #000', borderRadius: proporcao43 ? 65 : 110 }} />
        </>
      )}
      {/* scanlines */}
      <AbsoluteFill style={{ backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0 3px, transparent 3px 7px)' }} />
      {/* ruido de cabeca na base da tela */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 26, background: 'repeating-linear-gradient(90deg, #ddd 0 3px, #222 3px 9px)', opacity: 0.4, transform: `translateX(${(random(`an-cab-${frame}`) - 0.5) * 60}px)` }} />
    </>
  );

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <filter id={id} x="-5%" y="0" width="110%" height="100%">
          <feTurbulence type="turbulence" baseFrequency={`0.0004 ${faixas.toFixed(4)}`} numOctaves={2} seed={frame % 997} result="ruido" />
          <feColorMatrix in="ruido" type="matrix" values="1 0 0 0 0  0 0 0 0 0.5  0 0 0 0 0  0 0 0 0 1" result="mapa" />
          <feDisplacementMap in="SourceGraphic" in2="mapa" scale={deslocamento} xChannelSelector="R" yChannelSelector="G" result="torto" />
          {(cor || aberracao) && (
            <>
              <feColorMatrix in="torto" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
              <feOffset in="r" dx={4 + 8 * f + (rajada ? 14 : 0)} result="r2" />
              <feColorMatrix in="torto" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
              <feColorMatrix in="torto" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
              <feOffset in="b" dx={-(3 + 6 * f)} result="b2" />
              <feComposite in="r2" in2="g" operator="arithmetic" k2={1} k3={1} result="rg" />
              <feComposite in="rg" in2="b2" operator="arithmetic" k2={1} k3={1} />
            </>
          )}
        </filter>
      </svg>
      {proporcao43 ? (
        <div style={{ position: 'absolute', left: 30, top: 577, width: 1020, height: 765, overflow: 'hidden', background: '#000' }}>
          {conteudo}
        </div>
      ) : (
        conteudo
      )}
    </AbsoluteFill>
  );
};

// Texto de fita: "TOPO|ESQ_BAIXO|DATA|HORA"; a hora corre com o video
const Osd: React.FC<{ texto: string; frame: number }> = ({ texto, frame }) => {
  const [topo = 'PLAY ▶', esq = '', data = '', hora = '00:00'] = texto.split('|').map((x) => x.trim());
  const seg = Math.floor(frame / 30);
  const [h, m] = hora.split(':').map(Number);
  const tot = (h || 0) * 3600 + (m || 0) * 60 + seg;
  const relogio = `${String(Math.floor(tot / 3600) % 24).padStart(2, '0')}:${String(Math.floor(tot / 60) % 60).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`;
  const estilo: React.CSSProperties = { position: 'absolute', fontFamily: '"DejaVu Sans Mono", monospace', fontSize: 50, color: '#f4f4f4', textShadow: '3px 0 #ff3b3b, -3px 0 #3bd5ff, 0 0 8px rgba(0,0,0,0.8)' };
  return (
    <>
      <div style={{ ...estilo, left: 70, top: 110 }}>{topo}</div>
      {Math.floor(frame / 20) % 2 === 0 && <div style={{ ...estilo, right: 70, top: 110, color: '#ff4040' }}>● REC</div>}
      <div style={{ ...estilo, left: 70, bottom: 150 }}>{esq}</div>
      <div style={{ ...estilo, right: 70, bottom: 210 }}>{data}</div>
      <div style={{ ...estilo, right: 70, bottom: 150 }}>{relogio}</div>
    </>
  );
};
