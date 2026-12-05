// HTML do painel. Sem dependencias: string gerada a cada requisicao.
import {
  coletarAmostrasVoz,
  coletarEfeitosVoz,
  coletarElencos,
  coletarEstilos,
  coletarEpisodios,
  coletarPecas,
  coletarSons,
} from './dados.ts';

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const audio = (arq: string | null) => (arq ? `<audio controls preload="none" src="/f/${encodeURI(arq)}"></audio>` : '<span class="mudo">ainda nao gerado</span>');
const video = (arq: string | null, classe = '') =>
  arq ? `<video class="${classe}" controls preload="metadata" src="/f/${encodeURI(arq)}"></video>` : '<div class="sem-video">ainda nao renderizado</div>';
const arquivo = (p: string) => `<code class="arq" title="clique para copiar" data-copiar="${esc(p)}">${esc(p)}</code>`;
const cmd = (c: string) => `<code class="cmd" title="clique para copiar" data-copiar="${esc(c)}">$ ${esc(c)}</code>`;
const seg = (s: number | null) => (s == null ? '—' : `${s.toFixed(1)}s`);

export function pagina(portaStudio: number): string {
  const eps = coletarEpisodios();
  const elencos = coletarElencos(eps);
  const sons = coletarSons();
  const efeitos = coletarEfeitosVoz();
  const pecas = coletarPecas();
  const amostras = coletarAmostrasVoz();
  const estilos = coletarEstilos();
  const studio = (id: string) => `<a class="studio" target="_blank" href="http://localhost:${portaStudio}/${esc(id)}">abrir no Studio ↗</a>`;
  const cores: Record<string, string> = {};
  for (const e of elencos) for (const p of e.personagens) if (p.cor) cores[`${e.serie}:${p.nome}`] = p.cor;

  const secEpisodios = eps
    .map(
      (e) => `
    <article class="episodio" id="ep-${esc(e.serie)}-${esc(e.pasta)}">
      <header>
        <div>
          <div class="rotulo">${esc(e.serie)} · ${esc(e.pasta)}</div>
          <h3>${esc(e.titulo)}</h3>
          <div class="meta">${e.cenas.length} cenas · ${seg(e.segundos)} · trilha: ${esc(e.trilha?.som ?? '—')} · ${arquivo(e.arquivo)}</div>
          ${e.erro ? `<div class="erro">${esc(e.erro)}</div>` : ''}
          <div class="acoes">
            ${cmd(`npm run produzir -- ${e.dir}`)}
            ${cmd(`npm run produzir -- ${e.dir} --rascunho`)}
            ${e.studio ? studio(e.studio) : ''}
          </div>
        </div>
        <div class="final">${video(e.video ?? e.rascunho, 'vertical')}</div>
      </header>
      <ol class="cenas">
        ${e.cenas
          .map(
            (c) => `
        <li class="cena">
          <div class="cena-video">${video(c.clipe, 'vertical pequeno')}</div>
          <div class="cena-info">
            <div class="cena-topo">
              <span class="num">${String(c.ordem).padStart(2, '0')}</span>
              <strong>${esc(c.id)}</strong>
              <span class="tag">${esc(c.tipo)}</span>
              <span class="tag fraca">${esc(c.transicao)}</span>
              <span class="tag fraca">${seg(c.segundos)}</span>
            </div>
            <div>${arquivo(c.arquivo)} ${studio(c.studio)}</div>
            <div class="acoes">${cmd(`npm run produzir -- ${e.dir} --cena=${c.id}`)}</div>
            ${
              c.falas.length
                ? `<h5>Falas</h5><ul class="falas">${c.falas
                    .map(
                      (f) => `<li><span class="quem" style="--cor:${esc(cores[`${e.serie}:${f.quem}`] ?? '#d11a1a')}">${esc(f.quem)}</span>
                      <span class="texto">${esc(f.texto)}</span>${f.efeito ? `<span class="tag fraca">${esc(f.efeito)}</span>` : ''}${audio(f.audio)}</li>`,
                    )
                    .join('')}</ul>`
                : ''
            }
            ${
              c.sons.length
                ? `<h5>Sons</h5><ul class="sons">${c.sons
                    .map((s) => `<li><strong>${esc(s.som)}</strong> <span class="fraco">em ${s.em}s · vol ${s.volume}</span>${audio(s.audio)}</li>`)
                    .join('')}</ul>`
                : ''
            }
            <details><summary>params</summary><pre>${esc(JSON.stringify(c.params, null, 2))}</pre></details>
          </div>
        </li>`,
          )
          .join('')}
      </ol>
    </article>`,
    )
    .join('');

  const secElenco = elencos
    .map(
      (e) => `
    <h3>${esc(e.serie)} <span class="fraco">${arquivo(e.arquivo)}</span></h3>
    <table>
      <tr><th>personagem</th><th>motor</th><th>voz / descricao</th><th>efeito</th><th>cor</th><th>amostra</th></tr>
      ${e.personagens
        .map(
          (p) => `<tr>
        <td><strong>${esc(p.nome)}</strong></td>
        <td><span class="tag">${esc(p.motor ?? 'kokoro')}</span></td>
        <td class="pequeno">${esc(p.voz ?? p.descricao ?? p.referencia ?? '')}${p.velocidade ? ` · vel ${p.velocidade}` : ''}</td>
        <td>${esc(Array.isArray(p.efeito) ? p.efeito.join(' + ') : p.efeito ?? '—')}</td>
        <td>${p.cor ? `<span class="cor" style="background:${esc(p.cor)}"></span>${esc(p.cor)}` : '—'}</td>
        <td>${audio(p.amostra)}</td></tr>`,
        )
        .join('')}
    </table>`,
    )
    .join('');

  const secSons = `<div class="grade">${sons
    .map(
      (s) => `<div class="cartao"><strong>${esc(s.nome)}</strong>
        <span class="tag fraca">${s.sintetizado ? 'sintetizado' : 'arquivo'}</span>
        <p>${esc(s.descricao)}</p>${audio(s.audio)}</div>`,
    )
    .join('')}</div>
    <p class="fraco">Para trocar por um som real: salve <code>assets/sons/&lt;nome&gt;.wav</code> (tem prioridade). Para criar: funcao em ${arquivo('src/audio/sfx.py')}.</p>`;

  const secEfeitos = `<div class="grade">${efeitos
    .map(
      (f) => `<div class="cartao"><strong>${esc(f.nome)}</strong><p>${esc(f.descricao)}</p>
      ${f.amostras.map((a) => `<div class="pequeno fraco">${esc(a.split('/').pop())}</div>${audio(a)}`).join('') || '<span class="mudo">sem amostra</span>'}</div>`,
    )
    .join('')}</div>
    <p class="fraco">Definidos em ${arquivo('src/audio/efeitos_voz.py')}. Use <code>"efeito": "nome"</code> na voz ou na fala; combine com lista.</p>`;

  const secAmostras = amostras
    .filter((g) => g.arquivos.length)
    .map(
      (g) => `<h4>${esc(g.pasta)}</h4><div class="grade">${g.arquivos
        .map((a) => `<div class="cartao"><div class="pequeno">${esc(a.split('/').pop())}</div>${audio(a)}</div>`)
        .join('')}</div>`,
    )
    .join('');

  const secEstilos = `<div class="grade larga">${estilos
    .map(
      (e) => `<div class="cartao"><strong>${esc(e.nome)}</strong>
      <div><span class="tag">3D ${esc(e.modo3d)}</span> <span class="tag fraca">musica ${esc(e.musica)}</span> <span class="tag fraca">${esc(e.transicao)}</span></div>
      <p>${esc(e.descricao)}</p>${arquivo(e.arquivo)}</div>`,
    )
    .join('')}</div>
    <p class="fraco">No episodio: <code>"estilo": "nome"</code>. Qualquer campo do estilo pode ser sobrescrito no episodio.</p>`;

  const secPecas = `<div class="grade larga">${pecas
    .map(
      (p) => `<div class="cartao"><strong>${esc(p.tipo)}</strong> ${studio(p.studio)}
      <p>${esc(p.descricao)}</p>
      ${p.params.length ? `<pre class="pequeno">${esc(p.params.join('\n'))}</pre>` : ''}
      ${arquivo(p.arquivo)}</div>`,
    )
    .join('')}</div>`;

  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>estudio_historias · painel</title>
<style>
:root{--fundo:#0d0c0b;--painel:#171513;--borda:#2b2724;--texto:#e7e1d8;--fraco:#8f877c;--sangue:#c0161f;--brasa:#ff7a2a}
*{box-sizing:border-box}
body{margin:0;background:var(--fundo);color:var(--texto);font:15px/1.5 system-ui,sans-serif}
nav{position:sticky;top:0;z-index:2;display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:12px 24px;background:rgba(13,12,11,.93);backdrop-filter:blur(6px);border-bottom:1px solid var(--borda)}
nav b{font-family:Georgia,serif;letter-spacing:.15em;margin-right:16px;color:var(--sangue)}
nav a{color:var(--texto);text-decoration:none;padding:5px 12px;border-radius:999px;border:1px solid var(--borda)}
nav a:hover{border-color:var(--sangue)}
main{max-width:1200px;margin:0 auto;padding:12px 24px 80px}
section{margin-top:36px}
h2{font-family:Georgia,serif;font-weight:normal;letter-spacing:.08em;border-bottom:1px solid var(--borda);padding-bottom:8px}
h3{margin:0 0 4px}h5{margin:12px 0 4px;color:var(--fraco);text-transform:uppercase;font-size:11px;letter-spacing:.1em}
.rotulo{color:var(--fraco);font-size:12px;letter-spacing:.15em;text-transform:uppercase}
.meta,.fraco{color:var(--fraco)}
.pequeno{font-size:12px}
.episodio{background:var(--painel);border:1px solid var(--borda);border-radius:12px;padding:20px;margin-bottom:24px}
.episodio>header{display:flex;gap:24px;justify-content:space-between;flex-wrap:wrap}
.final video{width:220px}
video.vertical{aspect-ratio:9/16;background:#000;border-radius:8px;display:block}
video.pequeno{width:150px}
.sem-video{width:150px;aspect-ratio:9/16;border:1px dashed var(--borda);border-radius:8px;display:grid;place-items:center;color:var(--fraco);font-size:12px;text-align:center;padding:8px}
.final .sem-video{width:220px}
.cenas{list-style:none;padding:0;margin:20px 0 0;display:flex;flex-direction:column;gap:14px}
.cena{display:flex;gap:18px;padding:14px;border:1px solid var(--borda);border-radius:10px;background:#12100f}
.cena-info{flex:1;min-width:0}
.cena-topo{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px}
.num{font-family:Georgia,serif;color:var(--sangue);font-size:22px}
.tag{font-size:12px;padding:1px 8px;border-radius:999px;background:#2a1414;color:#f1b8b8;border:1px solid #4a1d1d}
.tag.fraca{background:transparent;color:var(--fraco);border-color:var(--borda)}
.falas,.sons{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:6px}
.falas li,.sons li{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.quem{font-weight:bold;color:var(--cor);min-width:120px}
.texto{flex:1;min-width:200px}
audio{height:32px;max-width:260px}
.acoes{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}
code{font-size:12px;background:#1f1c19;border:1px solid var(--borda);padding:2px 6px;border-radius:5px;cursor:copy}
code.cmd{color:#9fd39f}
.studio{color:var(--brasa);font-size:13px;margin-left:6px}
details summary{cursor:pointer;color:var(--fraco);font-size:12px;margin-top:8px}
pre{background:#0a0909;border:1px solid var(--borda);padding:10px;border-radius:6px;overflow:auto;font-size:12px}
table{width:100%;border-collapse:collapse;margin:8px 0 24px}
th,td{text-align:left;padding:8px;border-bottom:1px solid var(--borda);vertical-align:middle}
th{color:var(--fraco);font-weight:normal;font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.cor{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:middle}
.grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.grade.larga{grid-template-columns:repeat(auto-fill,minmax(360px,1fr))}
.cartao{background:var(--painel);border:1px solid var(--borda);border-radius:10px;padding:14px;display:flex;flex-direction:column;gap:6px}
.cartao p{margin:0;color:var(--fraco);font-size:13px}
.mudo{color:var(--fraco);font-size:12px;font-style:italic}
.erro{color:#ff8080}
.toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:var(--sangue);padding:8px 16px;border-radius:8px;opacity:0;transition:opacity .2s}
.toast.on{opacity:1}
@media (max-width:700px){.cena{flex-direction:column}.episodio>header{flex-direction:column}}
</style></head>
<body>
<nav><b>ESTUDIO</b>
<a href="#episodios">Episodios</a><a href="#estilos">Estilos</a><a href="#elenco">Elenco</a><a href="#pecas">Cenas (pecas)</a>
<a href="#sons">Sons</a><a href="#efeitos">Efeitos de voz</a><a href="#amostras">Amostras de voz</a>
<a href="http://localhost:${portaStudio}" target="_blank">Studio ↗</a></nav>
<main>
<section id="episodios"><h2>Episodios</h2>
<p class="fraco">Cada cena e um arquivo. Edite o arquivo da cena e rode o comando dela: so aquela cena e refeita. Voz ou som mudou? So o audio e refeito.</p>
${secEpisodios || '<p class="fraco">Nenhum episodio.</p>'}</section>
<section id="estilos"><h2>Estilos</h2>${secEstilos}</section>
<section id="elenco"><h2>Elenco</h2>${secElenco || '<p class="fraco">Sem elenco.</p>'}</section>
<section id="pecas"><h2>Cenas (pecas)</h2><p class="fraco">Cada tipo de cena pode ser visto sozinho no Studio, na pasta "pecas".</p>${secPecas}</section>
<section id="sons"><h2>Sons</h2>${secSons}</section>
<section id="efeitos"><h2>Efeitos de voz</h2>${secEfeitos}</section>
<section id="amostras"><h2>Amostras de voz</h2>${secAmostras || '<p class="fraco">Nenhuma.</p>'}</section>
</main>
<div class="toast" id="toast">copiado</div>
<script>
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-copiar]');
  if (!el) return;
  navigator.clipboard?.writeText(el.dataset.copiar);
  const t = document.getElementById('toast'); t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 900);
});
</script>
</body></html>`;
}
