import { spawn } from 'node:child_process';

export type OpcoesProcesso = { cwd?: string; env?: NodeJS.ProcessEnv; tempoMaximoMs?: number };

export type ResultadoProcesso = { codigo: number | null; saida: string; erro: string };

// Roda um executável sem shell e sem travar o laço de eventos; quem chama decide o que fazer com o código de saída.
export function executarProcesso(
  comando: string,
  args: string[],
  opcoes: OpcoesProcesso = {},
): Promise<ResultadoProcesso> {
  return new Promise((resolver, rejeitar) => {
    const processo = spawn(comando, args, {
      cwd: opcoes.cwd,
      env: opcoes.env,
      timeout: opcoes.tempoMaximoMs,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const saida: Buffer[] = [];
    const erro: Buffer[] = [];
    processo.stdout.on('data', (parte: Buffer) => saida.push(parte));
    processo.stderr.on('data', (parte: Buffer) => erro.push(parte));
    processo.on('error', (falha: NodeJS.ErrnoException) => {
      rejeitar(falha.code === 'ENOENT' ? new Error(`${comando} não encontrado. Rode "npm run preparar".`) : falha);
    });
    processo.on('close', (codigo) => {
      resolver({ codigo, saida: Buffer.concat(saida).toString('utf-8'), erro: Buffer.concat(erro).toString('utf-8') });
    });
  });
}
