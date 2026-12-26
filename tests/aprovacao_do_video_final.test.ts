// T02 comp. 9, 20 e o "Nunca": o projeto aprovado aponta para o MP4 feito com a entrada atual.
import {
  criar, final, gravarFoto, gravarRoteiro, ler, montarRoteiro, mudarManifesto, orquestrador, pastaDe,
  previa, textoDoManifesto, textoDoRoteiro,
} from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, utimesSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import type { ManifestoProjeto } from '../engine/contratos.ts';

const MUDOU =
  'O roteiro, o áudio, as imagens ou o perfil mudaram depois do vídeo final. Gere o vídeo final de novo e confira antes de aprovar.';
const CENA = '== a doc_foto_cheia | 1s';
const foiRecusado = (e: Error) => e.message === MUDOU;

const listarIntermediarios = (m: ManifestoProjeto) =>
  (readdirSync(path.join(pastaDe(m), 'intermediarios'), { recursive: true }) as string[]).sort();

async function criarComFinal(titulo: string): Promise<ManifestoProjeto> {
  const m = await criar(titulo, [CENA], [`${titulo.replace(/\W+/g, '_')}.png`]);
  return final(m);
}

async function conferirRecusa(m: ManifestoProjeto, forcarAprovacao = false) {
  const manifestoAntes = textoDoManifesto(m);
  const intermediariosAntes = listarIntermediarios(m);
  await assert.rejects(orquestrador.aprovarProjeto(m.id, { forcarAprovacao }), foiRecusado);
  assert.equal(textoDoManifesto(m), manifestoAntes);
  assert.deepEqual(listarIntermediarios(m), intermediariosAntes);
}

test('T02 comp. 9: roteiro editado depois do final recusa a aprovacao, mesmo forcada ou com previa nova', async () => {
  const m = await criarComFinal('Roteiro editado');
  gravarRoteiro(m, [`${CENA} | legenda="nova"`]);
  const roteiro = textoDoRoteiro(m);

  await conferirRecusa(m);
  await conferirRecusa(m, true);
  await previa(m);
  await conferirRecusa(m);

  assert.notEqual(ler(m.id).status, 'aprovado');
  assert.equal(textoDoRoteiro(m), roteiro);

  await final(m);
  const aprovado = await orquestrador.aprovarProjeto(m.id);

  assert.equal(aprovado.status, 'aprovado');
  assert.equal(textoDoRoteiro(m), roteiro);
});

test('T02 comp. 9: foto trocada no disco com o mesmo nome recusa a aprovacao', async () => {
  const m = await criarComFinal('Foto trocada');
  const foto = path.join(pastaDe(m), ler(m.id).imagens_por_cena!.a.caminho);
  gravarFoto(foto, 'yellow');
  utimesSync(foto, new Date(2021, 0, 1), new Date(2021, 0, 1));

  await conferirRecusa(m);
});

test('T02 comp. 9: manifesto antigo com hash no formato velho conta como mudado', async () => {
  const m = await criarComFinal('Hash velho');
  mudarManifesto(m, (atual) => {
    atual.etapas.final.hash_entrada = '0123456789ab';
    delete atual.imagens_por_cena;
  });

  await conferirRecusa(m, true);
});

test('T02 comp. 20: projeto sem MP4 final nunca e aprovado, mesmo com previa aprovavel e forcada', async () => {
  const m = await orquestrador.criarProjeto({
    roteiroTexto: montarRoteiro('Sem audio', [CENA, 'narrador: fala sem audio.']),
    modoVoz: 'externo',
    consumirInput: false,
  });
  mudarManifesto(m, (atual) => {
    atual.qualidade = { avaliado_em: atual.criado_em, alvo_avaliado: 'previa', aprovavel: true, itens: [] } as never;
  });
  const intermediario = path.join(pastaDe(m), 'intermediarios/guardar.txt');
  mkdirSync(path.dirname(intermediario), { recursive: true });
  writeFileSync(intermediario, 'fica');

  for (const forcarAprovacao of [false, true]) {
    await assert.rejects(
      orquestrador.aprovarProjeto(m.id, { forcarAprovacao }),
      (e: Error) => e.message ===
        'O projeto ainda não tem vídeo final. Resolva a pendência e gere o vídeo antes de aprovar.',
    );
    assert.equal(ler(m.id).status, 'aguardando_audio');
    assert.equal(ler(m.id).aprovado_em, undefined);
    assert.ok(existsSync(intermediario));
  }
});
