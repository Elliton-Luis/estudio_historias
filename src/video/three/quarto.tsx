import type { ReactNode } from 'react';
import { assoalho, cobertor, listras, madeiraPorta, parede, repetida, teto } from './texturas.ts';

// Quarto de apartamento a noite. Coordenadas (metros):
//   x: -2..2   z: -3 (cabeceira) .. 2 (parede da porta)   altura 2.7
//   cama no centro encostada em z=-3; criado-mudo a direita; janela com persiana a esquerda;
//   porta do quarto na parede z=2 (x ~ 1), abrindo para dentro, corredor escuro atras.

export const QUARTO = {
  colchaoY: 0.56,
  criado: [1.15, 0.56, -2.65] as [number, number, number], // topo do criado-mudo
  porta: { dobradica: [0.55, 0, 1.98] as [number, number, number], largura: 0.85, altura: 2.05 },
};

type Props = {
  aberturaPorta?: number; // radianos (0 = fechada)
  giroMacaneta?: number; // 0..1 (alavanca abaixando)
  luzCorredor?: number; // 0..1, luz fraca no fim do corredor
  children?: ReactNode;
};

const MADEIRA = '#2a1a10';

export const Quarto: React.FC<Props> = ({ aberturaPorta = 0.3, giroMacaneta = 0, luzCorredor = 0.4, children }) => {
  const { dobradica, largura, altura } = QUARTO.porta;
  return (
    <group>
      {/* piso, teto, paredes */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.5]}>
        <planeGeometry args={[4, 5]} />
        <meshStandardMaterial map={repetida(assoalho(), 2, 2.5)} roughness={0.6} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 2.7, -0.5]}>
        <planeGeometry args={[4, 5]} />
        <meshStandardMaterial map={repetida(teto(), 2, 2.5)} color="#6d6a62" roughness={1} />
      </mesh>
      <mesh position={[0, 1.35, -3]}>
        <planeGeometry args={[4, 2.7]} />
        <meshStandardMaterial map={repetida(parede(), 2, 1.35)} roughness={1} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 2, 1.35, -0.5]} rotation={[0, -s * (Math.PI / 2), 0]}>
          <planeGeometry args={[5, 2.7]} />
          <meshStandardMaterial map={repetida(parede(), 2.5, 1.35)} roughness={1} />
        </mesh>
      ))}
      {/* parede da porta, com o vao */}
      <mesh position={[-0.73, 1.35, 2]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.55, 2.7]} />
        <meshStandardMaterial map={repetida(parede(), 1.3, 1.35)} roughness={1} />
      </mesh>
      <mesh position={[1.71, 1.35, 2]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.58, 2.7]} />
        <meshStandardMaterial map={repetida(parede(), 0.3, 1.35)} roughness={1} />
      </mesh>
      <mesh position={[0.975, 2.375, 2]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[largura, 0.65]} />
        <meshStandardMaterial map={repetida(parede(), 0.4, 0.3)} roughness={1} />
      </mesh>

      {/* corredor escuro atras da porta */}
      <mesh position={[0.975, 1.0, 3.6]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.4, 2.2]} />
        <meshBasicMaterial color={`rgb(${Math.round(18 * luzCorredor)},${Math.round(16 * luzCorredor)},${Math.round(14 * luzCorredor)})`} />
      </mesh>
      <pointLight position={[0.975, 1.6, 3.4]} color="#ffb070" intensity={0.5 * luzCorredor} distance={2.5} decay={1.6} />

      {/* porta do quarto + macaneta de alavanca */}
      <group position={dobradica} rotation={[0, aberturaPorta, 0]}>
        <mesh position={[largura / 2, altura / 2, 0]}>
          <boxGeometry args={[largura, altura, 0.04]} />
          <meshStandardMaterial map={madeiraPorta()} color="#b8a898" roughness={0.75} />
        </mesh>
        <group position={[largura - 0.09, 1.0, -0.035]} rotation={[0, 0, -giroMacaneta * 0.7]}>
          <mesh position={[-0.055, 0, 0]}>
            <boxGeometry args={[0.12, 0.018, 0.022]} />
            <meshStandardMaterial color="#b9b2a2" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.02, 12]} />
            <meshStandardMaterial color="#9a9384" metalness={0.9} roughness={0.3} />
          </mesh>
        </group>
      </group>

      {/* cama: estrutura sobre pes (vao escuro embaixo), colchao, travesseiro, cobertor */}
      <mesh position={[0, 0.2, -2.0]}>
        <boxGeometry args={[1.6, 0.12, 2.0]} />
        <meshStandardMaterial color={MADEIRA} roughness={0.8} />
      </mesh>
      {[[-0.75, -2.95], [0.75, -2.95], [-0.75, -1.05], [0.75, -1.05]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.07, z]}>
          <boxGeometry args={[0.06, 0.14, 0.06]} />
          <meshStandardMaterial color={MADEIRA} />
        </mesh>
      ))}
      <mesh position={[0, 0.39, -2.0]}>
        <boxGeometry args={[1.5, 0.26, 1.95]} />
        <meshStandardMaterial color="#cfc8bc" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.85, -2.98]}>
        <boxGeometry args={[1.7, 0.9, 0.06]} />
        <meshStandardMaterial color={MADEIRA} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.6, -2.72]} scale={[1, 0.35, 0.6]}>
        <sphereGeometry args={[0.32, 10, 8]} />
        <meshStandardMaterial color="#d8d2c6" roughness={1} />
      </mesh>
      <mesh position={[0, 0.6, -1.55]}>
        <boxGeometry args={[1.56, 0.14, 1.05]} />
        <meshStandardMaterial map={cobertor()} roughness={1} />
      </mesh>
      {/* vazio embaixo da cama */}
      <mesh position={[0, 0.13, -1.0]}>
        <planeGeometry args={[1.5, 0.26]} />
        <meshBasicMaterial color="#000" />
      </mesh>

      {/* criado-mudo e abajur apagado */}
      <mesh position={[1.15, 0.28, -2.65]}>
        <boxGeometry args={[0.45, 0.56, 0.4]} />
        <meshStandardMaterial color={MADEIRA} roughness={0.7} />
      </mesh>
      <mesh position={[1.28, 0.75, -2.78]}>
        <cylinderGeometry args={[0.07, 0.12, 0.18, 10]} />
        <meshStandardMaterial color="#b9ad95" roughness={0.9} />
      </mesh>

      {/* guarda-roupa */}
      <mesh position={[-1.68, 1.0, 1.2]}>
        <boxGeometry args={[0.6, 2.0, 1.2]} />
        <meshStandardMaterial color="#24170e" roughness={0.75} />
      </mesh>

      {/* janela com persiana e luar */}
      <group position={[-1.98, 1.45, -1.3]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0, -0.01]}>
          <planeGeometry args={[1.0, 1.2]} />
          <meshBasicMaterial color="#5a72b8" toneMapped={false} />
        </mesh>
        {Array.from({ length: 14 }, (_, i) => (
          <mesh key={i} position={[0, -0.56 + i * 0.086, 0.02]} rotation={[0.5, 0, 0]}>
            <boxGeometry args={[1.0, 0.06, 0.004]} />
            <meshStandardMaterial color="#c8c2b4" roughness={0.8} />
          </mesh>
        ))}
      </group>
      {/* faixas de luar caindo na cama e na parede */}
      <mesh rotation={[-Math.PI / 2, 0, 0.35]} position={[-0.35, 0.68, -1.7]}>
        <planeGeometry args={[1.6, 1.5]} />
        <meshBasicMaterial map={listras()} color="#6f88d8" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <directionalLight position={[-4, 2.5, -1.3]} intensity={0.6} color="#7d93e0" />
      <ambientLight intensity={0.11} />
      {/* luar rebatido no quarto e luz do corredor vazando pela porta */}
      <pointLight position={[0, 2.2, 0]} color="#6d82c8" intensity={1.3} distance={6} decay={1.4} />
      <pointLight position={[0.95, 1.2, 1.6]} color="#ffb070" intensity={0.35 + 0.9 * luzCorredor} distance={2.4} decay={1.5} />
      {children}
    </group>
  );
};
