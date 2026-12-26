// T01, acerto de 2026-12-26 (A a F): `preparar` só aceita Python do 3.11 ao 3.14.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';
import { criarPythonsFalsos } from './python_falso.ts';

const noWindows = process.platform === 'win32';

type Cenario = { instalados: string[]; venv?: string; verificar?: boolean; venvComoLink?: boolean };

function preparar(t: TestContext, { instalados, venv, verificar, venvComoLink }: Cenario) {
  const copia = copiarRepositorio({ comDependencias: false });
  const falsos = criarPythonsFalsos(instalados);
  const pastaVenv = path.join(copia.raiz, '.venv');
  const destinoDoLink = path.join(falsos.pasta, 'venv_de_outro_lugar');
  t.after(() => {
    // Remove o link antes, para a limpeza nunca seguir até o destino.
    if (lstatSync(pastaVenv, { throwIfNoEntry: false })?.isSymbolicLink()) unlinkSync(pastaVenv);
    copia.apagar();
    falsos.apagar();
  });
  // Marcador de pacotes Node prontos: sem ele o preparo tentaria `npm ci`.
  mkdirSync(path.join(copia.raiz, 'node_modules'));
  writeFileSync(path.join(copia.raiz, 'node_modules/.package-lock.json'), '{}');
  const pastaReal = venvComoLink ? destinoDoLink : pastaVenv;
  const marca = path.join(pastaReal, 'marca_do_venv_antigo');
  const env = ambienteDoFilho({ ...falsos.env, HS_CODIFICADOR: 'cpu', PIP_NO_INDEX: '1' }, falsos.programas);
  delete env.PYTHON_MANAGER_AUTOMATIC_INSTALL;
  if (venv) {
    const python = path.join(falsos.programas, noWindows ? 'python.exe' : 'python');
    const r = spawnSync(python, ['-m', 'venv', pastaReal], { env: { ...env, FAKE_INSTALADOS: venv } });
    assert.equal(r.status, 0, `o Python falso nao criou o .venv: ${r.error ?? r.stderr}`);
    writeFileSync(marca, 'antigo');
    if (venvComoLink) symlinkSync(pastaReal, pastaVenv, 'junction');
  }
  const pedidosDoCenario = falsos.venvPedidos().length;
  const chamadasDoCenario = falsos.chamadasAoSistema().length;

  const r = spawnSync(process.execPath, ['cabine/preparar.ts', ...(verificar ? ['--verificar'] : [])], {
    cwd: copia.raiz, encoding: 'utf-8', env, timeout: 60_000,
  });

  const cfg = path.join(pastaVenv, 'pyvenv.cfg');
  const saida = `${r.stdout}${r.stderr}`;
  return {
    status: r.status,
    saida,
    linhas: saida.split(/\r?\n/),
    existeVenv: existsSync(pastaVenv),
    versaoDoVenv: existsSync(cfg) ? /version = (\d+\.\d+)/.exec(readFileSync(cfg, 'utf-8'))?.[1] : undefined,
    venvAntigoIntacto: existsSync(marca),
    venvPedidos: falsos.venvPedidos().slice(pedidosDoCenario),
    chamadasAoSistema: falsos.chamadasAoSistema().slice(chamadasDoCenario),
    linkContinua: lstatSync(pastaVenv, { throwIfNoEntry: false })?.isSymbolicLink() ?? false,
  };
}

const temLinha = (linhas: string[], marcas: string[], trecho: string) =>
  linhas.some((l) => marcas.some((m) => l.startsWith(m)) && l.includes(trecho));

const ESCOLHAS = [
  { instalados: ['3.15', '3.13'], escolhida: '3.13' },
  { instalados: ['3.15', '3.14', '3.11'], escolhida: '3.14' },
  { instalados: ['3.15', '3.11', '3.10'], escolhida: '3.11' },
];

for (const { instalados, escolhida } of ESCOLHAS) {
  test(`T01 acerto A: com ${instalados.join(', ')} instalados o .venv nasce em ${escolhida}`, (t) => {
    const r = preparar(t, { instalados });

    assert.equal(r.versaoDoVenv, escolhida, r.saida);
    assert.deepEqual(r.venvPedidos.map((p) => p.versao), [escolhida]);
    assert.ok(temLinha(r.linhas, ['[OK]'], `.venv com Python ${escolhida}`), r.saida);
  });
}

