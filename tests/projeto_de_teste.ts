// Apoio dos testes do ciclo: projetos minúsculos (12 fps, sem voz) com o Remotion trocado por dublê.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import { rendersPedidos } from './remotion_duble.ts';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DIR_ASSETS, DIR_INPUT } from '../engine/caminhos.ts';
import type { ManifestoProjeto } from '../engine/contratos.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

process.env.HS_CODIFICADOR = 'cpu';
delete process.env.PEXELS_API_KEY;

export const orquestrador = await import('../engine/ciclo/orquestrador.ts');
export { ffmpeg, PASTA_DADOS_TESTE, rendersPedidos };

export function gravarFoto(arquivo: string, cor = 'red'): void {
  mkdirSync(path.dirname(arquivo), { recursive: true });
  ffmpeg(['-f', 'lavfi', '-i', `color=${cor}:s=64x48`, '-frames:v', '1', arquivo]);
}

export function gravarApito(): void {
  const arquivo = path.join(DIR_ASSETS, 'sons', 'apito.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=880:sample_rate=48000', '-t', '2', '-ac', '2', arquivo]);
}

export function montarRoteiro(titulo: string, cenas: string[]): string {
  return [`titulo: ${titulo}`, 'perfil: documentario_escuro', 'formato: 16:9', 'fps: 12', ...cenas, ''].join('\n');
}

export async function criar(titulo: string, cenas: string[], fotos: string[] = []): Promise<ManifestoProjeto> {
  for (const foto of fotos) gravarFoto(path.join(DIR_INPUT, foto));
  return orquestrador.criarProjeto({
    roteiroTexto: montarRoteiro(titulo, cenas),
    modoVoz: 'sem_voz',
    consumirInput: true,
    autoAvancarPrevia: false,
  });
}

export const pastaDe = (m: ManifestoProjeto): string => path.join(PASTA_DADOS_TESTE, m.caminhos.pasta_projeto);
export const ler = (id: string): ManifestoProjeto => orquestrador.carregarManifestoPorId(id);
export const textoDoManifesto = (m: ManifestoProjeto): string => readFileSync(path.join(pastaDe(m), 'manifesto.json'), 'utf-8');
export const textoDoRoteiro = (m: ManifestoProjeto): string => readFileSync(path.join(pastaDe(m), 'roteiro.txt'), 'utf-8');

export function gravarRoteiro(m: ManifestoProjeto, cenas: string[]): void {
  writeFileSync(path.join(pastaDe(m), 'roteiro.txt'), montarRoteiro(m.titulo, cenas), 'utf-8');
}

export function mudarManifesto(m: ManifestoProjeto, mudar: (atual: ManifestoProjeto) => void): void {
  const atual = ler(m.id);
  mudar(atual);
  writeFileSync(path.join(pastaDe(m), 'manifesto.json'), JSON.stringify(atual, null, 2), 'utf-8');
}

export const previa = (m: ManifestoProjeto) => orquestrador.avancarOuRetomarProjeto(m.id, { ateEtapa: 'previa' });
export const final = (m: ManifestoProjeto) => orquestrador.avancarOuRetomarProjeto(m.id, { ateEtapa: 'final' });

/** Força um render novo e devolve a imagem que cada cena entregou ao renderizador. */
export async function imagensRenderizadas(m: ManifestoProjeto): Promise<Record<string, unknown>> {
  rmSync(path.join(pastaDe(m), 'intermediarios', 'cenas'), { recursive: true, force: true });
  rendersPedidos.length = 0;
  await previa(m);
  const cenas = rendersPedidos[0].timeline.cenas;
  return Object.fromEntries(cenas.map((c) => [c.id, c.params.imagem]));
}

export function avisosSemImagem(m: ManifestoProjeto) {
  return (ler(m.id).qualidade?.itens ?? [])
    .filter((i) => i.codigo === 'midia_imagem_ausente')
    .map(({ categoria, status, mensagem }) => ({ categoria, status, mensagem }));
}
