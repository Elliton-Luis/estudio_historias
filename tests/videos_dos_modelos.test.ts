// T08 comp. 1 e 5: os videos de exemplo versionados. So le os arquivos do repositorio.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const REPOSITORIO = path.resolve(import.meta.dirname, '..');
const LIMITE_BYTES = 1.5 * 1024 * 1024;
const PERFIS: [string, number, number][] = [
  ['arquivo_historico', 960, 540],
  ['colagem_editorial', 540, 960],
  ['documentario_escuro', 960, 540],
  ['minimalista_dados', 540, 960],
];

function inspecionar(arquivo: string): any {
  const r = spawnSync('ffprobe', ['-v', 'error', '-of', 'json', '-show_format', '-show_streams', arquivo], { encoding: 'utf-8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

for (const [perfil, largura, altura] of PERFIS) {
  const pasta = path.join(REPOSITORIO, 'perfis', perfil);
  const video = path.join(pasta, 'exemplo.mp4');

  test(`comp. 1: ${perfil} tem video de 9,5 a 10,5 s, ${largura}x${altura}, ate 1,5 MB e em BT.709`, () => {
    assert.ok(existsSync(video), `falta ${video}`);
    assert.ok(statSync(video).size <= LIMITE_BYTES, `${statSync(video).size} bytes`);
    const { streams, format } = inspecionar(video);
    const imagem = streams.find((s: any) => s.codec_type === 'video');
    assert.ok(Number(format.duration) >= 9.5 && Number(format.duration) <= 10.5, `duracao ${format.duration}`);
    assert.deepEqual([imagem.width, imagem.height], [largura, altura]);
    assert.deepEqual(
      [imagem.color_space, imagem.color_transfer, imagem.color_primaries],
      ['bt709', 'bt709', 'bt709'],
    );
  });

  test(`comp. 1: o video de ${perfil} nao e ignorado pelo Git`, (t) => {
    // Projeto baixado em .zip: sem repositorio nao ha o que o Git ignore.
    const repo = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: REPOSITORIO });
    if (repo.status !== 0) return t.skip('a pasta nao e um repositorio Git');

    const r = spawnSync('git', ['check-ignore', '-q', `perfis/${perfil}/exemplo.mp4`], { cwd: REPOSITORIO });
    assert.equal(r.status, 1);
  });

  test(`comp. 5: ${perfil} registra autor, licenca livre e endereco de cada foto`, () => {
    const midia = path.join(pasta, 'exemplo_midia');
    const fotos = existsSync(midia) ? readdirSync(midia).filter((n) => n !== 'ORIGEM.md') : [];
    const roteiro = readFileSync(path.join(pasta, 'exemplo.txt'), 'utf-8');
    const citadas = [...roteiro.matchAll(/imagem="([^"]+)"/g)].map((m) => path.basename(m[1]));
    assert.deepEqual(citadas.filter((n) => !fotos.includes(n)), [], 'foto citada no roteiro fora de exemplo_midia');
    if (fotos.length === 0) return;

    const secoes = readFileSync(path.join(midia, 'ORIGEM.md'), 'utf-8').split(/^## /m).slice(1);
    for (const foto of fotos) {
      const secao = secoes.find((s) => s.split(/\r?\n/)[0].trim() === foto);
      assert.ok(secao, `ORIGEM.md nao cita ${foto}`);
      assert.match(secao, /Autor: \S/, foto);
      assert.match(secao, /Licença: (CC0|domínio público)/i, foto);
      assert.match(secao, /Endereço: https:\/\/\S+/, foto);
    }
  });
}
