// Le params.planos ([["nome", s], ...]) e devolve o plano ativo no segundo s.
export function planoAtual(params: Record<string, unknown>, s: number, padrao = 'geral'): string {
  const planos = (Array.isArray(params.planos) ? params.planos : [[padrao, 0]]) as [string, number][];
  let atual = planos[0]?.[0] ?? padrao;
  for (const [nome, ini] of planos) if (s >= ini) atual = nome;
  return atual;
}
