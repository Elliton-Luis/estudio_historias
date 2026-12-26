// T04 comp. 17: arquivo citado no roteiro só vale dentro do projeto ou de assets/, com a extensão do tipo.
import { desligarServidor, ligarServidor, pedir, projeto } from './cabine_de_teste.ts';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, before, test } from 'node:test';
import { DIR_ASSETS } from '../engine/caminhos.ts';
import type { ManifestoProjeto } from '../engine/contratos.ts';

const { criar, previa, pastaDe, ler, ffmpeg, gravarFoto, montarRoteiro, orquestrador, PASTA_DADOS_TESTE } = projeto;
const SEGREDO = 'SEGREDO_DE_MENTIRA_DO_ROTEIRO';
const PRAZO = { timeout: 170_000 };
const naRaiz = (...partes: string[]) => path.join(PASTA_DADOS_TESTE, ...partes);
const barras = (caminho: string) => caminho.replaceAll('\\', '/');
const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

for (const nome of ['.env', 'segredo.png', 'assets/nota.txt']) writeFileSync(naRaiz(nome), SEGREDO);
mkdirSync(naRaiz('fora_do_projeto'));
writeFileSync(naRaiz('fora_do_projeto', 'segredo.png'), SEGREDO);
gravarFoto(path.join(DIR_ASSETS, 'imagens/do_acervo.png'), 'blue');

const RECUSADAS: [string, string, string][] = [
  ['env', 'imagem=.env', '.env'],
  ['url_arquivo', 'endereco file:', pathToFileURL(naRaiz('segredo.png')).href],
  ['raiz', 'imagem valida na raiz dos dados, fora de assets/', 'segredo.png'],
  ['ext_projeto', 'extensao errada no projeto', 'originais/nota.txt'],
  ['ext_assets', 'extensao errada em assets/', 'assets/nota.txt'],
];
// Estes o roteiro nem aceita: a validação já recusa o caminho antes de qualquer leitura.
const INSEGURAS: [string, string][] = [
  ['caminho com .. para fora', '../../../segredo.png'],
  ['.. a partir de assets/', 'assets/../segredo.png'],
  ['.. que volta para a foto do projeto', 'originais/../originais/imagens/foto.png'],
  ['caminho absoluto', barras(naRaiz('segredo.png'))],
];
const EXTENSOES = ['jpg', 'jpeg', 'webp', 'gif', 'svg', 'avif'];
const ACEITAS: [string, string, string][] = [
  ['no_projeto', 'foto em originais/', 'originais/imagens/foto.png'],
  ['no_acervo', 'foto em assets/', 'assets/imagens/do_acervo.png'],
  ['remota', 'endereco https://', 'https://fotos.teste/a.png'],
  ['embutida', 'data:image/', `data:image/png;base64,${PIXEL}`],
  ...EXTENSOES.map((e): [string, string, string] => [`tipo_${e}`, `extensao .${e}`, `originais/imagens/capa.${e}`]),
];

let m: ManifestoProjeto;
let avisos = '';

const arquivosDe = (pasta: string) =>
  (readdirSync(pasta, { recursive: true }) as string[]).map((n) => path.join(pasta, n)).filter((a) => statSync(a).isFile());

before(async () => {
  await ligarServidor();
  const cenas = [...RECUSADAS, ...ACEITAS].map(([id, , imagem]) => `== cena_${id} doc_foto_cheia | 1s | imagem="${imagem}"`);
  m = await criar('Arquivos citados', cenas);
  const imagens = path.join(pastaDe(m), 'originais/imagens');
  gravarFoto(path.join(imagens, 'foto.png'));
  for (const e of EXTENSOES) writeFileSync(path.join(imagens, `capa.${e}`), `capa ${e}`);
  writeFileSync(path.join(pastaDe(m), 'originais/nota.txt'), SEGREDO);
  await previa(m);
  avisos = avisosDe(m);
}, PRAZO);
after(desligarServidor);

const citada = (id: string) => new RegExp(`\\bcena_${id}\\b`).test(avisos);
const avisosDe = (projetoFeito: ManifestoProjeto) =>
  (ler(projetoFeito.id).qualidade?.itens ?? [])
    .filter((i) => i.codigo === 'midia_imagem_ausente')
    .map((i) => i.mensagem)
    .join(' ');

// Projeto próprio: o link não pode esconder o resultado dos outros casos.
test('comp. 17: link que sai do projeto conta como imagem inexistente', PRAZO, async (t) => {
  const comLink = await criar('Com link', ['== cena_atalho doc_foto_cheia | 1s | imagem="originais/imagens/atalho/segredo.png"']);
  const imagens = path.join(pastaDe(comLink), 'originais/imagens');
  mkdirSync(imagens, { recursive: true });
  try {
    symlinkSync(naRaiz('fora_do_projeto'), path.join(imagens, 'atalho'), 'junction');
  } catch {
    return t.skip('o sistema não permite criar link');
  }

  await previa(comLink);

  assert.match(avisosDe(comLink), /\bcena_atalho\b/);
  const copiados = arquivosDe(path.join(pastaDe(comLink), 'intermediarios'));
  assert.deepEqual(copiados.filter((a) => readFileSync(a).includes(SEGREDO)), []);
});

