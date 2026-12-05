import { AbsoluteFill } from 'remotion';
import { num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Tela preta (corte para preto), com texto opcional. Bom para deixar o som contar a cena.',
  segundos: 2,
  params: { texto: '' },
};

// params:
//   texto    opcional, centralizado (use ";" para quebrar paragrafos)
//   cor      cor do texto (padrao "#8d8478")
//   tamanho  tamanho da fonte em px (padrao 48)
//   fonte    "serif" (padrao) | "mono"
export default function CenaPreto({ params }: PropsCena) {
  const texto = txt(params, 'texto', '');
  const cor = txt(params, 'cor', '#8d8478');
  const tamanho = num(params, 'tamanho', 48);
  const mono = txt(params, 'fonte', 'serif') === 'mono';
  const linhas = texto ? texto.split(';').map((l) => l.trim()).filter(Boolean) : [];
  return (
    <AbsoluteFill style={{ background: '#000', justifyContent: 'center', alignItems: 'center', padding: '0 96px' }}>
      {linhas.length > 0 && (
        <div
          style={{
            fontFamily: mono ? '"DejaVu Sans Mono", monospace' : '"DejaVu Serif", serif',
            fontWeight: mono ? 700 : 400,
            fontSize: tamanho,
            color: cor,
            letterSpacing: mono ? '0.06em' : '0.3em',
            lineHeight: 1.5,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: Math.round(tamanho * 0.7),
          }}
        >
          {linhas.map((l, i) => (
            <div key={i}>{l}</div>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
}
