import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escolherCodificador, escolherGl } from '../engine/ambiente/video.ts';

delete process.env.HS_GL;
delete process.env.HS_CODIFICADOR;

test('comp. 7: linux sem GPU usa swangle e o resto usa angle', () => {
  assert.equal(escolherGl({ plataforma: 'linux', existeGpuLinux: false }), 'swangle');
  assert.equal(escolherGl({ plataforma: 'linux', existeGpuLinux: true }), 'angle');
  assert.equal(escolherGl({ plataforma: 'win32', existeGpuLinux: false }), 'angle');
});

test('comp. 7: HS_GL valido vence a deteccao', () => {
  for (const variavel of ['angle', 'swangle', 'egl', 'swiftshader', 'vulkan']) {
    assert.equal(escolherGl({ plataforma: 'linux', existeGpuLinux: false, variavel }), variavel);
  }
});

test('comp. 7: HS_GL invalido lanca erro que lista os valores', () => {
  assert.throws(
    () => escolherGl({ plataforma: 'win32', existeGpuLinux: false, variavel: 'opengl' }),
    (e: Error) => ['angle', 'swangle', 'egl', 'swiftshader', 'vulkan'].every((v) => new RegExp(`\\b${v}\\b`).test(e.message)),
  );
});

async function escolher(plataforma: NodeJS.Platform, funcionam: string[], variavel?: string) {
  const testados: string[] = [];
  const escolhido = await escolherCodificador({
    plataforma,
    variavel,
    testar: (codificador: string) => {
      testados.push(codificador);
      return funcionam.includes(codificador);
    },
  });
  return { escolhido, testados };
}

test('comp. 8: HS_CODIFICADOR=cpu devolve libx264 sem testar nada', async () => {
  assert.deepEqual(await escolher('win32', ['h264_nvenc'], 'cpu'), { escolhido: 'libx264', testados: [] });
});

test('comp. 8: sem nenhum hardware testa na ordem e cai em libx264', async () => {
  assert.deepEqual(await escolher('win32', []), {
    escolhido: 'libx264',
    testados: ['h264_nvenc', 'h264_qsv', 'h264_amf'],
  });
  assert.deepEqual(await escolher('linux', ['h264_amf']), {
    escolhido: 'libx264',
    testados: ['h264_nvenc', 'h264_qsv'],
  });
});

test('comp. 8: devolve o primeiro que codifica e para de testar', async () => {
  assert.deepEqual(await escolher('linux', ['h264_nvenc', 'h264_qsv']), {
    escolhido: 'h264_nvenc',
    testados: ['h264_nvenc'],
  });
  assert.deepEqual(await escolher('win32', ['h264_qsv', 'h264_amf']), {
    escolhido: 'h264_qsv',
    testados: ['h264_nvenc', 'h264_qsv'],
  });
  assert.equal((await escolher('win32', ['h264_amf'])).escolhido, 'h264_amf');
});
