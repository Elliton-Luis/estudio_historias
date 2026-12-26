import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';

const ler = (rel: string) => readFileSync(path.resolve(import.meta.dirname, '..', rel), 'utf-8');

test('comp. 13: requirements fixa numpy 2.4.6 e o README pede Python 3.11 a 3.14', () => {
  assert.match(ler('requirements.txt'), /^numpy==2\.4\.6\s*$/m);
  assert.match(ler('README.md'), /Python 3\.11 a 3\.14/);
});

test('comp. 15: todos os pacotes do Remotion ficam em 4.0.551', () => {
  const dependencias = Object.entries(JSON.parse(ler('package.json')).dependencies as Record<string, string>)
    .filter(([nome]) => nome === 'remotion' || nome.startsWith('@remotion/'));
  assert.ok(dependencias.length >= 4);
  assert.deepEqual(dependencias.filter(([, versao]) => versao !== '4.0.551'), []);
});

test('comp. 14: studio roda o CLI do Remotion com o proprio Node, sem npx', (t) => {
  const copia = copiarRepositorio({ comDependencias: false });
  t.after(copia.apagar);
  const cli = path.join(copia.raiz, 'node_modules/@remotion/cli');
  const vazio = path.join(copia.raiz, 'sem_programas');
  mkdirSync(cli, { recursive: true });
  mkdirSync(vazio);
  writeFileSync(path.join(cli, 'package.json'), JSON.stringify({ name: '@remotion/cli', bin: { remotion: 'remotion-cli.js' } }));
  writeFileSync(path.join(cli, 'remotion-cli.js'), 'console.log(JSON.stringify(process.argv.slice(2))); process.exit(7);');

  const r = spawnSync(process.execPath, ['cabine/studio.ts'], {
    cwd: copia.raiz,
    encoding: 'utf-8',
    env: ambienteDoFilho({}, vazio),
    timeout: 30_000,
  });

  assert.equal(r.status, 7, r.stderr);
  const args = JSON.parse(r.stdout) as string[];
  assert.equal(args[0], 'studio');
  assert.match(args[1].replace(/\\/g, '/'), /engine\/video\/entrada_render\.tsx$/);
  assert.ok(args.includes('--public-dir=assets'));
});
