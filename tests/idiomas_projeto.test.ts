import { pedidosDeAlinhamento } from './idiomas_processos_duble.ts';
import * as cabine from './cabine_de_teste.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { DIR_INPUT, DIR_PROJETOS, RAIZ } from '../engine/caminhos.ts';
import type { OpcoesCriarProjeto } from '../engine/ciclo/orquestrador.ts';
import { ambienteDoFilho } from './copia_do_repositorio.ts';

const { projeto } = cabine;
const { orquestrador } = projeto;
const CENA = '== ab doc_abertura | dissolve 2s | titulo="Inicio"';
let contador = 0;

before(cabine.ligarServidor);
after(cabine.desligarServidor);

const roteiro = (cabecalho: string[] = [], falas: string[] = []) =>
  projeto.montarRoteiro(`Idioma ${++contador}`, [...cabecalho, CENA, ...falas]);
const criar = (cabecalho: string[], opcoes: Partial<OpcoesCriarProjeto> = {}, falas: string[] = []) =>
  orquestrador.criarProjeto({
    roteiroTexto: roteiro(cabecalho, falas),
    modoVoz: 'sem_voz',
    consumirInput: false,
    autoAvancarPrevia: false,
    ...opcoes,
  });
const idiomaGravado = (m: { perfil: string; id: string }) => projeto.ler(`${m.perfil}/${m.id}`).idioma;
const pastas = () => (existsSync(DIR_PROJETOS) ? (readdirSync(DIR_PROJETOS, { recursive: true }) as string[]) : []);

function rodarCli(...args: string[]) {
  return spawnSync(process.execPath, [path.join(RAIZ, 'cabine/cli.ts'), ...args], {
    encoding: 'utf-8',
    env: ambienteDoFilho({ HS_RAIZ_DADOS: projeto.PASTA_DADOS_TESTE }),
  });
}

test('T05 comp. 3: idioma do cabecalho, opcao explicita e padrao', async (t) => {
  await t.test('cabecalho define e e normalizado', async () => {
    assert.equal(idiomaGravado(await criar(['idioma: en_US'])), 'en-us');
  });
  await t.test('opcao vence o cabecalho', async () => {
    assert.equal(idiomaGravado(await criar(['idioma: en-us'], { idioma: 'ja_JP' })), 'ja-jp');
  });
  await t.test('sem os dois fica pt-br', async () => {
    assert.equal(idiomaGravado(await criar([])), 'pt-br');
  });
});

test('T05 comp. 3: atualizar o roteiro com idioma muda o manifesto; sem a linha, o idioma fica', async () => {
  const m = await criar(['idioma: en-us']);
  const id = `${m.perfil}/${m.id}`;

  await orquestrador.atualizarRoteiroProjeto(id, roteiro(['idioma: es_MX']));
  assert.equal(idiomaGravado(m), 'es-mx');

  await orquestrador.atualizarRoteiroProjeto(id, roteiro());
  assert.equal(idiomaGravado(m), 'es-mx');
});

test('T05 comp. 1: idioma invalido na criacao e recusado sem criar projeto', async () => {
  const antes = pastas();
  const erro = { message: 'Idioma inválido: "english". Use um código como pt-br, en-us ou ja.' };

  await assert.rejects(async () => criar([], { idioma: 'english' }), erro);
  await assert.rejects(async () => criar(['idioma: english']), erro);

  assert.deepEqual(pastas(), antes);
});

test('T05 comp. 2: manifesto com qualquer codigo, antigo ou novo, continua valido', async () => {
  const m = await criar([]);
  for (const idioma of ['pt-br', 'en-us', 'ja', 'zh-hans-cn']) {
    projeto.mudarManifesto(m, (atual) => Object.assign(atual, { idioma }));
    assert.equal(idiomaGravado(m), idioma);
  }
});

