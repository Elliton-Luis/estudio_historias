// Pythons de mentira para o PATH: `py`, `python`, `python3` e `python3.N`, em Windows e Linux.
// Cada um é um lançador minúsculo que entrega a chamada ao roteiro abaixo, rodado pelo próprio Node.
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const noWindows = process.platform === 'win32';
const EXTENSAO = noWindows ? '.exe' : '';

// FAKE_INSTALADOS traz as versões do mais novo ao mais antigo; a primeira é o Python padrão.
const ROTEIRO = `
const fs = require('node:fs');
const path = require('node:path');
const [chamado, ...args] = process.argv.slice(2);
const instalados = process.env.FAKE_INSTALADOS.split(',');
const nome = path.basename(chamado).replace(/\\.exe$/i, '');
const cfg = path.join(path.dirname(path.dirname(chamado)), 'pyvenv.cfg');
if (!fs.existsSync(cfg)) {
  const instalacao = process.env.PYTHON_MANAGER_AUTOMATIC_INSTALL ?? null;
  fs.appendFileSync(process.env.FAKE_CHAMADAS, JSON.stringify({ nome, args, instalacao }) + '\\n');
}
let menor = instalados[0];
if (fs.existsSync(cfg)) menor = /version = (\\d+\\.\\d+)/.exec(fs.readFileSync(cfg, 'utf-8'))[1];
else if (nome === 'py' && /^-\\d/.test(args[0] ?? '')) {
  const pedido = args.shift().slice(1);
  menor = instalados.find((v) => v === pedido || v.split('.')[0] === pedido);
} else if (/^python3\\.\\d+$/.test(nome)) menor = instalados.find((v) => v === nome.slice('python'.length));
if (!menor) process.exit(103);
if (args[0] === '--version' || args[0] === '-V') console.log('Python ' + menor + '.0');
else if (args[0] === '-c' && !args[1].includes('importlib') && args[1].includes('version')) console.log(menor + '.0');
else if (args[0] === '-m' && args[1] === 'venv') {
  fs.appendFileSync(process.env.FAKE_REGISTRO, JSON.stringify({ versao: menor, args }) + '\\n');
  const pasta = args.at(-1);
  if (args.includes('--clear')) fs.rmSync(pasta, { recursive: true, force: true });
  const destino = path.join(pasta, ...(process.platform === 'win32' ? ['Scripts', 'python.exe'] : ['bin', 'python']));
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.copyFileSync(process.env.FAKE_LANCADOR, destino);
  fs.chmodSync(destino, 0o755);
  fs.writeFileSync(path.join(pasta, 'pyvenv.cfg'), 'version = ' + menor + '.0\\n');
}
`;

const LANCADOR_WINDOWS = `
using System;
using System.Diagnostics;
using System.Reflection;
using System.Text;
class Lancador {
  static string Citar(string a) { return "\\"" + a.Replace("\\"", "\\\\\\"") + "\\""; }
  static int Main(string[] args) {
    var linha = new StringBuilder(Citar(Environment.GetEnvironmentVariable("FAKE_ROTEIRO")));
    linha.Append(" " + Citar(Assembly.GetExecutingAssembly().Location));
    foreach (var a in args) linha.Append(" " + Citar(a));
    var inicio = new ProcessStartInfo(Environment.GetEnvironmentVariable("FAKE_NODE"), linha.ToString());
    inicio.UseShellExecute = false;
    var processo = Process.Start(inicio);
    processo.WaitForExit();
    return processo.ExitCode;
  }
}
`;

function criarLancador(pasta: string): string {
  const lancador = path.join(pasta, `lancador${EXTENSAO}`);
  if (!noWindows) {
    writeFileSync(lancador, '#!/bin/sh\nexec "$FAKE_NODE" "$FAKE_ROTEIRO" "$0" "$@"\n');
    chmodSync(lancador, 0o755);
    return lancador;
  }
  const fonte = path.join(pasta, 'lancador.cs');
  writeFileSync(fonte, LANCADOR_WINDOWS);
  const compilador = path.join(process.env.WINDIR ?? 'C:\\Windows', 'Microsoft.NET/Framework64/v4.0.30319/csc.exe');
  const r = spawnSync(compilador, ['/nologo', `/out:${lancador}`, fonte], { encoding: 'utf-8' });
  if (r.status !== 0) throw new Error(`csc falhou: ${r.stdout}${r.stderr}`);
  return lancador;
}

/** Monta a pasta que vira o PATH inteiro do processo testado, para nenhum Python real ser achado. */
export function criarPythonsFalsos(instalados: string[]) {
  const pasta = mkdtempSync(path.join(tmpdir(), 'cinova_python_falso_'));
  const roteiro = path.join(pasta, 'python_falso.cjs');
  const registro = path.join(pasta, 'venv_pedidos.jsonl');
  const chamadas = path.join(pasta, 'chamadas_ao_sistema.jsonl');
  writeFileSync(roteiro, ROTEIRO);
  const lerLinhas = (arquivo: string) =>
    existsSync(arquivo) ? readFileSync(arquivo, 'utf-8').trim().split('\n').map((l) => JSON.parse(l)) : [];
  const lancador = criarLancador(pasta);
  const programas = path.join(pasta, 'programas');
  mkdirSync(programas);
  const nomes = ['python', 'python3', ...(noWindows ? ['py'] : instalados.map((v) => `python${v}`))];
  for (const nome of nomes) {
    copyFileSync(lancador, path.join(programas, nome + EXTENSAO));
    chmodSync(path.join(programas, nome + EXTENSAO), 0o755);
  }
  return {
    programas,
    env: {
      FAKE_NODE: process.execPath,
      FAKE_ROTEIRO: roteiro,
      FAKE_LANCADOR: lancador,
      FAKE_REGISTRO: registro,
      FAKE_CHAMADAS: chamadas,
      FAKE_INSTALADOS: instalados.join(','),
    },
    pasta,
    venvPedidos: (): { versao: string; args: string[] }[] => lerLinhas(registro),
    /** Chamadas aos Pythons do sistema, com o valor de PYTHON_MANAGER_AUTOMATIC_INSTALL recebido. */
    chamadasAoSistema: (): { nome: string; args: string[]; instalacao: string | null }[] => lerLinhas(chamadas),
    apagar: () => rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }),
  };
}
