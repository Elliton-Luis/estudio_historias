import { useThree } from '@react-three/fiber';
import { interpolate, useCurrentFrame } from 'remotion';
import type * as THREE from 'three';

type V3 = [number, number, number];
type Props = {
  de: V3;
  ate: V3;
  alvo: V3;
  progresso: number; // 0..1 dentro da cena
  passada?: number; // balanco de caminhada (0 = parado)
  tremor?: number; // tremor de mao (camera na mao)
  fov?: number; // muda o campo de visao (zoom de lente)
};

// Move a camera de `de` ate `ate` olhando para `alvo`. Tudo derivado do frame.
export const CameraTrilho: React.FC<Props> = ({ de, ate, alvo, progresso, passada = 0.04, tremor = 0.01, fov }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const p = interpolate(progresso, [0, 1], [0, 1], { easing: (t) => t * t * (3 - 2 * t) });

  // Mutacao direta no render: garante que a camera esta posicionada antes
  // do Remotion capturar o frame (frameloop="never").
  const bob = Math.sin(frame / 5) * passada;
  const tx = Math.sin(frame / 7.3) * tremor + Math.sin(frame / 2.9) * tremor * 0.4;
  camera.position.set(
    de[0] + (ate[0] - de[0]) * p + tx,
    de[1] + (ate[1] - de[1]) * p + bob,
    de[2] + (ate[2] - de[2]) * p,
  );
  camera.lookAt(alvo[0] + tx * 2, alvo[1], alvo[2]);
  camera.updateMatrixWorld();
  const pc = camera as THREE.PerspectiveCamera;
  if (fov && pc.fov !== fov) {
    pc.fov = fov;
    pc.updateProjectionMatrix();
  }

  return null;
};
