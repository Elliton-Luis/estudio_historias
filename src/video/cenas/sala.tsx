import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { bool, CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { CameraTrilho } from '../three/camera_trilho.tsx';
import { Homem, rostoHomem, type PoseHomem } from '../three/homem.tsx';
import { Tela3D } from '../three/tela3d.tsx';
import { assoalho, chuvisco, madeiraPorta, parede, repetida, visor } from '../three/texturas.ts';
import { Vulto } from '../three/vulto.tsx';

export const exemplo: Exemplo = {
  descricao: 'Sala escura iluminada so pela TV de tubo: videocassete com relogio, sofa, fita na mesa, porta escura atras do sofa.',
  segundos: 6,
  params: { tv: 'estatica', relogio: '03:13', planos: [['geral', 0], ['tv', 2], ['rosto', 4]] },
};

type V3 = [number, number, number];
const SOFA: V3 = [0, 0.55, 1.25]; // quadril do personagem sentado
const BASE: V3 = [SOFA[0], SOFA[1] - 0.62, SOFA[2] - 2.0]; // desloca o Homem (feito para a cama) ate o sofa

// params:
//   planos        cortes: [["geral",0],["tv",2]]  geral | tv | vcr | rosto | porta | fita
//   tv            "estatica" | "azul" | "video" | "desligada"; tv_em [s, "modo"] troca o modo no tempo s
//   relogio       hora no visor do videocassete
//   pessoa        true mostra o protagonista no sofa (padrao); olhos, arregalar_em, olhar_x como no quarto
//   vulto_porta   s em que a figura aparece na porta atras do sofa (-1 = nunca)
//   porta_abre    [ini, fim, angulo] a porta atras do sofa abre devagar
//   tremor        camera na mao
export default function CenaSala({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const [tvEm, tvNovo] = (Array.isArray(params.tv_em) ? params.tv_em : [-1, '']) as [number, string];
  const tv = tvEm >= 0 && t >= tvEm ? tvNovo : txt(params, 'tv', 'estatica');
  const pisca = 0.75 + random(`tvl-${Math.floor(frame / 2)}`) * 0.25;
  const corTv = { estatica: '#c8d2e0', azul: '#2448ff', video: '#9aa8c0', desligada: '#000' }[tv] ?? '#c8d2e0';
  const luzTv = tv === 'desligada' ? 0 : tv === 'azul' ? 3.2 : 2.6 * pisca;

  const abertura = { sono: 0.32, aberto: 0.9, arregalado: 1.3 }[txt(params, 'olhos', 'aberto')] ?? 0.9;
  const arreg = num(params, 'arregalar_em', -1);
  const pose: PoseHomem = {
    sentar: 1,
    telefone: false,
    abertura: arreg >= 0 ? interpolate(t, [arreg, arreg + 0.35], [abertura, 1.35], CLAMP) : abertura,
    olharBaixo: 0,
    olharX: num(params, 'olhar_x', 0),
    respiracaoPresa: bool(params, 'respiracao_presa', false),
  };
  // rosto em coordenadas do mundo (Homem girado 180 graus e deslocado ate o sofa)
  const { cabeca } = rostoHomem(pose);
  const c = new THREE.Vector3(-cabeca.x + BASE[0], cabeca.y + BASE[1], -cabeca.z + BASE[2]);
  const rosto = c.toArray() as V3;

  const [pa0, pa1, paAng] = lista(params, 'porta_abre', [-1, -1, 1.1]);
  const aberturaPorta = pa0 >= 0 ? interpolate(t, [pa0, pa1], [0.12, paAng], CLAMP) : 0.12;
  const vultoEm = num(params, 'vulto_porta', -1);

  const PLANOS: Record<string, { de: V3; ate: V3; alvo: V3; fov: number }> = {
    geral: { de: [1.5, 1.55, 2.7], ate: [1.15, 1.45, 2.35], alvo: [0, 0.8, -2.4], fov: 58 },
    tv: { de: [0.1, 0.86, -1.25], ate: [0.04, 0.83, -1.65], alvo: [0, 0.8, -2.35], fov: 45 },
    vcr: { de: [0.2, 0.63, -1.92], ate: [0.13, 0.59, -2.05], alvo: [0.08, 0.545, -2.3], fov: 38 },
    rosto: { de: [rosto[0] + 0.15, rosto[1] + 0.02, rosto[2] - 0.95], ate: [rosto[0] + 0.08, rosto[1], rosto[2] - 0.72], alvo: rosto, fov: 44 },
    porta: { de: [0.35, 1.15, -0.5], ate: [0.25, 1.12, -0.15], alvo: [0.9, 1.25, 3], fov: 52 },
    fita: { de: [0.45, 0.95, -0.05], ate: [0.3, 0.8, 0.05], alvo: [0, 0.43, 0.3], fov: 45 },
  };
  const planos = (Array.isArray(params.planos) ? params.planos : [['geral', 0]]) as [string, number][];
  let ip = 0;
  for (let i = 0; i < planos.length; i++) if (t >= planos[i][1]) ip = i;
  const plano = PLANOS[planos[ip][0]] ?? PLANOS.geral;
  const iniP = planos[ip][1] * fps;
  const fimP = ip + 1 < planos.length ? planos[ip + 1][1] * fps : duracao;
  const prog = Math.min(1, (frame - iniP) / Math.max(1, fimP - iniP));
  const MOVEL = '#1e140c';

  return (
    <AbsoluteFill>
      <Tela3D camera={{ fov: 55 }}>
        <color attach="background" args={['#000']} />
        <fog attach="fog" args={['#030408', 2.5, 9]} />
        <ambientLight intensity={0.13} />
        {/* luar da janela (lado esquerdo) e luz fria no corredor atras da porta */}
        <pointLight position={[-2.2, 1.9, 0.2]} color="#6f86d6" intensity={4.5} distance={6} decay={1.4} />
        <pointLight position={[0.9, 1.7, 3.8]} color="#8aa0e0" intensity={6} distance={4} decay={1.4} />
        <pointLight position={[0, 0.85, -1.85]} color={corTv} intensity={luzTv} distance={6} decay={1.3} />
        {/* sala */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5, 6]} />
          <meshStandardMaterial map={repetida(assoalho(), 2.5, 3)} roughness={0.6} />
        </mesh>
        {[[0, 1.35, -3, 0], [0, 1.35, 3, Math.PI], [-2.5, 1.35, 0, Math.PI / 2], [2.5, 1.35, 0, -Math.PI / 2]].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[0, r, 0]}>
            <planeGeometry args={[i < 2 ? 5 : 6, 2.7]} />
            <meshStandardMaterial map={repetida(parede(), 2.5, 1.35)} roughness={1} />
          </mesh>
        ))}
        {/* rack, TV de tubo, videocassete */}
        <mesh position={[0, 0.25, -2.6]}>
          <boxGeometry args={[1.4, 0.5, 0.45]} />
          <meshStandardMaterial color={MOVEL} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.8, -2.62]}>
          <boxGeometry args={[0.72, 0.58, 0.52]} />
          <meshStandardMaterial color="#1a1a1c" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.81, -2.355]}>
          <planeGeometry args={[0.56, 0.42]} />
          <meshBasicMaterial color={corTv} map={tv === 'estatica' ? chuvisco(frame % 4) : null} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.54, -2.45]}>
          <boxGeometry args={[0.44, 0.08, 0.3]} />
          <meshStandardMaterial color="#121212" roughness={0.4} />
        </mesh>
        <mesh position={[0.08, 0.545, -2.298]}>
          <planeGeometry args={[0.14, 0.035]} />
          <meshBasicMaterial map={visor(txt(params, 'relogio', '03:13'))} toneMapped={false} />
        </mesh>
        {/* sofa */}
        <mesh position={[0, 0.22, 1.4]}>
          <boxGeometry args={[2.0, 0.44, 0.85]} />
          <meshStandardMaterial color="#3b2a24" roughness={1} flatShading />
        </mesh>
        <mesh position={[0, 0.65, 1.78]}>
          <boxGeometry args={[2.0, 0.6, 0.2]} />
          <meshStandardMaterial color="#3b2a24" roughness={1} flatShading />
        </mesh>
        {/* mesinha com a fita sem etiqueta */}
        <mesh position={[0, 0.2, 0.3]}>
          <boxGeometry args={[0.9, 0.4, 0.5]} />
          <meshStandardMaterial color={MOVEL} roughness={0.7} />
        </mesh>
        <mesh position={[0.05, 0.415, 0.3]} rotation={[0, 0.4, 0]}>
          <boxGeometry args={[0.19, 0.025, 0.1]} />
          <meshStandardMaterial color="#0c0c0c" roughness={0.4} />
        </mesh>
        {/* porta atras do sofa, corredor escuro */}
        <mesh position={[0.9, 1.0, 4.2]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[1.6, 2.4]} />
          <meshStandardMaterial map={repetida(parede(), 0.8, 1.2)} roughness={1} />
        </mesh>
        <group position={[0.475, 0, 2.97]} rotation={[0, -aberturaPorta, 0]}>
          <mesh position={[0.425, 1.025, 0]}>
            <boxGeometry args={[0.85, 2.05, 0.04]} />
            <meshStandardMaterial map={madeiraPorta()} color="#a89888" roughness={0.75} />
          </mesh>
        </group>
        {vultoEm >= 0 && t >= vultoEm && <Vulto posicao={[0.9, 0, 3.35]} rotacaoY={Math.PI} variante="sombra" inclinacao={0.45} />}
        {bool(params, 'pessoa', true) && (
          <group position={BASE} rotation={[0, Math.PI, 0]}>
            <Homem {...pose} />
          </group>
        )}
        <CameraTrilho de={plano.de} ate={plano.ate} alvo={plano.alvo} progresso={prog} passada={0} tremor={num(params, 'tremor', 0.008)} fov={plano.fov} />
      </Tela3D>
    </AbsoluteFill>
  );
}
