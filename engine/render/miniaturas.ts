import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { executarProcesso } from '../ambiente/processos.ts';

export async function extrairMiniaturaClipe(clipeMkv: string, duracaoS: number, destinoJpg: string): Promise<void> {
  mkdirSync(path.dirname(destinoJpg), { recursive: true });
  const meio = Math.max(0, duracaoS * 0.52).toFixed(2);
  await executarProcesso('ffmpeg', [
    '-v', 'error', '-y', '-ss', meio, '-i', clipeMkv,
    '-frames:v', '1', '-vf', 'scale=420:-2', '-q:v', '3', destinoJpg,
  ]);
}

function montarLayoutDaGrade(quantidade: number, colunas: number): string {
  return Array.from({ length: quantidade }, (_, i) => {
    const c = i % colunas;
    const r = Math.floor(i / colunas);
    const x = c === 0 ? '0' : Array.from({ length: c }, (__, k) => `w${k}`).join('+');
    const y = r === 0 ? '0' : Array.from({ length: r }, (__, k) => `h${k * colunas}`).join('+');
    return `${x}_${y}`;
  }).join('|');
}

export async function montarFolhaContatoDeMiniaturas(miniaturasAbs: string[], saidaJpg: string): Promise<void> {
  const existentes = miniaturasAbs.filter((m) => existsSync(m));
  if (existentes.length === 0) return;
  mkdirSync(path.dirname(saidaJpg), { recursive: true });
  if (existentes.length === 1) {
    copyFileSync(existentes[0], saidaJpg);
    return;
  }
  const colunas = Math.min(5, existentes.length);
  const entradas = existentes.flatMap((m) => ['-i', m]);
  const rotulos = existentes.map((_, i) => `[${i}:v]`).join('');
  const filtro = `${rotulos}xstack=inputs=${existentes.length}:layout=${montarLayoutDaGrade(existentes.length, colunas)}`;
  const res = await executarProcesso('ffmpeg', [
    '-v', 'error', '-y', ...entradas, '-filter_complex', filtro, '-frames:v', '1', '-q:v', '3', saidaJpg,
  ]);
  if (res.codigo !== 0) copyFileSync(existentes[0], saidaJpg);
}
