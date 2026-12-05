import type { ReactNode } from 'react';
import { AbsoluteFill, random, useCurrentFrame } from 'remotion';

// Transforma qualquer cena em "gravacao de fita VHS": cor vazando, tremido de tracking,
// faixa de ruido rolando, linhas, data/hora no canto e PLAY. Uso: params vhs=true vhs_data=".." vhs_hora=".."
export const FiltroVHS: React.FC<{ data: string; hora: string; inicioSeg: number; children: ReactNode }> = ({ data, hora, inicioSeg, children }) => {
  const frame = useCurrentFrame();
  const salto = random(`vhs-salto-${Math.floor(frame / 3)}`) > 0.93;
  const dx = (random(`vhs-x-${frame}`) - 0.5) * (salto ? 30 : 5);
  const faixaY = ((frame * 7) % 2200) - 200;
  const seg = Math.floor(inicioSeg + frame / 30);
  const relogio = `${hora.slice(0, 3)}${String(Number(hora.slice(3, 5)) + Math.floor(seg / 60)).padStart(2, '0')}:${String(seg % 60).padStart(2, '0')}`;
  const texto: React.CSSProperties = { position: 'absolute', fontFamily: '"DejaVu Sans Mono", monospace', fontSize: 52, color: '#f4f4f4', textShadow: '3px 0 #ff3b3b, -3px 0 #3bd5ff' };
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ transform: `translateX(${dx}px)`, filter: 'saturate(1.5) contrast(1.15) brightness(1.15) blur(0.6px) sepia(0.15)' }}>
        {children}
      </AbsoluteFill>
      {/* faixa de ruido de tracking rolando */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: faixaY, height: 70, background: 'linear-gradient(transparent, rgba(255,255,255,0.18), rgba(0,0,0,0.3), transparent)', mixBlendMode: 'screen' }} />
      {salto && <div style={{ position: 'absolute', left: 0, right: 0, top: random(`vhs-y-${frame}`) * 1800, height: 24, background: 'rgba(255,255,255,0.5)' }} />}
      <AbsoluteFill style={{ backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0 2px, transparent 2px 6px)' }} />
      <div style={{ ...texto, left: 70, top: 120 }}>PLAY ▶</div>
      <div style={{ ...texto, left: 70, bottom: 150 }}>{data}</div>
      <div style={{ ...texto, right: 70, bottom: 150 }}>{relogio}</div>
    </AbsoluteFill>
  );
};
