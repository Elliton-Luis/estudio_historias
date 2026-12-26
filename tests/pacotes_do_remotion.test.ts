// T03 comp. 12: os pacotes @remotion/* só carregam quando um render começa.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { RAIZ } from '../engine/caminhos.ts';
import { ambienteDoFilho } from './copia_do_repositorio.ts';

const VIGIA = `import { registerHooks } from 'node:module';
registerHooks({ resolve: (nome, contexto, proximo) => {
  if (nome.startsWith('@remotion/')) process.stderr.write('CARREGOU ' + nome + '\\n');
  return proximo(nome, contexto);
} });`;
const argumentos = (resto: string[]) => ['--import', `data:text/javascript,${encodeURIComponent(VIGIA)}`, ...resto];
const env = () => ambienteDoFilho({ HS_RAIZ_DADOS: PASTA_DADOS_TESTE, PORT: '0' });
const carregados = (erro: string) => erro.split('\n').filter((l) => l.startsWith('CARREGOU '));

function rodar(resto: string[]) {
  return spawnSync(process.execPath, argumentos(resto), { cwd: RAIZ, env: env(), encoding: 'utf-8' });
}

test('T03 comp. 12: o vigia enxerga um pacote do Remotion (controle)', () => {
  const r = rodar(['--input-type=module', '-e', "await import('@remotion/bundler')"]);

  assert.ok(carregados(r.stderr).includes('CARREGOU @remotion/bundler'), r.stderr);
});

test('T03 comp. 12: --help nao carrega o Remotion', () => {
  const r = rodar(['cabine/cli.ts', '--help']);

  assert.match(r.stdout, /Comandos:/);
  assert.deepEqual(carregados(r.stderr), []);
});

test('T03 comp. 12: roteiro validar nao carrega o Remotion', () => {
  const roteiro = path.join(PASTA_DADOS_TESTE, 'roteiro.txt');
  writeFileSync(roteiro, 'titulo: Leve\nperfil: documentario_escuro\n== a doc_citacao 3s | texto="Um"\nnarrador: uma frase.\n');

  const r = rodar(['cabine/cli.ts', 'roteiro', 'validar', roteiro]);

  assert.match(r.stdout, /^OK: "Leve"/, r.stderr);
  assert.deepEqual(carregados(r.stderr), []);
});

test('T03 comp. 12: subir a Cabine nao carrega o Remotion', async (t) => {
  const cabine = spawn(process.execPath, argumentos(['cabine/servidor.ts']), { cwd: RAIZ, env: env() });
  t.after(() => cabine.kill());
  let erro = '';
  cabine.stderr.on('data', (d) => (erro += d));

  await new Promise<void>((resolver, rejeitar) => {
    cabine.stdout.on('data', (d) => String(d).includes('Cabine 2D rodando') && resolver());
    cabine.once('exit', () => rejeitar(new Error(erro)));
  });

  assert.deepEqual(carregados(erro), []);
});
