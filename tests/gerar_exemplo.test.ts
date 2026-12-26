// T08 comp. 7: `cli gerar-exemplo`, sempre numa copia do repositorio e com o Remotion duble.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test, type TestContext } from 'node:test';
import { pathToFileURL } from 'node:url';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const REPOSITORIO = path.resolve(import.meta.dirname, '..');
const copia = copiarRepositorio({ comDependencias: true });
cpSync(path.join(REPOSITORIO, 'assets', 'fontes'), path.join(copia.raiz, 'assets', 'fontes'), { recursive: true });
after(copia.apagar);

// Sons falsos: sem eles o comando chamaria o Python do projeto para sintetizar os efeitos.
const DIR_SONS = path.join(copia.raiz, 'assets', 'sons');
mkdirSync(DIR_SONS, { recursive: true });
// Os nomes sao as geradoras de sfx.py (funcoes sem parametro), lidas como texto.
const geradoras = readFileSync(path.join(REPOSITORIO, 'engine', 'audio', 'sfx.py'), 'utf-8');
for (const [, nome] of geradoras.matchAll(/^def (\w+)\(\) -> np\.ndarray:/gm)) {
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '0.3', '-ac', '2', path.join(DIR_SONS, `${nome}.wav`)]);
}

const ANTERIOR = 'VIDEO ANTERIOR';
const videoDe = (perfil: string) => path.join(copia.raiz, 'perfis', perfil, 'exemplo.mp4');
const arquivosDe = (pasta: string) =>
  existsSync(pasta)
    ? (readdirSync(pasta, { recursive: true }) as string[]).filter((n) => statSync(path.join(pasta, n)).isFile())
    : [];

/** Roda o comando com uma pasta temporaria so dele. */
function gerar(t: TestContext, args: string[], duble = 'remotion_duble_de_opcoes.ts') {
  const temporaria = mkdtempSync(path.join(tmpdir(), 'cinova_tmp_'));
  t.after(() => rmSync(temporaria, { recursive: true, force: true }));
  const env = ambienteDoFilho({ TEMP: temporaria, TMP: temporaria, TMPDIR: temporaria, HS_CODIFICADOR: 'cpu' });
  delete env.HS_RAIZ_DADOS;
  delete env.PEXELS_API_KEY;
  // NODE_OPTIONS chega tambem aos processos que o comando abre.
  env.NODE_OPTIONS = [duble, 'sons_falsos_no_exemplo.ts']
    .map((nome) => `--import=${pathToFileURL(path.join(import.meta.dirname, nome)).href}`)
    .join(' ');
  env.CINOVA_SONS_FALSOS = DIR_SONS;
  const r = spawnSync(process.execPath, ['cabine/cli.ts', 'gerar-exemplo', ...args], {
    cwd: copia.raiz, env, encoding: 'utf-8', timeout: 300_000,
  });
  return { status: r.status, saida: r.stdout + r.stderr, sobras: readdirSync(temporaria) };
}

function exigirNadaSobrando(sobras: string[]): void {
  assert.deepEqual(arquivosDe(path.join(copia.raiz, 'projetos')), [], 'sobrou em projetos/');
  assert.deepEqual(arquivosDe(path.join(copia.raiz, 'output')), [], 'sobrou em output/');
  assert.deepEqual(sobras, [], 'sobrou na pasta temporaria');
}

const PERFIS: [string, number, number][] = [['colagem_editorial', 540, 960], ['documentario_escuro', 960, 540]];
for (const [perfil, largura, altura] of PERFIS) {
  test(`comp. 7: gerar-exemplo refaz o video de ${perfil} sem deixar projeto, output nem temporario`, (t) => {
    const real = readFileSync(path.join(REPOSITORIO, 'perfis', perfil, 'exemplo.mp4'));
    writeFileSync(videoDe(perfil), ANTERIOR);
    const naEntrada = path.join(copia.raiz, 'input', 'audio_do_usuario.mp3');
    mkdirSync(path.dirname(naEntrada), { recursive: true });
    writeFileSync(naEntrada, 'do usuario');

    const r = gerar(t, [`--perfil=${perfil}`]);

    assert.equal(r.status, 0, r.saida);
    const probe = spawnSync('ffprobe', ['-v', 'error', '-of', 'json', '-show_format', '-show_streams', videoDe(perfil)], { encoding: 'utf-8' });
    assert.equal(probe.status, 0, probe.stderr);
    const { streams, format } = JSON.parse(probe.stdout);
    const imagem = streams.find((s: any) => s.codec_type === 'video');
    assert.deepEqual([imagem.width, imagem.height], [largura, altura]);
    assert.ok(Number(format.duration) >= 9.5 && Number(format.duration) <= 10.5, `duracao ${format.duration}`);
    assert.equal(readFileSync(naEntrada, 'utf-8'), 'do usuario', 'o comando mexeu em input/');
    assert.deepEqual(readFileSync(path.join(REPOSITORIO, 'perfis', perfil, 'exemplo.mp4')), real);
    exigirNadaSobrando(r.sobras);
  });
}

