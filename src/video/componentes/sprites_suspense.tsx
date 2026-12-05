import { Observador } from './observador.tsx';

export function SpriteSuspense({ tipo, x, y, altura, t }: { tipo: string; x: number; y: number; altura: number; t: number }) {
  if (tipo === 'observador') return <Observador x={x + Math.sin(t * 1.8) * 2} y={y} altura={altura} contorno="#605c59" />;
  if (tipo === 'vulto') return <g transform={`translate(${x} ${y}) scale(${altura / 200})`}>
    <path d="M-18 0-14-70-30-112-20-155Q0-173 20-155L30-112 14-70 18 0 4 0 0-76-5 0Z" fill="#0b0c0f" stroke="#676264" strokeWidth="2.6" />
    <ellipse cx="0" cy="-171" rx="16" ry="22" fill="#0c0c10" stroke="#5c5757" strokeWidth="2" />
    <path d="M-19-143-35-92-41-64M19-143 34-93 39-65" stroke="#242224" strokeWidth="11" strokeLinecap="round" fill="none" />
  </g>;
  if (tipo === 'olhos') {
    const fase = t % 3.7;
    const piscar = Math.max(.10, Math.min(1, Math.abs(fase - 1.3) * 11));
    return <g transform={`translate(${x} ${y - altura * .82}) scale(${altura / 200} ${altura / 200 * piscar})`} fill="#d6d1b9">
      <ellipse cx="-9" rx="4.2" ry="2.7"/><ellipse cx="9" rx="4.2" ry="2.7"/>
    </g>;
  }
  return null;
}
