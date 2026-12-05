import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { CameraTrilho } from '../three/camera_trilho.tsx';
import { Tela3D } from '../three/tela3d.tsx';
import { Corredor, posicaoPorta } from '../three/corredor.tsx';
import { brilho, LuzTeto } from '../three/luz_teto.tsx';
import { Vulto } from '../three/vulto.tsx';

export const exemplo: Exemplo = {
  descricao: 'Visao pelo olho magico (lente olho-de-peixe). Corredor vazio... ate nao estar mais.',
  segundos: 7,
  params: { porta: 313, figura_em: 0.4, apagao_final: 0.8, queimadas: [313] },
};

// params:
//   porta              apartamento de onde se olha (posicao no corredor)
//   figura_em (0..1)   quando a figura aparece na frente da porta
//   figura_variante    "queimado" | "sombra"
//   apagao_final (s)   tudo apaga no fim (so os olhos ficam)
//   queimadas          [numeros] portas com marca de incendio
export default function CenaOlhoMagico({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const progresso = frame / duracao;

  const p = posicaoPorta(num(params, 'porta', 313));
  const figuraEm = num(params, 'figura_em', 0.4);
  const apagado = frame >= duracao - num(params, 'apagao_final', 0.8) * fps;
  const luzLigada = brilho(frame, 'olho', true) > 0.5;
  const temFigura = progresso >= figuraEm;
  // a figura se aproxima da lente aos poucos
  const aproximacao = interpolate(progresso, [figuraEm, 1], [1.5, 0.75], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const respira = 1 + Math.sin(frame / 10) * 0.012;

  // camera encostada na porta, olhando para o outro lado do corredor
  const camX = p.x - p.lado * 0.08;
  const dir = -p.lado;

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Tela3D camera={{ fov: 118 * respira, near: 0.02, far: 60 }}>
        <color attach="background" args={['#000']} />
        <fog attach="fog" args={['#000', 1, 14]} />
        <ambientLight intensity={apagado ? 0 : 0.05} />
        <Corredor queimadas={lista(params, 'queimadas', [])}>
          {!apagado && <LuzTeto posicao={[0, 3.06, p.z + 0.6]} semente="olho" falhando intensidade={9} />}
          {!apagado && <LuzTeto posicao={[0, 3.06, p.z - 6]} semente="olho2" falhando intensidade={5} />}
          {temFigura && (luzLigada || apagado) && (
            <Vulto
              posicao={[camX + dir * aproximacao, 0, p.z - 0.05]}
              rotacaoY={dir === 1 ? -Math.PI / 2 : Math.PI / 2}
              variante={txt(params, 'figura_variante', 'queimado') as 'queimado'}
              inclinacao={0.5}
            />
          )}
        </Corredor>
        <CameraTrilho
          de={[camX, 1.55, p.z]}
          ate={[camX, 1.55, p.z]}
          alvo={[camX + dir * 3, 1.5, p.z - 0.1]}
          progresso={progresso}
          passada={0}
          tremor={0.006}
        />
      </Tela3D>

      {/* lente: circulo com borda escura, reflexo no vidro e leve aberracao */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle ${width * 0.47}px at 50% 46%, transparent 72%, rgba(0,0,0,0.85) 92%, #000 100%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: width * 0.22,
          top: height * 0.3,
          width: width * 0.3,
          height: width * 0.12,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(255,255,255,0.07), transparent 70%)',
          transform: 'rotate(-25deg)',
        }}
      />
      <AbsoluteFill
        style={{
          boxShadow: `inset 0 0 ${width * 0.08}px rgba(120,0,0,${0.15 + random(`ab-${frame}`) * 0.1})`,
          borderRadius: '50%',
          width: width * 0.94,
          height: width * 0.94,
          left: width * 0.03,
          top: height * 0.46 - width * 0.47,
        }}
      />
    </AbsoluteFill>
  );
}
