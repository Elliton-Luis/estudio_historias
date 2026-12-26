// T03 comp. 13 e 14: o MP4 anterior só é trocado quando a composição termina com sucesso.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import { desligarServidor, ligarServidor, porta } from './cabine_de_teste.ts';
import { espiao } from './processos_espiados.ts';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs, { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { beforeEach, test } from 'node:test';
import { ffmpeg } from './ffmpeg_de_teste.ts';

process.env.HS_CODIFICADOR = 'cpu';
const { comporMp4FinalOuPrevia } = await import('../engine/render/renderizador.ts');

const MODOS = ['previa', 'final'] as const;
const ABERTO = 'O vídeo anterior está aberto em outro programa. Feche-o e gere de novo.';
const SO_WINDOWS = process.platform !== 'win32' && 'só o Windows impede a troca de um arquivo aberto';

const clipe = path.join(PASTA_DADOS_TESTE, 'clipe.mkv');
ffmpeg(['-f', 'lavfi', '-i', 'color=gray:s=64x48:r=12:d=1', '-c:v', 'libx264', clipe]);
const audio = path.join(PASTA_DADOS_TESTE, 'silencio.wav');
ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '1', audio]);

beforeEach(() => {
  espiao.abertos.length = 0;
  espiao.trocarArgumentos = (_comando, args) => args;
});

function comMp4Anterior(nome: string) {
  const pasta = path.join(PASTA_DADOS_TESTE, nome);
  mkdirSync(pasta, { recursive: true });
  const saidaMp4 = path.join(pasta, 'video.mp4');
  writeFileSync(saidaMp4, 'mp4 anterior');
  return { pasta, saidaMp4 };
}

const compor = async (modo: 'previa' | 'final', saidaMp4: string) =>
  comporMp4FinalOuPrevia({
    clipes: [clipe], audioWav: audio, legendasAss: null, saidaMp4, modo,
    pastaIntermediarios: PASTA_DADOS_TESTE, larguraAlvo: 64, alturaAlvo: 48, grao: 0,
  });

test('T03 comp. 13: composicao que falha no meio deixa o MP4 anterior intacto e nenhum temporario', async (t) => {
  for (const modo of MODOS) {
    await t.test(modo, async () => {
      const { pasta, saidaMp4 } = comMp4Anterior(`falha_${modo}`);
      // Como um FFmpeg que já escreveu parte do arquivo de saída e depois morreu.
      espiao.trocarArgumentos = (_comando, args) => {
        writeFileSync(args.at(-1)!, 'pela metade');
        return ['-opcao_que_nao_existe'];
      };

      await assert.rejects(compor(modo, saidaMp4), /FFmpeg falhou/);

      assert.equal(readFileSync(saidaMp4, 'utf-8'), 'mp4 anterior');
      assert.deepEqual(readdirSync(pasta), ['video.mp4']);
    });
  }
});

test('T03 comp. 13: composicao que termina compoe num temporario da mesma pasta e troca o anterior', async (t) => {
  for (const modo of MODOS) {
    await t.test(modo, async () => {
      const { pasta, saidaMp4 } = comMp4Anterior(`sucesso_${modo}`);

      await compor(modo, saidaMp4);

      const escrito = path.resolve(espiao.abertos.at(-1)!.args.at(-1)!);
      assert.notEqual(escrito, path.resolve(saidaMp4));
      assert.equal(path.dirname(escrito), path.resolve(pasta));
      assert.equal(readFileSync(saidaMp4).subarray(4, 8).toString(), 'ftyp');
      assert.deepEqual(readdirSync(pasta), ['video.mp4']);
    });
  }
});

/** Abre o arquivo como um player que não deixa apagar nem renomear; devolve quem o fecha. */
async function abrirEmOutroPrograma(arquivo: string): Promise<() => void> {
  const script = "$f = [IO.File]::Open($env:ARQUIVO_PRESO, 'Open', 'Read', 'Read'); 'aberto'; [Console]::In.ReadLine(); $f.Close()";
  const programa = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
    env: { ...process.env, ARQUIVO_PRESO: arquivo },
  });
  await new Promise<void>((resolver, rejeitar) => {
    programa.stdout.on('data', (d) => String(d).includes('aberto') && resolver());
    programa.once('exit', () => rejeitar(new Error('o PowerShell não abriu o arquivo')));
  });
  return () => programa.stdin.end('\n');
}

test('T03 comp. 13: MP4 anterior aberto em outro programa falha com a mensagem e fica intacto', { skip: SO_WINDOWS }, async (t) => {
  const { pasta, saidaMp4 } = comMp4Anterior('preso');
  const fechar = await abrirEmOutroPrograma(saidaMp4);
  t.after(fechar);
  const inicio = performance.now();

  await assert.rejects(compor('final', saidaMp4), { message: ABERTO });

  assert.ok(performance.now() - inicio >= 4500, 'desistiu antes de tentar por 5 s');
  assert.equal(readFileSync(saidaMp4, 'utf-8'), 'mp4 anterior');
  assert.deepEqual(readdirSync(pasta), ['video.mp4']);
});

