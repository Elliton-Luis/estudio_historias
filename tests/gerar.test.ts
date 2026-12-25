import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { carregarEpisodio } from '../src/roteiro/carregar.ts';
import { gerarRoteiro, salvarRoteiro, validarResposta } from '../src/roteiro/gerar.ts';
import { gerarTexto, listarModelos } from '../src/roteiro/provedores.ts';

const roteiro = `titulo: O Rádio
estilo: comedia
serie: outra_serie
gancho: Esse rádio não podia funcionar | 2
@narrador: kokoro pm_alex | vel 1.2
== inicio terminal | corte 4s m.2
narrador: Atrás da estante, um rádio antigo ainda chamava pelo meu nome.`;

test('o modelo recebe o tema e o projeto salva o episódio com o estilo escolhido', async (t) => {
  t.mock.property(process, 'env', { ...process.env, NVIDIA_API_KEY: 'chave_simulada' });
  const dir = mkdtempSync(path.join(tmpdir(), 'roteiro_ia_'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const tipo = 'sala_escura';
  const fetch = t.mock.method(globalThis, 'fetch', async (_url: string, req: RequestInit) => {
    const { messages, model } = JSON.parse(String(req.body));
    assert.equal(model, 'modelo_teste');
    assert.match(messages[0].content, /MOLDE DO TEMA/);
    assert.match(messages[0].content, /"analogico": 0.55/);
    assert.equal(messages[1].content, 'Um rádio antigo');
    const texto = messages.length === 2 ? 'Resposta sem cenas' : roteiro.replace('inicio terminal', `inicio ${tipo}`);
    if (messages.length > 2) assert.match(messages.at(-1).content, /linha/);
    return Response.json({ choices: [{ message: { content: texto } }] });
  });
  let correcoes = 0;
  const gerado = await gerarRoteiro('nvidia', 'modelo_teste', 'analog_horror', 'Um rádio antigo', 30, () => correcoes++);
  assert.equal(correcoes, 1);
  assert.equal(fetch.mock.callCount(), 2);
  const pasta = salvarRoteiro(gerado, dir);
  const { ep } = carregarEpisodio(pasta);
  assert.equal(ep.serie, 'o_radio');
  assert.equal(ep.estilo, 'analog_horror');
  assert.equal(ep.efeitos?.analogico, 0.55);
  assert.equal(ep.cenas[0].tipo, tipo);
  assert.notEqual(salvarRoteiro(gerado, dir), pasta);
});

test('roteiro gerado não pode referenciar uma cena ou um som fora do catálogo', () => {
  assert.throws(() => validarResposta(roteiro.replace('inicio terminal', '../inicio terminal'), 'analog_horror', ['terminal'], []), /snake_case/);
  assert.throws(() => validarResposta(roteiro + '\n~ ../../desconhecido 0', 'analog_horror', ['terminal'], []), /Som não cadastrado/);
});

test('NVIDIA Build lista modelos e gera texto no endpoint autenticado', async (t) => {
  const chave = process.env.NVIDIA_API_KEY;
  process.env.NVIDIA_API_KEY = 'chave_simulada';
  t.after(() => {
    if (chave === undefined) delete process.env.NVIDIA_API_KEY;
    else process.env.NVIDIA_API_KEY = chave;
  });
  t.mock.method(globalThis, 'fetch', async (url: string, req: RequestInit) => {
    assert.equal(new Headers(req.headers).get('Authorization'), 'Bearer chave_simulada');
    if (req.method === 'GET') {
      assert.equal(url, 'https://integrate.api.nvidia.com/v1/models');
      return Response.json({ data: [{ id: 'modelo_teste' }] });
    }
    assert.equal(url, 'https://integrate.api.nvidia.com/v1/chat/completions');
    assert.equal(JSON.parse(String(req.body)).model, 'modelo_teste');
    return Response.json({ choices: [{ message: { content: roteiro } }] });
  });
  const [modelo] = await listarModelos('nvidia');
  assert.equal(await gerarTexto('nvidia', modelo, [{ role: 'user', content: 'Um rádio antigo' }]), roteiro);
});

test('API compatível aceita servidor local sem chave e sem exigir listagem de modelos', async (t) => {
  t.mock.property(process, 'env', { ...process.env, HS_IA_URL: 'http://localhost:11434/v1/', HS_IA_CHAVE: '' });
  t.mock.method(globalThis, 'fetch', async (url: string, req: RequestInit) => {
    assert.equal(url, 'http://localhost:11434/v1/chat/completions');
    assert.equal(req.method, 'POST');
    assert.equal(new Headers(req.headers).has('Authorization'), false);
    assert.equal(req.redirect, 'error');
    const { model, messages, stream } = JSON.parse(String(req.body));
    assert.equal(model, 'modelo_local');
    assert.equal(messages[0].content, 'Um rádio antigo');
    assert.equal(stream, false);
    return Response.json({ choices: [{ message: { content: roteiro } }] });
  });
  assert.equal(await gerarTexto('api', 'modelo_local', [{ role: 'user', content: 'Um rádio antigo' }]), roteiro);
});

test('CLI exporta prompt independente e valida uma resposta de chat via stdin', () => {
  const rodar = (args: string[], input?: string) => spawnSync(process.execPath, ['src/cli/roteiro.ts', ...args], { encoding: 'utf8', input });
  const prompt = rodar(['prompt', 'Um relógio de sol', '--idioma=en-us']);
  assert.equal(prompt.status, 0, prompt.stderr);
  assert.match(prompt.stdout, /am_adam.*idioma en-us/);
  assert.match(prompt.stdout, /\[fato\]/);
  assert.match(prompt.stdout, /IDEIA DO VÍDEO:\s+Um relógio de sol/);
  const demo = readFileSync('exemplos/roteiro.txt', 'utf8');
  const valido = rodar(['validar', '-'], `\`\`\`txt\r\n${demo.trim().replaceAll('\n', '\r\n')}\r\n\`\`\``);
  assert.equal(valido.status, 0, valido.stderr);
  const invalido = rodar(['validar', '-'], demo.replace('pergunta titulo', 'pergunta nao_existe'));
  assert.equal(invalido.status, 1);
  assert.match(invalido.stderr, /tipo "nao_existe" nao existe/);
});

test('perfil colagem_editorial isola cenas editoriais no prompt, valida roteiro sem voz e injeta foley automatico', async () => {
  const { sonsUsados } = await import('../src/pipeline/timeline.ts');
  const rodar = (args: string[], input?: string) => spawnSync(process.execPath, ['src/cli/roteiro.ts', ...args], { encoding: 'utf8', input });

  const prompt = rodar(['prompt', 'Selic sobe para conter inflacao', '--estilo=colagem_editorial', '--sem-voz']);
  assert.equal(prompt.status, 0, prompt.stderr);
  assert.match(prompt.stdout, /\[colagem_duelo\]/);
  assert.match(prompt.stdout, /\[colagem_jornal\]/);
  assert.match(prompt.stdout, /\[colagem_pilares\]/);
  assert.match(prompt.stdout, /\[colagem_balanca\]/);
  assert.match(prompt.stdout, /\[colagem_sintese\]/);
  assert.doesNotMatch(prompt.stdout, /\[cctv_corredor\]/);

  const exemploColagem = readFileSync('exemplos/colagem_editorial.txt', 'utf8');
  const validado = rodar(['validar', 'exemplos/colagem_editorial.txt', '--estilo=colagem_editorial', '--sem-voz']);
  assert.equal(validado.status, 0, validado.stderr);

  const { importarRoteiro } = await import('../src/roteiro/gerar.ts');
  const { ep } = importarRoteiro(exemploColagem, 'colagem_editorial', true);
  const sons = sonsUsados(ep);
  for (const s of ['papel_deslizando', 'papel_pousando', 'ticker_bolsa', 'regua_mesa', 'balanca_metal', 'carimbo_borracha', 'sino_fechamento']) {
    assert.ok(sons.includes(s), `esperava foley automatico "${s}" em [${sons.join(', ')}]`);
  }
});
