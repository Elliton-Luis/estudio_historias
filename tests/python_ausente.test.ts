import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';

test('comp. 3: sem Python do projeto, a simulacao de limpeza nao falha e nao marca sons para apagar', (t) => {
  const copia = copiarRepositorio({ comDependencias: false });
  t.after(copia.apagar);
  const dados = path.join(copia.raiz, 'dados');
  mkdirSync(path.join(dados, 'assets/sons'), { recursive: true });
  writeFileSync(path.join(dados, 'assets/sons/som_baixado_extra.wav'), 'x');
  writeFileSync(path.join(dados, 'assets/sons/carimbo_borracha.wav'), 'x');
  const modulo = pathToFileURL(path.join(copia.raiz, 'engine/ciclo/limpeza_fabrica.ts')).href;
  const programa = `const m = await import(${JSON.stringify(modulo)});
    console.log(JSON.stringify(m.executarLimpezaFabrica({ escopos: ['assets_baixados'], simular: true })));`;

  const r = spawnSync(process.execPath, ['--input-type=module', '-e', programa], {
    encoding: 'utf-8',
    env: ambienteDoFilho({ HS_RAIZ_DADOS: dados }),
  });

  assert.equal(r.status, 0, r.stderr);
  // Retorno atual mantido: todo .wav conta como conhecido, então nada é marcado para apagar.
  assert.equal(JSON.parse(r.stdout).total_arquivos, 0);
});
