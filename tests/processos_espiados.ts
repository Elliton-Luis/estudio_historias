// Espia os processos abertos pelo código sob teste; `trocarArgumentos` permite simular um codificador de placa.
// Importe antes do import() dinâmico do código que abre os processos.
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { promisify } from 'node:util';

export type ProcessoAberto = { comando: string; args: string[] };

export const espiao = {
  abertos: [] as ProcessoAberto[],
  simultaneos: 0,
  maximoSimultaneos: 0,
  trocarArgumentos: (_comando: string, args: string[]): string[] => args,
};

type Funcao = (...parametros: unknown[]) => childProcess.ChildProcess;

function preparar(parametros: unknown[]): unknown[] {
  const [comando, args] = parametros as [string, unknown];
  if (!Array.isArray(args)) return parametros;
  espiao.abertos.push({ comando, args: [...(args as string[])] });
  return [comando, espiao.trocarArgumentos(comando, args as string[]), ...parametros.slice(2)];
}

function contar(filho: childProcess.ChildProcess): childProcess.ChildProcess {
  espiao.simultaneos++;
  espiao.maximoSimultaneos = Math.max(espiao.maximoSimultaneos, espiao.simultaneos);
  filho.once('close', () => espiao.simultaneos--);
  return filho;
}

const original = { ...childProcess } as unknown as Record<'spawn' | 'spawnSync' | 'execFile', Funcao>;
const execFileEspiado = (...parametros: unknown[]) => contar(original.execFile(...preparar(parametros)));
Object.assign(execFileEspiado, {
  [promisify.custom]: (...parametros: unknown[]) =>
    new Promise((resolver, rejeitar) => {
      execFileEspiado(...parametros, (erro: Error | null, stdout: unknown, stderr: unknown) =>
        erro ? rejeitar(Object.assign(erro, { stdout, stderr })) : resolver({ stdout, stderr }),
      );
    }),
});

Object.assign(childProcess, {
  spawn: (...parametros: unknown[]) => contar(original.spawn(...preparar(parametros))),
  spawnSync: (...parametros: unknown[]) => original.spawnSync(...preparar(parametros)),
  execFile: execFileEspiado,
});
syncBuiltinESMExports();
