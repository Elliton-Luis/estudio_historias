import { random, useCurrentFrame, useVideoConfig } from 'remotion';
import { num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';
import { CenarioSuspense } from '../componentes/cenarios_suspense.tsx';
import { SpriteSuspense } from '../componentes/sprites_suspense.tsx';

export const exemplo: Exemplo = { descricao: 'Cenários e sprites combináveis de suspense: corredor, quarto ou rodovia; luz instável e falha de fita opcionais.', segundos: 6, params: { local: 'corredor', sprite: 'observador', aparece_em: 2, luz_em: 2, falha_pitch_em: .8, salto_para: 4 } };

// params:
//   local  corredor | quarto | rodovia
//   sprite  nenhum | vulto | olhos | observador (padrão nenhum)
//   aparece_em  segundo local da aparição (padrão 0)
//   x, y, altura  posição dos pés e tamanho do sprite no quadro 960x720 (padrões variam por local)
//   desfoque  0..12 px, padrão 3; aplicado só ao sprite
//   luz_em  segundo local em que a luz oscila por 1 s
//   falha_pitch_em  segundo local em que a imagem falha e o áudio fica grave por 1 s
//   salto_para  segundo futuro da mesma cena, antecipado por 4 quadros durante a falha
//   sons_auto  true adiciona estalo da luz e chiado de fita nas respectivas marcas
//   planos  geral | perto (corte digital sobre a aparição)
export default function KitSuspense({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const local = txt(params, 'local', 'corredor');
  const base = local === 'quarto' ? [689, 528, 180] : local === 'rodovia' ? [480, 444, 100] : [480, 414, 172];
  const [x, y, altura] = [num(params, 'x', base[0]), num(params, 'y', base[1]), Math.max(1, num(params, 'altura', base[2]))];
  const sprite = txt(params, 'sprite', 'nenhum');
  const marca = Math.round(num(params, 'falha_pitch_em', -1) * fps);
  const df = frame - marca;
  const falha = marca >= 0 && marca + fps <= duracao && df >= 0 && df < 4;
  const destino = Math.round(num(params, 'salto_para', -1) * fps);
  const tempo = falha && destino > marca + 3 && destino + 3 < duracao ? (destino + df) / fps : t;
  const plano = planoAtual(params, tempo, 'geral');
  const luz = t - num(params, 'luz_em', -2);
  const apaga = luz >= 0 && luz < 1 ? .35 + random(`kit-luz-${frame}`) * .57 : 0;
  const zoom = plano === 'perto' ? 1.65 : 1;
  return <svg width="100%" height="100%" viewBox="0 0 960 720" style={{ background: '#171b21' }}>
    <defs>
      <radialGradient id="kit-atmosfera"><stop offset=".36" stopColor="#090b11" stopOpacity="0"/><stop offset="1" stopColor="#06070d" stopOpacity=".39"/></radialGradient>
      <filter id="kit-desfoque" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation={Math.max(0, Math.min(12, num(params, 'desfoque', 3)))}/></filter>
    </defs>
    <g transform={`translate(${falha ? df % 2 ? -12 : 15 : 0} 0) translate(${480 + (480 - x) * (zoom - 1)} ${360 + (360 - (y - altura * .45)) * (zoom - 1)}) scale(${zoom}) translate(-480 -360)`}>
      <g style={{ filter: 'brightness(1.35)' }}><CenarioSuspense local={local}/></g>
      {tempo >= num(params, 'aparece_em', 0) && <g filter="url(#kit-desfoque)"><SpriteSuspense tipo={sprite} x={x} y={y} altura={altura} t={tempo}/></g>}
    </g>
    <rect width="960" height="720" fill="url(#kit-atmosfera)"/>
    {apaga > 0 && <rect width="960" height="720" fill="#050608" opacity={apaga}/>}
    {falha && [111, 390, 652].map((fy, i) => <rect key={fy} y={fy + df * 11} width="960" height={i === 1 ? 24 : 4} fill={i === 1 ? '#14151c' : '#9299a6'} opacity=".7"/>)}
  </svg>;
}
