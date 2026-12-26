// T02 comp. 8 e 12: a assinatura cobre toda entrada do vídeo final.
import { criar, final, gravarFoto, gravarRoteiro, ler, mudarManifesto, PASTA_DADOS_TESTE, pastaDe } from './projeto_de_teste.ts';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, utimesSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const { calcularAssinaturaFinal, ErroFinalDesatualizado, verificarFinalAtualizado } =
  await import('../engine/ciclo/assinatura_final.ts');

const MUDOU =
  'O roteiro, o áudio, as imagens ou o perfil mudaram depois do vídeo final. Gere o vídeo final de novo e confira antes de aprovar.';
const CENA = '== a doc_foto_cheia | 1s';
const foiRecusado = (e: Error) => e.message === MUDOU;

test('T02 comp. 8: cada entrada do video muda a assinatura', async () => {
  const m = await criar('Assinatura', [CENA]);
  const pasta = pastaDe(m);
  const audio = path.join(pasta, 'originais/voz.wav');
  const foto = path.join(pasta, 'originais/imagens/capa.png');
  writeFileSync(audio, 'voz um');
  utimesSync(audio, new Date(2020, 0, 1), new Date(2020, 0, 1));
  gravarFoto(foto);
  utimesSync(foto, new Date(2020, 0, 1), new Date(2020, 0, 1));
  mudarManifesto(m, (atual) => { atual.caminhos.audio_original = 'originais/voz.wav'; });

  const assinaturas = [calcularAssinaturaFinal(ler(m.id))];
  const registrar = () => assinaturas.push(calcularAssinaturaFinal(ler(m.id)));
  assert.equal(calcularAssinaturaFinal(ler(m.id)), assinaturas[0], 'sem mudanca, mesma assinatura');

  appendFileSync(path.join(pasta, 'roteiro.txt'), '# nota\n');
  registrar();
  mudarManifesto(m, (atual) => { atual.modo_voz = 'externo'; });
  registrar();
  utimesSync(audio, new Date(2021, 0, 1), new Date(2021, 0, 1));
  registrar();
  appendFileSync(audio, ' e mais');
  utimesSync(audio, new Date(2021, 0, 1), new Date(2021, 0, 1));
  registrar();
  mudarManifesto(m, (atual) => { atual.imagens_por_cena = { a: { caminho: 'originais/imagens/capa.png' } }; });
  registrar();
  utimesSync(foto, new Date(2021, 0, 1), new Date(2021, 0, 1));
  registrar();
  appendFileSync(foto, 'x');
  utimesSync(foto, new Date(2021, 0, 1), new Date(2021, 0, 1));
  registrar();

  assert.equal(new Set(assinaturas).size, assinaturas.length, assinaturas.join(' '));
});

test('T02 comp. 8: o conteudo de perfil.json muda a assinatura', (t) => {
  const copia = copiarRepositorio({ comDependencias: true });
  t.after(copia.apagar);
  const modulo = pathToFileURL(path.join(copia.raiz, 'engine/ciclo/assinatura_final.ts')).href;
  const pasta = 'projetos/documentario_escuro/p';
  const dados = path.join(copia.raiz, 'dados');
  const manifesto = { perfil: 'documentario_escuro', modo_voz: 'sem_voz', caminhos: { pasta_projeto: pasta, roteiro: 'roteiro.txt' } };
  const codigo = `
    const { mkdirSync, writeFileSync } = await import('node:fs');
    mkdirSync(${JSON.stringify(path.join(dados, pasta))}, { recursive: true });
    writeFileSync(${JSON.stringify(path.join(dados, pasta, 'roteiro.txt'))}, 'titulo: x');
    const m = await import(${JSON.stringify(modulo)});
    console.log(m.calcularAssinaturaFinal(${JSON.stringify(manifesto)}));`;
  const calcular = () => {
    const env = ambienteDoFilho({ HS_RAIZ_DADOS: dados });
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', codigo], { encoding: 'utf-8', env });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };

  const antes = calcular();
  appendFileSync(path.join(copia.raiz, 'perfis/documentario_escuro/perfil.json'), '\n');

  assert.notEqual(calcular(), antes);
});

test('T02 comp. 8 e 12: o final grava a assinatura e a verificacao acusa a mudanca', async () => {
  const semFinal = await criar('Sem final ainda', [CENA]);
  assert.doesNotThrow(() => verificarFinalAtualizado(ler(semFinal.id)));

  const m = await final(await criar('Grava assinatura', [CENA], ['assinatura.png']));

  assert.equal(ler(m.id).etapas.final.hash_entrada, calcularAssinaturaFinal(ler(m.id)));
  assert.doesNotThrow(() => verificarFinalAtualizado(ler(m.id)));
  gravarRoteiro(m, [`${CENA} | legenda="nova"`]);
  assert.throws(
    () => verificarFinalAtualizado(ler(m.id)),
    (e: Error) => e instanceof ErroFinalDesatualizado && foiRecusado(e),
  );
});

test('T02 comp. 8: trocar no disco a imagem escrita com imagem="..." depois do final muda a assinatura', async (t) => {
  for (const [nome, escrita] of [
    ['do projeto', 'originais/imagens/escrita.png'],
    ['do acervo', 'assets/imagens/escrita_do_acervo.png'],
  ]) {
    await t.test(`imagem ${nome}`, async () => {
      const m = await criar(`Imagem escrita ${nome}`, [CENA]);
      const foto = path.join(escrita.startsWith('assets/') ? PASTA_DADOS_TESTE : pastaDe(m), escrita);
      gravarFoto(foto);
      utimesSync(foto, new Date(2020, 0, 1), new Date(2020, 0, 1));
      gravarRoteiro(m, [`${CENA} | imagem="${escrita}"`]);
      await final(m);
      const antes = calcularAssinaturaFinal(ler(m.id));
      assert.doesNotThrow(() => verificarFinalAtualizado(ler(m.id)));

      gravarFoto(foto, 'blue');
      utimesSync(foto, new Date(2021, 0, 1), new Date(2021, 0, 1));

      assert.notEqual(calcularAssinaturaFinal(ler(m.id)), antes);
      assert.throws(() => verificarFinalAtualizado(ler(m.id)), foiRecusado);
    });
  }
});
