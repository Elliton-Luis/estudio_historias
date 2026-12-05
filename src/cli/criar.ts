import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { emitKeypressEvents, type Key } from 'node:readline';
import { createInterface } from 'node:readline/promises';
import { stripVTControlCharacters } from 'node:util';
import { RAIZ } from '../painel/dados.ts';
import { carregarEstilo, listarEstilos } from '../roteiro/carregar.ts';
import { gerarRoteiro, salvarRoteiro } from '../roteiro/gerar.ts';
import { listarModelos, provedores, type Provedor } from '../roteiro/provedores.ts';

const { stdin, stdout } = process;
const limpar = (s: string) => stripVTControlCharacters(s).replace(/[\p{Cc}\p{Cf}]/gu, '');
const cor = (codigo: number, s: string) => process.env.NO_COLOR === undefined ? `\x1b[${codigo}m${s}\x1b[0m` : s;
const cancelar = Symbol('cancelar');
type Opcao<T> = { valor: T; rotulo: string; detalhe?: string };

function menu<T>(titulo: string, opcoes: Opcao<T>[], contexto = ''): Promise<T> {
  if (!opcoes.length) throw new Error('Nenhuma opção disponível.');
  return new Promise((resolve, reject) => {
    let atual = 0;
    let inicio = 0;
    const raw = stdin.isRaw;
    const desenhar = () => {
      const visiveis = Math.max(1, Math.min(12, (stdout.rows || 24) - 9));
      inicio = Math.max(0, Math.min(atual, inicio, Math.max(0, opcoes.length - visiveis)));
      if (atual >= inicio + visiveis) inicio = atual - visiveis + 1;
      const largura = Math.max(1, (stdout.columns || 80) - 4);
      const cortar = (s: string) => {
        const chars = Array.from(limpar(s));
        return chars.length > largura ? chars.slice(0, largura - 1).join('') + '…' : chars.join('');
      };
      const linhas = opcoes.slice(inicio, inicio + visiveis).map((o, i) => {
        const foco = i + inicio === atual;
        return foco ? cor(36, '  › ' + cortar(o.rotulo)) : '    ' + cortar(o.rotulo);
      });
      const detalhe = opcoes[atual].detalhe;
      stdout.write(['\x1b[H\x1b[2J' + cor(36, '  ESTÚDIO HISTÓRIAS'), contexto ? `  ${cortar(contexto)}` : '', `  ${cortar(titulo)}`, '', ...linhas,
        '', detalhe ? '  ' + cortar(detalhe) : '', `  ${atual + 1}/${opcoes.length}  ↑↓ mover · Enter escolher · Esc sair`].join('\n'));
    };
    const sair = () => {
      stdin.off('keypress', tecla);
      stdout.off('resize', desenhar);
      stdin.setRawMode(raw);
      stdin.pause();
      stdout.write('\x1b[?25h\x1b[?1049l');
    };
    const tecla = (_: string, key: Key) => {
      if (key.name === 'escape' || (key.ctrl && (key.name === 'c' || key.name === 'd'))) { sair(); reject(cancelar); return; }
      if (key.name === 'return' || key.name === 'enter') { sair(); resolve(opcoes[atual].valor); return; }
      if (key.name === 'up') atual = (atual + opcoes.length - 1) % opcoes.length;
      else if (key.name === 'down') atual = (atual + 1) % opcoes.length;
      else if (key.name === 'home') atual = 0;
      else if (key.name === 'end') atual = opcoes.length - 1;
      else return;
      desenhar();
    };
    emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdin.on('keypress', tecla);
    stdout.on('resize', desenhar);
    stdout.write('\x1b[?1049h\x1b[?25l');
    desenhar();
    stdin.resume();
  });
}

async function lerEntradas<T>(ler: (pergunta: (texto: string) => Promise<string>) => Promise<T>): Promise<T> {
  const rl = createInterface({ input: stdin, output: stdout });
  const abortar = new AbortController();
  rl.on('SIGINT', () => abortar.abort());
  rl.on('close', () => abortar.abort());
  try {
    return await ler(async (texto) => (await rl.question(texto, { signal: abortar.signal })).trim());
  } catch (erro) {
    if (abortar.signal.aborted) throw cancelar;
    throw erro;
  } finally {
    rl.close();
  }
}