for (const [id, nome] of RECUSADAS) {
  test(`comp. 17: ${nome} conta como imagem inexistente`, () => {
    assert.equal(citada(id), true, avisos);
  });
}

for (const [nome, imagem] of INSEGURAS) {
  test(`comp. 17: roteiro com ${nome} e recusado`, async () => {
    const cena = `== a doc_foto_cheia | 1s | imagem="${imagem}"`;
    await assert.rejects(criar(`Insegura ${nome}`, [cena]), (e: Error) =>
      e.message.includes('caminho inseguro') && !e.message.includes(SEGREDO));
  });
}

for (const [id, nome] of ACEITAS) {
  test(`comp. 17: ${nome} continua valendo`, () => {
    assert.equal(citada(id), false, avisos);
  });
}

test('comp. 17: o segredo nao aparece em intermediarios/ nem pelo /f/', async () => {
  const arquivos = arquivosDe(path.join(pastaDe(m), 'intermediarios'));
  const comSegredo = arquivos.filter((a) => readFileSync(a).includes(SEGREDO));
  const respostas = [];
  for (const arquivo of arquivos) {
    const relativo = barras(path.relative(PASTA_DADOS_TESTE, arquivo));
    respostas.push(await pedir('GET', `/f/${relativo.split('/').map(encodeURIComponent).join('/')}`));
  }

  assert.ok(arquivos.length > 0);
  assert.deepEqual(comSegredo, []);
  assert.deepEqual(respostas.filter((r) => r.texto.includes(SEGREDO)), []);
});

// Áudio e música: o arquivo recusado tem de dar o mesmo resultado que um arquivo que não existe.
const CENA = '== a doc_citacao | 1s | texto="Frase"';
const tom = (arquivo: string) => ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '2', '-ac', '2', arquivo]);
tom(naRaiz('fora.wav'));
tom(path.join(DIR_ASSETS, 'musicas/trilha.wav'));

async function ouvir(titulo: string, cabecalho: string, citado: string, modo: 'sem_voz' | 'externo') {
  const roteiro = montarRoteiro(titulo, [CENA]).replace('fps: 12', `fps: 12\n${cabecalho}`);
  try {
    const criado = await orquestrador.criarProjeto({ roteiroTexto: roteiro, modoVoz: modo, autoAvancarPrevia: false });
    const depois = await previa(criado);
    const wav = path.join(pastaDe(depois), 'audio_final.wav');
    const audio = existsSync(wav) ? createHash('sha1').update(readFileSync(wav)).digest('hex') : null;
    return { status: depois.status, audio, erro: null };
  } catch (e) {
    const erro = (e as Error).message.split(citado).join('<citado>').replace(/\S*[\\/]projetos[\\/]\S*/g, '<pasta>');
    assert.ok(!erro.includes(SEGREDO), erro);
    return { status: null, audio: null, erro };
  }
}

const musica = (arquivo: string) => `musica: arquivo="${arquivo}" volume=0.8`;
const FORA: [string, string][] = [
  ['na raiz dos dados', 'fora.wav'],
  ['com ..', '../../../fora.wav'],
  ['absoluto', barras(naRaiz('fora.wav'))],
  ['com extensao errada', '.env'],
];

for (const [nome, arquivo] of FORA) {
  test(`comp. 17: musica ${nome} conta como inexistente`, PRAZO, async () => {
    const recusada = await ouvir(`Musica ${nome}`, musica(arquivo), arquivo, 'sem_voz');
    const ausente = await ouvir(`Sem musica ${nome}`, musica('nao_existe.wav'), 'nao_existe.wav', 'sem_voz');

    assert.deepEqual(recusada, ausente);
  });

  test(`comp. 17: audio externo ${nome} conta como inexistente`, PRAZO, async () => {
    const recusado = await ouvir(`Audio ${nome}`, `audio: ${arquivo}`, arquivo, 'externo');
    const ausente = await ouvir(`Sem audio ${nome}`, 'audio: nao_existe.wav', 'nao_existe.wav', 'externo');

    assert.deepEqual(recusado, ausente);
  });
}

test('comp. 17: musica de assets/ continua sendo mixada', PRAZO, async () => {
  const com = await ouvir('Musica boa', musica('assets/musicas/trilha.wav'), 'trilha', 'sem_voz');
  const sem = await ouvir('Musica nenhuma', musica('nao_existe.wav'), 'nao_existe.wav', 'sem_voz');

  assert.equal(com.erro, null);
  assert.notEqual(com.audio, sem.audio);
});
