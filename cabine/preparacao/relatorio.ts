export type Situacao = 'OK' | 'AVISO' | 'FALTA';

let faltas = 0;

export function relatar(situacao: Situacao, mensagem: string): void {
  if (situacao === 'FALTA') faltas++;
  console.log(`[${situacao}] ${mensagem}`);
}

export function houveFalta(): boolean {
  return faltas > 0;
}
