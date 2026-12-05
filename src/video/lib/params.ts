// Props que toda cena recebe + leitores tipados dos params do roteiro.

export type PropsCena = {
  params: Record<string, unknown>;
  duracao: number; // frames
};

// Cada cena exporta um exemplo: usado no Studio (pasta "pecas") e no painel.
export type Exemplo = { descricao: string; segundos: number; params: Record<string, unknown> };

export const lista = (p: Record<string, unknown>, k: string, padrao: number[]): number[] =>
  Array.isArray(p[k]) ? (p[k] as number[]) : padrao;

export const num =(p: Record<string, unknown>, k: string, padrao: number): number =>
  typeof p[k] === 'number' ? (p[k] as number) : padrao;

export const txt = (p: Record<string, unknown>, k: string, padrao: string): string =>
  typeof p[k] === 'string' ? (p[k] as string) : padrao;

export const bool = (p: Record<string, unknown>, k: string, padrao: boolean): boolean =>
  typeof p[k] === 'boolean' ? (p[k] as boolean) : padrao;

export const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
