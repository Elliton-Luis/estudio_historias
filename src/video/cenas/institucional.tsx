import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';
import { CLAMP, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Vinheta institucional de orgao publico (anos 90): brasao simples, nome do departamento em serifa, borda tremeluzente, fundo cinza-escuro.',
  segundos: 5,
  params: { orgao: 'DEPARTAMENTO DE DEFESA CIVIL', subtitulo: 'ORIENTAÇÃO AO CIDADÃO', ano: '(1994)' },
};

const SERIFA = '"DejaVu Serif", serif';

// params: orgao, subtitulo, ano, aviso (linha pequena embaixo, opcional)
export default function CenaInstitucional({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const entra = interpolate(frame, [6, 26], [0, 1], CLAMP);
  const treme = (k: string) => (random(`inst-${k}-${frame}`) - 0.5) * 3;
  const borda = random(`inst-b-${Math.floor(frame / 2)}`) > 0.85 ? 0.35 : 1;
  const sombra = `${treme('x')}px ${treme('y')}px 0 rgba(255,255,255,0.35), 0 0 18px rgba(255,255,255,${0.25 * borda})`;
  const aviso = txt(params, 'aviso', '');
  return (
    <AbsoluteFill style={{ background: '#2b2b2b', justifyContent: 'center', alignItems: 'center', fontFamily: SERIFA, color: '#f1f1f1' }}>
      <div style={{ opacity: entra, textAlign: 'center', width: 900 }}>
        <svg width="360" height="400" viewBox="0 0 100 110" style={{ opacity: borda, marginBottom: 40 }}>
          <circle cx="50" cy="50" r="46" fill="none" stroke="#f1f1f1" strokeWidth="3" />
          <circle cx="50" cy="50" r="39" fill="none" stroke="#f1f1f1" strokeWidth="1" />
          <path d="M50 22 L72 31 L72 52 Q72 70 50 80 Q28 70 28 52 L28 31 Z" fill="none" stroke="#f1f1f1" strokeWidth="3" />
          <polygon points="50,34 54,46 66,46 56,53 60,65 50,58 40,65 44,53 34,46 46,46" fill="#f1f1f1" />
          <rect x="20" y="96" width="60" height="3" fill="#f1f1f1" />
        </svg>
        <div style={{ fontSize: 66, lineHeight: 1.15, letterSpacing: '0.04em', textShadow: sombra, border: `4px solid rgba(241,241,241,${borda})`, padding: '30px 20px' }}>
          {txt(params, 'orgao', 'DEPARTAMENTO DE DEFESA CIVIL')}
        </div>
        <div style={{ fontSize: 48, marginTop: 36, letterSpacing: '0.12em', textShadow: sombra }}>{txt(params, 'subtitulo', 'ORIENTAÇÃO AO CIDADÃO')}</div>
        <div style={{ fontSize: 48, marginTop: 14, textShadow: sombra }}>{txt(params, 'ano', '(1994)')}</div>
        {aviso && <div style={{ fontSize: 34, marginTop: 60, opacity: 0.7 }}>{aviso}</div>}
      </div>
    </AbsoluteFill>
  );
}
