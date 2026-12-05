import { random, useCurrentFrame } from 'remotion';

type Props = {
  posicao: [number, number, number];
  semente: string;
  falhando?: boolean; // pisca de forma irregular
  intensidade?: number;
  cor?: string;
};

// Intensidade da luz no frame: deterministica (mesmo frame = mesmo valor).
export function brilho(frame: number, semente: string, falhando: boolean): number {
  const leve = 0.92 + random(`${semente}-${frame}`) * 0.08;
  if (!falhando) return leve;
  const bloco = Math.floor(frame / 3);
  return random(`${semente}-falha-${bloco}`) < 0.3 ? 0.04 : leve;
}

export const LuzTeto: React.FC<Props> = ({ posicao, semente, falhando = false, intensidade = 9, cor = '#ffd9a0' }) => {
  const frame = useCurrentFrame();
  const b = brilho(frame, semente, falhando);
  return (
    <group position={posicao}>
      <pointLight color={cor} intensity={intensidade * b} distance={9} decay={1.6} />
      <mesh>
        <boxGeometry args={[0.7, 0.05, 0.25]} />
        <meshBasicMaterial color={cor} transparent opacity={0.2 + 0.8 * b} />
      </mesh>
    </group>
  );
};
