import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { bool, CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { CameraTrilho } from '../three/camera_trilho.tsx';
import { Homem, rostoHomem, type PoseHomem } from '../three/homem.tsx';
import { QUARTO, Quarto } from '../three/quarto.tsx';
import { Tela3D } from '../three/tela3d.tsx';

export const exemplo: Exemplo = {
  descricao: 'Quarto a noite: homem na cama, celular no criado-mudo, persiana com luar, porta entreaberta com macaneta que gira.',
  segundos: 7,
  params: { rotulo: '03h17', celular: 'tocando', olhos: 'sono', sentar_em: 3, telefone_em: 4, planos: [['geral', 0], ['celular', 1.5], ['rosto', 3.5]] },
};

type V3 = [number, number, number];
type Plano = { de: V3; ate: V3; alvo: V3; fov: number };

// params:
//   planos           cortes de camera: [["geral", 0], ["rosto", 2.5]]
//                    geral | cama | celular | rosto | porta | macaneta | embaixo
//   pose             "deitado" | "sentado" (inicio); sentar_em: s em que ele senta
//   telefone         celular na orelha desde o inicio; telefone_em: s em que leva o celular a orelha
//   celular          no criado-mudo: "tocando" (tela acesa + vibrando) | "apagado" | "nenhum"
//   olhos            "sono" | "aberto" | "arregalado"; arregalar_em: s
//   olhar_baixo      [ini, fim] s: a cabeca desce devagar
//   olhar_x          -1..1 desvia o olhar (0.8 = para a porta)
//   respiracao_presa true congela a respiracao
//   porta_abertura   radianos; porta_abre [ini, fim, angulo]; macaneta_gira [ini, fim] s; macaneta_volta [ini, fim] s
//   tremor, passada  camera na mao (ex.: tremor=.03 passada=.02 para filmagem amadora)
//   planos extras    em_pe (alguem em pe ao lado da cama), vira_porta
//   vhs=true vhs_data="SAB 22 NOV 2026" vhs_hora="03:14" vira gravacao de fita (qualquer cena)
//   luz_corredor     0..1
//   rotulo           texto no canto (ex.: "03h17")
//   legenda          "alto" para subir a legenda
export default function CenaQuarto({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / fps;
  const rampa = (ini: number, d: number) => interpolate(t, [ini, ini + d], [0, 1], CLAMP);

  // pose do personagem
  const sentarEm = num(params, 'sentar_em', -1);
  const sentar = txt(params, 'pose', 'deitado') === 'sentado' ? 1 : sentarEm >= 0 ? rampa(sentarEm, 0.9) : 0;
  const telefoneEm = num(params, 'telefone_em', -1);
  const telefone = bool(params, 'telefone', false) || (telefoneEm >= 0 && t >= telefoneEm);
  const abertBase = { sono: 0.32, aberto: 0.9, arregalado: 1.3 }[txt(params, 'olhos', 'aberto')] ?? 0.9;
  const arregalarEm = num(params, 'arregalar_em', -1);
  const abertura = arregalarEm >= 0 ? interpolate(t, [arregalarEm, arregalarEm + 0.35], [abertBase, 1.35], CLAMP) : abertBase;
  const [ob0, ob1] = lista(params, 'olhar_baixo', [-1, -1]);
  const olharBaixo = ob0 >= 0 ? interpolate(t, [ob0, ob1], [0, 1], CLAMP) : 0;
  const pose: PoseHomem = {
    sentar,
    telefone,
    abertura,
    olharBaixo,
    olharX: num(params, 'olhar_x', 0),
    respiracaoPresa: bool(params, 'respiracao_presa', false),
  };

  // porta e macaneta
  const [pa0, pa1, paAng] = lista(params, 'porta_abre', [-1, -1, 1.2]);
  const abertPorta = pa0 >= 0 ? interpolate(t, [pa0, pa1], [num(params, 'porta_abertura', 0.05), paAng], CLAMP) : num(params, 'porta_abertura', 0.3);
  const [mg0, mg1] = lista(params, 'macaneta_gira', [-1, -1]);
  const [mv0, mv1] = lista(params, 'macaneta_volta', [-1, -1]);
  let giro = mg0 >= 0 ? interpolate(t, [mg0, mg1], [0, 1], CLAMP) : 0;
  if (mv0 >= 0) giro *= interpolate(t, [mv0, mv1], [1, 0], CLAMP);

  // celular no criado-mudo
  const estadoCel = txt(params, 'celular', telefone ? 'nenhum' : 'apagado');
  const vibra = estadoCel === 'tocando' && Math.floor(t * 1.4) % 2 === 0 ? Math.sin(frame * 2.7) * 0.004 : 0;

  // cameras
  const { cabeca, frente } = rostoHomem(pose);
  const c = cabeca.toArray() as V3;
  const perto = (d: number, sobe = 0.0, lado = 0.04): V3 => cabeca.clone().add(frente.clone().multiplyScalar(d)).add(new THREE.Vector3(lado, sobe, 0)).toArray() as V3;
  const [dx, , dz] = QUARTO.porta.dobradica;
  const L = QUARTO.porta.largura;
  const mac: V3 = [dx + (L - 0.09) * Math.cos(abertPorta) - 0.035 * Math.sin(abertPorta), 1.0, dz - (L - 0.09) * Math.sin(abertPorta) - 0.035 * Math.cos(abertPorta)];
  const PLANOS: Record<string, Plano> = {
    geral: { de: [1.55, 1.75, 1.5], ate: [1.35, 1.62, 1.05], alvo: [0, 0.6, -2.3], fov: 62 },
    cama: { de: [0.6, 2.35, -0.9], ate: [0.45, 2.15, -1.3], alvo: [0, 0.62, -2.55], fov: 55 },
    celular: { de: [1.0, 0.86, -2.3], ate: [1.07, 0.74, -2.47], alvo: [1.15, 0.57, -2.66], fov: 42 },
    rosto: { de: perto(0.95, 0.03, 0.08), ate: perto(0.78, 0.01, 0.06), alvo: c, fov: 42 },
    porta: { de: [0.05, 1.33, -1.85], ate: [0.1, 1.3, -1.35], alvo: [0.98, 1.05, 2], fov: 50 },
    macaneta: { de: [mac[0] - 0.3, 1.08, mac[2] - 0.55], ate: [mac[0] - 0.2, 1.04, mac[2] - 0.38], alvo: mac, fov: 42 },
    embaixo: { de: [0.35, 0.13, 0.3], ate: [0.25, 0.13, -0.2], alvo: [0, 0.12, -1.6], fov: 55 },
    em_pe: { de: [0.9, 1.65, -0.9], ate: [0.45, 1.55, -1.9], alvo: [0, 0.68, -2.72], fov: 60 },
    vira_porta: { de: [0.4, 1.55, -1.6], ate: [0.45, 1.5, -1.2], alvo: [0.98, 1.1, 2], fov: 60 },
  };
  const planos = (Array.isArray(params.planos) ? params.planos : [['geral', 0]]) as [string, number][];
  let ip = 0;
  for (let i = 0; i < planos.length; i++) if (t >= planos[i][1]) ip = i;
  const plano = PLANOS[planos[ip][0]] ?? PLANOS.geral;
  const iniP = planos[ip][1] * fps;
  const fimP = ip + 1 < planos.length ? planos[ip + 1][1] * fps : duracao;
  const progP = Math.min(1, (frame - iniP) / Math.max(1, fimP - iniP));

  const rotulo = txt(params, 'rotulo', '');
  const letras = Math.floor(interpolate(t, [0.3, 0.31 + rotulo.length * 0.08], [0, rotulo.length], CLAMP));

  return (
    <AbsoluteFill>
      <Tela3D camera={{ fov: 55 }}>
        <color attach="background" args={['#000']} />
        <fog attach="fog" args={['#05060a', 2.5, 9]} />
        <Quarto aberturaPorta={abertPorta} giroMacaneta={giro} luzCorredor={num(params, 'luz_corredor', 0.4)}>
          <Homem {...pose} />
          {/* cobertor por cima do tronco quando deitado */}
          {sentar < 0.5 && (
            <mesh position={[0, 0.7, -2.2]}>
              <boxGeometry args={[1.5, 0.1, 0.5]} />
              <meshStandardMaterial color="#3a4a63" roughness={1} flatShading />
            </mesh>
          )}
          {estadoCel !== 'nenhum' && (
            <group position={[QUARTO.criado[0] + vibra, QUARTO.criado[1] + 0.006, QUARTO.criado[2]]} rotation={[0, 0.3, 0]}>
              <mesh>
                <boxGeometry args={[0.075, 0.01, 0.155]} />
                <meshStandardMaterial color="#0d0d0d" roughness={0.3} />
              </mesh>
              {estadoCel === 'tocando' && (
                <>
                  <mesh position={[0, 0.0055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.066, 0.142]} />
                    <meshBasicMaterial color="#a8c8ff" toneMapped={false} />
                  </mesh>
                  <pointLight position={[0, 0.12, 0]} color="#9fbfff" intensity={1.4} distance={1.6} decay={1.4} />
                </>
              )}
            </group>
          )}
        </Quarto>
        <CameraTrilho de={plano.de} ate={plano.ate} alvo={plano.alvo} progresso={progP} passada={num(params, 'passada', 0)} tremor={num(params, 'tremor', 0.008)} fov={plano.fov} />
      </Tela3D>
      {rotulo && (
        <div
          style={{
            position: 'absolute',
            left: width * 0.07,
            bottom: '11%',
            fontFamily: '"DejaVu Sans Mono", monospace',
            fontSize: 54,
            letterSpacing: '0.12em',
            color: '#e8e2d8',
            textShadow: '0 0 12px rgba(0,0,0,0.9)',
          }}
        >
          {rotulo.slice(0, letras)}
          <span style={{ opacity: frame % 20 < 10 ? 1 : 0 }}>▌</span>
        </div>
      )}
    </AbsoluteFill>
  );
}
