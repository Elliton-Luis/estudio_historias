import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { lista, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Fita governamental recuperada (1988-1995): barras de cor SMPTE para calibracao, gerador de caracteres (CG) grande e legivel em corte seco sobre azul-marinho/chumbo/preto.',
  segundos: 4,
  params: {
    modo: 'cg',
    fundo: 'azul',
    departamento: 'DEFESA E CONTENÇÃO CIVIL · ARQUIVO MORTO',
    codigo: 'ESPÉCIME #001',
    risco: 'RISCO: CRÍTICO',
    texto: 'NÃO ABRA A PORTA;IGNORE O CHAMADO',
    carimbo: 'REC // 14.09.1993',
  },
};

const FUNDOS: Record<string, string> = {
  azul: '#0b1a3a',
  chumbo: '#23272b',
  preto: '#060606',
};

const FONT_CG = '"DejaVu Sans Mono", "Courier New", monospace';
const FONT_TV = '"Liberation Sans", "Helvetica Neue", Arial, sans-serif';

// params:
//   modo           "smpte" | "cg" | "ficha" | "boletim" | "diagrama" | "sinal_perdido"
//   fundo          "azul" | "chumbo" | "preto"
//   departamento   linha superior oficial
//   codigo         nomenclatura numerica oficial (ex.: "ESPÉCIME #001")
//   risco          nivel de risco / data de catalogacao
//   texto          linhas de instrucao separadas por ";"
//   blocos_em      tempos (s) para modo ficha
//   carimbo        carimbo no canto (ex.: "CATALOGADO EM: 12.04.1989")
//   tremor         amplitude em px do tremor horizontal da cartela CG
export default function CenaFitaGov({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const modo = txt(params, 'modo', 'cg');
  const fundo = FUNDOS[txt(params, 'fundo', 'azul')] ?? FUNDOS.azul;
  const departamento = txt(params, 'departamento', 'DEPARTAMENTO DE CONTENÇÃO · ARQUIVO INTERNO');
  const codigo = txt(params, 'codigo', '');
  const risco = txt(params, 'risco', '');
  const texto = txt(params, 'texto', '');
  const carimbo = txt(params, 'carimbo', '');
  const blocosEm = lista(params, 'blocos_em', []);
  const linhas = texto ? texto.split(';').map((l) => l.trim()).filter(Boolean) : [];

  const sombraCG = '2px 0 rgba(255,40,40,0.55), -2px 0 rgba(40,140,255,0.55), 3px 3px 0 #000';

  if (modo === 'ficha' || modo === 'boletim') {
    return (
      <AbsoluteFill style={{ background: modo === 'boletim' ? fundo : '#050505', color: '#ffffff', fontFamily: FONT_CG, padding: '44px 52px', justifyContent: 'space-between' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ borderBottom: '4px solid #f2f2f2', paddingBottom: 14, fontSize: 28, fontWeight: 'bold', letterSpacing: '0.08em', textShadow: sombraCG }}>
            {departamento}
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22 }}>
            {linhas.map((linha, i) => {
              const visivel = blocosEm.length > i ? t >= blocosEm[i] : true;
              if (!visivel && modo !== 'boletim') return null;
              const idx = linha.indexOf(':');
              const rotulo = idx > 0 ? linha.slice(0, idx + 1) : '';
              const corpo = idx > 0 ? linha.slice(idx + 1).trim() : linha;
              const tamFonte = modo === 'boletim' ? 31 : corpo.length > 90 ? 36 : corpo.length > 55 ? 42 : 50;
              return (
                <div key={i} style={{ visibility: visivel ? 'visible' : 'hidden', fontFamily: FONT_TV, fontSize: tamFonte, lineHeight: 1.25, textShadow: sombraCG }}>
                  {rotulo && <div style={{ fontFamily: FONT_CG, fontSize: 28, fontWeight: 'bold', color: '#b8d0ff', marginBottom: 8 }}>{rotulo}</div>}
                  <div style={{ fontWeight: 'bold', color: '#ffffff' }}>{corpo}</div>
                </div>
              );
            })}
          </div>
        </div>
        {carimbo && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: 24, fontWeight: 'bold', color: '#d8d8d8', textShadow: sombraCG }}>
            {carimbo}
          </div>
        )}
      </AbsoluteFill>
    );
  }

  if (modo === 'smpte') {
    const coresTop = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
    const coresMid = ['#0000c0', '#111111', '#c000c0', '#111111', '#00c0c0', '#111111', '#c0c0c0'];
    return (
      <AbsoluteFill style={{ background: '#080808', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
          <div style={{ flex: 7, display: 'flex' }}>
            {coresTop.map((c, i) => <div key={i} style={{ flex: 1, background: c }} />)}
          </div>
          <div style={{ flex: 1, display: 'flex' }}>
            {coresMid.map((c, i) => <div key={i} style={{ flex: 1, background: c }} />)}
          </div>
          <div style={{ flex: 2, display: 'flex' }}>
            <div style={{ flex: 1.5, background: '#00214c' }} />
            <div style={{ flex: 1.5, background: '#ffffff' }} />
            <div style={{ flex: 1.5, background: '#32006a' }} />
            <div style={{ flex: 2.5, background: '#111111' }} />
          </div>
          <div
            style={{
              position: 'absolute',
              top: '44%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              background: '#000',
              border: '4px solid #ffffff',
              padding: '16px 32px',
              color: '#ffffff',
              fontFamily: FONT_CG,
              fontSize: 36,
              fontWeight: 'bold',
              textShadow: sombraCG,
              whiteSpace: 'nowrap',
            }}
          >
            {codigo || 'CALIBRAÇÃO · 1 kHz'}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (modo === 'sinal_perdido') {
    return (
      <AbsoluteFill style={{ background: '#0b1a3a', justifyContent: 'center', alignItems: 'center' }}>
        <svg width="100%" height="100%" style={{ position: 'absolute', opacity: 0.45 }}>
          {Array.from({ length: 24 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`fg-sy-${frame}-${i}`) * 765}
              width="100%"
              height={6 + random(`fg-sh-${frame}-${i}`) * 24}
              fill="#e6e6e6"
              opacity={random(`fg-so-${frame}-${i}`) * 0.5}
            />
          ))}
        </svg>
        <div style={{ color: '#ffffff', fontFamily: FONT_CG, fontSize: 48, fontWeight: 'bold', textAlign: 'center', textShadow: sombraCG, border: '4px solid #ffffff', padding: '24px 38px', background: 'rgba(0,0,0,0.78)' }}>
          SINAL INTERROMPIDO
          <div style={{ fontSize: 28, marginTop: 12, color: '#dddddd' }}>FITA MAGNÉTICA DANIFICADA</div>
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ background: fundo, color: '#ffffff', fontFamily: FONT_CG, padding: '48px 52px', justifyContent: 'space-between', transform: typeof params.tremor === 'number' ? `translateX(${Math.sin(t * 9) * params.tremor}px)` : undefined }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '4px solid rgba(255,255,255,0.65)', paddingBottom: 14, fontSize: 26, fontWeight: 'bold', letterSpacing: '0.06em', textShadow: sombraCG }}>
          <span>{departamento}</span>
          {carimbo && <span style={{ color: '#ff6060', fontWeight: 'bold' }}>{carimbo}</span>}
        </div>

        {(codigo || risco) && (
          <div style={{ marginTop: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {codigo && (
              <div style={{ fontFamily: FONT_TV, fontSize: 66, fontWeight: 'bold', letterSpacing: '0.04em', textShadow: sombraCG }}>
                {codigo}
              </div>
            )}
            {risco && (
              <div style={{ background: '#ffffff', color: '#050505', padding: '8px 16px', fontSize: 26, fontWeight: 'bold' }}>
                {risco}
              </div>
            )}
          </div>
        )}
      </div>

      {modo === 'diagrama' ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          <svg width="560" height="320" viewBox="0 0 560 340">
            <rect x="20" y="20" width="520" height="300" fill="none" stroke="#f2f2f2" strokeWidth="3" strokeDasharray="10 6" />
            <circle cx="280" cy="120" r="32" fill="none" stroke="#f2f2f2" strokeWidth="4" />
            <path d="M 245 270 L 260 165 L 300 165 L 315 270" fill="none" stroke="#f2f2f2" strokeWidth="4" />
            <circle cx="280" cy="170" r="110" fill="none" stroke="#ff5252" strokeWidth="3" strokeDasharray="6 6" />
          </svg>
          {linhas.length > 0 && (
            <div style={{ marginTop: 14, fontSize: 34, fontWeight: 'bold', textAlign: 'center', textShadow: sombraCG }}>
              {linhas[0]}
            </div>
          )}
        </div>
      ) : (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 26 }}>
          {linhas.map((linha, i) => (
            <div
              key={i}
              style={{
                fontFamily: FONT_TV,
                fontSize: linhas.length > 2 ? 44 : 52,
                fontWeight: 'bold',
                lineHeight: 1.22,
                textTransform: 'uppercase',
                textShadow: sombraCG,
              }}
            >
              {linha}
            </div>
          ))}
        </div>
      )}

      <div style={{ borderTop: '3px solid rgba(255,255,255,0.45)', paddingTop: 12, fontSize: 22, fontWeight: 'bold', color: '#e0e0e0', display: 'flex', justifyContent: 'space-between', textShadow: sombraCG }}>
        <span>USO EXCLUSIVO INTERNO</span>
        <span>FITA DIGITALIZADA</span>
      </div>
    </AbsoluteFill>
  );
}
