import { useCurrentFrame, useVideoConfig } from 'remotion';
import { bool, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { CameraTrilho } from '../three/camera_trilho.tsx';
import { Tela3D } from '../three/tela3d.tsx';
import { Corredor } from '../three/corredor.tsx';
import { LuzTeto } from '../three/luz_teto.tsx';
import { Vulto } from '../three/vulto.tsx';

export const exemplo: Exemplo = {
  descricao: 'Caminhada em primeira pessoa no corredor do 3o andar. Portas numeradas, luzes falhando.',
  segundos: 6,
  params: { camera_de: 0, camera_ate: 6, queimadas: [313], figura: true, figura_em: 0.5, figura_z: 16 },
};

// params:
//   camera_de, camera_ate   metros percorridos no corredor
//   olhar_x                 desvia o olhar para um lado (-1 esquerda, 1 direita)
//   luz_falhando            luzes impares piscam
//   queimadas               [numeros] portas com marca de incendio
//   entreaberta, moradora   numero da porta entreaberta e se ha alguem espiando
//   figura, figura_em, figura_z, figura_variante ("sombra" | "queimado")
//   neblina                 distancia em que tudo some no escuro
export default function CenaCorredor({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const progresso = frame / duracao;

  const z0 = num(params, 'camera_de', 0);
  const z1 = num(params, 'camera_ate', 5);
  const olharX = num(params, 'olhar_x', 0);
  const falhando = bool(params, 'luz_falhando', true);
  const entreaberta = num(params, 'entreaberta', 0);
  const figura = bool(params, 'figura', false);
  const figuraEm = num(params, 'figura_em', 0.5);
  const figuraZ = num(params, 'figura_z', 18);
  const neblina = num(params, 'neblina', 18);

  return (
    <Tela3D camera={{ fov: 68, near: 0.05, far: 90 }}>
      <color attach="background" args={['#020202']} />
      <fog attach="fog" args={['#020202', 1.5, neblina]} />
      <ambientLight intensity={0.06} />
      <Corredor
        queimadas={lista(params, 'queimadas', [])}
        entreaberta={entreaberta ? { numero: entreaberta, moradora: bool(params, 'moradora', false) } : undefined}
      >
        {[2, 8, 14, 20, 26, 32, 38].map((z, i) => (
          <LuzTeto key={z} posicao={[0, 3.06, -z]} semente={`luz${i}`} falhando={falhando && i % 2 === 1} />
        ))}
        {figura && progresso >= figuraEm && (
          <>
            <Vulto posicao={[0, 0, -figuraZ]} variante={txt(params, 'figura_variante', 'sombra') as 'sombra'} />
            <pointLight position={[0, 2.4, -figuraZ - 1.6]} color="#8fa6ff" intensity={5} distance={6} decay={1.5} />
          </>
        )}
      </Corredor>
      <CameraTrilho
        de={[0, 1.6, -z0]}
        ate={[0, 1.6, -z1]}
        alvo={[olharX * 3 * Math.min(1, progresso * 1.5), 1.45, -z1 - 8]}
        progresso={progresso}
      />
    </Tela3D>
  );
}
