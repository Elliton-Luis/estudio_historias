import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';
import { txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { Lua } from './noite.tsx';

export const exemplo: Exemplo = {
  descricao: 'Cartela de aviso de emergencia (analog horror): faixa de cabecalho, icone, numero da instrucao, texto digitado e letreiro rolando.',
  segundos: 4,
  params: { cabecalho: 'SISTEMA DE ALERTA NOTURNO', numero: '1', texto: 'NÃO OLHE PARA CIMA', icone: 'alerta', rodape: 'PERMANEÇA EM CASA · MANTENHA AS CORTINAS FECHADAS' },
};

const MONO = '"DejaVu Sans Mono", monospace';

// params: cabecalho, numero (vazio = sem caixa), texto (digitado letra a letra), rodape (letreiro rolando),
//         icone ("alerta" | "olho" | "lua" | "nenhum"), invertido (fundo branco, letras pretas)
export default function CenaAlerta({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const inv = params.invertido === true;
  const fundo = inv ? '#f2f2f2' : '#050505';
  const tinta = inv ? '#050505' : '#f2f2f2';
  const texto = txt(params, 'texto', '');
  const letras = Math.floor(interpolate(frame, [4, 4 + texto.length * 1.6], [0, texto.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const numero = txt(params, 'numero', '');
  const icone = txt(params, 'icone', 'alerta');
  const pisca = Math.floor(frame / 12) % 2 === 0;
  const rodape = txt(params, 'rodape', '');
  const cursor = Math.floor(frame / 8) % 2 === 0 && letras < texto.length + 1;

  return (
    <AbsoluteFill style={{ background: fundo, color: tinta, fontFamily: MONO, alignItems: 'center' }}>
      <div style={{ position: 'absolute', top: 170, left: 0, right: 0, height: 120, background: pisca ? tinta : fundo, color: pisca ? fundo : tinta, border: `6px solid ${tinta}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 50, fontWeight: 'bold', letterSpacing: '0.12em' }}>
        {txt(params, 'cabecalho', 'SISTEMA DE ALERTA NOTURNO')}
      </div>
      <div style={{ position: 'absolute', top: 400, width: 420, height: 420, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        {icone === 'alerta' && (
          <svg width="400" height="400" viewBox="0 0 100 100">
            <polygon points="50,6 96,92 4,92" fill="none" stroke={tinta} strokeWidth="7" strokeLinejoin="round" />
            <rect x="45" y="34" width="10" height="34" fill={tinta} />
            <rect x="45" y="74" width="10" height="10" fill={tinta} />
          </svg>
        )}
        {icone === 'olho' && (
          <svg width="420" height="420" viewBox="0 0 100 100">
            <path d="M4 50 Q50 10 96 50 Q50 90 4 50 Z" fill="none" stroke={tinta} strokeWidth="5" />
            <circle cx={50 + (random(`al-olho-${Math.floor(frame / 20)}`) - 0.5) * 12} cy="50" r="15" fill={tinta} />
            <line x1="10" y1="90" x2="90" y2="10" stroke={tinta} strokeWidth="7" />
          </svg>
        )}
        {icone === 'lua' && (
          <svg width="420" height="420" viewBox="-210 -210 420 420">
            <Lua tam={170} abertura={1} olharX={0} olharY={0} cor={tinta} fundo={fundo} />
          </svg>
        )}
      </div>
      {numero && (
        <div style={{ position: 'absolute', top: 900, width: 170, height: 170, border: `8px solid ${tinta}`, display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: 120, fontWeight: 'bold' }}>{numero}</div>
      )}
      <div style={{ position: 'absolute', top: numero ? 1120 : 960, left: 80, right: 80, textAlign: 'center', fontSize: 92, fontWeight: 'bold', lineHeight: 1.12, textTransform: 'uppercase' }}>
        {texto.slice(0, letras)}
        <span style={{ opacity: cursor ? 1 : 0 }}>█</span>
      </div>
      {rodape && (
        <div style={{ position: 'absolute', bottom: 120, left: 0, right: 0, height: 86, borderTop: `5px solid ${tinta}`, borderBottom: `5px solid ${tinta}`, overflow: 'hidden', whiteSpace: 'nowrap', fontSize: 50, lineHeight: '76px' }}>
          <div style={{ transform: `translateX(${1080 - frame * 9}px)` }}>{`${rodape}   ·   ${rodape}   ·   ${rodape}`}</div>
        </div>
      )}
    </AbsoluteFill>
  );
}
