import { useThree } from '@react-three/fiber';
import { ThreeCanvas } from '@remotion/three';
import type { ReactNode } from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { useVisual } from '../lib/contexto.ts';

type Props = { camera: { fov: number; near?: number; far?: number }; children: ReactNode };

// Toda cena 3D usa esta tela. O modo vem do estilo do episodio:
//   moderno: antialias, resolucao cheia
//   ps2:     resolucao baixa ampliada sem suavizar (serrilhado), texturas pixeladas,
//            pontilhado de cor e linhas de TV
export const Tela3D: React.FC<Props> = ({ camera, children }) => {
  const { width, height } = useVideoConfig();
  const { visual3d } = useVisual();
  const ps2 = visual3d.modo === 'ps2';
  const px = ps2 ? (visual3d.pixelizacao ?? 0.34) : 1;

  return (
    <AbsoluteFill style={{ imageRendering: ps2 ? 'pixelated' : 'auto' }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ near: 0.05, far: 90, ...camera }}
        dpr={px}
        gl={{ antialias: !ps2, powerPreference: 'high-performance' }}
      >
        {ps2 && visual3d.texturas_pixeladas !== false && <TexturasPixeladas />}
        {children}
      </ThreeCanvas>
      {ps2 && <FiltroPS2 pixel={1 / px} dither={visual3d.dither ?? 0.1} scanlines={visual3d.scanlines ?? 0.06} />}
    </AbsoluteFill>
  );
};

// Troca o filtro de todas as texturas da cena para "nearest" (pixels duros)
const TexturasPixeladas: React.FC = () => {
  const scene = useThree((s) => s.scene);
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    const t = m?.map;
    if (t && t.magFilter !== THREE.NearestFilter) {
      t.magFilter = THREE.NearestFilter;
      t.minFilter = THREE.NearestMipmapNearestFilter;
      t.needsUpdate = true;
    }
  });
  return null;
};

// Matriz de Bayer 4x4 como SVG: pontilhado ordenado tipico de console antigo
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const svgBayer = (() => {
  const rects = BAYER.map((v, i) => `<rect x="${i % 4}" y="${Math.floor(i / 4)}" width="1" height="1" fill="rgb(${v * 17},${v * 17},${v * 17})"/>`).join('');
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4" shape-rendering="crispEdges">${rects}</svg>`)}")`;
})();

const FiltroPS2: React.FC<{ pixel: number; dither: number; scanlines: number }> = ({ pixel, dither, scanlines }) => (
  <>
    <AbsoluteFill
      style={{
        backgroundImage: svgBayer,
        backgroundSize: `${pixel * 4}px ${pixel * 4}px`,
        imageRendering: 'pixelated',
        mixBlendMode: 'overlay',
        opacity: dither,
      }}
    />
    <AbsoluteFill
      style={{
        backgroundImage: `repeating-linear-gradient(0deg, rgba(0,0,0,${scanlines}) 0px, rgba(0,0,0,${scanlines}) ${pixel / 2}px, transparent ${pixel / 2}px, transparent ${pixel}px)`,
      }}
    />
  </>
);
