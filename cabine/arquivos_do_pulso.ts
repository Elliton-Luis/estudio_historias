import { statSync } from 'node:fs';
import path from 'node:path';
import { DIR_PROJETOS, RAIZ_DADOS } from '../engine/caminhos.ts';
import { estaDentro } from '../engine/ciclo/manifesto_seguro.ts';
import { ARQUIVO_DE_RECADOS } from '../engine/ciclo/recados.ts';
import type { ManifestoProjeto } from '../engine/contratos.ts';

// O agente edita estes arquivos direto no disco, sem mudar o manifesto.
// Só data e tamanho: o pulso nunca depende do conteúdo de um arquivo apontado pelo manifesto.
export function assinarArquivosDoProjeto(manifesto: ManifestoProjeto): string[] {
  const pasta = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
  return [ARQUIVO_DE_RECADOS, manifesto.caminhos.roteiro].map((nome) => {
    const arquivo = path.join(pasta, nome);
    // Manifesto forjado não faz o pulso olhar fora de projetos/.
    if (!estaDentro(DIR_PROJETOS, arquivo)) return '';
    const estado = statSync(arquivo, { throwIfNoEntry: false });
    return estado ? `${estado.mtimeMs}:${estado.size}` : '';
  });
}
