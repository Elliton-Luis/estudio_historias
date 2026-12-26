// T01 regra I: áudio que é link simbólico é sempre copiado, com o conteúdo do alvo.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, test, type TestContext } from 'node:test';
import { DIR_INPUT } from '../engine/caminhos.ts';

const { criarProjeto, anexarAudioAoProjeto } = await import('../engine/ciclo/orquestrador.ts');

const SOM = 'RIFF_audio_do_alvo';
const FORA = path.join(PASTA_DADOS_TESTE, 'gravacoes');
const ROTEIRO = 'titulo: Audio por link\nperfil: documentario_escuro\nformato: 16:9\n== a doc_citacao | 1s | texto="Frase"\nnarrador: Frase.\n';
mkdirSync(FORA);

beforeEach(() => {
  for (const pasta of [DIR_INPUT, FORA]) {
    for (const nome of readdirSync(pasta)) rmSync(path.join(pasta, nome), { force: true });
  }
});

const criar = () => criarProjeto({ roteiroTexto: ROTEIRO, modoVoz: 'externo', consumirInput: false, autoAvancarPrevia: false });
const gravar = (arquivo: string) => {
  writeFileSync(arquivo, SOM);
  return arquivo;
};
const existeEntrada = (arquivo: string) => lstatSync(arquivo, { throwIfNoEntry: false }) !== undefined;

/** O Windows só cria link de arquivo com o modo de desenvolvedor ou como administrador. */
function criarLink(t: TestContext, alvo: string, link: string): boolean {
  try {
    symlinkSync(alvo, link, 'file');
    return true;
  } catch (e) {
    t.skip(`o sistema não permite criar link de arquivo (${(e as NodeJS.ErrnoException).code})`);
    return false;
  }
}

function conferirCopia(manifesto: Awaited<ReturnType<typeof criar>>, nome: string): void {
  const relativo = manifesto.caminhos.audio_original;
  assert.equal(relativo, `originais/${nome}`);
  const noProjeto = path.join(PASTA_DADOS_TESTE, manifesto.caminhos.pasta_projeto, relativo);
  assert.equal(lstatSync(noProjeto).isSymbolicLink(), false, 'o projeto não pode guardar um link');
  assert.equal(readFileSync(noProjeto, 'utf-8'), SOM);
}

test('T01 I: link fora de input/ que aponta para dentro e copiado, e link e alvo ficam', async (t) => {
  const alvo = gravar(path.join(DIR_INPUT, 'alvo.wav'));
  const link = path.join(FORA, 'voz.wav');
  if (!criarLink(t, alvo, link)) return;
  const { id } = await criar();

  const manifesto = anexarAudioAoProjeto(id, link);

  conferirCopia(manifesto, 'voz.wav');
  assert.equal(lstatSync(link).isSymbolicLink(), true);
  assert.equal(readFileSync(alvo, 'utf-8'), SOM);
});

for (const [caso, informarCaminho] of [['com caminho', true], ['sem caminho', false]] as const) {
  test(`T01 I: link em input/ que aponta para fora, ${caso}, e copiado e so o link sai`, async (t) => {
    const alvo = gravar(path.join(FORA, 'alvo.wav'));
    const link = path.join(DIR_INPUT, 'voz.wav');
    if (!criarLink(t, alvo, link)) return;
    const { id } = await criar();

    const manifesto = anexarAudioAoProjeto(id, informarCaminho ? link : undefined);

    conferirCopia(manifesto, 'voz.wav');
    assert.equal(existeEntrada(link), false, 'o link tem de sair de input/');
    assert.equal(readFileSync(alvo, 'utf-8'), SOM);
  });
}

for (const [caso, informarCaminho] of [['com caminho', true], ['sem caminho', false]] as const) {
  test(`T01 I: arquivo comum em input/, ${caso}, e movido`, async () => {
    const origem = gravar(path.join(DIR_INPUT, 'voz.wav'));
    const { id } = await criar();

    const manifesto = anexarAudioAoProjeto(id, informarCaminho ? origem : undefined);

    conferirCopia(manifesto, 'voz.wav');
    assert.equal(existsSync(origem), false);
  });
}

test('T01 I: arquivo comum fora de input/ e copiado e o original fica', async () => {
  const origem = gravar(path.join(FORA, 'voz.wav'));
  const { id } = await criar();

  const manifesto = anexarAudioAoProjeto(id, origem);

  conferirCopia(manifesto, 'voz.wav');
  assert.equal(readFileSync(origem, 'utf-8'), SOM);
});