function exigirFalhaSemEfeito(t: TestContext, perfil: string, duble?: string) {
  writeFileSync(videoDe(perfil), ANTERIOR);
  const antes = readdirSync(path.dirname(videoDe(perfil))).sort();

  const r = gerar(t, [`--perfil=${perfil}`], duble);

  assert.notEqual(r.status, 0, r.saida);
  assert.equal(readFileSync(videoDe(perfil), 'utf-8'), ANTERIOR);
  assert.deepEqual(readdirSync(path.dirname(videoDe(perfil))).sort(), antes);
  exigirNadaSobrando(r.sobras);
  return r;
}

test('comp. 7: render que falha no meio mantem o video anterior e nada sobra', (t) => {
  const r = exigirFalhaSemEfeito(t, 'documentario_escuro', 'remotion_falha_duble.ts');
  assert.match(r.saida, /render interrompido/);
});

test('comp. 7: exemplo.txt invalido mantem o video anterior e nada sobra', (t) => {
  const roteiro = path.join(copia.raiz, 'perfis', 'colagem_editorial', 'exemplo.txt');
  const original = readFileSync(roteiro);
  t.after(() => writeFileSync(roteiro, original));
  writeFileSync(roteiro, 'isto nao e um roteiro');
  exigirFalhaSemEfeito(t, 'colagem_editorial');
});

for (const args of [[], ['--perfil=nao_existe'], ['--perfil=../documentario_escuro']]) {
  test(`comp. 7: gerar-exemplo ${args.join(' ') || 'sem --perfil'} falha sem criar nada`, (t) => {
    const r = gerar(t, args);
    assert.notEqual(r.status, 0, r.saida);
    exigirNadaSobrando(r.sobras);
  });
}

const arquivoDoCorte = (perfil: string) => path.join(copia.raiz, 'perfis', perfil, 'corte_do_exemplo.json');

/** Troca um arquivo do perfil na copia (null apaga) e devolve o original no fim do teste. */
function trocar(t: TestContext, arquivo: string, conteudo: string | null): void {
  const original = readFileSync(arquivo);
  t.after(() => writeFileSync(arquivo, original));
  if (conteudo === null) rmSync(arquivo);
  else writeFileSync(arquivo, conteudo);
}

// O roteiro da colagem soma 11 s: cortar 3 deixa 8 s, e cortar 100 nao deixa nada.
for (const [nome, corte] of [['curto', 3], ['vazio', 100]] as const) {
  test(`comp. 7: corte grande demais (video ${nome}) falha e mantem o video anterior`, (t) => {
    trocar(t, arquivoDoCorte('colagem_editorial'), JSON.stringify({ corte_inicial_s: corte }));
    const r = exigirFalhaSemEfeito(t, 'colagem_editorial');
    assert.match(r.saida, /corte|dura[çc]|imagem|curto|vazio|9[,.]5/i);
  });
}

const CORTES_INVALIDOS: [string, string][] = [
  ['{}', '{}'], ['texto solto', 'um segundo'], ['valor em texto', '{"corte_inicial_s":"1"}'],
  ['null', 'null'], ['valor null', '{"corte_inicial_s":null}'], ['negativo', '{"corte_inicial_s":-1}'],
  ['JSON quebrado', '{"corte_inicial_s":'], ['arquivo vazio', ''],
];
for (const [nome, conteudo] of CORTES_INVALIDOS) {
  test(`comp. 7: corte_do_exemplo.json com ${nome} falha antes do render`, (t) => {
    trocar(t, arquivoDoCorte('colagem_editorial'), conteudo);
    // O duble que falha denuncia qualquer render que comece.
    const r = exigirFalhaSemEfeito(t, 'colagem_editorial', 'remotion_falha_duble.ts');
    assert.doesNotMatch(r.saida, /render interrompido/);
    assert.match(r.saida, /corte/i);
  });
}

test('comp. 7: sem corte_do_exemplo.json o corte e 0', (t) => {
  const roteiro = path.join(copia.raiz, 'perfis', 'colagem_editorial', 'exemplo.txt');
  const de10s = readFileSync(roteiro, 'utf-8').replace('corte 3.2s', 'corte 3.0s').replace('corte 3.8s', 'corte 3.0s');
  trocar(t, roteiro, de10s);
  trocar(t, arquivoDoCorte('colagem_editorial'), null);
  writeFileSync(videoDe('colagem_editorial'), ANTERIOR);

  const r = gerar(t, ['--perfil=colagem_editorial']);

  assert.equal(r.status, 0, r.saida);
  const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', videoDe('colagem_editorial')], { encoding: 'utf-8' });
  assert.ok(Math.abs(Number(probe.stdout) - 10) < 0.15, `duracao ${probe.stdout}`);
  exigirNadaSobrando(r.sobras);
});
