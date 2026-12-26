import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { ambienteDoPython } from '../engine/ambiente/python.ts';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';

// Ocupa o lugar do sfx.py na cópia: grava no .wav o que o processo Python recebeu.
const SFX_DUBLE = `
import os, sys
from pathlib import Path
pasta = Path(os.environ["HS_RAIZ_DADOS"]) / "assets/sons"
pasta.mkdir(parents=True, exist_ok=True)
(pasta / (sys.argv[1] + ".wav")).write_text(os.environ.get("PYTHONUTF8", "ausente") + " " + str(sys.flags.utf8_mode))
`;

test('comp. 4: ambienteDoPython liga PYTHONUTF8 e mantem o resto do ambiente', (t) => {
  t.mock.property(process, 'env', { PYTHONUTF8: '0', OUTRA: 'fica' });
  assert.deepEqual(ambienteDoPython(), { PYTHONUTF8: '1', OUTRA: 'fica' });
});

test('comp. 4: o processo Python aberto pela engine recebe PYTHONUTF8=1', (t) => {
  const copia = copiarRepositorio({ comDependencias: false });
  t.after(copia.apagar);
  const criado = ['python3', 'python', 'py'].some(
    (py) => spawnSync(py, ['-m', 'venv', '--without-pip', '.venv'], { cwd: copia.raiz }).status === 0,
  );
  assert.ok(criado, 'este teste precisa de um Python no PATH');
  writeFileSync(path.join(copia.raiz, 'engine/audio/sfx.py'), SFX_DUBLE);
  const dados = path.join(copia.raiz, 'dados');
  mkdirSync(dados);
  const env = ambienteDoFilho({ HS_RAIZ_DADOS: dados });
  delete env.PYTHONUTF8;
  const modulo = pathToFileURL(path.join(copia.raiz, 'engine/audio/adaptadores_voz.ts')).href;
  const programa = `const m = await import(${JSON.stringify(modulo)});
    const { readFileSync } = await import('node:fs');
    console.log(readFileSync(await m.resolverArquivoSom('som_de_prova'), 'utf-8'));`;

  const r = spawnSync(process.execPath, ['--input-type=module', '-e', programa], { encoding: 'utf-8', env });

  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '1 1');
});
