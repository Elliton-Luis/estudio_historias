import { interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { bool, CLAMP, lista, num, type Exemplo, type PropsCena } from '../lib/params.ts';
import { CameraTrilho } from '../three/camera_trilho.tsx';
import { Tela3D } from '../three/tela3d.tsx';
import { assoalho, halo, janela, madeiraPorta, repetida, teto } from '../three/texturas.ts';

export const exemplo: Exemplo = {
  descricao: 'Dentro do apartamento, de frente para a porta. Luz do corredor vaza por baixo; sombras de pes aparecem.',
  segundos: 6,
  params: { pes: true, pes_em: 0.3, batidas: [1], camera_de: 3.4, camera_ate: 2.4, legenda: 'alto' },
};

type V3 = [number, number, number];
// Enquadramentos prontos: de -> ate (movimento dentro do plano) olhando para alvo
const PLANOS: Record<string, { de: (d0: number, d1: number) => V3; ate: (d0: number, d1: number) => V3; alvo: V3 }> = {
  geral: { de: (d0) => [0.25, 1.45, d0], ate: (_d0, d1) => [0.15, 1.4, d1], alvo: [0, 0.95, 0] },
  fresta: { de: () => [0.05, 0.3, 1.35], ate: () => [0, 0.22, 0.95], alvo: [0, 0.02, 0] },
  olho: { de: () => [0.12, 1.56, 0.8], ate: () => [0.04, 1.55, 0.5], alvo: [0, 1.55, 0] },
  corrente: { de: () => [0.8, 1.35, 0.9], ate: () => [0.62, 1.32, 0.62], alvo: [0.4, 1.3, 0] },
  macaneta: { de: () => [0.55, 1.0, 0.8], ate: () => [0.45, 1.0, 0.5], alvo: [0.36, 1.0, 0] },
};

// Instantes das 3 pancadas dentro do som "batidas" (src/audio/sfx.py)
const PANCADAS = [0.1, 0.95, 1.8];

// params:
//   pes, pes_em (0..1)      sombras de dois pes na fresta
//   batidas [s, ...]        momentos (s) em que o som "batidas" comeca: a porta treme junto
//   camera_de, camera_ate   distancia da camera ate a porta (m)
//   corrente                corrente de seguranca na porta (padrao true)
//   luz_fresta              intensidade da luz do corredor (0 = apagada)
//   legenda                 "alto" deixa a fresta livre (recomendado nesta cena)
//   planos                  cortes de camera: [["geral", 0], ["fresta", 2.5], ["olho", 5]]
//                           (geral | fresta | olho | corrente | macaneta, segundo em que comeca)
export default function CenaPorta({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const progresso = frame / duracao;

  const pes = bool(params, 'pes', false) && progresso >= num(params, 'pes_em', 0);
  const corrente = bool(params, 'corrente', true);
  const d0 = num(params, 'camera_de', 3.2);
  const d1 = num(params, 'camera_ate', 2.5);

  // tremor da porta: impulso amortecido a cada pancada
  let tremor = 0;
  for (const b of lista(params, 'batidas', [])) {
    for (const p of PANCADAS) {
      const dt = t - (b + p);
      if (dt >= 0 && dt < 0.4) tremor += Math.exp(-dt * 14) * Math.sin(dt * 90);
    }
  }
  const falha = random(`fresta-${Math.floor(frame / 3)}`) < 0.08 ? 0.3 : 1;
  const luz = num(params, 'luz_fresta', 1) * falha * (1 - Math.min(0.5, Math.abs(tremor) * 0.5));
  const entradaPes = pes ? interpolate(progresso, [num(params, 'pes_em', 0), num(params, 'pes_em', 0) + 0.08], [0, 1], CLAMP) : 0;

  // plano atual (cortes de camera)
  const planos = (Array.isArray(params.planos) ? params.planos : [['geral', 0]]) as [string, number][];
  let iPlano = 0;
  for (let i = 0; i < planos.length; i++) if (t >= planos[i][1]) iPlano = i;
  const plano = PLANOS[planos[iPlano][0]] ?? PLANOS.geral;
  const iniPlano = planos[iPlano][1] * fps;
  const fimPlano = iPlano + 1 < planos.length ? planos[iPlano + 1][1] * fps : duracao;
  const progPlano = Math.min(1, (frame - iniPlano) / Math.max(1, fimPlano - iniPlano));

  const L = 0.92;
  const A = 2.1;

  return (
    <Tela3D camera={{ fov: 55, near: 0.05, far: 30 }}>
      <color attach="background" args={['#000']} />
      <fog attach="fog" args={['#000', 2, 9]} />
      <ambientLight intensity={0.09} />
      <directionalLight position={[-3, 2.5, 3]} intensity={0.55} color="#7d93d6" />
      {/* abajur fraco fora de quadro, a direita */}
      <pointLight position={[1.7, 0.9, 2.2]} color="#ff9b52" intensity={1.2} distance={4} decay={1.6} />
      {/* preenchimento frio (luz da janela rebatida) para os planos fechados nao sumirem no escuro */}
      <pointLight position={[0.5, 1.6, 1.3]} color="#8aa0d8" intensity={1.6} distance={3} decay={1.5} />

      {/* comodo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2.5]}>
        <planeGeometry args={[4, 5]} />
        <meshStandardMaterial map={repetida(assoalho(), 2, 2.5)} roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.4, 0]}>
        <planeGeometry args={[4, 2.8]} />
        <meshStandardMaterial map={repetida(teto(), 2, 1.4)} color="#8f8676" roughness={1} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 2, 1.4, 2.5]} rotation={[0, -s * (Math.PI / 2), 0]}>
          <planeGeometry args={[5, 2.8]} />
          <meshStandardMaterial map={repetida(teto(), 2.5, 1.4)} color="#7a7264" roughness={1} />
        </mesh>
      ))}
      {/* luz da lua pela janela, projetada na parede esquerda */}
      <mesh position={[-1.985, 1.5, 2.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.1, 1.6]} />
        <meshBasicMaterial map={janela()} color="#5d76c9" transparent opacity={0.22} depthWrite={false} />
      </mesh>

      {/* porta */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (L / 2 + 0.05), A / 2, 0.03]}>
          <boxGeometry args={[0.1, A + 0.1, 0.07]} />
          <meshStandardMaterial color="#2b1a0f" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, A + 0.05, 0.03]}>
        <boxGeometry args={[L + 0.2, 0.1, 0.07]} />
        <meshStandardMaterial color="#2b1a0f" roughness={0.8} />
      </mesh>
      <group position={[0, 0, 0.04 + tremor * 0.006]} rotation={[tremor * 0.004, 0, 0]}>
        <mesh position={[0, A / 2 + 0.02, 0]}>
          <boxGeometry args={[L, A - 0.03, 0.045]} />
          <meshStandardMaterial map={madeiraPorta()} roughness={0.75} />
        </mesh>
        {/* olho magico */}
        <mesh position={[0, 1.55, 0.026]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.012, 16]} />
          <meshStandardMaterial color="#a08850" metalness={0.9} roughness={0.25} />
        </mesh>
        {/* macaneta e fechadura */}
        <mesh position={[0.36, 1.0, 0.05]}>
          <sphereGeometry args={[0.035, 12, 12]} />
          <meshStandardMaterial color="#8a7346" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0.36, 1.12, 0.026]}>
          <boxGeometry args={[0.05, 0.08, 0.01]} />
          <meshStandardMaterial color="#6b5a35" metalness={0.8} roughness={0.4} />
        </mesh>
        {/* corrente */}
        {corrente &&
          Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[0.3 + i * 0.04, 1.32 - Math.sin((i / 6) * Math.PI) * 0.05, 0.06]} rotation={[0, i % 2 ? Math.PI / 2 : 0, 0]}>
              <torusGeometry args={[0.014, 0.004, 6, 12]} />
              <meshStandardMaterial color="#9c9c9c" metalness={1} roughness={0.3} />
            </mesh>
          ))}
      </group>

      {/* fresta de luz por baixo da porta */}
      <mesh position={[0, 0.008, 0.035]}>
        <planeGeometry args={[L - 0.02, 0.016]} />
        <meshBasicMaterial color="#ffd08a" toneMapped={false} transparent opacity={luz} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0.4]}>
        <planeGeometry args={[2.2, 1.1]} />
        <meshBasicMaterial map={halo()} color="#ffbe6e" transparent opacity={0.22 * luz} depthWrite={false} />
      </mesh>
      <pointLight position={[0, 0.05, 0.25]} color="#ffbe6e" intensity={1.4 * luz} distance={2.2} decay={1.4} />

      {/* pes: tapam a fresta e projetam duas sombras longas */}
      {pes &&
        [-0.13, 0.13].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.008, 0.037]}>
              <planeGeometry args={[0.13, 0.017]} />
              <meshBasicMaterial color="#000" transparent opacity={entradaPes} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x * 1.3, 0.005, 0.38]}>
              <planeGeometry args={[0.15, 0.7]} />
              <meshBasicMaterial color="#000" transparent opacity={0.8 * entradaPes} depthWrite={false} />
            </mesh>
          </group>
        ))}

      <CameraTrilho de={plano.de(d0, d1)} ate={plano.ate(d0, d1)} alvo={plano.alvo} progresso={progPlano} passada={0} tremor={0.012} />
    </Tela3D>
  );
}