for (const unica of ['3.15', '3.10']) {
  test(`T01 acerto B: so com ${unica} o FALTA diz a versao, o intervalo e o que instalar`, (t) => {
    const r = preparar(t, { instalados: [unica] });

    const faltas = r.linhas.filter((l) => l.startsWith('[FALTA]')).join('\n');
    assert.equal(r.status, 1, r.saida);
    assert.ok(faltas.includes(unica), r.saida);
    assert.match(faltas, /3\.11.*3\.14/);
    assert.match(faltas, noWindows ? /winget install Python\.Python\.3\.1[1-4]\b/ : /sudo apt install python3/);
    assert.equal(r.existeVenv, false, r.saida);
  });
}

test('T01 acerto C: .venv em 3.15 e refeito com --clear quando ha um Python que serve', (t) => {
  const r = preparar(t, { instalados: ['3.15', '3.13'], venv: '3.15' });

  assert.equal(r.versaoDoVenv, '3.13', r.saida);
  assert.deepEqual(r.venvPedidos.map((p) => [p.versao, p.args.includes('--clear')]), [['3.13', true]]);
  assert.equal(r.venvAntigoIntacto, false);
});

test('T01 acerto C: com --verificar o .venv em 3.15 so gera aviso', (t) => {
  const r = preparar(t, { instalados: ['3.15', '3.13'], venv: '3.15', verificar: true });

  assert.ok(temLinha(r.linhas, ['[AVISO]', '[FALTA]'], '3.15'), r.saida);
  assert.deepEqual(r.venvPedidos, []);
  assert.equal(r.venvAntigoIntacto, true);
  assert.equal(r.versaoDoVenv, '3.15');
});

test('T01 acerto C: sem Python que serve o .venv em 3.15 nao e apagado', (t) => {
  const r = preparar(t, { instalados: ['3.15'], venv: '3.15' });

  assert.equal(r.status, 1, r.saida);
  assert.deepEqual(r.venvPedidos, []);
  assert.equal(r.venvAntigoIntacto, true);
});

for (const versao of ['3.11', '3.12', '3.14']) {
  test(`T01 acerto C: .venv em ${versao} fica intacto mesmo com o Python padrao em 3.15`, (t) => {
    const r = preparar(t, { instalados: ['3.15', '3.13'], venv: versao });

    assert.deepEqual(r.venvPedidos, [], r.saida);
    assert.equal(r.venvAntigoIntacto, true);
    assert.equal(r.versaoDoVenv, versao);
    assert.ok(temLinha(r.linhas, ['[OK]'], `.venv com Python ${versao}`), r.saida);
  });
}

for (const verificar of [false, true]) {
  const modo = verificar ? 'com' : 'sem';
  test(`T01 acerto E: ${modo} --verificar o .venv que e link fica, com o destino, e sai FALTA`, (t) => {
    const r = preparar(t, { instalados: ['3.15', '3.13'], venv: '3.15', venvComoLink: true, verificar });

    const faltas = r.linhas.filter((l) => l.startsWith('[FALTA]') && l.includes('.venv')).join('\n');
    assert.match(faltas, /link|junção|atalho/i, r.saida);
    assert.equal(r.linkContinua, true, r.saida);
    assert.equal(r.venvAntigoIntacto, true, 'o arquivo do destino foi apagado');
    assert.equal(r.versaoDoVenv, '3.15');
    assert.deepEqual(r.venvPedidos, []);
  });
}

const CHAMADAS_AO_SISTEMA = [
  { quando: 'criando o .venv', cenario: { instalados: ['3.15', '3.13'] } },
  { quando: 'com --verificar', cenario: { instalados: ['3.15', '3.13'], verificar: true } },
  { quando: 'sem Python que serve', cenario: { instalados: ['3.15'] } },
];

for (const { quando, cenario } of CHAMADAS_AO_SISTEMA) {
  test(`T01 acerto F: ${quando}, toda chamada ao Python do sistema desliga a instalacao automatica`, (t) => {
    const r = preparar(t, cenario);

    assert.ok(r.chamadasAoSistema.length > 0, r.saida);
    assert.deepEqual(r.chamadasAoSistema.filter((c) => c.instalacao !== 'false'), []);
  });
}
