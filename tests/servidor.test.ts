import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import net, { type AddressInfo } from 'node:net';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { setTimeout as esperar } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';

const REPOSITORIO = path.resolve(import.meta.dirname, '..');
const PRAZO_MS = 45_000; // carregar o Remotion no Windows leva ~10 s

async function ocuparPorta(): Promise<{ porta: number; liberar: () => Promise<unknown> }> {
  const s = net.createServer();
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok));
  return { porta: (s.address() as AddressInfo).port, liberar: () => new Promise((ok) => s.close(ok)) };
}

function subirCabine(t: TestContext, cwd: string, porta: number) {
  const filho: ChildProcess = spawn(process.execPath, ['cabine/servidor.ts'], {
    cwd,
    env: ambienteDoFilho({ PORT: String(porta) }),
  });
  let saida = '';
  filho.stdout?.on('data', (d) => (saida += d));
  filho.stderr?.on('data', (d) => (saida += d));
  const fim = new Promise<number | null>((ok) => filho.on('close', ok));
  t.after(async () => {
    filho.kill();
    await fim;
  });
  return { filho, fim, lerSaida: () => saida };
}

async function exigirRespostaHttp(t: TestContext, cwd: string): Promise<void> {
  const livre = await ocuparPorta();
  await livre.liberar();
  const cabine = subirCabine(t, cwd, livre.porta);
  const limite = Date.now() + PRAZO_MS;
  let status = 0;
  while (status === 0 && Date.now() < limite) {
    assert.equal(cabine.filho.exitCode, null, `servidor encerrou sem atender: ${cabine.lerSaida()}`);
    status = await fetch(`http://127.0.0.1:${livre.porta}/`).then((r) => r.status, () => 0);
    if (status === 0) await esperar(100);
  }
  assert.equal(status, 200, cabine.lerSaida());
}

test('comp. 5: node cabine/servidor.ts sobe e atende', async (t) => {
  await exigirRespostaHttp(t, REPOSITORIO);
});

test('comp. 5: sobe em caminho com espaco e acento', async (t) => {
  const copia = copiarRepositorio({ comDependencias: true });
  // Os ganchos t.after rodam na ordem de registro: o servidor morre antes de a pasta sumir.
  await exigirRespostaHttp(t, copia.raiz);
  t.after(copia.apagar);
});

test('comp. 5: porta ocupada mostra a mensagem e sai com codigo 1', async (t) => {
  const ocupada = await ocuparPorta();
  t.after(ocupada.liberar);
  const cabine = subirCabine(t, REPOSITORIO, ocupada.porta);
  const codigo = await Promise.race([cabine.fim, esperar(PRAZO_MS, 'não saiu', { ref: false })]);
  assert.equal(codigo, 1, cabine.lerSaida());
  assert.ok(
    cabine.lerSaida().includes(`A porta ${ocupada.porta} já está em uso. Feche o outro programa ou defina PORT.`),
    cabine.lerSaida(),
  );
});

test('comp. 5: importar cabine/servidor.ts nao abre porta e o processo termina sozinho', () => {
  const modulo = pathToFileURL(path.join(REPOSITORIO, 'cabine/servidor.ts')).href;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(modulo)});`], {
    encoding: 'utf-8',
    env: ambienteDoFilho({ PORT: '0' }),
    timeout: PRAZO_MS,
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, '');
});
