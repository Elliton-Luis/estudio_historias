// Dublê dos processos externos da T05: a síntese de voz é só registrada (nada é sintetizado) e o
// alinhar.py roda de verdade, sem o modelo fonético. Importe antes de qualquer módulo da engine.
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

type Resultado = { codigo: number | null; saida: string; erro: string };
type Executar = (comando: string, args: string[], opcoes?: unknown) => Promise<Resultado>;

export type VozPedida = { provedor: string; voz: string; idioma?: string; velocidade?: number };

export const pedidosDeSintese: { vozes: Record<string, VozPedida> }[] = [];
export const pedidosDeAlinhamento: Record<string, unknown>[][] = [];

const ALINHAR_SEM_MODELO = [
  'import os, sys',
  'sys.argv = sys.argv[1:]',
  'sys.path.insert(0, os.path.dirname(sys.argv[0]))',
  'import alinhar',
  'alinhar.carregar_mms_fa = lambda: None',
  'alinhar.main()',
].join('\n');

const lerJson = (arquivo: string) => JSON.parse(readFileSync(arquivo, 'utf-8'));

(globalThis as Record<string, unknown>).desviarProcesso = (
  real: Executar,
  comando: string,
  args: string[],
  opcoes?: unknown,
) => {
  if (args[0]?.endsWith('tts.py')) {
    pedidosDeSintese.push(lerJson(args[1]));
    return Promise.resolve({ codigo: 1, saida: '', erro: 'dublê: síntese interrompida' });
  }
  if (args[0]?.endsWith('alinhar.py')) {
    pedidosDeAlinhamento.push(lerJson(args[3]));
    return real(comando, ['-c', ALINHAR_SEM_MODELO, ...args], opcoes);
  }
  return real(comando, args, opcoes);
};

registerHooks({
  load: (url, contexto, proximo) =>
    url.endsWith('/engine/ambiente/processos.ts')
      ? {
          format: 'module',
          source: `import { executarProcesso as real } from '${url}?real';
            export const executarProcesso = (...pedido) => globalThis.desviarProcesso(real, ...pedido);`,
          shortCircuit: true,
        }
      : proximo(url, contexto),
});