test('T03 comp. 13: MP4 anterior fechado durante a espera e trocado', { skip: SO_WINDOWS }, async (t) => {
  const { saidaMp4 } = comMp4Anterior('solto');
  const fechar = await abrirEmOutroPrograma(saidaMp4);
  t.after(fechar);
  espiao.abertos.length = 0;
  const abertosAntes = espiao.simultaneos; // o próprio programa que segura o arquivo
  // Fecha 1 s depois de o FFmpeg terminar, ou seja, já durante as tentativas de troca.
  const vigia = setInterval(() => {
    if (!espiao.abertos.some((p) => p.comando === 'ffmpeg') || espiao.simultaneos > abertosAntes) return;
    clearInterval(vigia);
    setTimeout(fechar, 1000);
  }, 50);
  t.after(() => clearInterval(vigia));

  await compor('final', saidaMp4);

  assert.equal(readFileSync(saidaMp4).subarray(4, 8).toString(), 'ftyp');
});

/** Pede o vídeo à Cabine e para de ler; `lerOResto` devolve tudo o que o servidor entregou. */
async function pedirEPararDeLer(saidaMp4: string) {
  const url = '/f/' + path.relative(PASTA_DADOS_TESTE, saidaMp4).replace(/\\/g, '/');
  const res = await new Promise<http.IncomingMessage>((resolver, rejeitar) => {
    http.get({ host: '127.0.0.1', port: porta, path: url, agent: false }, resolver).on('error', rejeitar);
  });
  res.pause();
  assert.equal(res.statusCode, 200);
  return async () => {
    const pedacos: Buffer[] = [];
    for await (const pedaco of res) pedacos.push(pedaco as Buffer);
    return Buffer.concat(pedacos);
  };
}

test('T03 comp. 14: o video aberto pela Cabine nao impede a troca e o cliente antigo nao recebe erro', async (t) => {
  await ligarServidor();
  t.after(desligarServidor);
  const erros = t.mock.method(console, 'error', () => {});
  for (const modo of MODOS) {
    await t.test(modo, async () => {
      const { pasta, saidaMp4 } = comMp4Anterior(`projetos/documentario_escuro/aberto_${modo}`);
      const anterior = Buffer.alloc(32 * 1024 * 1024, 'video anterior ');
      writeFileSync(saidaMp4, anterior);
      const lerOResto = await pedirEPararDeLer(saidaMp4);

      await compor(modo, saidaMp4);

      assert.equal(readFileSync(saidaMp4).subarray(4, 8).toString(), 'ftyp');
      assert.deepEqual(readdirSync(pasta), ['video.mp4']);
      assert.ok((await lerOResto()).equals(anterior), 'o cliente antigo recebe o vídeo anterior inteiro');
      assert.equal(erros.mock.callCount(), 0);
    });
  }
});

test('T03 comp. 14: restos do mesmo video somem na composicao seguinte e os de outro ficam', async () => {
  const { pasta, saidaMp4 } = comMp4Anterior('restos');
  for (const resto of ['video.mp4.1111.antigo', 'video.mp4.2222.parcial', 'outro.mp4.3333.antigo']) {
    writeFileSync(path.join(pasta, resto), 'resto');
  }

  await compor('final', saidaMp4);

  assert.deepEqual(readdirSync(pasta).sort(), ['outro.mp4.3333.antigo', 'video.mp4']);
});

test('T03 comp. 14: resto em uso por outro programa nao impede a composicao', { skip: SO_WINDOWS }, async (t) => {
  const { pasta, saidaMp4 } = comMp4Anterior('resto_preso');
  const resto = path.join(pasta, 'video.mp4.1111.antigo');
  writeFileSync(resto, 'resto');
  const fechar = await abrirEmOutroPrograma(resto);
  t.after(fechar);

  await compor('final', saidaMp4);

  assert.equal(readFileSync(saidaMp4).subarray(4, 8).toString(), 'ftyp');
});

test('T03 comp. 14: se o novo nao entra, o anterior volta ao nome dele', async (t) => {
  const { pasta, saidaMp4 } = comMp4Anterior('novo_nao_entra');
  const original = fs.renameSync;
  const originalAssincrono = fs.promises.rename;
  const renomeados: string[] = [];
  // O anterior sai do lugar quando pedido; o arquivo novo nunca consegue entrar.
  const barrarONovo = (origem: fs.PathLike) => {
    renomeados.push(path.resolve(String(origem)));
    if (String(origem).endsWith('.parcial')) throw Object.assign(new Error('EPERM simulado'), { code: 'EPERM' });
  };
  fs.renameSync = (origem, destino) => { barrarONovo(origem); original(origem, destino); };
  fs.promises.rename = async (origem, destino) => { barrarONovo(origem); await originalAssincrono(origem, destino); };
  syncBuiltinESMExports();
  t.after(() => {
    fs.renameSync = original;
    fs.promises.rename = originalAssincrono;
    syncBuiltinESMExports();
  });

  await assert.rejects(compor('final', saidaMp4));

  assert.ok(renomeados.includes(path.resolve(saidaMp4)), 'o anterior não chegou a ser renomeado');
  assert.equal(readFileSync(saidaMp4, 'utf-8'), 'mp4 anterior');
  assert.deepEqual(readdirSync(pasta), ['video.mp4']);
});
