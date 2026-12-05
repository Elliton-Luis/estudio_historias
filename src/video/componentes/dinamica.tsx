import type { ReactNode } from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';

// Zoom lento e continuo dentro de cada cena (sensacao de camera viva).
export const Zoom: React.FC<{ duracao: number; forca: number; semente: string; children: ReactNode }> = ({ duracao, forca, semente, children }) => {
  const frame = useCurrentFrame();
  const entrando = random(`zoom-${semente}`) > 0.35; // a maioria aproxima, algumas afastam
  const s = interpolate(frame, [0, duracao], entrando ? [1, 1 + forca] : [1 + forca, 1]);
  const dx = (random(`zoom-x-${semente}`) - 0.5) * forca * 200 * (frame / duracao);
  return <AbsoluteFill style={{ transform: `scale(${s}) translateX(${dx}px)` }}>{children}</AbsoluteFill>;
};

// Tremor de tela nas pancadas (impactos marcados na timeline).
export const Tremor: React.FC<{ impactos: { frame: number; forca: number }[]; escala: number; children: ReactNode }> = ({ impactos, escala, children }) => {
  const frame = useCurrentFrame();
  let a = 0;
  for (const i of impactos) {
    const dt = frame - i.frame;
    if (dt >= 0 && dt < 14) a += i.forca * Math.exp(-dt / 3.5);
  }
  a *= escala;
  if (a < 0.01) return <AbsoluteFill>{children}</AbsoluteFill>;
  const x = (random(`tr-x-${frame}`) - 0.5) * 60 * a;
  const y = (random(`tr-y-${frame}`) - 0.5) * 60 * a;
  const r = (random(`tr-r-${frame}`) - 0.5) * 2.5 * a;
  return (
    <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${1 + 0.05 * a})`, filter: a > 0.4 ? `contrast(${1 + a * 0.3})` : undefined }}>
      {children}
    </AbsoluteFill>
  );
};
