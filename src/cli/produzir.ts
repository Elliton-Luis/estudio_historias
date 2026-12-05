// Uso: npm run produzir -- series/<serie>/<ep> [opcoes]
//   --ate=audio|timeline|video   para depois desta etapa
//   --cena=<id>                  renderiza so esta cena
//   --conferir                   gera build/conferir.jpg (folha de contato) em vez do video
//   --gl=angle|swangle           renderizador WebGL
// Se existir roteiro.txt, ele e compilado para episodio.json + cenas/ antes.
// Cada etapa so refaz o que mudou (falas, musica, cenas). Os tempos de cada etapa saem no fim.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { carregarEpisodio } from '../roteiro/carregar.ts';
import { compilarRoteiro } from '../roteiro/compacto.ts';
import { validarEpisodio } from '../roteiro/validar.ts';
import { alinharEmParalelo, gerarAudio } from '../pipeline/audio.ts';
import { atualizarCatalogo } from '../pipeline/catalogo.ts';
import { gerarLegendasAss } from '../pipeline/legendas_ass.ts';
import { mixarAudio } from '../pipeline/mixagem.ts';
import { gerarMusica } from '../pipeline/musica.ts';
import { montarTimeline } from '../pipeline/timeline.ts';

const RAIZ = path.resolve(import.meta.dirname, '../..');
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    ate: { type: 'string', default: 'tudo' },
    cena: { type: 'string' },
    conferir: { type: 'boolean', default: false },
    gl: { type: 'string', default: process.env.HS_GL ?? 'angle' },
  },
});
const pasta = positionals[0];
if (!pasta) {
  console.error('uso: npm run produzir -- series/<serie>/<ep> [--ate=audio|timeline|video] [--cena=<id>] [--conferir]');
  process.exit(1);
}

const tempos: [string, number][] = [];
let t0 = Date.now();
const marcar = (etapa: string) => {
  tempos.push([etapa, (Date.now() - t0) / 1000]);
  t0 = Date.now();
};
const resumo = () => console.log('> tempos: ' + tempos.map(([e, s]) => `${e} ${s.toFixed(1)}s`).join(' | '));

const dir = path.resolve(pasta);
const build = path.join(dir, 'build');
mkdirSync(build, { recursive: true });

// 1. Roteiro
if (compilarRoteiro(dir)) console.log('> roteiro.txt compilado');
const { ep } = carregarEpisodio(dir);
const tipos = readdirSync(path.join(RAIZ, 'src/video/cenas')).filter((a) => a.endsWith('.tsx')).map((a) => a.replace('.tsx', ''));
const erros = validarEpisodio(ep, tipos);
if (values.cena && !ep.cenas?.some((c) => c.id === values.cena)) erros.push(`cena não encontrada: ${values.cena}`);
if (erros.length) {
  console.error('roteiro invalido:\n- ' + erros.join('\n- '));
  process.exit(1);
}
console.log(`> ${ep.serie} ep${ep.episodio}: ${ep.titulo} (${ep.cenas.length} cenas, estilo ${ep.estilo ?? '-'})`);
marcar('roteiro');

// 2. Falas e sons
const resolvido = path.join(build, 'episodio_resolvido.json');
writeFileSync(resolvido, JSON.stringify(ep, null, 2));
const falas = gerarAudio(ep, resolvido, build);
// conferir usa legenda estimada; o produzir alinha as palavras em paralelo ao audio/video
const alinhamento = values.conferir || values.ate !== 'tudo' || values.cena ? null : alinharEmParalelo(resolvido, build);
marcar('falas');
if (values.ate === 'audio') (resumo(), process.exit(0));

// 3. Timeline
const tl = montarTimeline(ep, falas);
writeFileSync(path.join(build, 'timeline.json'), JSON.stringify(tl, null, 2));
atualizarCatalogo();
console.log(`> timeline: ${(tl.duracao / tl.formato.fps).toFixed(1)}s`);
marcar('timeline');
if (values.ate === 'timeline') (resumo(), process.exit(0));

const render = await import('../pipeline/render.ts');
if (values.conferir) {
  const saida = path.join(build, 'conferir.jpg');
  await render.folhaContato(tl, build, saida, 2, values.gl as 'angle');
  marcar('conferir');
  console.log(`> folha de contato: ${saida}`);
  resumo();
  process.exit(0);
}

// 4. Video por cena (cache) em 1/pixel da resolucao
const pixel = Math.max(1, tl.pixel ?? 1);
const clipes = await render.renderizarCenas({ timeline: tl, build, escala: 1 / pixel, gl: values.gl as 'angle', somente: values.cena });
marcar('video');
if (values.ate === 'video' || values.cena) (resumo(), process.exit(0));

// 5. Musica e mixagem: só a exportação completa precisa delas.
const musica = gerarMusica(tl, build);
const audio = path.join(build, 'audio.wav');
mixarAudio(tl, build, audio, musica);
const W = tl.formato.largura;
const H = tl.formato.altura;
const legendas = tl.legendas ? path.join(build, 'legendas.ass') : null;
marcar('audio');

// 6. Legendas com o tempo real de cada palavra (o alinhamento rodou em paralelo)
if (alinhamento) {
  const tlFinal = montarTimeline(ep, await alinhamento);
  writeFileSync(path.join(build, 'timeline.json'), JSON.stringify(tlFinal, null, 2));
  if (legendas) gerarLegendasAss(tlFinal, legendas, W, H);
} else if (legendas) gerarLegendasAss(tl, legendas, W, H);
marcar('legendas');

// 7. Final: junta, amplia sem suavizar, desenha legendas nitidas
const saida = path.join(dir, `${ep.serie}_ep${String(ep.episodio).padStart(2, '0')}.mp4`);
render.juntar(clipes, audio, legendas, saida, build, W, H);
marcar('final');
console.log(`> pronto: ${saida}`);
resumo();
