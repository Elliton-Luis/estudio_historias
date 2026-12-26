// T07 comp. 5: o comando `recados` da CLI. Os arquivos sao escritos a mao, no formato do comp. 1.
import { criar, pastaDe } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import type { ManifestoProjeto } from '../engine/contratos.ts';

const REPOSITORIO = path.resolve(import.meta.dirname, '..');
const arquivoDe = (m: ManifestoProjeto) => path.join(pastaDe(m), 'recados.md');
const rodar = (...args: string[]) =>
  spawnSync(process.execPath, ['cabine/cli.ts', 'recados', ...args], {
    cwd: REPOSITORIO, env: process.env, encoding: 'utf-8', timeout: 60_000,
  });

async function comRecados(titulo: string, marca: string) {
  const m = await criar(titulo, ['== a doc_citacao | 1s | texto="Frase"']);
  writeFileSync(arquivoDe(m), [
    `- [ ] #1 2026-12-01 10:00 | geral | ${marca} aberto`,
    `- [x] #2 2026-12-01 10:01 | roteiro | ${marca} fechado`,
    'anotacao solta',
    '',
  ].join('\n'), 'utf-8');
  return m;
}

test('comp. 5: recados <id> lista so os abertos daquele projeto', async () => {
  const m = await comRecados('CLI lista', 'alfa');
  await comRecados('CLI vizinho', 'beta');

  const r = rodar(m.id);

  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes('alfa aberto'), r.stdout);
  assert.ok(!r.stdout.includes('alfa fechado'), r.stdout);
  assert.ok(!r.stdout.includes('beta'), r.stdout);
});

test('comp. 5: sem id lista os abertos de todos os projetos', async () => {
  await comRecados('CLI todos um', 'gama');
  await comRecados('CLI todos dois', 'delta');

  const r = rodar();

  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes('gama aberto') && r.stdout.includes('delta aberto'), r.stdout);
  assert.ok(!r.stdout.includes('fechado'), r.stdout);
});

test('comp. 5 e 6: --resolver marca o recado e preserva o resto do arquivo', async () => {
  const m = await comRecados('CLI resolve', 'epsilon');
  const esperado = readFileSync(arquivoDe(m), 'utf-8').replace('- [ ] #1', '- [x] #1');

  const r = rodar(m.id, '--resolver=1');

  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(arquivoDe(m), 'utf-8'), esperado);
});

test('comp. 5: --resolver de numero inexistente falha com a mensagem e nao muda o arquivo', async () => {
  const m = await comRecados('CLI inexistente', 'zeta');
  const antes = readFileSync(arquivoDe(m), 'utf-8');

  const r = rodar(m.id, '--resolver=99');

  assert.equal(r.status, 1, r.stdout);
  assert.ok((r.stdout + r.stderr).includes('Recado não encontrado.'), r.stdout + r.stderr);
  assert.equal(readFileSync(arquivoDe(m), 'utf-8'), antes);
});
