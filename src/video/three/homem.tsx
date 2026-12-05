import { useCurrentFrame } from 'remotion';
import * as THREE from 'three';

// Personagem low-poly (cara de PS2): deitado ou sentado na cama, com celular na orelha opcional.
// Olhos expressivos: abertura (sono/aberto/arregalado), direcao do olhar e cabeca inclinada.

export type PoseHomem = {
  sentar: number; // 0 = deitado, 1 = sentado
  telefone: boolean; // celular na orelha
  abertura: number; // olhos: 0.3 sono, 0.9 aberto, 1.3 arregalado
  olharBaixo: number; // 0..1 inclina a cabeca e os olhos para baixo
  olharX?: number; // -1..1 pupilas para os lados
  respiracaoPresa?: boolean;
};

const QUADRIL: [number, number, number] = [0, 0.62, -2.0];
const PESCOCO_ATE_CABECA = 0.76;
const PELE = '#b98466';
const CAMISA = '#2f3b4a';

const anguloTronco = (sentar: number) => -(1 - sentar) * 1.45;

// Posicao da cabeca e direcao do rosto (para as cameras de close)
export function rostoHomem(p: PoseHomem): { cabeca: THREE.Vector3; frente: THREE.Vector3 } {
  const t = anguloTronco(p.sentar);
  const cabeca = new THREE.Vector3(0, PESCOCO_ATE_CABECA, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), t).add(new THREE.Vector3(...QUADRIL));
  const frente = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(1, 0, 0), t + p.olharBaixo * 0.45);
  return { cabeca, frente };
}

// Segmento de membro entre dois pontos
const Osso: React.FC<{ de: [number, number, number]; ate: [number, number, number]; raio: number; cor: string }> = ({ de, ate, raio, cor }) => {
  const a = new THREE.Vector3(...de);
  const b = new THREE.Vector3(...ate);
  const meio = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return (
    <mesh position={meio} quaternion={q}>
      <capsuleGeometry args={[raio, Math.max(0.01, dir.length() - raio * 2), 4, 8]} />
      <meshStandardMaterial color={cor} roughness={0.9} flatShading />
    </mesh>
  );
};

export const Homem: React.FC<PoseHomem> = ({ sentar, telefone, abertura, olharBaixo, olharX = 0, respiracaoPresa }) => {
  const frame = useCurrentFrame();
  const respira = respiracaoPresa ? 0 : Math.sin(frame / 22) * 0.01;
  const piscar = !respiracaoPresa && abertura < 1.1 && frame % 110 < 3 ? 0.1 : 1;
  const olhoY = Math.max(0.08, abertura * piscar);
  const pupila = abertura > 1.1 ? 0.65 : 1;

  const ombroD: [number, number, number] = [0.2, 0.52, 0];
  const ombroE: [number, number, number] = [-0.2, 0.52, 0];
  const cotoveloD: [number, number, number] = telefone ? [0.27, 0.42, 0.14] : [0.24, 0.27, 0.04];
  const maoD: [number, number, number] = telefone ? [0.12, 0.74, 0.07] : [0.2, 0.05, 0.14];

  return (
    <group position={QUADRIL} rotation={[anguloTronco(sentar), 0, 0]}>
      {/* tronco */}
      <mesh position={[0, 0.3, 0]} scale={[1 + respira, 1, 0.62 + respira]}>
        <capsuleGeometry args={[0.17, 0.36, 4, 8]} />
        <meshStandardMaterial color={CAMISA} roughness={1} flatShading />
      </mesh>
      {/* bracos */}
      <Osso de={ombroE} ate={[-0.24, 0.27, 0.04]} raio={0.05} cor={CAMISA} />
      <Osso de={[-0.24, 0.27, 0.04]} ate={[-0.2, 0.05, 0.14]} raio={0.04} cor={PELE} />
      <Osso de={ombroD} ate={cotoveloD} raio={0.05} cor={CAMISA} />
      <Osso de={cotoveloD} ate={maoD} raio={0.04} cor={PELE} />
      {telefone && (
        <group position={maoD} rotation={[0, 0.5, 0.15]}>
          <mesh>
            <boxGeometry args={[0.012, 0.15, 0.072]} />
            <meshStandardMaterial color="#111" roughness={0.4} />
          </mesh>
          <mesh position={[0.007, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.064, 0.14]} />
            <meshBasicMaterial color="#9cc3ff" toneMapped={false} />
          </mesh>
          <pointLight position={[0.1, 0, 0.05]} color="#8fb6ff" intensity={0.6} distance={0.9} decay={1.5} />
        </group>
      )}
      {/* pescoco */}
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.05, 0.055, 0.12, 8]} />
        <meshStandardMaterial color={PELE} flatShading />
      </mesh>
      {/* cabeca */}
      <group position={[0, PESCOCO_ATE_CABECA, 0]} rotation={[olharBaixo * 0.45, olharX * 0.15, 0]}>
        <mesh scale={[0.88, 1.1, 0.95]}>
          <sphereGeometry args={[0.105, 10, 8]} />
          <meshStandardMaterial color={PELE} roughness={0.85} flatShading />
        </mesh>
        {/* cabelo */}
        <mesh position={[0, 0.035, -0.012]} scale={[0.93, 1.05, 1]} rotation={[-0.35, 0, 0]}>
          <sphereGeometry args={[0.106, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial color="#1b1410" roughness={1} flatShading />
        </mesh>
        {/* orelhas e nariz */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.093, 0, -0.005]} scale={[0.4, 1, 0.7]}>
            <sphereGeometry args={[0.025, 6, 5]} />
            <meshStandardMaterial color={PELE} flatShading />
          </mesh>
        ))}
        <mesh position={[0, -0.01, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.017, 0.04, 5]} />
          <meshStandardMaterial color={PELE} flatShading />
        </mesh>
        {/* olhos */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.038, 0.022, 0.088]}>
            <mesh scale={[1.15, olhoY, 0.55]}>
              <sphereGeometry args={[0.0145, 10, 8]} />
              <meshStandardMaterial color="#e9e4da" roughness={0.3} />
            </mesh>
            <mesh position={[olharX * 0.005, -olharBaixo * 0.005, 0.0075]} scale={[pupila, Math.min(1, olhoY) * pupila, 0.5]}>
              <sphereGeometry args={[0.0072, 8, 6]} />
              <meshBasicMaterial color="#120d0a" />
            </mesh>
            {/* sobrancelha: sobe no susto */}
            <mesh position={[0, 0.026 + (abertura - 0.9) * 0.02, 0.004]} rotation={[0, 0, s * (abertura > 1.1 ? 0.25 : 0.05)]}>
              <boxGeometry args={[0.036, 0.006, 0.006]} />
              <meshStandardMaterial color="#1b1410" />
            </mesh>
          </group>
        ))}
        {/* boca: abre no susto */}
        <mesh position={[0, -0.05, 0.087]} scale={[1, abertura > 1.1 ? 2.2 : 0.6, 1]}>
          <boxGeometry args={[0.034, 0.008, 0.006]} />
          <meshBasicMaterial color="#3a1c16" />
        </mesh>
      </group>
    </group>
  );
};
