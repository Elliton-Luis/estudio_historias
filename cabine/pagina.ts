// Interface Web Local Moderna da Cabine (zero dependencias externas, 100% offline no localhost).
// 4 telas enxutas: Criar Video | Processo & Cenas (%) | Video Final & Qualidade | Acervo & Limpeza de Fabrica.

export function renderizarHtmlCabine(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Cabine 2D — Estúdio de Histórias</title>
  <style>
    @font-face {
      font-family: 'ArchivoUI';
      src: url('/f/assets/fontes/Archivo-Variable.ttf') format('truetype');
      font-weight: 100 900;
    }
    @font-face {
      font-family: 'PlexMonoUI';
      src: url('/f/assets/fontes/IBMPlexMono-Bold.ttf') format('truetype');
      font-weight: 700;
    }
    :root {
      --bg: #0b0e13;
      --bg-elev: #121720;
      --bg-card: #161d28;
      --bg-hover: #1d2635;
      --border: rgba(148, 163, 184, 0.16);
      --border-strong: rgba(232, 185, 73, 0.45);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #e8b949;
      --accent-ink: #15120a;
      --ok: #34d399;
      --warn: #fbbf24;
      --err: #f87171;
      --info: #38bdf8;
      --radius: 12px;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: radial-gradient(circle at 15% 0%, #151c28 0%, var(--bg) 55%);
      color: var(--text);
      font-family: 'ArchivoUI', system-ui, -apple-system, sans-serif;
      min-height: 100vh;
      display: grid;
      grid-template-columns: 290px 1fr;
    }
    aside {
      background: rgba(14, 18, 25, 0.92);
      border-right: 1px solid var(--border);
      padding: 20px 16px;
      display: flex;
      flex-direction: column;
      gap: 18px;
      height: 100vh;
      position: sticky;
      top: 0;
      overflow-y: auto;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 4px 8px;
    }
    .brand-dot {
      width: 12px;
      height: 12px;
      border-radius: 3px;
      background: var(--accent);
      box-shadow: 0 0 16px rgba(232, 185, 73, 0.55);
    }
    .brand h1 {
      font-size: 16px;
      margin: 0;
      letter-spacing: 0.03em;
      font-weight: 800;
    }
    .brand span {
      display: block;
      font-size: 11px;
      color: var(--muted);
      font-weight: 500;
    }
    .nav-tabs {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .tab-btn {
      width: 100%;
      text-align: left;
      background: transparent;
      border: 1px solid transparent;
      color: var(--muted);
      padding: 10px 12px;
      border-radius: 9px;
      font-family: inherit;
      font-size: 13.5px;
      font-weight: 650;
      cursor: pointer;
      display: flex;
      justify-content: space-between;
      align-items: center;
      transition: all 0.14s ease;
    }
    .tab-btn:hover { background: var(--bg-hover); color: var(--text); }
    .tab-btn.active {
      background: rgba(232, 185, 73, 0.12);
      border-color: var(--border-strong);
      color: var(--accent);
    }
    .sec-title {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: var(--muted);
      margin: 6px 8px 2px;
      font-weight: 750;
    }
    .proj-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
      overflow-y: auto;
    }
    .proj-item {
      padding: 10px 11px;
      border-radius: 9px;
      background: var(--bg-elev);
      border: 1px solid var(--border);
      cursor: pointer;
      transition: all 0.14s ease;
    }
    .proj-item:hover { border-color: rgba(255,255,255,0.28); }
    .proj-item.selected {
      border-color: var(--accent);
      background: rgba(232, 185, 73, 0.08);
    }
    .proj-item-title {
      font-size: 13px;
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .proj-item-meta {
      margin-top: 5px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: var(--muted);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 7px;
      border-radius: 99px;
      font-size: 10.5px;
      font-weight: 750;
      letter-spacing: 0.03em;
      text-transform: uppercase;
    }
    .b-aprovado { background: rgba(52, 211, 153, 0.16); color: var(--ok); }
    .b-em_revisao { background: rgba(56, 189, 248, 0.16); color: var(--info); }
    .b-aguardando_audio, .b-aguardando_roteiro { background: rgba(251, 191, 36, 0.18); color: var(--warn); }
    .b-em_producao { background: rgba(232, 185, 73, 0.18); color: var(--accent); }
    .b-erro { background: rgba(248, 113, 113, 0.18); color: var(--err); }

    main {
      padding: 28px 34px 60px;
      max-width: 1340px;
      width: 100%;
    }
    .topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 22px;
      gap: 16px;
    }
    .topbar h2 { margin: 0; font-size: 23px; font-weight: 800; }
    .topbar p { margin: 4px 0 0; color: var(--muted); font-size: 13.5px; }
    .card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 20px 22px;
      margin-bottom: 18px;
    }
    .card h3 {
      margin: 0 0 12px;
      font-size: 15.5px;
      font-weight: 750;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; }
    .perfil-card {
      background: var(--bg-elev);
      border: 1.5px solid var(--border);
      border-radius: 10px;
      padding: 14px;
      cursor: pointer;
      transition: all 0.14s ease;
    }
    .perfil-card:hover { border-color: rgba(255,255,255,0.3); }
    .perfil-card.active {
      border-color: var(--accent);
      box-shadow: 0 0 0 1px rgba(232,185,73,0.35);
    }
    .swatches { display: flex; gap: 5px; margin-bottom: 9px; }
    .swatch { width: 18px; height: 18px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.2); }
    label { display: block; font-size: 12px; font-weight: 700; color: var(--muted); margin-bottom: 6px; }
    input[type="text"], input[type="number"], select, textarea {
      width: 100%;
      background: var(--bg-elev);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text);
      padding: 10px 12px;
      font-family: inherit;
      font-size: 13.5px;
    }
    textarea {
      font-family: 'PlexMonoUI', monospace;
      font-weight: 400;
      font-size: 12.5px;
      line-height: 1.5;
      resize: vertical;
    }
    input:focus, select:focus, textarea:focus {
      outline: none;
      border-color: var(--accent);
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      padding: 10px 16px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg-hover);
      color: var(--text);
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.14s ease;
    }
    .btn:hover:not(:disabled) { border-color: rgba(255,255,255,0.35); }
    .btn:disabled { opacity: 0.48; cursor: not-allowed; }
    .btn-primary {
      background: var(--accent);
      color: var(--accent-ink);
      border-color: var(--accent);
    }
    .btn-primary:hover:not(:disabled) { filter: brightness(1.07); }
    .btn-ok {
      background: #10b981;
      color: #041f17;
      border-color: #10b981;
    }
    .btn-danger {
      background: rgba(248, 113, 113, 0.14);
      color: var(--err);
      border-color: rgba(248, 113, 113, 0.4);
    }
    .row-actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .dropzone {
      border: 1.5px dashed rgba(232, 185, 73, 0.42);
      background: rgba(232, 185, 73, 0.04);
      border-radius: 10px;
      padding: 14px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
    }
    .progress-track {
      width: 100%;
      height: 11px;
      background: var(--bg-elev);
      border-radius: 99px;
      overflow: hidden;
      border: 1px solid var(--border);
    }
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #d99b26, #f3cb63);
      transition: width 0.3s ease;
    }
    .steps-rail {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 8px;
      margin-top: 14px;
    }
    .step-pill {
      background: var(--bg-elev);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 9px 10px;
      font-size: 11.5px;
    }
    .step-pill.concluido { border-color: rgba(52, 211, 153, 0.45); }
    .step-pill.rodando { border-color: var(--accent); background: rgba(232, 185, 73, 0.1); }
    .step-pill.pausado { border-color: var(--warn); }
    .step-pill.erro { border-color: var(--err); }
    .scenes-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
      gap: 14px;
    }
    .scene-card {
      background: var(--bg-elev);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .scene-thumb {
      width: 100%;
      aspect-ratio: 16 / 10;
      background: #090c10;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      color: var(--muted);
      font-size: 11.5px;
    }
    .scene-thumb img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .scene-body { padding: 10px 12px; font-size: 12px; }
    .qual-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 9px 12px;
      border-radius: 8px;
      background: var(--bg-elev);
      border: 1px solid var(--border);
      margin-bottom: 7px;
      font-size: 12.5px;
      gap: 12px;
    }
    .toast {
      position: fixed;
      right: 22px;
      bottom: 22px;
      background: #1e293b;
      border: 1px solid var(--accent);
      color: var(--text);
      padding: 12px 16px;
      border-radius: 10px;
      font-size: 13px;
      box-shadow: 0 16px 38px rgba(0,0,0,0.5);
      z-index: 999;
      display: none;
    }
    video {
      width: 100%;
      max-height: 540px;
      background: #000;
      border-radius: 10px;
      border: 1px solid var(--border);
    }
    .mono { font-family: 'PlexMonoUI', monospace; font-size: 11.5px; }
    .hidden { display: none !important; }
    @media (max-width: 960px) {
      body { grid-template-columns: 1fr; }
      aside { height: auto; position: static; }
      .grid-2, .steps-rail { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <aside>
    <div class="brand">
      <div class="brand-dot"></div>
      <div>
        <h1>CABINE 2D</h1>
        <span>Engine Modular • Localhost</span>
      </div>
    </div>

    <div class="nav-tabs">
      <button class="tab-btn active" data-tab="criar" onclick="irAba('criar')">
        <span>1. Criar Vídeo</span>
        <span id="pill-input-count" class="badge b-em_producao">0</span>
      </button>
      <button class="tab-btn" data-tab="processo" onclick="irAba('processo')">
        <span>2. Processo & Cenas</span>
        <span id="pill-proc-pct" class="mono">—</span>
      </button>
      <button class="tab-btn" data-tab="final" onclick="irAba('final')">
        <span>3. Vídeo Final & Qualidade</span>
      </button>
      <button class="tab-btn" data-tab="acervo" onclick="irAba('acervo')">
        <span>4. Acervo & Fábrica</span>
      </button>
    </div>

    <div class="sec-title">Projetos (<span id="count-projetos">0</span>)</div>
    <div class="proj-list" id="lista-projetos"></div>
  </aside>

  <main>
    <!-- ==================== TELA 1: CRIAR VIDEO ==================== -->
    <section id="tab-criar">
      <div class="topbar">
        <div>
          <h2>Criar Novo Projeto</h2>
          <p>Agnóstico de entrada: use a fila <code>input/</code>, cole um roteiro pronto ou informe apenas o tema para gerar o texto do ElevenLabs.</p>
        </div>
        <button class="btn" onclick="carregarEstado()">Atualizar fila input/</button>
      </div>

      <div class="card">
        <h3>
          <span>Fila de Entrada (<code>input/</code> — limpa automaticamente ao criar)</span>
          <label style="margin:0;">
            <input type="file" id="upload-input-files" multiple style="display:none" onchange="enviarArquivosParaInput(this.files)" />
            <span class="btn">+ Enviar arquivo(s) para input/</span>
          </label>
        </h3>
        <div class="dropzone" id="resumo-input">Carregando pasta input/...</div>
      </div>

      <div class="card">
        <h3>Escolha o Perfil de Vídeo (Video Profile)</h3>
        <div class="grid-4" id="grid-perfis"></div>
      </div>

      <div class="card">
        <h3>Configuração & Conteúdo</h3>
        <div class="grid-2" style="margin-bottom: 14px;">
          <div>
            <label>Proporção do Vídeo</label>
            <select id="novo-proporcao">
              <option value="">Padrão do Perfil</option>
              <option value="9:16">9:16 — Vertical (Shorts / Reels / TikTok)</option>
              <option value="16:9">16:9 — Horizontal (Documentário Longo / YouTube)</option>
            </select>
          </div>
          <div>
            <label>Origem da Voz / Áudio</label>
            <select id="novo-modo-voz">
              <option value="externo">ElevenLabs / Áudio Externo (pausa p/ enviar áudio se faltar)</option>
              <option value="sem_voz">Sem Narração (Foley Tátil + Tiras Visuais)</option>
              <option value="tts_kokoro">Fallback TTS Local — Kokoro (CPU, sem chave)</option>
              <option value="tts_magpie">Fallback TTS Nuvem — NVIDIA Magpie (.env)</option>
            </select>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom: 14px;">
          <div>
            <label>Tema / Pauta (se não houver roteiro pronto, pesquisa/gera e entrega texto p/ ElevenLabs)</label>
            <input type="text" id="novo-tema" placeholder="Ex.: Como o anúncio da equipe econômica derrubou o dólar e puxou o Ibovespa" />
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div>
              <label>Duração Alvo (s)</label>
              <input type="number" id="novo-duracao" value="35" min="10" max="1800" />
            </div>
            <div>
              <label>Idioma</label>
              <select id="novo-idioma">
                <option value="pt-br">Português (pt-BR)</option>
                <option value="en-us">English (en-US)</option>
              </select>
            </div>
          </div>
        </div>

        <div style="margin-bottom: 16px;">
          <label>Roteiro Pronto (opcional — deixe vazio se já colocou <code>roteiro.txt</code> em <code>input/</code> ou se quiser gerar pelo Tema)</label>
          <textarea id="novo-roteiro" rows="8" placeholder="titulo: Meu Vídeo&#10;perfil: colagem_editorial&#10;&#10;== cena1 colagem_duelo | corte 4.5s | ..."></textarea>
        </div>

        <div class="row-actions">
          <button class="btn btn-primary" id="btn-criar-proj" onclick="criarNovoProjeto(true)">
            Iniciar Projeto & Ingerir input/
          </button>
          <button class="btn" onclick="criarNovoProjeto(false)">
            Apenas Preparar Roteiro (sem renderizar prévia ainda)
          </button>
        </div>
      </div>
    </section>

    <!-- ==================== TELA 2: PROCESSO & CENAS ==================== -->
    <section id="tab-processo" class="hidden">
      <div class="topbar">
        <div>
          <h2 id="proc-titulo">Selecione um projeto à esquerda</h2>
          <p id="proc-subtitulo">Acompanhe cada etapa, confira miniaturas por cena e edite com cache incremental.</p>
        </div>
        <div class="row-actions">
          <button class="btn" onclick="executarPipeline('previa')">Gerar / Retomar Prévia</button>
          <button class="btn btn-primary" onclick="executarPipeline('final')">Renderizar 100% Definitivo</button>
        </div>
      </div>

      <div class="card">
        <h3>
          <span>Progresso da Produção</span>
          <span id="proc-status-badge" class="badge b-em_producao">—</span>
        </h3>
        <div class="progress-track">
          <div class="progress-fill" id="proc-bar" style="width: 0%"></div>
        </div>
        <div style="margin-top:8px; font-size:12.5px; color:var(--muted);" id="proc-detalhe-ativo">—</div>
        <div class="steps-rail" id="proc-etapas-rail"></div>
      </div>

      <!-- Card ElevenLabs / Aguardando Audio -->
      <div class="card" id="card-elevenlabs">
        <h3>
          <span>Locução Limpa para ElevenLabs & Áudio Externo</span>
          <div class="row-actions">
            <button class="btn" onclick="copiarLocucao()">Copiar Texto Limpo p/ ElevenLabs</button>
            <button class="btn" onclick="puxarAudioDeInput()">Puxar Áudio de input/</button>
            <label style="margin:0;">
              <input type="file" accept="audio/*" style="display:none" onchange="uploadAudioProjeto(this.files[0])" />
              <span class="btn btn-primary">Enviar MP3/WAV do ElevenLabs</span>
            </label>
          </div>
        </h3>
        <textarea id="proc-locucao-txt" rows="4" readonly placeholder="O texto corrido sem marcações técnicas aparece aqui para colar direto no ElevenLabs."></textarea>
      </div>

      <!-- Grade de Imagens / Segmentos por Cena -->
      <div class="card">
        <h3>
          <span>Segmentos Independentes por Cena (Cache Incremental)</span>
          <span class="mono" id="proc-resumo-cenas">0 cenas</span>
        </h3>
        <div class="scenes-grid" id="proc-grid-cenas"></div>
      </div>

      <!-- Busca de Fotos Livres sem Chave -->
      <div class="card">
        <h3>
          <span>Banco de Imagens sem Chave (Acervo Local → Wikimedia Commons / Openverse)</span>
        </h3>
        <div class="row-actions" style="margin-bottom: 12px;">
          <input type="text" id="busca-img-q" placeholder="Ex.: central bank building, stock exchange, printing press..." style="max-width: 420px;" />
          <button class="btn" onclick="buscarFotosCabine()">Buscar Fotos Livres</button>
        </div>
        <div class="scenes-grid" id="resultados-busca-img"></div>
      </div>

      <!-- Editor Barato do Roteiro -->
      <div class="card">
        <h3>
          <span>Roteiro do Projeto (<code>roteiro.txt</code> — alterar 1 cena só reconstrói ela)</span>
          <div class="row-actions">
            <select id="proc-trocar-voz" style="width:auto;">
              <option value="externo">Voz: ElevenLabs / Externo</option>
              <option value="sem_voz">Voz: Sem Narração (Foley)</option>
              <option value="tts_kokoro">Voz: Fallback Kokoro Local</option>
              <option value="tts_magpie">Voz: Fallback NVIDIA Magpie</option>
            </select>
            <button class="btn btn-primary" onclick="salvarRoteiroEditado()">Salvar Roteiro & Atualizar</button>
          </div>
        </h3>
        <textarea id="proc-roteiro-txt" rows="12"></textarea>
      </div>
    </section>

    <!-- ==================== TELA 3: VIDEO FINAL & QUALIDADE ==================== -->
    <section id="tab-final" class="hidden">
      <div class="topbar">
        <div>
          <h2 id="fin-titulo">Revisão, Qualidade & Aprovação</h2>
          <p>Uma renderização concluída só vira entregável aprovado após validação de qualidade e confirmação explícita.</p>
        </div>
        <div class="row-actions">
          <button class="btn btn-ok" id="btn-aprovar-final" onclick="aprovarELimparProjeto()">
            Aprovar Vídeo 100% & Limpar Intermediários
          </button>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>
            <span>Player de Conferência</span>
            <span class="mono" id="fin-alvo-label">—</span>
          </h3>
          <video id="fin-video" controls preload="metadata"></video>
          <div style="margin-top: 12px; font-size: 12.5px; color: var(--muted);" id="fin-caminhos-info"></div>
        </div>

        <div class="card">
          <h3>
            <span>Validação Automática de Qualidade (Perfil)</span>
            <span id="fin-qual-badge" class="badge">—</span>
          </h3>
          <div id="fin-metricas-resumo" style="margin-bottom: 12px; font-size: 13px; color: var(--muted);"></div>
          <div id="fin-qual-lista"></div>
        </div>
      </div>

      <div class="card">
        <h3>Assets do Projeto — Marque o que deve ser salvo em <code>assets/</code> para reutilização futura</h3>
        <div id="fin-assets-lista" style="font-size: 13px; color: var(--muted);">Nenhum asset externo registrado neste projeto.</div>
      </div>
    </section>

    <!-- ==================== TELA 4: ACERVO & LIMPEZA DE FABRICA ==================== -->
    <section id="tab-acervo" class="hidden">
      <div class="topbar">
        <div>
          <h2>Biblioteca Reutilizável & Limpeza de Fábrica</h2>
          <p>Gerencie o acervo que barateia vídeos futuros e execute limpezas seletivas com confirmação explícita.</p>
        </div>
      </div>

      <div class="card">
        <h3>Acervo Curado Reutilizável (<code>assets/indice.json</code>)</h3>
        <div id="acervo-lista" class="scenes-grid"></div>
      </div>

      <div class="card" style="border-color: rgba(248, 113, 113, 0.35);">
        <h3>Limpeza Seletiva / Modelo de Fábrica (Diretriz 10)</h3>
        <p style="font-size: 13px; color: var(--muted); margin-top: 0;">
          Selecione exatamente quais camadas deseja limpar. A Engine (<code>engine/</code>), os Perfis (<code>perfis/</code>), as fontes OFL e o <code>.env</code> nunca são apagados.
        </p>
        <div class="grid-2" style="margin-bottom: 14px; font-size: 13.5px;">
          <label style="color:var(--text); display:flex; gap:8px; align-items:center;">
            <input type="checkbox" class="chk-limpeza" value="intermediarios" checked />
            1. Intermediários e Caches (<code>projetos/*/*/intermediarios/</code>)
          </label>
          <label style="color:var(--text); display:flex; gap:8px; align-items:center;">
            <input type="checkbox" class="chk-limpeza" value="assets_baixados" />
            2. Biblioteca de Assets Baixados (<code>assets/imagens</code>, <code>musicas</code>, <code>indice.json</code>)
          </label>
          <label style="color:var(--text); display:flex; gap:8px; align-items:center;">
            <input type="checkbox" class="chk-limpeza" value="projetos_e_outputs" />
            3. Projetos Pessoais, Fila Input e Outputs Finais (<code>input/</code>, <code>projetos/</code>, <code>output/</code>)
          </label>
          <label style="color:var(--text); display:flex; gap:8px; align-items:center;">
            <input type="checkbox" class="chk-limpeza" value="configuracoes" />
            4. Configurações Locais da Cabine (<code>cabine_config.json</code>)
          </label>
        </div>

        <div id="simular-limpeza-box" style="margin-bottom: 14px; font-size: 13px; color: var(--warn);"></div>

        <div class="row-actions">
          <button class="btn" onclick="rodarLimpeza(true)">Simular Espaço a Liberar (Dry-Run)</button>
          <input type="text" id="input-confirmar-limpeza" placeholder="Digite CONFIRMAR_LIMPEZA" style="max-width: 240px;" />
          <button class="btn btn-danger" onclick="rodarLimpeza(false)">Executar Limpeza Selecionada</button>
        </div>
      </div>
    </section>
  </main>

  <div class="toast" id="toast"></div>

  <script>
    let ESTADO = { perfis: [], input: { roteiros: [], audios: [], imagens: [], outros: [] }, projetos: [], acervo: { itens: [] }, tarefas: {} };
    let PERFIL_SELECIONADO = 'colagem_editorial';
    let PROJETO_ATUAL_ID = null;
    let PROJETO_DETALHE = null;

    function avisa(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.style.display = 'block';
      clearTimeout(window._tToast);
      window._tToast = setTimeout(() => { el.style.display = 'none'; }, 4200);
    }

    async function api(url, opts = {}) {
      const r = await fetch(url, {
        ...opts,
        headers: {
          ...(opts.body && !(opts.body instanceof ArrayBuffer) && !(opts.body instanceof Blob) && !(opts.body instanceof File)
            ? { 'Content-Type': 'application/json' }
            : {}),
          ...(opts.headers || {}),
        },
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.erro || ('Erro HTTP ' + r.status));
      return j;
    }

    function irAba(aba) {
      for (const s of ['criar', 'processo', 'final', 'acervo']) {
        document.getElementById('tab-' + s).classList.toggle('hidden', s !== aba);
      }
      document.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.tab === aba);
      });
    }

    function fmtBytes(b) {
      if (b < 1024) return b + ' B';
      if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
      return (b / 1048576).toFixed(2) + ' MB';
    }

    async function carregarEstado() {
      ESTADO = await api('/api/estado');
      if (!ESTADO.perfis.some((p) => p.id === PERFIL_SELECIONADO) && ESTADO.perfis[0]) {
        PERFIL_SELECIONADO = ESTADO.perfis[0].id;
      }
      renderizarInput();
      renderizarPerfis();
      renderizarListaProjetos();
      renderizarAcervo();
      if (PROJETO_ATUAL_ID) {
        await abrirProjeto(PROJETO_ATUAL_ID, false);
      } else if (ESTADO.projetos[0]) {
        PROJETO_ATUAL_ID = ESTADO.projetos[0].id;
        await abrirProjeto(PROJETO_ATUAL_ID, false);
      }
    }

    function renderizarInput() {
      const i = ESTADO.input;
      const total = i.roteiros.length + i.audios.length + i.imagens.length + i.outros.length;
      document.getElementById('pill-input-count').textContent = String(total);
      const box = document.getElementById('resumo-input');
      if (total === 0) {
        box.innerHTML = '<div><strong>Pasta <code>input/</code> limpa!</strong> Solte arquivos lá (ou clique em "+ Enviar arquivo(s)") quando quiser ingerir áudio do ElevenLabs, roteiro ou fotos.</div>';
        return;
      }
      const partes = [];
      if (i.roteiros.length) partes.push('Roteiros: <code>' + i.roteiros.join(', ') + '</code>');
      if (i.audios.length) partes.push('Áudios: <code>' + i.audios.join(', ') + '</code>');
      if (i.imagens.length) partes.push('Imagens: <code>' + i.imagens.join(', ') + '</code>');
      if (i.outros.length) partes.push('Outros: <code>' + i.outros.join(', ') + '</code>');
      box.innerHTML = '<div>' + partes.join(' &nbsp;•&nbsp; ') + '</div>';
    }

    function renderizarPerfis() {
      const g = document.getElementById('grid-perfis');
      g.innerHTML = ESTADO.perfis.map((p) => {
        const ativo = p.id === PERFIL_SELECIONADO ? 'active' : '';
        const t = p.tema;
        return '<div class="perfil-card ' + ativo + '" onclick="selecionarPerfil(\\'' + p.id + '\\')">' +
          '<div class="swatches">' +
            '<span class="swatch" style="background:' + t.fundo + '"></span>' +
            '<span class="swatch" style="background:' + t.texto + '"></span>' +
            '<span class="swatch" style="background:' + t.destaque + '"></span>' +
          '</div>' +
          '<div style="font-weight:800; font-size:14px;">' + p.nome + '</div>' +
          '<div class="mono" style="color:var(--accent); margin:3px 0 6px;">' + p.id + ' • padrão ' + p.proporcao_padrao + '</div>' +
          '<div style="font-size:12px; color:var(--muted); line-height:1.35;">' + p.descricao + '</div>' +
        '</div>';
      }).join('');
    }

    function selecionarPerfil(id) {
      PERFIL_SELECIONADO = id;
      const p = ESTADO.perfis.find((x) => x.id === id);
      if (p && p.exige_fala_por_padrao === false) {
        document.getElementById('novo-modo-voz').value = 'sem_voz';
      }
      renderizarPerfis();
    }

    function renderizarListaProjetos() {
      document.getElementById('count-projetos').textContent = String(ESTADO.projetos.length);
      const el = document.getElementById('lista-projetos');
      if (!ESTADO.projetos.length) {
        el.innerHTML = '<div style="padding:12px; font-size:12.5px; color:var(--muted);">Nenhum projeto criado ainda.</div>';
        return;
      }
      el.innerHTML = ESTADO.projetos.map((p) => {
        const sel = p.id === PROJETO_ATUAL_ID ? 'selected' : '';
        const rodando = ESTADO.tarefas[p.id] ? '⟳ ' : '';
        return '<div class="proj-item ' + sel + '" onclick="abrirProjeto(\\'' + p.id + '\\', true)">' +
          '<div class="proj-item-title">' + rodando + p.titulo + '</div>' +
          '<div class="proj-item-meta">' +
            '<span>' + p.perfil + ' • ' + p.proporcao + '</span>' +
            '<span class="badge b-' + p.status + '">' + p.status.replace(/_/g, ' ') + '</span>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    async function enviarArquivosParaInput(files) {
      if (!files || !files.length) return;
      for (const f of files) {
        await api('/api/input/upload', {
          method: 'POST',
          headers: { 'X-Nome-Arquivo': encodeURIComponent(f.name) },
          body: f,
        });
      }
      avisa(files.length + ' arquivo(s) enviado(s) para input/.');
      await carregarEstado();
    }

    async function criarNovoProjeto(autoAvancar) {
      const btn = document.getElementById('btn-criar-proj');
      btn.disabled = true;
      try {
        const corpo = {
          perfilId: PERFIL_SELECIONADO,
          proporcao: document.getElementById('novo-proporcao').value || undefined,
          modoVoz: document.getElementById('novo-modo-voz').value,
          tema: document.getElementById('novo-tema').value.trim() || undefined,
          roteiroTexto: document.getElementById('novo-roteiro').value.trim() || undefined,
          duracaoAlvoS: Number(document.getElementById('novo-duracao').value) || 35,
          idioma: document.getElementById('novo-idioma').value,
          autoAvancarPrevia: autoAvancar,
        };
        const res = await api('/api/projetos', { method: 'POST', body: JSON.stringify(corpo) });
        document.getElementById('novo-tema').value = '';
        document.getElementById('novo-roteiro').value = '';
        PROJETO_ATUAL_ID = res.manifesto.id;
        avisa('Projeto "' + res.manifesto.titulo + '" iniciado!');
        await carregarEstado();
        irAba('processo');
      } catch (e) {
        avisa('Erro: ' + e.message);
      } finally {
        btn.disabled = false;
      }
    }

    async function abrirProjeto(id, trocarAba) {
      PROJETO_ATUAL_ID = id;
      renderizarListaProjetos();
      PROJETO_DETALHE = await api('/api/projetos/' + encodeURIComponent(id));
      renderizarTelaProcesso();
      renderizarTelaFinal();
      if (trocarAba) {
        irAba(PROJETO_DETALHE.manifesto.status === 'aprovado' || PROJETO_DETALHE.manifesto.status === 'em_revisao' ? 'final' : 'processo');
      }
    }

    function calcularPctGeral(m) {
      const ordem = ['ingestao', 'roteiro', 'midia', 'audio', 'previa', 'qualidade', 'final'];
      let soma = 0;
      for (const k of ordem) {
        const e = m.etapas[k];
        soma += e.status === 'concluido' ? 100 : (e.progresso_pct || 0);
      }
      return Math.round(soma / (m.status === 'aprovado' ? 7 : 6));
    }

    function renderizarTelaProcesso() {
      if (!PROJETO_DETALHE) return;
      const { manifesto: m, roteiroTexto, locucaoElevenLabs, tarefaAtiva } = PROJETO_DETALHE;
      const pct = Math.min(100, calcularPctGeral(m));
      document.getElementById('pill-proc-pct').textContent = pct + '%';
      document.getElementById('proc-titulo').textContent = m.titulo;
      document.getElementById('proc-subtitulo').textContent = m.id + ' • perfil: ' + m.perfil + ' • formato: ' + m.proporcao + ' • voz: ' + m.modo_voz;
      const badge = document.getElementById('proc-status-badge');
      badge.className = 'badge b-' + m.status;
      badge.textContent = (tarefaAtiva ? 'RODANDO: ' + tarefaAtiva.tipo : m.status).replace(/_/g, ' ');
      document.getElementById('proc-bar').style.width = pct + '%';

      const ordem = [
        ['ingestao', '1. Ingestão'],
        ['roteiro', '2. Roteiro'],
        ['midia', '3. Imagens'],
        ['audio', '4. Áudio 48k'],
        ['previa', '5. Prévia'],
        ['qualidade', '6. Qualidade'],
        ['final', '7. Final 100%'],
      ];
      let ultimoDetalhe = '';
      document.getElementById('proc-etapas-rail').innerHTML = ordem.map(([k, nome]) => {
        const e = m.etapas[k] || { status: 'pendente', progresso_pct: 0 };
        if (e.detalhe) ultimoDetalhe = nome + ': ' + e.detalhe;
        return '<div class="step-pill ' + e.status + '">' +
          '<div style="font-weight:750;">' + nome + '</div>' +
          '<div class="mono" style="color:var(--muted); margin-top:3px;">' + e.status + ' (' + (e.progresso_pct || 0) + '%)</div>' +
        '</div>';
      }).join('');
      document.getElementById('proc-detalhe-ativo').textContent = ultimoDetalhe;

      document.getElementById('proc-locucao-txt').value = locucaoElevenLabs || '';
      const editor = document.getElementById('proc-roteiro-txt');
      if (document.activeElement !== editor) {
        editor.value = roteiroTexto || '';
      }
      document.getElementById('proc-trocar-voz').value = m.modo_voz;

      // Grade de Cenas / Miniaturas
      const segs = m.segmentos || [];
      document.getElementById('proc-resumo-cenas').textContent = segs.length + ' segmento(s)';
      const grid = document.getElementById('proc-grid-cenas');
      if (!segs.length) {
        grid.innerHTML = '<div style="font-size:13px; color:var(--muted);">As miniaturas de cada cena aparecem aqui assim que os segmentos são renderizados.</div>';
      } else {
        const baseProj = '/f/' + m.caminhos.pasta_projeto + '/';
        grid.innerHTML = segs.map((s) => {
          const imgTag = s.miniatura
            ? '<img src="' + baseProj + s.miniatura + '?t=' + encodeURIComponent(m.atualizado_em) + '" alt="' + s.cena_id + '" />'
            : '<span>' + (m.intermediarios_limpos ? 'Intermediários limpos (Aprovado)' : 'Aguardando render') + '</span>';
          const esc = s.escala_renderizada ? (s.escala_renderizada === 1 ? '1.0x Lossless' : s.escala_renderizada + 'x Prévia') : '—';
          return '<div class="scene-card">' +
            '<div class="scene-thumb">' + imgTag + '</div>' +
            '<div class="scene-body">' +
              '<div style="display:flex; justify-content:space-between; font-weight:750;">' +
                '<span>' + s.cena_id + '</span>' +
                '<span class="mono" style="color:var(--accent);">' + s.duracao_s + 's</span>' +
              '</div>' +
              '<div style="color:var(--muted); margin:3px 0 8px;">' + s.tipo + ' • ' + esc + '</div>' +
              '<button class="btn" style="width:100%; padding:6px 10px; font-size:11.5px;" onclick="executarPipeline(\\'previa\\', \\'' + s.cena_id + '\\')">Re-renderizar só esta cena</button>' +
            '</div>' +
          '</div>';
        }).join('');
      }
    }

    function renderizarTelaFinal() {
      if (!PROJETO_DETALHE) return;
      const { manifesto: m } = PROJETO_DETALHE;
      document.getElementById('fin-titulo').textContent = 'Revisão & Aprovação — ' + m.titulo;

      const videoEl = document.getElementById('fin-video');
      const srcFinal = m.caminhos.output_final_mp4 ? '/f/' + m.caminhos.output_final_mp4 : null;
      const srcPrevia = m.caminhos.previa_mp4 ? '/f/' + m.caminhos.pasta_projeto + '/' + m.caminhos.previa_mp4 : null;
      const melhorSrc = srcFinal || srcPrevia;
      document.getElementById('fin-alvo-label').textContent = srcFinal ? 'MP4 DEFINITIVO 100%' : srcPrevia ? 'PRÉVIA DE REVISÃO' : 'SEM VÍDEO AINDA';
      if (melhorSrc) {
        const comCacheBust = melhorSrc + '?t=' + encodeURIComponent(m.atualizado_em);
        if (videoEl.dataset.srcAtual !== comCacheBust) {
          videoEl.dataset.srcAtual = comCacheBust;
          videoEl.src = comCacheBust;
        }
      } else {
        videoEl.removeAttribute('src');
      }

      document.getElementById('fin-caminhos-info').innerHTML =
        'Pasta do projeto: <code>' + m.caminhos.pasta_projeto + '</code><br/>' +
        'Output final: <code>' + (m.caminhos.output_final_mp4 || 'gerado ao aprovar / renderizar 100%') + '</code><br/>' +
        'Intermediários descartáveis: <strong>' + (m.intermediarios_limpos ? 'JÁ REMOVIDOS (apenas roteiro, originais, áudio 48k e manifesto preservados)' : 'presentes para edição rápida') + '</strong>';

      const q = m.qualidade;
      const qBadge = document.getElementById('fin-qual-badge');
      const qResumo = document.getElementById('fin-metricas-resumo');
      const qLista = document.getElementById('fin-qual-lista');
      if (!q) {
        qBadge.className = 'badge b-aguardando_roteiro';
        qBadge.textContent = 'PENDENTE';
        qResumo.textContent = 'Rode a prévia ou o render final para medir LUFS, True Peak, luminância e sincronia.';
        qLista.innerHTML = '';
      } else {
        qBadge.className = 'badge ' + (q.aprovavel ? 'b-aprovado' : 'b-erro');
        qBadge.textContent = q.aprovavel ? 'APROVÁVEL' : 'REQUER AJUSTE';
        const mt = q.metricas;
        qResumo.innerHTML =
          'Resolução: <strong>' + mt.largura + '×' + mt.altura + ' @ ' + mt.fps + 'fps</strong> &nbsp;|&nbsp; ' +
          'LUFS: <strong>' + (mt.lufs_integrado ?? 'n/d') + '</strong> &nbsp;|&nbsp; ' +
          'True Peak: <strong>' + (mt.true_peak_dbtp ?? 'n/d') + ' dBTP</strong> &nbsp;|&nbsp; ' +
          'Fala×Fundo: <strong>' + (mt.margem_fala_fundo_db !== null ? mt.margem_fala_fundo_db + ' dB' : 'n/d') + '</strong> &nbsp;|&nbsp; ' +
          'YAVG: <strong>' + (mt.brilho_medio_yavg ?? 'n/d') + '</strong>';
        qLista.innerHTML = q.itens.map((it) => {
          const cor = it.status === 'ok' ? 'b-aprovado' : it.status === 'aviso' ? 'b-aguardando_audio' : 'b-erro';
          return '<div class="qual-item">' +
            '<span>' + it.mensagem + '</span>' +
            '<span class="badge ' + cor + '">' + it.status + '</span>' +
          '</div>';
        }).join('');
      }

      const assetsReut = (m.assets || []).filter((a) => a.tipo !== 'audio_voz');
      const boxAssets = document.getElementById('fin-assets-lista');
      if (!assetsReut.length) {
        boxAssets.innerHTML = 'Nenhuma imagem/música externa registrada neste projeto (apenas foley e fontes base).';
      } else {
        boxAssets.innerHTML = assetsReut.map((a) => {
          const chk = a.reutilizavel ? 'checked' : '';
          const prom = a.promovido_em_assets ? ' • <em>já salvo em ' + a.promovido_em_assets + '</em>' : '';
          return '<label style="color:var(--text); display:flex; gap:8px; align-items:center; margin-bottom:8px;">' +
            '<input type="checkbox" class="chk-asset-reut" value="' + a.id + '" ' + chk + ' />' +
            '<span><code>' + a.caminho_no_projeto + '</code> (' + a.origem + ')' + prom + '</span>' +
          '</label>';
        }).join('');
      }
    }

    function renderizarAcervo() {
      const el = document.getElementById('acervo-lista');
      const itens = ESTADO.acervo?.itens || [];
      if (!itens.length) {
        el.innerHTML = '<div style="font-size:13px; color:var(--muted);">Nenhum asset promovido ainda. Ao aprovar vídeos com boas imagens/sons marcados como reutilizáveis, eles passam a compor este acervo automaticamente.</div>';
        return;
      }
      el.innerHTML = itens.map((it) => {
        const preview = it.tipo === 'imagem'
          ? '<img src="/f/' + it.caminho_relativo + '" alt="' + it.id + '" />'
          : '<span class="mono">' + it.tipo.toUpperCase() + '</span>';
        return '<div class="scene-card">' +
          '<div class="scene-thumb">' + preview + '</div>' +
          '<div class="scene-body">' +
            '<div class="mono" style="font-size:11px;">' + it.caminho_relativo + '</div>' +
            '<div style="color:var(--muted); margin-top:4px;">' + it.licenca + ' • tags: ' + (it.tags || []).join(', ') + '</div>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    async function copiarLocucao() {
      const txt = document.getElementById('proc-locucao-txt').value;
      if (!txt.trim()) { avisa('Não há texto de locução neste roteiro.'); return; }
      await navigator.clipboard.writeText(txt);
      avisa('Texto limpo copiado! Cole no ElevenLabs e depois envie o MP3.');
    }

    async function puxarAudioDeInput() {
      if (!PROJETO_ATUAL_ID) return;
      try {
        await api('/api/projetos/' + encodeURIComponent(PROJETO_ATUAL_ID) + '/audio', { method: 'POST', body: JSON.stringify({}) });
        avisa('Áudio movido de input/ para o projeto!');
        await carregarEstado();
      } catch (e) { avisa(e.message); }
    }

    async function uploadAudioProjeto(file) {
      if (!file || !PROJETO_ATUAL_ID) return;
      try {
        await api('/api/projetos/' + encodeURIComponent(PROJETO_ATUAL_ID) + '/audio', {
          method: 'POST',
          headers: { 'X-Nome-Arquivo': encodeURIComponent(file.name) },
          body: file,
        });
        avisa('Áudio "' + file.name + '" enviado! Iniciando prévia...');
        await executarPipeline('previa');
      } catch (e) { avisa(e.message); }
    }

    async function salvarRoteiroEditado() {
      if (!PROJETO_ATUAL_ID) return;
      try {
        const roteiroTexto = document.getElementById('proc-roteiro-txt').value;
        const modoVoz = document.getElementById('proc-trocar-voz').value;
        await api('/api/projetos/' + encodeURIComponent(PROJETO_ATUAL_ID) + '/roteiro', {
          method: 'PUT',
          body: JSON.stringify({ roteiroTexto, modoVoz }),
        });
        avisa('Roteiro validado e salvo! Cenas inalteradas permanecem em cache.');
        await abrirProjeto(PROJETO_ATUAL_ID, false);
      } catch (e) { avisa(e.message); }
    }

    async function executarPipeline(ateEtapa, somenteCenaId) {
      if (!PROJETO_ATUAL_ID) return;
      try {
        await api('/api/projetos/' + encodeURIComponent(PROJETO_ATUAL_ID) + '/executar', {
          method: 'POST',
          body: JSON.stringify({ ateEtapa, somenteCenaId }),
        });
        avisa('Produção iniciada (' + ateEtapa + ')...');
        await carregarEstado();
      } catch (e) { avisa(e.message); }
    }

    async function buscarFotosCabine() {
      const q = document.getElementById('busca-img-q').value.trim();
      if (!q) return;
      const box = document.getElementById('resultados-busca-img');
      box.innerHTML = '<div style="font-size:13px; color:var(--muted);">Buscando fotos livres para "' + q + '"...</div>';
      try {
        const res = await api('/api/midia/buscar?q=' + encodeURIComponent(q));
        if (!res.resultados.length) {
          box.innerHTML = '<div style="font-size:13px; color:var(--muted);">Nenhuma imagem livre encontrada para este termo.</div>';
          return;
        }
        window._ULTIMA_BUSCA_IMG = res.resultados;
        box.innerHTML = res.resultados.map((r, idx) => {
          const thumb = r.url_download.startsWith('local://') ? '/f/' + r.url_download.slice(8) : r.url_download;
          return '<div class="scene-card">' +
            '<div class="scene-thumb"><img src="' + thumb + '" alt="" /></div>' +
            '<div class="scene-body">' +
              '<div style="font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">' + r.titulo + '</div>' +
              '<div style="color:var(--muted); margin:3px 0 8px;">' + r.provedor + ' • ' + r.licenca + '</div>' +
              '<button class="btn" style="width:100%; padding:6px; font-size:11.5px;" onclick="baixarFotoParaProjeto(' + idx + ')">Adicionar ao Projeto Atual</button>' +
            '</div>' +
          '</div>';
        }).join('');
      } catch (e) {
        box.innerHTML = '<div style="color:var(--err); font-size:13px;">' + e.message + '</div>';
      }
    }

    async function baixarFotoParaProjeto(idx) {
      if (!PROJETO_ATUAL_ID || !window._ULTIMA_BUSCA_IMG?.[idx]) return;
      try {
        const r = await api('/api/projetos/' + encodeURIComponent(PROJETO_ATUAL_ID) + '/midia', {
          method: 'POST',
          body: JSON.stringify({ item: window._ULTIMA_BUSCA_IMG[idx] }),
        });
        avisa('Imagem salva em ' + r.caminho + '! Use imagem="' + r.caminho + '" na cena desejada.');
        await abrirProjeto(PROJETO_ATUAL_ID, false);
      } catch (e) { avisa(e.message); }
    }

    async function aprovarELimparProjeto() {
      if (!PROJETO_ATUAL_ID) return;
      const btn = document.getElementById('btn-aprovar-final');
      btn.disabled = true;
      try {
        const idsAssetsReutilizaveis = [...document.querySelectorAll('.chk-asset-reut:checked')].map((c) => c.value);
        await api('/api/projetos/' + encodeURIComponent(PROJETO_ATUAL_ID) + '/aprovar', {
          method: 'POST',
          body: JSON.stringify({ idsAssetsReutilizaveis }),
        });
        avisa('Aprovação iniciada! Garantindo MP4 100% e limpando intermediários...');
        await carregarEstado();
      } catch (e) {
        avisa(e.message);
      } finally {
        btn.disabled = false;
      }
    }

    async function rodarLimpeza(simular) {
      const escopos = [...document.querySelectorAll('.chk-limpeza:checked')].map((c) => c.value);
      if (!escopos.length) { avisa('Marque ao menos um escopo.'); return; }
      const confirmacao = document.getElementById('input-confirmar-limpeza').value.trim();
      try {
        const res = await api('/api/limpeza', {
          method: 'POST',
          body: JSON.stringify({ escopos, simular, confirmacao }),
        });
        const detalhes = res.por_escopo.map((e) => e.escopo + ': ' + e.arquivos + ' arq (' + fmtBytes(e.bytes) + ')').join(' | ');
        document.getElementById('simular-limpeza-box').textContent =
          (res.simulado ? '[SIMULAÇÃO] ' : '[LIMPEZA CONCLUÍDA] ') +
          'Total: ' + res.total_arquivos + ' arquivo(s) (' + fmtBytes(res.total_bytes) + ') — ' + detalhes;
        if (!simular) {
          document.getElementById('input-confirmar-limpeza').value = '';
          PROJETO_ATUAL_ID = null;
          PROJETO_DETALHE = null;
          avisa('Limpeza executada com sucesso!');
          await carregarEstado();
        }
      } catch (e) { avisa(e.message); }
    }

    // Polling leve enquanto houver tarefa em execucao
    setInterval(async () => {
      if (Object.keys(ESTADO.tarefas || {}).length > 0) {
        await carregarEstado();
      }
    }, 2200);

    carregarEstado();
  </script>
</body>
</html>`;
}
