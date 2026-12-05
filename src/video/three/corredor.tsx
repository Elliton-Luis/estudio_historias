import type { ReactNode } from 'react';
import { PortaCorredor } from './porta_corredor.tsx';
import { ladrilho, lambri, papelParede, placaSaida, repetida, teto } from './texturas.ts';

// Corredor de predio antigo ao longo de -Z: ladrilho hidraulico, lambri, papel de parede
// manchado, portas numeradas alternando de lado e placa de SAIDA no fundo.

export const ESPACO_PORTAS = 4.5;
export const PRIMEIRA_PORTA_Z = 3;

// Onde fica a porta de um apartamento (para cenas posicionarem camera/personagens)
export function posicaoPorta(numero: number, primeiro = 301, largura = 3) {
  const i = numero - primeiro;
  const lado: -1 | 1 = i % 2 === 0 ? -1 : 1;
  return { z: -(PRIMEIRA_PORTA_Z + i * ESPACO_PORTAS), x: lado * (largura / 2), lado };
}

type Props = {
  comprimento?: number;
  largura?: number;
  altura?: number;
  primeiroNumero?: number;
  queimadas?: number[]; // apartamentos com marca de incendio
  entreaberta?: { numero: number; abertura?: number; moradora?: boolean };
  children?: ReactNode;
};

export const Corredor: React.FC<Props> = ({
  comprimento = 70,
  largura = 3,
  altura = 3.1,
  primeiroNumero = 301,
  queimadas = [],
  entreaberta,
  children,
}) => {
  const meio = -comprimento / 2;
  const portas = [];
  for (let i = 0; PRIMEIRA_PORTA_Z + i * ESPACO_PORTAS < comprimento - 3; i++) {
    const numero = primeiroNumero + i;
    const p = posicaoPorta(numero, primeiroNumero, largura);
    const ab = entreaberta?.numero === numero;
    portas.push(
      <PortaCorredor
        key={numero}
        numero={numero}
        lado={p.lado}
        posicao={[p.x - p.lado * 0.001, 0, p.z]}
        queimada={queimadas.includes(numero)}
        abertura={ab ? entreaberta?.abertura ?? 0.55 : 0}
        moradora={ab && entreaberta?.moradora}
      />,
    );
  }

  const paredes = [-1, 1].map((lado) => (
    <group key={lado} position={[lado * (largura / 2), 0, meio]} rotation={[0, -lado * (Math.PI / 2), 0]}>
      <mesh position={[0, altura / 2, 0]}>
        <planeGeometry args={[comprimento, altura]} />
        <meshStandardMaterial map={repetida(papelParede(), comprimento / 2, altura / 2)} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.5, 0.004]}>
        <planeGeometry args={[comprimento, 1]} />
        <meshStandardMaterial map={repetida(lambri(), comprimento / 2, 1)} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.02, 0.02]}>
        <boxGeometry args={[comprimento, 0.05, 0.04]} />
        <meshStandardMaterial color="#1c120a" roughness={0.6} />
      </mesh>
    </group>
  ));

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, meio]}>
        <planeGeometry args={[largura, comprimento]} />
        <meshStandardMaterial map={repetida(ladrilho(), largura / 2.4, comprimento / 2.4)} roughness={0.45} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, altura, meio]}>
        <planeGeometry args={[largura, comprimento]} />
        <meshStandardMaterial map={repetida(teto(), largura / 2, comprimento / 2)} roughness={1} />
      </mesh>
      {paredes}
      <mesh position={[0, altura / 2, -comprimento]}>
        <planeGeometry args={[largura, altura]} />
        <meshStandardMaterial map={repetida(papelParede(), largura / 2, altura / 2)} roughness={0.95} />
      </mesh>
      <mesh position={[0, 2.45, -comprimento + 0.02]}>
        <planeGeometry args={[0.6, 0.22]} />
        <meshBasicMaterial map={placaSaida()} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 2.3, -comprimento + 0.4]} color="#3dff7a" intensity={1.5} distance={4} decay={1.5} />
      {portas}
      {children}
    </group>
  );
};
