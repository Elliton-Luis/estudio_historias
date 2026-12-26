import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { exigirPython, localizarPython } from '../engine/ambiente/python.ts';

const MENSAGEM_SEM_PYTHON = 'Python do projeto não encontrado. Rode "npm run preparar".';

function criarRaiz(t: TestContext, arquivos: string[]): string {
  const raiz = mkdtempSync(path.join(tmpdir(), 'cinova_py_'));
  t.after(() => rmSync(raiz, { recursive: true, force: true }));
  for (const rel of arquivos) {
    mkdirSync(path.dirname(path.join(raiz, rel)), { recursive: true });
    writeFileSync(path.join(raiz, rel), '');
  }
  return raiz;
}

const AMBOS = ['.venv/Scripts/python.exe', '.venv/bin/python'];

test('comp. 2: principal usa Scripts/python.exe no win32 e bin/python nos outros', (t) => {
  const raiz = criarRaiz(t, AMBOS);
  assert.equal(localizarPython('principal', { raiz, plataforma: 'win32' }), path.join(raiz, AMBOS[0]));
  assert.equal(localizarPython('principal', { raiz, plataforma: 'linux' }), path.join(raiz, AMBOS[1]));
  assert.equal(localizarPython('principal', { raiz, plataforma: 'darwin' }), path.join(raiz, AMBOS[1]));
});

test('comp. 2: layout do outro sistema nao conta e sem arquivo devolve null', (t) => {
  const soLinux = criarRaiz(t, ['.venv/bin/python']);
  const vazia = criarRaiz(t, []);
  assert.equal(localizarPython('principal', { raiz: soLinux, plataforma: 'win32' }), null);
  assert.equal(localizarPython('principal', { raiz: vazia, plataforma: 'linux' }), null);
  assert.equal(localizarPython('ia', { raiz: vazia, plataforma: 'win32' }), null);
});

test('comp. 2: ia prefere .venv_ia, cai para .venv e principal ignora .venv_ia', (t) => {
  const duas = criarRaiz(t, ['.venv_ia/bin/python', '.venv/bin/python']);
  const soPrincipal = criarRaiz(t, ['.venv/bin/python']);
  const soIa = criarRaiz(t, ['.venv_ia/bin/python']);
  const linux = (raiz: string) => ({ raiz, plataforma: 'linux' as const });

  assert.equal(localizarPython('ia', linux(duas)), path.join(duas, '.venv_ia/bin/python'));
  assert.equal(localizarPython('ia', linux(soPrincipal)), path.join(soPrincipal, '.venv/bin/python'));
  assert.equal(localizarPython('principal', linux(soIa)), null);
});

test('comp. 2: a raiz padrao e o repositorio', () => {
  const repositorio = path.resolve(import.meta.dirname, '..');
  assert.equal(
    localizarPython('principal', { plataforma: 'linux' }),
    localizarPython('principal', { plataforma: 'linux', raiz: repositorio }),
  );
});

test('comp. 3: exigirPython devolve o caminho ou lanca a mensagem de preparo', (t) => {
  const pronta = criarRaiz(t, AMBOS);
  const vazia = criarRaiz(t, []);
  assert.equal(exigirPython('principal', { raiz: pronta, plataforma: 'linux' }), path.join(pronta, AMBOS[1]));
  assert.throws(() => exigirPython('principal', { raiz: vazia, plataforma: 'linux' }), { message: MENSAGEM_SEM_PYTHON });
});

test('comp. 3: nenhum codigo fora do preparar chama python3 solto', () => {
  const repositorio = path.resolve(import.meta.dirname, '..');
  const culpados = ['engine', 'cabine']
    .flatMap((pasta) =>
      readdirSync(path.join(repositorio, pasta), { recursive: true, encoding: 'utf-8' }).map((n) =>
        path.join(pasta, n).replace(/\\/g, '/'),
      ),
    )
    .filter((rel) => rel.endsWith('.ts') && !rel.startsWith('cabine/prepara'))
    .filter((rel) => /(['"`])python3\1/.test(readFileSync(path.join(repositorio, rel), 'utf-8')));
  assert.deepEqual(culpados, []);
});
