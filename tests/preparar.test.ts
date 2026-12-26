import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';

// Cópia sem node_modules e sem .venv; offline para nada ser baixado se --verificar falhar.
function verificarEmCopia(t: TestContext, pathVazio: boolean) {
  const copia = copiarRepositorio({ comDependencias: false });
  t.after(copia.apagar);
  const semProgramas = path.join(copia.raiz, 'sem_programas');
  mkdirSync(semProgramas);
  const r = spawnSync(process.execPath, ['cabine/preparar.ts', '--verificar'], {
    cwd: copia.raiz,
    encoding: 'utf-8',
    env: ambienteDoFilho(
      // cpu: sem a detecção do codificador, que passa do prazo com a suíte inteira.
      { npm_config_offline: 'true', PIP_NO_INDEX: '1', HS_CODIFICADOR: 'cpu' },
      pathVazio ? semProgramas : undefined,
    ),
    timeout: 60_000,
  });
  const saida = `${r.stdout}${r.stderr}`;
  return { status: r.status, saida, linhas: saida.split(/\r?\n/), raiz: copia.raiz };
}

test('comp. 10: --verificar aponta o que falta, sai com 1 e nao instala nem cria nada', (t) => {
  const r = verificarEmCopia(t, false);
  assert.equal(r.status, 1, r.saida);
  assert.ok(r.linhas.some((l) => l.startsWith('[FALTA]')), r.saida);
  assert.ok(r.linhas.some((l) => l.startsWith('[OK]') && /node/i.test(l)), r.saida);
  assert.equal(existsSync(path.join(r.raiz, 'node_modules')), false);
  assert.equal(existsSync(path.join(r.raiz, '.venv')), false);
});

test('comp. 11: item obrigatorio ausente mostra o comando de instalacao e .venv_ia e so aviso', (t) => {
  const r = verificarEmCopia(t, true);
  const windows = process.platform === 'win32';
  assert.equal(r.status, 1, r.saida);
  assert.ok(r.saida.includes(windows ? 'winget install Gyan.FFmpeg' : 'sudo apt install ffmpeg'), r.saida);
  assert.ok(
    r.saida.includes(windows ? 'winget install Python.Python.3.12' : 'sudo apt install python3 python3-venv'),
    r.saida,
  );
  assert.ok(r.linhas.some((l) => l.startsWith('[AVISO]') && /\.venv_ia|alinhamento/i.test(l)), r.saida);
  assert.equal(r.linhas.some((l) => l.startsWith('[FALTA]') && /\.venv_ia|alinhamento/i.test(l)), false, r.saida);
});
