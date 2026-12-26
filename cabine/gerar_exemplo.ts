import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { executarProcesso, type ResultadoProcesso } from '../engine/ambiente/processos.ts';
import { DIR_CABINE, DIR_PERFIS, RAIZ } from '../engine/caminhos.ts';
import type { PerfilVideo } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { medirVideoFfprobe } from '../engine/render/medicoes_de_midia.ts';
import { apagarSeLivre, apagarSobrasDoVideo, nomearTemporario, trocarVideoAnterior } from '../engine/render/troca_do_video.ts';

const DURACAO_DO_EXEMPLO_S = '10.0';
const DURACAO_ACEITA_S = { minima: 9.5, maxima: 10.5 };
const LADO_MENOR_DO_EXEMPLO = 540;
const ARQUIVO_DE_MIDIA = /\.(jpe?g|png|webp)$/i;

// O começo do vídeo ainda está entrando em cena: cada perfil diz quanto cortar.
function lerCorteInicial(pastaPerfil: string): number {
  const arquivo = path.join(pastaPerfil, 'corte_do_exemplo.json');
  if (!existsSync(arquivo)) return 0;
  let corte: unknown;
  try {
    corte = (JSON.parse(readFileSync(arquivo, 'utf-8')) as { corte_inicial_s?: unknown } | null)?.corte_inicial_s;
  } catch {
    // JSON ilegível cai na mesma mensagem.
  }
  if (typeof corte !== 'number' || !Number.isFinite(corte) || corte < 0) {
    throw new Error(`corte_do_exemplo.json inválido: "corte_inicial_s" precisa ser um número de 0 para cima (${arquivo}).`);
  }
  return corte;
}

function copiarParaInput(pastaMidia: string, pastaInput: string): void {
  mkdirSync(pastaInput, { recursive: true });
  if (!existsSync(pastaMidia)) return;
  for (const nome of readdirSync(pastaMidia).filter((n) => ARQUIVO_DE_MIDIA.test(n))) {
    copyFileSync(path.join(pastaMidia, nome), path.join(pastaInput, nome));
  }
}

// Um processo pode morrer sem escrever nada: o código de saída é o que sobra para dizer.
function explicarFalha({ erro, saida, codigo }: ResultadoProcesso): string {
  return erro.trim() || saida.trim() || `o processo encerrou sem mensagem (código ${codigo ?? 'nenhum, foi interrompido'}).`;
}

function mostrarAvisos(saida: string, erro: string): void {
  const avisos = saida.split(/\r?\n/).filter((linha) => /\[(AVISO|FALHA)\]/.test(linha));
  console.warn(`A qualidade do exemplo foi reprovada:\n${avisos.join('\n') || erro || saida}`);
}

// Processo à parte: a engine fixa a pasta de dados quando é carregada.
async function renderizarNaPasta(perfil: PerfilVideo, roteiro: string, dados: string): Promise<string> {
  const rodar = (...args: string[]) =>
    executarProcesso(process.execPath, [path.join(DIR_CABINE, 'cli.ts'), ...args], {
      cwd: RAIZ,
      env: { ...process.env, HS_RAIZ_DADOS: dados },
    });
  const criacao = await rodar('criar', `--perfil=${perfil.id}`, '--sem-voz', `--roteiro=${roteiro}`);
  if (criacao.codigo !== 0) throw new Error(`Não foi possível criar o exemplo: ${explicarFalha(criacao)}`);

  const [id] = readdirSync(path.join(dados, 'projetos', perfil.id));
  // Sai com código 1 quando a qualidade não é aprovável, mesmo com o vídeo pronto: vale o arquivo.
  const producao = await rodar('produzir', id);
  const video = path.join(dados, 'output', perfil.id, `${id}.mp4`);
  if (!existsSync(video)) throw new Error(`Não foi possível gerar o exemplo: ${explicarFalha(producao)}`);
  if (producao.codigo !== 0) mostrarAvisos(producao.saida, producao.erro);
  return video;
}

async function reduzirVideo(origem: string, destino: string, perfil: PerfilVideo, corte: number): Promise<void> {
  const lado = LADO_MENOR_DO_EXEMPLO;
  const escala = perfil.proporcao_padrao === '16:9' ? `scale=-2:${lado}` : `scale=${lado}:-2`;
  const r = await executarProcesso('ffmpeg', [
    '-v', 'error', '-y', '-ss', String(corte), '-i', origem,
    '-vf', `${escala}:flags=lanczos,format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-maxrate', '1000k', '-bufsize', '2000k', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:a', 'aac', '-b:a', '96k', '-ar', '48000',
    '-t', DURACAO_DO_EXEMPLO_S, '-movflags', '+faststart', '-f', 'mp4', destino,
  ]);
  if (r.codigo !== 0) throw new Error(`O FFmpeg não reduziu o exemplo: ${explicarFalha(r)}`);
}

// O FFmpeg sai com código 0 mesmo sem gravar imagem nenhuma, por exemplo com o corte além do fim.
async function conferirExemplo(arquivo: string): Promise<void> {
  const { largura, duracao_s } = await medirVideoFfprobe(arquivo);
  if (largura > 0 && duracao_s >= DURACAO_ACEITA_S.minima && duracao_s <= DURACAO_ACEITA_S.maxima) return;
  throw new Error(
    `O vídeo gerado não serve de exemplo (imagem: ${largura > 0 ? 'sim' : 'não'}, duração: ${duracao_s} s). ` +
      'Ele precisa ter imagem e de 9,5 a 10,5 s. O vídeo anterior foi mantido.',
  );
}

export async function gerarExemploDoPerfil(idPerfil: string): Promise<string> {
  const perfil = carregarPerfil(idPerfil);
  const pastaPerfil = path.join(DIR_PERFIS, perfil.id);
  const roteiro = path.join(pastaPerfil, 'exemplo.txt');
  if (!existsSync(roteiro)) throw new Error(`O perfil "${perfil.id}" não tem exemplo.txt.`);

  const corte = lerCorteInicial(pastaPerfil);
  const destino = path.join(pastaPerfil, 'exemplo.mp4');
  const temporario = nomearTemporario(destino);
  const dados = mkdtempSync(path.join(tmpdir(), 'exemplo_'));
  try {
    copiarParaInput(path.join(pastaPerfil, 'exemplo_midia'), path.join(dados, 'input'));
    const video = await renderizarNaPasta(perfil, roteiro, dados);
    apagarSobrasDoVideo(destino);
    await reduzirVideo(video, temporario, perfil, corte);
    await conferirExemplo(temporario);
    await trocarVideoAnterior(temporario, destino);
    return destino;
  } finally {
    apagarSeLivre(temporario);
    rmSync(dados, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