async function escolherModelo(estilo: string): Promise<{ provedor: Provedor; modelo: string }> {
  const opcoes = (Object.keys(provedores) as Provedor[]).map((valor) => ({ valor, rotulo: provedores[valor] }));
  let status = `Tema: ${estilo}`;
  for (;;) {
    const provedor = await menu('2 · Escolha o provedor de IA', opcoes, status);
    const idManual = provedor === 'nvidia' || provedor === 'api';
    status = `Tema: ${estilo}`;
    console.log(`Consultando modelos: ${provedores[provedor]}…`);
    let modelos: string[];
    try {
      modelos = await listarModelos(provedor);
    } catch (erro) {
      status = (erro as Error).message;
      // O ID do modelo na aba API também funciona quando a listagem remota está indisponível.
      if (!idManual || (provedor === 'nvidia' && !process.env.NVIDIA_API_KEY?.trim()) || (provedor === 'api' && !process.env.HS_IA_URL?.trim())) continue;
      modelos = [];
    }
    if (!modelos.length && !idManual) {
      status = `${provedores[provedor]}: nenhum modelo encontrado. Confira o login.`;
      continue;
    }
    const modelo = await menu('3 · Escolha um modelo de chat', [
      ...(idManual ? [{ valor: '', rotulo: 'Digitar ID de um modelo' }] : []),
      ...modelos.map((valor) => ({ valor, rotulo: valor })),
      { valor: null, rotulo: 'Voltar aos provedores' },
    ], modelos.length ? provedores[provedor] : status);
    if (modelo === null) continue;
    if (modelo) return { provedor, modelo };
    const id = await lerEntradas((perguntar) => perguntar('ID do modelo: '));
    if (id) return { provedor, modelo: id };
  }
}

async function criar() {
  if (!stdin.isTTY || !stdout.isTTY) throw new Error('Abra um terminal interativo e execute npm run criar.');
  const estilo = await menu('1 · Escolha o tema do vídeo', listarEstilos().map((valor) => ({
    valor, rotulo: valor.replace(/_/g, ' '), detalhe: carregarEstilo(valor).descricao,
  })));
  console.log(`Tema: ${estilo}`);
  const { provedor, modelo } = await escolherModelo(estilo);
  console.log(`IA: ${provedores[provedor]} · ${limpar(modelo)}`);
  const { ideia, segundos } = await lerEntradas(async (perguntar) => {
    let ideia = '';
    while (!ideia) ideia = await perguntar('4 · Ideia do vídeo: ');
    for (;;) {
      const duracao = await perguntar('    Duração aproximada, em segundos [60]: ');
      if (!duracao) return { ideia, segundos: 60 };
      if (/^\d+$/.test(duracao) && Number(duracao) >= 10 && Number(duracao) <= 180) return { ideia, segundos: Number(duracao) };
      console.log('    Escolha entre 10 e 180 segundos.');
    }
  });

  console.log('\nEscrevendo o roteiro…');
  const roteiro = await gerarRoteiro(provedor, modelo, estilo, ideia, segundos, () => console.log('Corrigindo o formato do roteiro…'));
  const acao = await menu('5 · O que fazer com este roteiro?', [
    { valor: 'video', rotulo: 'Salvar e renderizar MP4' },
    { valor: 'roteiro', rotulo: 'Salvar só o roteiro' },
    { valor: 'cancelar', rotulo: 'Sair sem salvar' },
  ], `${roteiro.ep.titulo} · ${roteiro.ep.cenas.length} cenas · ${estilo}`);
  if (acao === 'cancelar') throw cancelar;
  const dir = salvarRoteiro(roteiro);
  const relativo = path.relative(RAIZ, dir);
  console.log(`\nRoteiro: ${relativo}/roteiro.txt`);
  if (acao === 'video') {
    const executar = (script: string) => spawnSync(process.execPath, [`src/cli/${script}.ts`, relativo], { cwd: RAIZ, stdio: 'inherit' });
    const render = executar('produzir');
    if (render.error || render.status !== 0) throw new Error(`Render não concluído. Tente novamente com: npm run produzir -- ${relativo}`);
    const volume = executar('volume');
    if (volume.error || volume.status !== 0) console.error(`Confira o áudio com: npm run volume -- ${relativo}`);
  }
}

try {
  await criar();
} catch (erro) {
  if (erro === cancelar) console.log('\nCriação cancelada.');
  else {
    console.error(String(erro instanceof Error ? erro.message : erro).split('\n').map(limpar).join('\n'));
    process.exitCode = 1;
  }
}
