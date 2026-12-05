import { random, useCurrentFrame } from 'remotion';
import { fuligem, halo, madeiraPorta, placaNumero, silhuetaIdosa } from './texturas.ts';

export type PropsPortaCorredor = {
  numero: number;
  posicao: [number, number, number]; // ponto na parede, no chao
  lado: -1 | 1; // -1 parede esquerda, 1 parede direita
  abertura?: number; // 0 = fechada; ~0.5 = entreaberta (radianos)
  queimada?: boolean;
  moradora?: boolean; // silhueta da vizinha na fresta
};

const L = 0.95;
const A = 2.1;

// Porta de apartamento: batente, folha de madeira, placa de latao, macaneta.
// Entreaberta: luz quente vazando e, opcionalmente, a silhueta de quem espia.
export const PortaCorredor: React.FC<PropsPortaCorredor> = ({ numero, posicao, lado, abertura = 0, queimada = false, moradora = false }) => {
  const frame = useCurrentFrame();
  const aberta = abertura > 0;
  const tremula = 0.85 + random(`porta-luz-${numero}-${Math.floor(frame / 4)}`) * 0.15;

  return (
    <group position={posicao} rotation={[0, lado === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}>
      {/* batente */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (L / 2 + 0.05), A / 2, 0.03]}>
          <boxGeometry args={[0.1, A + 0.1, 0.07]} />
          <meshStandardMaterial color={queimada ? '#0e0907' : '#24150c'} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, A + 0.05, 0.03]}>
        <boxGeometry args={[L + 0.2, 0.1, 0.07]} />
        <meshStandardMaterial color={queimada ? '#0e0907' : '#24150c'} roughness={0.8} />
      </mesh>

      {/* vao: escuro, ou luz quente do apartamento */}
      <mesh position={[0, A / 2, 0.004]}>
        <planeGeometry args={[L, A]} />
        {aberta ? (
          <meshBasicMaterial color="#ffae5c" map={halo()} toneMapped={false} />
        ) : (
          <meshBasicMaterial color="#000" />
        )}
      </mesh>
      {aberta && moradora && (
        <mesh position={[0.12, 0.78, 0.008]}>
          <planeGeometry args={[0.75, 1.5]} />
          <meshBasicMaterial map={silhuetaIdosa()} transparent />
        </mesh>
      )}
      {aberta && <pointLight position={[0.2, 1.2, 0.6]} color="#ffa24d" intensity={4 * tremula} distance={4.5} decay={1.6} />}

      {/* folha da porta, gira na dobradica */}
      <group position={[-L / 2, 0, 0.03]} rotation={[0, -abertura, 0]}>
        <mesh position={[L / 2, A / 2, 0]}>
          <boxGeometry args={[L, A, 0.045]} />
          <meshStandardMaterial map={madeiraPorta()} color={queimada ? '#3a3330' : '#ffffff'} roughness={0.75} />
        </mesh>
        <mesh position={[L / 2, 1.62, 0.026]}>
          <planeGeometry args={[0.2, 0.1]} />
          <meshStandardMaterial map={placaNumero(String(numero))} metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[L - 0.1, 1.0, 0.05]}>
          <sphereGeometry args={[0.035, 12, 12]} />
          <meshStandardMaterial color="#8a7346" metalness={0.9} roughness={0.3} />
        </mesh>
      </group>

      {queimada && (
        <mesh position={[0, 1.6, 0.012]}>
          <planeGeometry args={[2.4, 3.2]} />
          <meshBasicMaterial map={fuligem(`p${numero}`)} transparent depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};
