// Precisa ser o PRIMEIRO import: engine/caminhos.ts lê HS_RAIZ_DADOS ao carregar.
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const PASTA_DADOS_TESTE = realpathSync(mkdtempSync(path.join(tmpdir(), 'cinova_dados_')));
process.env.HS_RAIZ_DADOS = PASTA_DADOS_TESTE;

for (const sub of ['input', 'projetos', 'output', 'assets/imagens', 'assets/musicas', 'assets/sons']) {
  mkdirSync(path.join(PASTA_DADOS_TESTE, sub), { recursive: true });
}
process.on('exit', () => rmSync(PASTA_DADOS_TESTE, { recursive: true, force: true }));

// Trava de segurança: sem isolamento, o teste para antes de apagar dados reais.
const caminhos = await import('../engine/caminhos.ts');
for (const dir of [caminhos.DIR_INPUT, caminhos.DIR_PROJETOS, caminhos.DIR_OUTPUT, caminhos.DIR_ASSETS]) {
  if (!dir.startsWith(PASTA_DADOS_TESTE + path.sep)) {
    throw new Error(`engine/caminhos.ts ignora HS_RAIZ_DADOS (${dir}): teste abortado.`);
  }
}
