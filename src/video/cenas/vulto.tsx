import { useCurrentFrame, useVideoConfig } from 'remotion';
import { num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

import { CameraTrilho } from '../three/camera_trilho.tsx';
import { Tela3D } from '../three/tela3d.tsx';
import { Corredor } from '../three/corredor.tsx';
import { brilho, LuzTeto } from '../three/luz_teto.tsx';
import { Vulto } from '../three/vulto.tsx';

export const exemplo: Exemplo = {
  descricao: 'Fim do corredor: a figura se aproxima aos saltos a cada falha da luz, depois apagao.',
  segundos: 7,
  params: { distancia_de: 14, distancia_ate: 1.3, saltos: 6, apagao_final: 0.8 },
};

// O vulto se aproxima "aos saltos" a cada vez que a luz falha.
// params: distancia_de, distancia_ate (metros da camera), saltos, apagao_final (segundos)
export default function CenaVulto({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const progresso = frame / duracao;

  const d0 = num(params, 'distancia_de', 14);
  const d1 = num(params, 'distancia_ate', 1.4);
  const saltos = num(params, 'saltos', 6);
  const apagao = num(params, 'apagao_final', 0.6) * fps;

  const passo = Math.min(saltos, Math.floor(progresso * (saltos + 1)));
  const distancia = d0 + (d1 - d0) * (passo / saltos);
  const luzLigada = brilho(frame, 'vulto', true) > 0.5;
  const apagado = frame >= duracao - apagao;
  const camZ = -2;

  return (
    <Tela3D camera={{ fov: 60, near: 0.05, far: 80 }}>
      <color attach="background" args={['#000']} />
      <fog attach="fog" args={['#000', 1, 18]} />
      <ambientLight intensity={apagado ? 0 : 0.03} />
      <Corredor />
      {!apagado && <LuzTeto posicao={[0, 3.12, camZ - 3]} semente="vulto" falhando intensidade={10} />}
      {!apagado && <LuzTeto posicao={[0, 3.12, camZ - 10]} semente="vulto2" falhando intensidade={6} />}
      <Vulto
        posicao={[0, 0, camZ - distancia]}
        visivel={luzLigada || apagado}
        variante={txt(params, 'figura_variante', 'sombra') as 'sombra'}
      />
      <CameraTrilho
        de={[0, 1.65, camZ]}
        ate={[0, 1.65, camZ + 0.3]}
        alvo={[0, 1.6, camZ - 10]}
        progresso={progresso}
        passada={0}
        tremor={0.02}
      />
    </Tela3D>
  );
}
