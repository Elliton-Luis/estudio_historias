import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { DIR_PERFIS } from '../engine/caminhos.ts';
import { carregarPerfil, listarIdsPerfis } from '../engine/perfis_loader.ts';
import { gerarRoteiroValidado, montarPromptExterno } from '../engine/roteiro/gerador.ts';
import { extrairTextoLocucaoElevenLabs, interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { adaptadorApiCompativel, adaptadorNvidia } from '../engine/roteiro/provedores_texto.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';

test('engine descobre dinamicamente os 4 perfis base e carrega seus REGRAS.md', () => {
  const ids = listarIdsPerfis();
  for (const esperado of [
    'arquivo_historico',
    'colagem_editorial',
    'documentario_escuro',
    'minimalista_dados',
  ]) {
    assert.ok(ids.includes(esperado), `esperava perfil "${esperado}" em [${ids.join(', ')}]`);
    const perfil = carregarPerfil(esperado);
    assert.ok(perfil.cenas_permitidas.length >= 4);
    assert.ok(perfil.regras_md && perfil.regras_md.length > 100);
  }
});

test('novo perfil pode ser adicionado em perfis/ sem modificar uma unica linha da engine', (t) => {
  const idTmp = 'perfil_teste_plugavel';
  const pastaTmp = path.join(DIR_PERFIS, idTmp);
  const base = carregarPerfil('minimalista_dados');
  mkdirSync(pastaTmp, { recursive: true });
  t.after(() => rmSync(pastaTmp, { recursive: true, force: true }));

  writeFileSync(
    path.join(pastaTmp, 'perfil.json'),
    JSON.stringify(
      {
        ...base,
        id: idTmp,
        nome: 'Perfil Plugável de Teste',
        cenas_permitidas: ['doc_abertura', 'doc_dado'],
      },
      null,
      2,
    ),
    'utf-8',
  );
  writeFileSync(path.join(pastaTmp, 'REGRAS.md'), '# Regras exclusivas do perfil plugável\n- Limite estrito.', 'utf-8');

  assert.ok(listarIdsPerfis().includes(idTmp));
  const prompt = montarPromptExterno({ perfilId: idTmp, tema: 'Inflação e juros' });
  assert.match(prompt, /Perfil Plugável de Teste/);
  assert.match(prompt, /Regras exclusivas do perfil plugável/);
  assert.match(prompt, /\[doc_abertura\]/);
  assert.doesNotMatch(prompt, /\[colagem_duelo\]/);
});

test('parser le exemplos em memoria (9:16 sem voz e 16:9 narrado) e extrai texto limpo para ElevenLabs', () => {
  const txtColagem = readFileSync('exemplos/colagem_editorial.txt', 'utf-8');
  const rotColagem = interpretarRoteiro(txtColagem);
  const perfilColagem = carregarPerfil('colagem_editorial');
  assert.equal(rotColagem.perfil, 'colagem_editorial');
  assert.equal(rotColagem.formato.proporcao, '9:16');
  assert.equal(rotColagem.formato.largura, 1080);
  assert.equal(rotColagem.formato.altura, 1920);
  assert.equal(validarRoteiroContraPerfil(rotColagem, perfilColagem, 'sem_voz').valido, true);

  const txtDoc = readFileSync('exemplos/documentario_escuro.txt', 'utf-8');
  const rotDoc = interpretarRoteiro(txtDoc);
  const perfilDoc = carregarPerfil('documentario_escuro');
  assert.equal(rotDoc.perfil, 'documentario_escuro');
  assert.equal(rotDoc.formato.proporcao, '16:9');
  assert.equal(rotDoc.formato.largura, 1920);
  assert.equal(rotDoc.formato.altura, 1080);
  assert.equal(validarRoteiroContraPerfil(rotDoc, perfilDoc, 'tts_kokoro').valido, true);

  const locucao = extrairTextoLocucaoElevenLabs(rotDoc);
  assert.match(locucao, /Grandes decisões raramente falham por falta de dados/);
  assert.doesNotMatch(locucao, /==|doc_abertura|narrador:/);
});

test('validacao bloqueia cenas proibidas pelo perfil, ids invalidos, sons inexistentes e caminhos inseguros', () => {
  const perfilDoc = carregarPerfil('documentario_escuro');
  const invalido = interpretarRoteiro(`
titulo: Teste Invalido
perfil: documentario_escuro
== ../ruim colagem_duelo | corte 4s | imagem="../segredo.jpg"
~ som_fantasma 0.2
`);
  const res = validarRoteiroContraPerfil(invalido, perfilDoc, 'externo');
  assert.equal(res.valido, false);
  assert.ok(res.erros.some((e) => /snake_case/.test(e)));
  assert.ok(res.erros.some((e) => /não faz parte do perfil/.test(e)));
  assert.ok(res.erros.some((e) => /caminho inseguro/.test(e)));
  assert.ok(res.erros.some((e) => /não cadastrado/.test(e)));
});

test('gerador com adaptador corrige rascunho invalido automaticamente na 2a tentativa', async (t) => {
  t.mock.property(process, 'env', { ...process.env, NVIDIA_API_KEY: 'chave_simulada' });
  const roteiroBom = readFileSync('exemplos/documentario_escuro.txt', 'utf-8');
  let chamadas = 0;

  t.mock.method(globalThis, 'fetch', async (_url: string, req: RequestInit) => {
    chamadas++;
    const body = JSON.parse(String(req.body));
    assert.equal(body.model, 'modelo_teste');
    const conteudo = chamadas === 1 ? 'titulo: Sem cenas ainda' : `\`\`\`txt\n${roteiroBom}\n\`\`\``;
    return Response.json({ choices: [{ message: { content: conteudo } }] });
  });

  let tentativasCorrecao = 0;
  const gerado = await gerarRoteiroValidado(
    adaptadorNvidia,
    'modelo_teste',
    { perfilId: 'documentario_escuro', tema: 'Decisões sob risco', modoVoz: 'externo' },
    () => tentativasCorrecao++,
  );
  assert.equal(chamadas, 2);
  assert.equal(tentativasCorrecao, 1);
  assert.equal(gerado.roteiro.cenas.length, 4);
  assert.ok(gerado.textoElevenLabs.length > 40);
});

test('adaptador OpenAI-compativel funciona sem chave para servidores locais e CLI valida via stdin', async (t) => {
  t.mock.property(process, 'env', { ...process.env, HS_IA_URL: 'http://localhost:11434/v1', HS_IA_CHAVE: '' });
  t.mock.method(globalThis, 'fetch', async (url: string, req: RequestInit) => {
    assert.equal(url, 'http://localhost:11434/v1/chat/completions');
    assert.equal(new Headers(req.headers).has('Authorization'), false);
    return Response.json({ choices: [{ message: { content: 'ok local' } }] });
  });
  const resp = await adaptadorApiCompativel.gerar([{ role: 'user', content: 'oi' }], 'qwen_local');
  assert.equal(resp, 'ok local');

  const demo = readFileSync('exemplos/colagem_editorial.txt', 'utf-8');
  const cliOk = spawnSync(
    process.execPath,
    ['cabine/cli.ts', 'roteiro', 'validar', '-', '--perfil=colagem_editorial', '--sem-voz'],
    { encoding: 'utf-8', input: demo },
  );
  assert.equal(cliOk.status, 0, cliOk.stderr);
  assert.match(cliOk.stdout, /OK:/);
});
