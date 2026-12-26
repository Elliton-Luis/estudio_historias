import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import * as caminhos from '../engine/caminhos.ts';

const REPOSITORIO = path.resolve(import.meta.dirname, '..');

test('comp. 1: HS_RAIZ_DADOS move as pastas de dados e mantem o codigo no repositorio', () => {
  const dados = (rel: string) => path.join(PASTA_DADOS_TESTE, rel);
  const codigo = (rel: string) => path.join(REPOSITORIO, rel);

  assert.equal(caminhos.RAIZ_DADOS, PASTA_DADOS_TESTE);
  assert.equal(caminhos.DIR_INPUT, dados('input'));
  assert.equal(caminhos.DIR_PROJETOS, dados('projetos'));
  assert.equal(caminhos.DIR_OUTPUT, dados('output'));
  assert.equal(caminhos.DIR_ASSETS, dados('assets'));
  assert.equal(caminhos.ARQ_CONFIG_CABINE, dados('cabine_config.json'));
  assert.equal(caminhos.ARQ_INDICE_ASSETS, dados('assets/indice.json'));
  assert.equal(caminhos.RAIZ, REPOSITORIO);
  assert.equal(caminhos.DIR_ENGINE, codigo('engine'));
  assert.equal(caminhos.DIR_PERFIS, codigo('perfis'));
  assert.equal(caminhos.DIR_CABINE, codigo('cabine'));
  assert.equal(caminhos.DIR_FONTES, codigo('assets/fontes'));
});

test('comp. 1: sem HS_RAIZ_DADOS a pasta de dados e a raiz do repositorio', () => {
  const env = { ...process.env };
  delete env.HS_RAIZ_DADOS;
  const modulo = pathToFileURL(path.join(REPOSITORIO, 'engine/caminhos.ts')).href;
  const r = spawnSync(
    process.execPath,
    ['--input-type=module', '-e', `const c = await import(${JSON.stringify(modulo)}); console.log(c.RAIZ_DADOS);`],
    { encoding: 'utf-8', env },
  );
  assert.equal(r.stdout.trim(), REPOSITORIO, r.stderr);
});
