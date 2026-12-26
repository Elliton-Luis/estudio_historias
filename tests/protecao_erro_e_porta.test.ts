// T04 comp. 10 (erro de tarefa), comp. 11 (porta ocupada) e "Nunca escuta fora de 127.0.0.1".
import {
  abrirPedido, corpoDeMidia, desligarServidor, dublarRede, esperarFimDaTarefa, idCompleto, imagemPng, ligarServidor, pedir,
  projeto, rota,
} from './cabine_de_teste.ts';
import { ambienteDoFilho } from './copia_do_repositorio.ts';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import net, { type AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, test, type TestContext } from 'node:test';
import { setTimeout as esperar } from 'node:timers/promises';
import type { ManifestoProjeto } from '../engine/contratos.ts';

const { criar, ler, mudarManifesto, pastaDe } = projeto;
const CENA = '== a doc_citacao | 1s | texto="Frase"';
const FALHA = 'Cena "zz" não existe no roteiro.';
const PRAZO = { timeout: 90_000 };
const REPOSITORIO = path.resolve(import.meta.dirname, '..');

before(ligarServidor);
after(desligarServidor);

const lerErro = async (m: ManifestoProjeto) => (await pedir('GET', rota(idCompleto(m)))).json.erroUltimaTarefa;
const pulso = async () => (await pedir('GET', '/api/pulso')).json.assinatura;

async function falharTarefa(m: ManifestoProjeto): Promise<void> {
  const r = await pedir('POST', rota(idCompleto(m), 'executar'), { somenteCenaId: 'zz' });
  assert.equal(r.status, 202, r.texto);
  await esperarFimDaTarefa(idCompleto(m));
}

async function comErro(titulo: string): Promise<ManifestoProjeto> {
  const m = await criar(titulo, [CENA]);
  await falharTarefa(m);
  return m;
}

test('comp. 10: a falha aparece em erroUltimaTarefa; antes dela o campo e null', PRAZO, async () => {
  const m = await criar('Falha visivel', [CENA]);
  assert.equal(await lerErro(m), null);

  await falharTarefa(m);

  assert.equal(await lerErro(m), FALHA);
});

test('comp. 10: a mesma mensagem duas vezes muda o pulso duas vezes', PRAZO, async () => {
  const m = await criar('Pulso', [CENA]);
  const inicial = await pulso();
  await falharTarefa(m);
  const primeiro = await pulso();
  await falharTarefa(m);
  const segundo = await pulso();

  assert.equal(new Set([inicial, primeiro, segundo]).size, 3);
  assert.equal(await pulso(), segundo, 'sem falha nova, o pulso fica igual');
});

test('comp. 10: pedido recusado nao limpa o erro', PRAZO, async () => {
  dublarRede(() => imagemPng());
  const m = await comErro('Recusado nao limpa');
  const aberto = await abrirPedido('POST', rota(idCompleto(m), 'midia'), '{');
  const recusado = await pedir('POST', rota(idCompleto(m), 'executar'), {});
  await aberto.interromper();

  assert.equal(recusado.status, 409);
  assert.equal(await lerErro(m), FALHA);
});

test('comp. 10: operacao que nao e tarefa nao limpa o erro', PRAZO, async () => {
  dublarRede(() => imagemPng());
  const m = await comErro('Midia nao limpa');

  const r = await pedir('POST', rota(idCompleto(m), 'midia'), corpoDeMidia('https://fotos.teste/a.png'));

  assert.equal(r.status, 200);
  assert.equal(await lerErro(m), FALHA);
});

test('comp. 10: tarefa que comeca limpa o erro', PRAZO, async () => {
  const m = await comErro('Tarefa limpa');
  mudarManifesto(m, (atual) => { atual.modo_voz = 'externo'; });

  await pedir('POST', rota(idCompleto(m), 'executar'), {});
  await esperarFimDaTarefa(idCompleto(m));

  assert.equal(await lerErro(m), null);
});

