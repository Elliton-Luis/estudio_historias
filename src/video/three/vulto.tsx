import { random, useCurrentFrame } from 'remotion';

type Props = {
  posicao: [number, number, number];
  rotacaoY?: number;
  variante?: 'sombra' | 'queimado';
  visivel?: boolean;
  olhos?: boolean;
  inclinacao?: number; // cabeca tombada (radianos)
};

// Figura alta e magra demais, bracos longos ate os joelhos, cabeca tombada.
// "queimado": pele carbonizada com brasas pulsando e olhos sem pupila.
export const Vulto: React.FC<Props> = ({
  posicao,
  rotacaoY = 0,
  variante = 'sombra',
  visivel = true,
  olhos = true,
  inclinacao = 0.35,
}) => {
  const frame = useCurrentFrame();
  if (!visivel) return null;

  const queimado = variante === 'queimado';
  const pele = queimado ? '#120a06' : '#040404';
  const tombo = inclinacao + Math.sin(frame / 45) * 0.06;
  const respira = 1 + Math.sin(frame / 14) * 0.015;
  const corOlho = queimado ? '#f3ead2' : '#ff2a1a';

  const brasas = [];
  if (queimado) {
    for (let i = 0; i < 46; i++) {
      const a = random(`brasa-a-${i}`) * Math.PI * 2;
      const y = 0.35 + random(`brasa-y-${i}`) * 1.55;
      const raio = y > 1.65 ? 0.12 : y > 0.95 ? 0.17 : 0.08;
      const x = Math.cos(a) * raio + (y < 0.9 ? (i % 2 ? 0.1 : -0.1) : 0);
      const z = Math.sin(a) * raio * 0.7;
      const pulso = 0.4 + 0.6 * Math.abs(Math.sin(frame / (6 + (i % 5)) + i));
      brasas.push(
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[0.006 + random(`brasa-r-${i}`) * 0.012, 6, 6]} />
          <meshBasicMaterial color="#ff6a1a" transparent opacity={pulso} toneMapped={false} />
        </mesh>,
      );
    }
  }

  const mat = <meshStandardMaterial color={pele} roughness={1} />;

  return (
    <group position={posicao} rotation={[0, rotacaoY, 0]}>
      {/* pernas */}
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.45, 0]}>
          <capsuleGeometry args={[0.065, 0.8, 6, 12]} />
          {mat}
        </mesh>
      ))}
      {/* tronco */}
      <mesh position={[0, 1.25, 0]} scale={[1.1 * respira, 1, 0.7 * respira]}>
        <capsuleGeometry args={[0.16, 0.55, 8, 16]} />
        {mat}
      </mesh>
      {/* bracos longos */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.25, 1.48, 0]} rotation={[0, 0, s * 0.06]}>
          <mesh position={[0, -0.48, 0]}>
            <capsuleGeometry args={[0.045, 0.9, 6, 10]} />
            {mat}
          </mesh>
          {[-0.02, 0, 0.02].map((dx, k) => (
            <mesh key={k} position={[dx, -1.02 - k * 0.01, 0.01]}>
              <capsuleGeometry args={[0.009, 0.14, 4, 6]} />
              {mat}
            </mesh>
          ))}
        </group>
      ))}
      {/* pescoco e cabeca tombada */}
      <group position={[0, 1.62, 0]} rotation={[0.1, 0, tombo]}>
        <mesh position={[0, 0.07, 0]}>
          <capsuleGeometry args={[0.045, 0.12, 6, 10]} />
          {mat}
        </mesh>
        <mesh position={[0, 0.25, 0]} scale={[0.85, 1.2, 0.95]}>
          <sphereGeometry args={[0.13, 20, 20]} />
          {mat}
        </mesh>
        {olhos &&
          [-0.045, 0.045].map((x) => (
            <mesh key={x} position={[x, 0.27, 0.115]}>
              <sphereGeometry args={[0.016, 10, 10]} />
              <meshBasicMaterial color={corOlho} toneMapped={false} />
            </mesh>
          ))}
      </group>
      {brasas}
    </group>
  );
};
