import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';

const teste = (marca: string, passa: boolean) => `
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
test('${marca}', () => { writeFileSync('${marca}.marca', ''); assert.ok(${passa}); });
`;
const testePython = (passa: boolean) => `
import unittest
from pathlib import Path

class T(unittest.TestCase):
    def test_marca(self):
        Path("python.marca").write_text("")
        self.assertTrue(${passa ? 'True' : 'False'})
`;

function montarCopia(t: TestContext, arquivos: Record<string, string>) {
  const copia = copiarRepositorio({ comDependencias: true });
  t.after(copia.apagar);
  for (const [nome, conteudo] of Object.entries(arquivos)) writeFileSync(path.join(copia.raiz, 'tests', nome), conteudo);
  return {
    raiz: copia.raiz,
    rodar: (...args: string[]) =>
      spawnSync(process.execPath, ['cabine/testar.ts', ...args], {
        cwd: copia.raiz,
        encoding: 'utf-8',
        env: ambienteDoFilho(),
        timeout: 60_000,
      }),
    existe: (nome: string) => existsSync(path.join(copia.raiz, nome)),
  };
}

function criarVenv(raiz: string): void {
  const criado = ['python3', 'python', 'py'].some(
    (py) => spawnSync(py, ['-m', 'venv', '--without-pip', '.venv'], { cwd: raiz }).status === 0,
  );
  assert.ok(criado, 'este teste precisa de um Python no PATH');
}

test('comp. 12: com arquivos, roda so eles, pula o Python e devolve o resultado', (t) => {
  const copia = montarCopia(t, {
    'bom.test.ts': teste('bom', true),
    'ruim.test.ts': teste('ruim', false),
    'test_marca.py': testePython(false),
  });

  const bom = copia.rodar('tests/bom.test.ts');
  assert.equal(bom.status, 0, `${bom.stdout}${bom.stderr}`);
  assert.equal(copia.existe('bom.marca'), true);
  assert.equal(copia.existe('ruim.marca'), false);
  assert.equal(copia.existe('python.marca'), false);
  assert.equal(copia.rodar('tests/ruim.test.ts').status, 1);
});

test('comp. 12: falha de Node nao impede o Python e o codigo e 1', (t) => {
  const copia = montarCopia(t, { 'ruim.test.ts': teste('ruim', false), 'test_marca.py': testePython(true) });
  criarVenv(copia.raiz);
  const r = copia.rodar();
  assert.equal(r.status, 1, `${r.stdout}${r.stderr}`);
  assert.equal(copia.existe('python.marca'), true);
});

test('comp. 12: falha so no Python tambem sai com 1, e tudo verde sai com 0', (t) => {
  const copia = montarCopia(t, { 'bom.test.ts': teste('bom', true), 'test_marca.py': testePython(false) });
  criarVenv(copia.raiz);
  const falhou = copia.rodar();
  assert.equal(falhou.status, 1, `${falhou.stdout}${falhou.stderr}`);
  assert.equal(copia.existe('bom.marca'), true);

  writeFileSync(path.join(copia.raiz, 'tests/test_marca.py'), testePython(true));
  const verde = copia.rodar();
  assert.equal(verde.status, 0, `${verde.stdout}${verde.stderr}`);
});