test('comp. 10: so a limpeza de projetos_e_outputs esquece os erros', PRAZO, async () => {
  const m = await comErro('Limpeza esquece');
  const manifesto = ler(m.id);
  const limpar = (escopo: string) =>
    pedir('POST', '/api/limpeza', { escopos: [escopo], confirmacao: 'CONFIRMAR_LIMPEZA' });

  await limpar('intermediarios');
  assert.equal(await lerErro(m), FALHA);
  await limpar('projetos_e_outputs');
  mkdirSync(pastaDe(manifesto), { recursive: true });
  writeFileSync(path.join(pastaDe(manifesto), 'manifesto.json'), JSON.stringify(manifesto));

  assert.equal(await lerErro(m), null);
});

test('comp. 10: a simulacao da limpeza nao esquece o erro', PRAZO, async () => {
  const m = await comErro('Simulacao mantem');

  const r = await pedir('POST', '/api/limpeza', { escopos: ['projetos_e_outputs'], simular: true });

  assert.equal(r.status, 200);
  assert.equal(await lerErro(m), FALHA);
});

async function escutar(t: TestContext, porta: number, host: string): Promise<number | null> {
  const s = net.createServer((c) => c.destroy());
  const ok = await new Promise<boolean>((fim) => {
    s.once('error', () => fim(false));
    s.listen(porta, host, () => fim(true));
  });
  if (!ok) return null;
  t.after(() => new Promise((fim) => s.close(fim)));
  return (s.address() as AddressInfo).port;
}

function subirCabine(t: TestContext, porta: number) {
  const filho = spawn(process.execPath, ['cabine/servidor.ts'], { cwd: REPOSITORIO, env: ambienteDoFilho({ PORT: String(porta) }) });
  let saida = '';
  filho.stdout.on('data', (d) => (saida += d));
  filho.stderr.on('data', (d) => (saida += d));
  const fim = new Promise<number | null>((ok) => filho.on('close', ok));
  t.after(async () => {
    filho.kill();
    await fim;
  });
  return { fim, lerSaida: () => saida };
}

test('comp. 11: com alguem atendendo so em ::1, a Cabine nao sobe', PRAZO, async (t) => {
  const porta = await escutar(t, 0, '::1');
  if (porta === null) return t.skip('esta máquina não tem IPv6 (não foi possível escutar em ::1)');
  const cabine = subirCabine(t, porta);

  const codigo = await Promise.race([cabine.fim, esperar(45_000, 'subiu e não saiu', { ref: false })]);

  assert.equal(codigo, 1, cabine.lerSaida());
  assert.ok(cabine.lerSaida().includes(`A porta ${porta} já está em uso. Feche o outro programa ou defina PORT.`), cabine.lerSaida());
});

const conecta = (porta: number, host: string) =>
  new Promise<boolean>((ok) => {
    const s = net.connect({ port: porta, host });
    const fim = (atendeu: boolean) => {
      s.destroy();
      ok(atendeu);
    };
    s.setTimeout(1_000, () => fim(false));
    s.once('connect', () => fim(true));
    s.once('error', () => fim(false));
  });

test('Nunca: a Cabine no ar nao atende fora de 127.0.0.1', PRAZO, async (t) => {
  const livre = net.createServer();
  await new Promise<void>((ok) => livre.listen(0, '127.0.0.1', ok));
  const porta = (livre.address() as AddressInfo).port;
  await new Promise((ok) => livre.close(ok));
  const cabine = subirCabine(t, porta);
  const limite = Date.now() + 45_000;
  while (!(await conecta(porta, '127.0.0.1'))) {
    assert.ok(Date.now() < limite, cabine.lerSaida());
    await esperar(100);
  }
  const externos = Object.values(os.networkInterfaces()).flatMap((i) => i ?? [])
    .filter((i) => i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);

  const atendidos = await Promise.all(['::1', ...externos].map((host) => conecta(porta, host)));

  assert.deepEqual(atendidos.filter(Boolean), []);
});
