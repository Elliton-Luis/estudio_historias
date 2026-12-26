// T03 comp. 6 e 7: processos externos sem shell, sem travar o Node.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { RAIZ } from '../engine/caminhos.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const carregar = async () => (await import('../engine/ambiente/processos.ts')).executarProcesso;
const node = process.execPath;

test('T03 comp. 6: os argumentos chegam literais, sem shell', async () => {
  const executarProcesso = await carregar();
  const argumentos = ['a b', '& echo invadido', '$HOME', '%PATH%', '"aspas"', '; ls', '$(whoami)'];

  const r = await executarProcesso(node, ['-e', 'console.log(JSON.stringify(process.argv.slice(1)))', '--', ...argumentos]);

  assert.deepEqual(JSON.parse(r.saida), argumentos);
});

test('T03 comp. 6: entrega saida e erro completos em UTF-8', async () => {
  const executarProcesso = await carregar();
  const programa = 'process.stdout.write("ção€".repeat(400000)); process.stderr.write("áudio".repeat(300000));';

  const r = await executarProcesso(node, ['-e', programa]);

  assert.equal(r.codigo, 0);
  assert.ok(r.saida === 'ção€'.repeat(400000), `saida com ${r.saida.length} caracteres`);
  assert.ok(r.erro === 'áudio'.repeat(300000), `erro com ${r.erro.length} caracteres`);
});

test('T03 comp. 6: codigo de saida diferente de zero nao rejeita', async () => {
  const executarProcesso = await carregar();

  const r = await executarProcesso(node, ['-e', 'process.stdout.write("s"); process.stderr.write("e"); process.exit(3)']);

  assert.deepEqual(r, { codigo: 3, saida: 's', erro: 'e' });
});

test('T03 comp. 6: executavel inexistente rejeita com a mensagem de preparo', async () => {
  const executarProcesso = await carregar();

  await assert.rejects(executarProcesso('programa_inexistente_t03', ['-version']), {
    message: 'programa_inexistente_t03 não encontrado. Rode "npm run preparar".',
  });
});

async function medirPausas(trabalho: () => Promise<unknown>) {
  let anterior = performance.now();
  let maiorPausaMs = 0;
  let batidas = 0;
  const relogio = setInterval(() => {
    const agora = performance.now();
    maiorPausaMs = Math.max(maiorPausaMs, agora - anterior);
    anterior = agora;
    batidas++;
  }, 20);

  await trabalho();
  clearInterval(relogio);
  return { batidas, maiorPausaMs };
}

test('T03 comp. 7: durante um processo longo o laco de eventos responde em menos de 200 ms', async () => {
  const executarProcesso = await carregar();
  const medidas: string[] = [];
  let respondeu = false;

  // CPU cheia atrasa uma medida isolada; um processo bloqueante trava em todas (cerca de 1500 ms).
  for (let vez = 0; vez < 3 && !respondeu; vez++) {
    const { batidas, maiorPausaMs } = await medirPausas(() => executarProcesso(node, ['-e', 'setTimeout(() => {}, 1500)']));
    respondeu = batidas > 5 && maiorPausaMs < 200;
    medidas.push(`${batidas} batidas, maior pausa ${maiorPausaMs.toFixed(0)} ms`);
  }

  assert.ok(respondeu, medidas.join('; '));
});

test('T03 comp. 6: falha do FFmpeg na mixagem mantem a mensagem', async () => {
  const { mixarAudioProjeto } = await import('../engine/audio/mixagem.ts');
  const corrompido = path.join(PASTA_DADOS_TESTE, 'corrompido.wav');
  writeFileSync(corrompido, 'isto nao e audio');
  const timeline = { formato: { fps: 12 }, duracao: 12, audio_unico: corrompido, falas: [], sons: [] } as unknown as TimelineProjeto;

  await assert.rejects(
    async () => mixarAudioProjeto(timeline, PASTA_DADOS_TESTE, path.join(PASTA_DADOS_TESTE, 'mix.wav')),
    /^Error: FFmpeg falhou na mixagem de áudio: /,
  );
});

test('T03 comp. 9: duas falas com o mesmo arquivo continuam a mixar', async () => {
  const { mixarAudioProjeto } = await import('../engine/audio/mixagem.ts');
  const apito = path.join(PASTA_DADOS_TESTE, 'apito.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=880:sample_rate=48000', '-t', '1', apito]);
  const fala = (inicio: number) => ({ id: `f${inicio}`, arquivo: apito, quem: 'n', texto: 't', inicio, duracao: 12 });
  const timeline = { formato: { fps: 12 }, duracao: 36, falas: [fala(0), fala(24)], sons: [] } as unknown as TimelineProjeto;
  const saida = path.join(PASTA_DADOS_TESTE, 'mix_duas.wav');

  await mixarAudioProjeto(timeline, PASTA_DADOS_TESTE, saida);

  assert.equal(readFileSync(saida).subarray(0, 4).toString(), 'RIFF');
});

// cabine/preparar, testar, studio e a listagem de sons da limpeza.
const PODEM_BLOQUEAR = /^(cabine\/(preparar\.ts|preparacao\/.*|testar\.ts|studio\.ts)|engine\/ciclo\/limpeza_fabrica\.ts)$/;

test('T03 comp. 7: nenhum outro arquivo da engine ou da cabine abre processo de forma bloqueante', () => {
  const bloqueantes = ['engine', 'cabine']
    .flatMap((pasta) => readdirSync(path.join(RAIZ, pasta), { recursive: true, encoding: 'utf-8' })
      .map((nome) => `${pasta}/${nome.replace(/\\/g, '/')}`))
    .filter((nome) => /\.tsx?$/.test(nome) && !PODEM_BLOQUEAR.test(nome))
    .filter((nome) => /\b(spawnSync|execSync|execFileSync)\b/.test(readFileSync(path.join(RAIZ, nome), 'utf-8')));

  assert.deepEqual(bloqueantes, []);
});
