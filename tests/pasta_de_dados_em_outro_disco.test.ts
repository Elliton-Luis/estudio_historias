// T01 regra G: a pasta de dados fica em outro disco que o projeto.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const REPOSITORIO = path.resolve(import.meta.dirname, '..');
const SEM_SUBST = process.platform !== 'win32' && 'só o Windows tem `subst` para criar outro disco';

/** Liga uma letra livre à pasta; a saída do processo desfaz a ligação mesmo se o teste falhar. */
function criarDisco(pasta: string): { disco: string; remover: () => void } {
  for (const letra of 'ZYXWVUTSRQPONMLKJIH') {
    const disco = `${letra}:`;
    if (existsSync(`${disco}\\`) || spawnSync('subst', [disco, pasta]).status !== 0) continue;
    const remover = () => void spawnSync('subst', [disco, '/D']);
    process.once('exit', remover);
    return { disco, remover: () => (process.off('exit', remover), remover()) };
  }
  throw new Error('nenhuma letra de disco livre para o subst');
}

test('T01 G: a Cabine serve a fonte e os dados com a pasta de dados em outro disco', { skip: SEM_SUBST }, async (t) => {
  const base = mkdtempSync(path.join(tmpdir(), 'cinova_disco_'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const { disco, remover } = criarDisco(base);
  t.after(remover);
  const dados = `${disco}\\dados ção`;
  mkdirSync(path.join(dados, 'assets', 'imagens'), { recursive: true });
  writeFileSync(path.join(dados, 'assets', 'imagens', 'amostra.txt'), 'dado em outro disco');
  process.env.HS_RAIZ_DADOS = dados;
  const { criarServidorCabine } = await import('../cabine/servidor.ts');
  const servidor = criarServidorCabine();
  await new Promise<void>((ok) => servidor.listen(0, '127.0.0.1', ok));
  t.after(() => new Promise((ok) => (servidor.closeAllConnections(), servidor.close(ok))));
  const obter = async (caminho: string) => {
    const r = await fetch(`http://127.0.0.1:${(servidor.address() as AddressInfo).port}${caminho}`);
    return { status: r.status, corpo: await r.text() };
  };

  const fonte = await obter('/f/assets/fontes/LICENCA.txt');
  const dado = await obter('/f/assets/imagens/amostra.txt');
  const fora = await obter('/f/package.json');

  const licenca = readFileSync(path.join(REPOSITORIO, 'assets', 'fontes', 'LICENCA.txt'), 'utf-8');
  assert.deepEqual(fonte, { status: 200, corpo: licenca });
  assert.deepEqual(dado, { status: 200, corpo: 'dado em outro disco' });
  assert.equal(fora.status, 403, fora.corpo);
});