test('T05 comp. 4: criar --idioma grava o idioma e usa no prompt', () => {
  const r = rodarCli('criar', '--tema=Trens do Japao', '--idioma=ja_JP', '--sem-input');
  assert.equal(r.status, 0, r.stderr);

  const pasta = path.join(projeto.PASTA_DADOS_TESTE, /Pasta\s*: (.+)/.exec(r.stdout)![1].trim());
  assert.equal(JSON.parse(readFileSync(path.join(pasta, 'manifesto.json'), 'utf-8')).idioma, 'ja-jp');
  assert.match(readFileSync(path.join(pasta, 'prompt_roteiro.txt'), 'utf-8'), /Japonês \(Japão\) \(ja-jp\)/);
});

test('T05 comp. 4: roteiro prompt --idioma aceita qualquer idioma e recusa o invalido', () => {
  const alemao = rodarCli('roteiro', 'prompt', 'Trens', '--idioma=de_DE');
  assert.equal(alemao.status, 0, alemao.stderr);
  assert.match(alemao.stdout, /Alemão \(Alemanha\) \(de-de\)/);

  const invalido = rodarCli('roteiro', 'prompt', 'Trens', '--idioma=english');
  assert.equal(invalido.status, 1);
  assert.match(invalido.stderr, /Idioma inválido: "english"\. Use um código como pt-br, en-us ou ja\./);
});

test('T05 comp. 5: POST /api/projetos aceita qualquer idioma', async () => {
  const corpo = { roteiroTexto: roteiro(), idioma: 'ko_KR', modoVoz: 'sem_voz', consumirInput: false };

  const r = await cabine.pedir('POST', '/api/projetos', corpo);

  assert.equal(r.status, 201, r.texto);
  assert.equal(idiomaGravado(r.json.manifesto), 'ko-kr');
});

test('T05 Nunca: idioma sem voz padrao e aceito sem voz e com audio externo', async (t) => {
  for (const idioma of ['ko', 'ar', 'th', 'sw', 'yue-hk']) {
    await t.test(idioma, async () => {
      assert.equal(idiomaGravado(await criar([`idioma: ${idioma}`])), idioma);
      const externo = await criar([`idioma: ${idioma}`], { modoVoz: 'externo' }, ['narrador: hello']);
      assert.equal(externo.status, 'aguardando_audio');
    });
  }
});

/** Prévia com áudio externo: o alinhar.py real roda sem o modelo fonético. */
async function alinharComAudioExterno(idioma: string, fala: string) {
  rmSync(DIR_INPUT, { recursive: true, force: true });
  mkdirSync(DIR_INPUT, { recursive: true });
  projeto.ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '4', path.join(DIR_INPUT, 'voz.wav')]);
  const m = await criar([`idioma: ${idioma}`], { modoVoz: 'externo', consumirInput: true }, [`narrador: ${fala}`]);
  pedidosDeAlinhamento.length = 0;
  await projeto.previa(m);
  const timeline = JSON.parse(readFileSync(path.join(projeto.pastaDe(m), 'intermediarios', 'timeline.json'), 'utf-8'));
  return { timeline, cena: pedidosDeAlinhamento[0][0] };
}

test('T05 comp. 10: fala em russo recebe tempo em cada palavra', async () => {
  const { timeline } = await alinharComAudioExterno('ru', 'сегодня идет дождь');

  assert.equal(timeline.metodo_alinhamento, 'proporcional');
  assert.equal(timeline.falas[0].palavras.length, 3);
  assert.ok(timeline.falas[0].palavras.every((p: unknown) => Array.isArray(p)));
});

test('T05 comp. 12: japones vai ao alinhar.py ja dividido e cada palavra recebe tempo', async () => {
  const { timeline, cena } = await alinharComAudioExterno('ja', '私は東京に住んでいます');
  const palavras = ['私', 'は', '東京', 'に', '住', 'んで', 'い', 'ます'];

  assert.deepEqual(cena.palavras, palavras);
  assert.equal(timeline.falas[0].texto, '私は東京に住んでいます');
  assert.equal(timeline.falas[0].palavras.length, 8);
  assert.ok(timeline.falas[0].palavras.every((p: unknown) => Array.isArray(p)));
});
