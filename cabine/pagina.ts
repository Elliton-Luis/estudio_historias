// Interface Web Local da Cabine 2D — Design editorial moderno, escuro, refinado e 100% centralizado.
// Zero dependencias externas (usa as proprias fontes OFL do repositorio em /f/assets/fontes/).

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
      font-family: 'DMSerifUI';
      src: url('/f/assets/fontes/DMSerifDisplay-Regular.ttf') format('truetype');
      font-weight: 400;
    }
    @font-face {
      font-family: 'PlexMonoUI';
      src: url('/f/assets/fontes/IBMPlexMono-Bold.ttf') format('truetype');
      font-weight: 700;
    }

    :root {
      --bg: #090b10;
      --surface-1: #10141d;
      --surface-2: #151b27;
      --surface-3: #1c2434;
      --border: rgba(255, 255, 255, 0.08);
      --border-hover: rgba(255, 255, 255, 0.18);
      --border-accent: rgba(232, 185, 73, 0.55);
      --text: #f4f6fb;
      --text-soft: #cbd5e1;
      --muted: #8b9bb4;
      --accent: #e8b949;
      --accent-soft: rgba(232, 185, 73, 0.13);
      --accent-ink: #161105;
      --ok: #34d399;
      --ok-soft: rgba(52, 211, 153, 0.14);
      --warn: #fbbf24;
      --warn-soft: rgba(251, 191, 36, 0.15);
      --err: #f87171;
      --err-soft: rgba(248, 113, 113, 0.15);
      --info: #38bdf8;
      --info-soft: rgba(56, 189, 248, 0.15);
      --radius-lg: 18px;
      --radius-md: 13px;
      --radius-sm: 9px;
      --shadow-card: 0 18px 46px rgba(0, 0, 0, 0.38), 0 1px 0 rgba(255, 255, 255, 0.04) inset;
    }

    * { box-sizing: border-box; }

    html, body {
      margin: 0;
      padding: 0;
      min-height: 100vh;
      background-color: var(--bg);
      background-image:
        radial-gradient(ellipse 75% 42% at 50% -8%, rgba(232, 185, 73, 0.13), transparent 70%),
        radial-gradient(ellipse 50% 35% at 85% 15%, rgba(56, 189, 248, 0.05), transparent 65%);
      background-attachment: fixed;
      color: var(--text);
      font-family: 'ArchivoUI', system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
    }

    code {
      font-family: 'PlexMonoUI', monospace;
      font-size: 0.88em;
      background: rgba(255, 255, 255, 0.06);
      padding: 2px 6px;
      border-radius: 5px;
      color: var(--text-soft);
    }

    .mono { font-family: 'PlexMonoUI', monospace; font-size: 11.5px; }
    .hidden { display: none !important; }

    /* ==================== HEADER CENTRALIZADO FLUTUANTE ==================== */
    .header-wrap {
      position: sticky;
      top: 0;
      z-index: 60;
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      background: rgba(9, 11, 16, 0.78);
      border-bottom: 1px solid var(--border);
    }

    .header-inner {
      max-width: 1100px;
      margin: 0 auto;
      padding: 14px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      flex-wrap: wrap;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 11px;
      user-select: none;
    }

    .brand-mark {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: linear-gradient(135deg, #f3cb63 0%, #c99122 100%);
      color: #140f04;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'DMSerifUI', Georgia, serif;
      font-size: 19px;
      box-shadow: 0 6px 20px rgba(232, 185, 73, 0.32);
    }

    .brand-text strong {
      display: block;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.02em;
    }

    .brand-text span {
      display: block;
      font-size: 11.5px;
      color: var(--muted);
    }

    .nav-pills {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: var(--surface-1);
      border: 1px solid var(--border);
      padding: 5px;
      border-radius: 999px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
    }

    .tab-btn {
      background: transparent;
      border: none;
      color: var(--muted);
      padding: 8px 16px;
      border-radius: 999px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      transition: all 0.18s ease;
      white-space: nowrap;
    }

    .tab-btn:hover {
      color: var(--text);
      background: rgba(255, 255, 255, 0.04);
    }

    .tab-btn.active {
      background: var(--accent);
      color: var(--accent-ink);
      box-shadow: 0 4px 14px rgba(232, 185, 73, 0.32);
    }

    .tab-pill-count {
      font-family: 'PlexMonoUI', monospace;
      font-size: 10.5px;
      padding: 1px 6px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.1);
      color: inherit;
    }

    .tab-btn.active .tab-pill-count {
      background: rgba(0, 0, 0, 0.18);
      color: var(--accent-ink);
    }

    /* ==================== CONTAINER PRINCIPAL CENTRALIZADO ==================== */
    .shell {
      max-width: 1060px;
      margin: 0 auto;
      padding: 34px 24px 88px;
    }

    /* Barra compacta e elegante de projetos recentes (centralizada) */
    .projects-strip {
      background: rgba(16, 20, 29, 0.75);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 10px 14px;
      margin-bottom: 30px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
    }

    .projects-strip-left {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: 1;
      min-width: 240px;
    }

    .strip-label {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--muted);
      white-space: nowrap;
    }

    .proj-select {
      max-width: 440px;
      padding: 7px 12px !important;
      font-size: 13px !important;
      font-weight: 650;
      border-radius: 9px !important;
      background-color: var(--surface-2) !important;
    }

    /* Cabecalho Hero centralizado de cada secao */
    .hero-head {
      text-align: center;
      max-width: 680px;
      margin: 0 auto 30px;
    }

    .hero-eyebrow {
      display: inline-block;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--accent);
      background: var(--accent-soft);
      border: 1px solid rgba(232, 185, 73, 0.28);
      padding: 4px 12px;
      border-radius: 999px;
      margin-bottom: 10px;
    }

    .hero-head h1 {
      font-family: 'DMSerifUI', Georgia, serif;
      font-weight: 400;
      font-size: 34px;
      letter-spacing: -0.01em;
      margin: 0 0 8px;
      line-height: 1.15;
    }

    .hero-head p {
      margin: 0;
      color: var(--muted);
      font-size: 14.5px;
      line-height: 1.55;
    }

    /* ==================== CARDS & GRIDS ==================== */
    .card {
      background: linear-gradient(180deg, rgba(22, 28, 40, 0.92) 0%, rgba(16, 20, 29, 0.95) 100%);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 24px 26px;
      margin-bottom: 20px;
      box-shadow: var(--shadow-card);
    }

    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }

    .card-title {
      margin: 0;
      font-size: 16px;
      font-weight: 800;
      letter-spacing: -0.01em;
    }

    .card-sub {
      margin: 3px 0 0;
      font-size: 12.5px;
      color: var(--muted);
    }

    .grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px;
    }

    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
    }

    .grid-perfis {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }

    /* ==================== PERFIL CARDS COM MINI PREVIEW VISUAL ==================== */
    .perfil-card {
      position: relative;
      background: var(--surface-1);
      border: 1.5px solid var(--border);
      border-radius: var(--radius-md);
      overflow: hidden;
      cursor: pointer;
      transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
      display: flex;
      flex-direction: column;
    }

    .perfil-card:hover {
      transform: translateY(-2px);
      border-color: var(--border-hover);
    }

    .perfil-card.active {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(232, 185, 73, 0.16), 0 14px 32px rgba(0, 0, 0, 0.35);
    }

    .perfil-banner {
      height: 64px;
      padding: 12px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }

    .perfil-sample-chip {
      padding: 4px 10px;
      border-radius: 5px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .perfil-check {
      width: 24px;
      height: 24px;
      border-radius: 999px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: 900;
      background: rgba(0, 0, 0, 0.35);
      color: transparent;
      border: 1.5px solid rgba(255, 255, 255, 0.28);
      transition: all 0.15s ease;
    }

    .perfil-card.active .perfil-check {
      background: var(--accent);
      color: var(--accent-ink);
      border-color: var(--accent);
    }

    .perfil-body {
      padding: 15px 17px 17px;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .perfil-title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .perfil-name {
      font-size: 15px;
      font-weight: 800;
    }

    .perfil-desc {
      font-size: 12.5px;
      color: var(--muted);
      line-height: 1.45;
    }

    /* ==================== DROPZONE DE INPUT ==================== */
    .dropzone {
      border: 1.5px dashed rgba(232, 185, 73, 0.38);
      background: radial-gradient(circle at 50% 0%, rgba(232, 185, 73, 0.07), rgba(16, 20, 29, 0.5));
      border-radius: var(--radius-md);
      padding: 22px 20px;
      text-align: center;
      transition: all 0.18s ease;
    }

    .dropzone.dragover {
      border-color: var(--accent);
      background: rgba(232, 185, 73, 0.14);
      transform: scale(1.005);
    }

    .drop-chips {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
      margin-top: 12px;
    }

    .file-chip {
      background: var(--surface-2);
      border: 1px solid var(--border-hover);
      border-radius: 999px;
      padding: 5px 12px;
      font-size: 12px;
      font-weight: 650;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    /* ==================== CONTROLES DE FORMULARIO ==================== */
    .field { margin-bottom: 16px; }
    .field:last-child { margin-bottom: 0; }

    label.field-label {
      display: block;
      font-size: 12px;
      font-weight: 750;
      color: var(--text-soft);
      margin-bottom: 7px;
      letter-spacing: 0.01em;
    }

    input[type="text"],
    input[type="number"],
    select,
    textarea {
      width: 100%;
      background: var(--surface-1);
      border: 1px solid var(--border-hover);
      border-radius: 10px;
      color: var(--text);
      padding: 11px 14px;
      font-family: inherit;
      font-size: 13.5px;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    textarea {
      font-family: 'PlexMonoUI', monospace;
      font-weight: 400;
      font-size: 12.5px;
      line-height: 1.55;
      resize: vertical;
    }

    input:focus, select:focus, textarea:focus {
      outline: none;
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(232, 185, 73, 0.16);
    }

    /* Segmented mode switch (Por Tema vs Roteiro Pronto) */
    .mode-switch {
      display: inline-flex;
      background: var(--surface-1);
      border: 1px solid var(--border);
      padding: 4px;
      border-radius: 10px;
      gap: 4px;
    }

    .mode-btn {
      border: none;
      background: transparent;
      color: var(--muted);
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 750;
      padding: 7px 14px;
      border-radius: 7px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .mode-btn.active {
      background: var(--surface-3);
      color: var(--text);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
    }

    /* ==================== BOTOES & BADGES ==================== */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px 18px;
      border-radius: 10px;
      border: 1px solid var(--border-hover);
      background: var(--surface-2);
      color: var(--text);
      font-family: inherit;
      font-size: 13px;
      font-weight: 750;
      cursor: pointer;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .btn:hover:not(:disabled) {
      background: var(--surface-3);
      border-color: rgba(255, 255, 255, 0.3);
      transform: translateY(-1px);
    }

    .btn:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }

    .btn-lg {
      padding: 13px 26px;
      font-size: 14px;
      border-radius: 12px;
    }

    .btn-primary {
      background: linear-gradient(180deg, #f1c659 0%, #dca732 100%);
      color: var(--accent-ink);
      border-color: #eab949;
      box-shadow: 0 8px 22px rgba(232, 185, 73, 0.25);
    }

    .btn-primary:hover:not(:disabled) {
      background: linear-gradient(180deg, #f6cf6a 0%, #e4b03c 100%);
      border-color: #f6cf6a;
    }

    .btn-ok {
      background: linear-gradient(180deg, #34d399 0%, #10b981 100%);
      color: #032016;
      border-color: #34d399;
      box-shadow: 0 8px 22px rgba(16, 185, 129, 0.25);
    }

    .btn-danger {
      background: var(--err-soft);
      color: var(--err);
      border-color: rgba(248, 113, 113, 0.38);
    }

    .actions-center {
      display: flex;
      justify-content: center;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 22px;
    }

    .row-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .b-aprovado { background: var(--ok-soft); color: var(--ok); border: 1px solid rgba(52, 211, 153, 0.3); }
    .b-em_revisao { background: var(--info-soft); color: var(--info); border: 1px solid rgba(56, 189, 248, 0.3); }
    .b-aguardando_audio, .b-aguardando_roteiro { background: var(--warn-soft); color: var(--warn); border: 1px solid rgba(251, 191, 36, 0.3); }
    .b-em_producao { background: var(--accent-soft); color: var(--accent); border: 1px solid rgba(232, 185, 73, 0.3); }
    .b-erro { background: var(--err-soft); color: var(--err); border: 1px solid rgba(248, 113, 113, 0.3); }

    /* ==================== STEPPER DE PRODUCAO ==================== */
    .progress-hero {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      margin-bottom: 10px;
    }

    .progress-pct-big {
      font-family: 'DMSerifUI', Georgia, serif;
      font-size: 36px;
      line-height: 1;
      color: var(--accent);
    }

    .progress-track {
      width: 100%;
      height: 10px;
      background: var(--surface-1);
      border-radius: 999px;
      overflow: hidden;
      border: 1px solid var(--border);
    }

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #d89b24, #f5cf6b);
      border-radius: 999px;
      transition: width 0.35s ease;
    }

    .steps-rail {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: 8px;
      margin-top: 18px;
    }

    .step-pill {
      background: var(--surface-1);
      border: 1px solid var(--border);
      border-radius: 11px;
      padding: 11px 10px;
      text-align: center;
      transition: all 0.2s ease;
    }

    .step-dot {
      width: 22px;
      height: 22px;
      margin: 0 auto 6px;
      border-radius: 999px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 800;
      background: var(--surface-2);
      color: var(--muted);
      border: 1px solid var(--border-hover);
    }

    .step-pill.concluido { border-color: rgba(52, 211, 153, 0.38); background: rgba(52, 211, 153, 0.05); }
    .step-pill.concluido .step-dot { background: var(--ok); color: #042319; border-color: var(--ok); }
    .step-pill.rodando { border-color: var(--accent); background: rgba(232, 185, 73, 0.1); }
    .step-pill.rodando .step-dot { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }
    .step-pill.pausado { border-color: rgba(251, 191, 36, 0.45); background: rgba(251, 191, 36, 0.06); }
    .step-pill.pausado .step-dot { background: var(--warn); color: #1c1302; border-color: var(--warn); }
    .step-pill.erro { border-color: rgba(248, 113, 113, 0.5); }
    .step-pill.erro .step-dot { background: var(--err); color: #250606; border-color: var(--err); }

    /* ==================== GALERIA DE CENAS & FOTOS ==================== */
    .scenes-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
      gap: 16px;
    }

    .scene-card {
      background: var(--surface-1);
      border: 1px solid var(--border);
      border-radius: 13px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: border-color 0.16s ease, transform 0.16s ease;
    }

    .scene-card:hover {
      border-color: var(--border-hover);
      transform: translateY(-2px);
    }

    .scene-thumb {
      width: 100%;
      aspect-ratio: 16 / 10;
      background: #07090d;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      color: var(--muted);
      font-size: 12px;
      padding: 6px;
    }

    .scene-thumb img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      border-radius: 6px;
    }

    .scene-body {
      padding: 12px 14px 14px;
      font-size: 12.5px;
      display: flex;
      flex-direction: column;
      flex: 1;
      justify-content: space-between;
    }

    /* ==================== PALCO DE VIDEO & METRICAS ==================== */
    .video-stage {
      background: #06080c;
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 360px;
    }

    video {
      max-width: 100%;
      max-height: 500px;
      border-radius: 10px;
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.65);
      background: #000;
    }

    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 16px;
    }

    .metric-tile {
      background: var(--surface-1);
      border: 1px solid var(--border);
      border-radius: 11px;
      padding: 11px 13px;
    }

    .metric-tile span {
      display: block;
      font-size: 11px;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      font-weight: 750;
    }

    .metric-tile strong {
      display: block;
      margin-top: 3px;
      font-size: 17px;
      font-weight: 800;
      color: var(--text);
    }

    .qual-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 13px;
      border-radius: 10px;
      background: var(--surface-1);
      border: 1px solid var(--border);
      margin-bottom: 8px;
      font-size: 12.5px;
      gap: 12px;
    }

    /* Escopos de limpeza selecionaveis como cartoes */
    .scope-card {
      background: var(--surface-1);
      border: 1.5px solid var(--border);
      border-radius: 12px;
      padding: 14px 16px;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      cursor: pointer;
      transition: border-color 0.15s ease;
    }

    .scope-card:hover { border-color: var(--border-hover); }
    .scope-card input { margin-top: 3px; accent-color: var(--accent); transform: scale(1.15); }

    .empty-state {
      text-align: center;
      padding: 36px 20px;
      color: var(--muted);
      font-size: 13.5px;
      background: rgba(16, 20, 29, 0.45);
      border: 1px dashed var(--border-hover);
      border-radius: 12px;
    }

    .toast {
      position: fixed;
      left: 50%;
      bottom: 26px;
      transform: translateX(-50%);
      background: #172030;
      border: 1px solid var(--accent);
      color: var(--text);
      padding: 12px 22px;
      border-radius: 999px;
      font-size: 13.5px;
      font-weight: 650;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.6);
      z-index: 999;
      display: none;
    }

    @media (max-width: 860px) {
      .header-inner { justify-content: center; }
      .nav-pills { overflow-x: auto; max-width: 100%; }
      .grid-2, .grid-3, .grid-perfis, .steps-rail { grid-template-columns: 1fr; }
      .hero-head h1 { font-size: 28px; }
    }
  </style>
</head>
<body>
  <!-- ==================== BARRA SUPERIOR CENTRALIZADA ==================== -->
  <header class="header-wrap">
    <div class="header-inner">
      <div class="brand">
        <div class="brand-mark">E</div>
        <div class="brand-text">
          <strong>Estúdio 2D</strong>
          <span>Engine Modular • Localhost</span>
        </div>
      </div>

      <nav class="nav-pills">
        <button class="tab-btn active" data-tab="criar" onclick="irAba('criar')">
          <span>Criar</span>
          <span id="pill-input-count" class="tab-pill-count">0</span>
        </button>
        <button class="tab-btn" data-tab="processo" onclick="irAba('processo')">
          <span>Produção</span>
          <span id="pill-proc-pct" class="tab-pill-count">—</span>
        </button>
        <button class="tab-btn" data-tab="final" onclick="irAba('final')">
          <span>Revisão & Final</span>
        </button>
        <button class="tab-btn" data-tab="acervo" onclick="irAba('acervo')">
          <span>Acervo & Fábrica</span>
        </button>
      </nav>

      <button class="btn" style="padding: 8px 13px; font-size: 12px;" onclick="carregarEstado()">
        ↻ Sincronizar
      </button>
    </div>
  </header>

  <!-- ==================== CONTEUDO CENTRALIZADO ==================== -->
  <main class="shell">
    <!-- Barra de Projeto Ativo (visivel quando ja existem projetos) -->
    <div class="projects-strip hidden" id="barra-projetos">
      <div class="projects-strip-left">
        <span class="strip-label">Projeto Ativo (<span id="count-projetos">0</span>)</span>
        <select id="select-projeto-ativo" class="proj-select" onchange="abrirProjeto(this.value, true)"></select>
      </div>
      <div class="row-actions">
        <span id="strip-status-badge" class="badge b-em_producao">—</span>
        <button class="btn" style="padding: 7px 12px; font-size: 12px;" onclick="irAba('processo')">Ver Etapas</button>
        <button class="btn" style="padding: 7px 12px; font-size: 12px;" onclick="irAba('final')">Player & Qualidade</button>
      </div>
    </div>

    <!-- ==================== TELA 1: CRIAR VIDEO ==================== -->
    <section id="tab-criar">
      <div class="hero-head">
        <span class="hero-eyebrow">Novo Vídeo 2D</span>
        <h1>Configure o perfil e a origem do conteúdo</h1>
        <p>Solte seus arquivos do ElevenLabs em <code>input/</code>, informe apenas um tema para pesquisa de roteiro ou cole um roteiro pronto.</p>
      </div>

      <!-- 1. Fila Input -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">1. Fila de Entrada (<code>input/</code>)</h2>
            <p class="card-sub">Tudo o que estiver aqui é movido para <code>originais/</code> do vídeo ao iniciar, deixando a entrada sempre limpa.</p>
          </div>
          <label style="margin:0;">
            <input type="file" id="upload-input-files" multiple style="display:none" onchange="enviarArquivosParaInput(this.files)" />
            <span class="btn">+ Adicionar Arquivos</span>
          </label>
        </div>

        <div
          class="dropzone"
          id="dropzone-input"
          ondragover="event.preventDefault(); this.classList.add('dragover')"
          ondragleave="this.classList.remove('dragover')"
          ondrop="event.preventDefault(); this.classList.remove('dragover'); enviarArquivosParaInput(event.dataTransfer.files)"
        >
          <div id="resumo-input">Verificando pasta <code>input/</code>...</div>
        </div>
      </div>

      <!-- 2. Perfis Visuais -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">2. Perfil Visual (Video Profile)</h2>
            <p class="card-sub">Cada perfil aplica paleta, tipografia OFL, foley padrão e um contrato <code>REGRAS.md</code> estrito.</p>
          </div>
        </div>
        <div class="grid-perfis" id="grid-perfis"></div>
      </div>

      <!-- 3. Formato, Voz e Roteiro/Tema -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">3. Formato, Locução e Pauta</h2>
            <p class="card-sub">Se escolher ElevenLabs sem áudio em <code>input/</code>, o sistema gera o roteiro e pausa entregando o texto limpo.</p>
          </div>
          <div class="mode-switch">
            <button type="button" class="mode-btn active" id="btn-modo-tema" onclick="alternarEntradaRoteiro('tema')">Gerar por Tema</button>
            <button type="button" class="mode-btn" id="btn-modo-roteiro" onclick="alternarEntradaRoteiro('roteiro')">Colar Roteiro Pronto</button>
          </div>
        </div>

        <div class="grid-3" style="margin-bottom: 18px;">
          <div class="field" style="margin:0;">
            <label class="field-label">Proporção da Tela</label>
            <select id="novo-proporcao">
              <option value="">Padrão do Perfil</option>
              <option value="9:16">9:16 — Vertical (Shorts / Reels)</option>
              <option value="16:9">16:9 — Horizontal (Documentário)</option>
            </select>
          </div>
          <div class="field" style="margin:0;">
            <label class="field-label">Origem da Voz</label>
            <select id="novo-modo-voz">
              <option value="externo">ElevenLabs / Áudio Externo</option>
              <option value="sem_voz">Sem Narração (Foley + Tiras)</option>
              <option value="tts_kokoro">Fallback TTS — Kokoro Local</option>
              <option value="tts_magpie">Fallback TTS — NVIDIA Magpie</option>
            </select>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div class="field" style="margin:0;">
              <label class="field-label">Duração (s)</label>
              <input type="number" id="novo-duracao" value="35" min="10" max="1800" />
            </div>
            <div class="field" style="margin:0;">
              <label class="field-label">Idioma</label>
              <select id="novo-idioma">
                <option value="pt-br">pt-BR</option>
                <option value="en-us">en-US</option>
              </select>
            </div>
          </div>
        </div>

        <div id="bloco-entrada-tema" class="field">
          <div class="grid-2" style="gap:14px;">
            <div>
              <label class="field-label">Tema ou Pauta do Vídeo (deixe vazio se já colocou <code>roteiro.txt</code> em <code>input/</code>)</label>
              <input type="text" id="novo-tema" placeholder="Ex.: Como o anúncio da nova equipe econômica derrubou o dólar e puxou o Ibovespa" />
            </div>
            <div>
              <label class="field-label">Autor do Roteiro (quando iniciar só com Tema)</label>
              <select id="novo-provedor-texto">
                <option value="agente">Agente aberto no projeto (Padrão — pesquisa + REGRAS.md)</option>
                <option value="nvidia">Fallback API — NVIDIA Build (.env)</option>
                <option value="api">Fallback API — Servidor Local / OpenAI (.env)</option>
              </select>
            </div>
          </div>
        </div>

        <div id="bloco-entrada-roteiro" class="field hidden">
          <label class="field-label">Roteiro Estruturado (<code>roteiro.txt</code>)</label>
          <textarea id="novo-roteiro" rows="8" placeholder="titulo: Meu Documentário&#10;perfil: colagem_editorial&#10;&#10;== abertura colagem_duelo | corte 4.5s | ..."></textarea>
        </div>

        <div class="actions-center">
          <button class="btn btn-primary btn-lg" id="btn-criar-proj" onclick="criarNovoProjeto(true)">
            Criar Projeto & Iniciar Produção
          </button>
          <button class="btn btn-lg" onclick="criarNovoProjeto(false)">
            Apenas Preparar Roteiro
          </button>
        </div>
      </div>
    </section>

    <!-- ==================== TELA 2: PRODUCAO & CENAS ==================== -->
    <section id="tab-processo" class="hidden">
      <div class="hero-head">
        <span class="hero-eyebrow">Acompanhamento Incremental</span>
        <h1 id="proc-titulo">Nenhum projeto selecionado</h1>
        <p id="proc-subtitulo">Crie ou escolha um projeto para acompanhar etapas, cenas em cache e locução.</p>
      </div>

      <!-- Barra de Progresso + Stepper -->
      <div class="card">
        <div class="progress-hero">
          <div>
            <span id="proc-status-badge" class="badge b-em_producao">AGUARDANDO</span>
            <div style="margin-top:8px; font-size:13px; color:var(--muted);" id="proc-detalhe-ativo">Pronto para iniciar.</div>
          </div>
          <div style="text-align:right;">
            <div class="progress-pct-big" id="proc-pct-hero">0%</div>
          </div>
        </div>

        <div class="progress-track">
          <div class="progress-fill" id="proc-bar" style="width: 0%"></div>
        </div>

        <div class="steps-rail" id="proc-etapas-rail"></div>

        <div class="actions-center">
          <button class="btn hidden" id="btn-copiar-pedido-agente" onclick="copiarPedidoParaAgente()">
            📋 Copiar comando para o Agente escrever o roteiro
          </button>
          <button class="btn" onclick="executarPipeline('previa')">▶ Gerar / Retomar Prévia</button>
          <button class="btn btn-primary" onclick="executarPipeline('final')">★ Renderizar 100% Definitivo</button>
        </div>
      </div>

      <!-- Card ElevenLabs -->
      <div class="card" id="card-elevenlabs">
        <div class="card-header">
          <div>
            <h2 class="card-title">Locução Limpa para ElevenLabs</h2>
            <p class="card-sub">Copie o texto corrido sem tags técnicas, gere o áudio no ElevenLabs e envie aqui para sincronizar palavra a palavra.</p>
          </div>
          <div class="row-actions">
            <button class="btn" onclick="copiarLocucao()">Copiar Texto</button>
            <button class="btn" onclick="puxarAudioDeInput()">Puxar de input/</button>
            <label style="margin:0;">
              <input type="file" accept="audio/*" style="display:none" onchange="uploadAudioProjeto(this.files[0])" />
              <span class="btn btn-primary">Enviar Áudio MP3/WAV</span>
            </label>
          </div>
        </div>
        <textarea id="proc-locucao-txt" rows="4" readonly placeholder="Quando o roteiro possuir falas ou tiras, o texto limpo para locução aparecerá aqui."></textarea>
      </div>

      <!-- Segmentos por Cena -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Quadros por Segmento (Cache por Cena)</h2>
            <p class="card-sub">Editar uma cena no roteiro reconstrói apenas o clipe dela, preservando todas as demais.</p>
          </div>
          <span class="badge b-em_revisao" id="proc-resumo-cenas">0 segmentos</span>
        </div>
        <div id="proc-grid-cenas"></div>
      </div>

      <!-- Busca de Imagens Livres + Editor de Roteiro -->
      <div class="grid-2">
        <div class="card" style="margin-bottom:0;">
          <div class="card-header">
            <div>
              <h2 class="card-title">Banco de Fotos Livres</h2>
              <p class="card-sub">Acervo Local → Wikimedia Commons & Openverse (sem chave).</p>
            </div>
          </div>
          <div class="row-actions" style="margin-bottom: 14px;">
            <input type="text" id="busca-img-q" placeholder="Ex.: stock exchange, central bank..." style="flex:1;" onkeydown="if(event.key==='Enter')buscarFotosCabine()" />
            <button class="btn" onclick="buscarFotosCabine()">Buscar</button>
          </div>
          <div id="resultados-busca-img" class="scenes-grid" style="grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));"></div>
        </div>

        <div class="card" style="margin-bottom:0;">
          <div class="card-header">
            <div>
              <h2 class="card-title">Roteiro (<code>roteiro.txt</code>)</h2>
              <p class="card-sub">Edição rápida em memória com validação automática do perfil.</p>
            </div>
            <div class="row-actions">
              <select id="proc-trocar-voz" style="width:auto; padding:7px 10px; font-size:12px;">
                <option value="externo">ElevenLabs</option>
                <option value="sem_voz">Sem Voz</option>
                <option value="tts_kokoro">Kokoro</option>
                <option value="tts_magpie">Magpie</option>
              </select>
              <button class="btn btn-primary" style="padding:8px 14px;" onclick="salvarRoteiroEditado()">Salvar</button>
            </div>
          </div>
          <textarea id="proc-roteiro-txt" rows="12"></textarea>
        </div>
      </div>
    </section>

    <!-- ==================== TELA 3: REVISAO & VIDEO FINAL ==================== -->
    <section id="tab-final" class="hidden">
      <div class="hero-head">
        <span class="hero-eyebrow">Conferência Técnica & Editorial</span>
        <h1 id="fin-titulo">Revisão e Aprovação Final</h1>
        <p>Verifique o vídeo, valide as métricas automáticas do perfil e aprove para gerar o MP4 100% e descartar intermediários.</p>
      </div>

      <div class="grid-2">
        <!-- Palco do Video -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Player de Conferência</h2>
            <span class="badge b-em_revisao" id="fin-alvo-label">AGUARDANDO</span>
          </div>
          <div class="video-stage">
            <video id="fin-video" controls preload="metadata"></video>
          </div>
          <div style="margin-top: 14px; font-size: 12.5px; color: var(--muted); line-height: 1.6;" id="fin-caminhos-info"></div>
        </div>

        <!-- Painel de Qualidade -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Relatório de Qualidade</h2>
            <span id="fin-qual-badge" class="badge b-aguardando_roteiro">PENDENTE</span>
          </div>

          <div class="metrics-grid" id="fin-metricas-grid">
            <div class="metric-tile"><span>Formato</span><strong>—</strong></div>
            <div class="metric-tile"><span>Loudness (LUFS)</span><strong>—</strong></div>
            <div class="metric-tile"><span>True Peak</span><strong>—</strong></div>
            <div class="metric-tile"><span>Luminância (YAVG)</span><strong>—</strong></div>
          </div>

          <div id="fin-qual-lista"></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Curadoria de Assets & Finalização</h2>
            <p class="card-sub">Marque imagens ou sons deste projeto que merecem ir para <code>assets/</code>. Ao aprovar, <code>intermediarios/</code> é apagado mantendo apenas <code>roteiro.txt</code>, <code>originais/</code>, <code>audio_final.wav</code> e <code>manifesto.json</code>.</p>
          </div>
        </div>
        <div id="fin-assets-lista" style="margin-bottom: 18px; font-size: 13px; color: var(--muted);"></div>
        <div class="actions-center" style="margin-top: 8px;">
          <button class="btn btn-ok btn-lg" id="btn-aprovar-final" onclick="aprovarELimparProjeto()">
            ✓ Aprovar Vídeo 100% & Limpar Intermediários
          </button>
        </div>
      </div>
    </section>

    <!-- ==================== TELA 4: ACERVO & FABRICA ==================== -->
    <section id="tab-acervo" class="hidden">
      <div class="hero-head">
        <span class="hero-eyebrow">Manutenção do Estúdio</span>
        <h1>Acervo Reutilizável & Limpeza de Fábrica</h1>
        <p>Consulte as mídias curadas que barateiam novas produções ou restaure escopos específicos com segurança.</p>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Biblioteca Curada (<code>assets/indice.json</code>)</h2>
            <p class="card-sub">Consultada automaticamente antes de qualquer busca externa.</p>
          </div>
        </div>
        <div id="acervo-lista"></div>
      </div>

      <div class="card" style="border-color: rgba(248, 113, 113, 0.28);">
        <div class="card-header">
          <div>
            <h2 class="card-title">Limpeza Seletiva / Modelo de Fábrica</h2>
            <p class="card-sub">A <code>engine/</code>, os <code>perfis/</code>, as fontes OFL e seu <code>.env</code> permanecem sempre intactos.</p>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom: 18px;">
          <label class="scope-card">
            <input type="checkbox" class="chk-limpeza" value="intermediarios" checked />
            <div>
              <strong style="display:block; font-size:13.5px;">1. Intermediários e Caches</strong>
              <span style="font-size:12px; color:var(--muted);">Remove clipes <code>.mkv</code>, prévias e waves parciais mantendo projetos e outputs.</span>
            </div>
          </label>
          <label class="scope-card">
            <input type="checkbox" class="chk-limpeza" value="assets_baixados" />
            <div>
              <strong style="display:block; font-size:13.5px;">2. Assets Promovidos / Baixados</strong>
              <span style="font-size:12px; color:var(--muted);">Limpa imagens, músicas adicionadas e <code>assets/indice.json</code>.</span>
            </div>
          </label>
          <label class="scope-card">
            <input type="checkbox" class="chk-limpeza" value="projetos_e_outputs" />
            <div>
              <strong style="display:block; font-size:13.5px;">3. Projetos Pessoais, Input e Outputs</strong>
              <span style="font-size:12px; color:var(--muted);">Esvazia <code>input/</code>, <code>projetos/</code> e <code>output/</code> por completo.</span>
            </div>
          </label>
          <label class="scope-card">
            <input type="checkbox" class="chk-limpeza" value="configuracoes" />
            <div>
              <strong style="display:block; font-size:13.5px;">4. Preferências da Cabine</strong>
              <span style="font-size:12px; color:var(--muted);">Restaura <code>cabine_config.json</code> aos padrões iniciais.</span>
            </div>
          </label>
        </div>

        <div id="simular-limpeza-box" style="text-align:center; margin-bottom: 14px; font-size: 13px; color: var(--warn);"></div>

        <div class="actions-center" style="margin-top: 6px;">
          <button class="btn" onclick="rodarLimpeza(true)">Simular Espaço (Dry-Run)</button>
          <input type="text" id="input-confirmar-limpeza" placeholder="Digite CONFIRMAR_LIMPEZA" style="max-width: 240px; text-align:center;" />
          <button class="btn btn-danger" onclick="rodarLimpeza(false)">Executar Limpeza</button>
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function alternarEntradaRoteiro(modo) {
      const ehTema = modo === 'tema';
      document.getElementById('btn-modo-tema').classList.toggle('active', ehTema);
      document.getElementById('btn-modo-roteiro').classList.toggle('active', !ehTema);
      document.getElementById('bloco-entrada-tema').classList.toggle('hidden', !ehTema);
      document.getElementById('bloco-entrada-roteiro').classList.toggle('hidden', ehTema);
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
      renderizarBarraProjetos();
      renderizarAcervo();
      if (PROJETO_ATUAL_ID && ESTADO.projetos.some((p) => p.id === PROJETO_ATUAL_ID)) {
        await abrirProjeto(PROJETO_ATUAL_ID, false);
      } else if (ESTADO.projetos[0]) {
        PROJETO_ATUAL_ID = ESTADO.projetos[0].id;
        await abrirProjeto(PROJETO_ATUAL_ID, false);
      }
    }

    function renderizarInput() {
      const i = ESTADO.input;
      const todos = [
        ...i.roteiros.map((n) => ({ tipo: 'Roteiro', nome: n })),
        ...i.audios.map((n) => ({ tipo: 'Áudio', nome: n })),
        ...i.imagens.map((n) => ({ tipo: 'Imagem', nome: n })),
        ...i.outros.map((n) => ({ tipo: 'Arquivo', nome: n })),
      ];
      document.getElementById('pill-input-count').textContent = String(todos.length);
      const box = document.getElementById('resumo-input');
      if (todos.length === 0) {
        box.innerHTML =
          '<div style="font-weight:750; font-size:14px; color:var(--text);">Pasta <code>input/</code> limpa e pronta</div>' +
          '<div style="font-size:12.5px; color:var(--muted); margin-top:4px;">Arraste arquivos para cá (MP3 do ElevenLabs, <code>roteiro.txt</code> ou fotos) ou clique em "+ Adicionar Arquivos".</div>';
        return;
      }
      box.innerHTML =
        '<div style="font-weight:750; font-size:13.5px; color:var(--accent);">' + todos.length + ' arquivo(s) prontos para ingestão automática</div>' +
        '<div class="drop-chips">' +
        todos.map((a) => '<span class="file-chip"><strong style="color:var(--accent);">' + a.tipo + ':</strong> ' + a.nome + '</span>').join('') +
        '</div>';
    }

    function renderizarPerfis() {
      const g = document.getElementById('grid-perfis');
      g.innerHTML = ESTADO.perfis.map((p) => {
        const ativo = p.id === PERFIL_SELECIONADO ? 'active' : '';
        const t = p.tema;
        return '<div class="perfil-card ' + ativo + '" onclick="selecionarPerfil(\\'' + p.id + '\\')">' +
          '<div class="perfil-banner" style="background: linear-gradient(135deg, ' + t.fundo + ' 0%, ' + t.fundo_secundario + ' 100%);">' +
            '<span class="perfil-sample-chip" style="background:' + t.destaque + '; color:' + (t.eh_claro ? '#FAF7F1' : '#0B0D12') + ';">' + p.proporcao_padrao + ' • ' + p.fps_padrao + ' FPS</span>' +
            '<span class="perfil-check">✓</span>' +
          '</div>' +
          '<div class="perfil-body">' +
            '<div class="perfil-title-row">' +
              '<span class="perfil-name">' + p.nome + '</span>' +
              '<span class="mono" style="color:var(--muted);">' + p.cenas_permitidas.length + ' cenas</span>' +
            '</div>' +
            '<div class="perfil-desc">' + p.descricao + '</div>' +
          '</div>' +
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

    function renderizarBarraProjetos() {
      const barra = document.getElementById('barra-projetos');
      document.getElementById('count-projetos').textContent = String(ESTADO.projetos.length);
      if (!ESTADO.projetos.length) {
        barra.classList.add('hidden');
        return;
      }
      barra.classList.remove('hidden');
      const sel = document.getElementById('select-projeto-ativo');
      sel.innerHTML = ESTADO.projetos.map((p) => {
        const rodando = ESTADO.tarefas[p.id] ? '⟳ ' : '';
        const selected = p.id === PROJETO_ATUAL_ID ? 'selected' : '';
        return '<option value="' + p.id + '" ' + selected + '>' + rodando + p.titulo + ' (' + p.perfil + ' • ' + p.proporcao + ')</option>';
      }).join('');
      const atual = ESTADO.projetos.find((p) => p.id === PROJETO_ATUAL_ID) || ESTADO.projetos[0];
      if (atual) {
        const st = document.getElementById('strip-status-badge');
        st.className = 'badge b-' + atual.status;
        st.textContent = atual.status.replace(/_/g, ' ');
      }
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
      avisa(files.length + ' arquivo(s) adicionado(s) à pasta input/.');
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
          provedorTexto: document.getElementById('novo-provedor-texto').value || 'agente',
          roteiroTexto: document.getElementById('novo-roteiro').value.trim() || undefined,
          duracaoAlvoS: Number(document.getElementById('novo-duracao').value) || 35,
          idioma: document.getElementById('novo-idioma').value,
          autoAvancarPrevia: autoAvancar,
        };
        const res = await api('/api/projetos', { method: 'POST', body: JSON.stringify(corpo) });
        document.getElementById('novo-tema').value = '';
        document.getElementById('novo-roteiro').value = '';
        PROJETO_ATUAL_ID = res.manifesto.id;
        avisa('Projeto "' + res.manifesto.titulo + '" criado com sucesso!');
        await carregarEstado();
        irAba('processo');
      } catch (e) {
        avisa(e.message);
      } finally {
        btn.disabled = false;
      }
    }

    async function abrirProjeto(id, trocarAba) {
      if (!id) return;
      PROJETO_ATUAL_ID = id;
      renderizarBarraProjetos();
      PROJETO_DETALHE = await api('/api/projetos/' + encodeURIComponent(id));
      renderizarTelaProcesso();
      renderizarTelaFinal();
      if (trocarAba) {
        const st = PROJETO_DETALHE.manifesto.status;
        irAba(st === 'aprovado' || st === 'em_revisao' ? 'final' : 'processo');
      }
    }

    function calcularPctGeral(m) {
      const ordem = ['ingestao', 'roteiro', 'midia', 'audio', 'previa', 'qualidade', 'final'];
      let soma = 0;
      for (const k of ordem) {
        const e = m.etapas[k];
        soma += e.status === 'concluido' ? 100 : (e.progresso_pct || 0);
      }
      return Math.min(100, Math.round(soma / (m.status === 'aprovado' ? 7 : 6)));
    }

    function renderizarTelaProcesso() {
      if (!PROJETO_DETALHE) return;
      const { manifesto: m, roteiroTexto, locucaoElevenLabs, tarefaAtiva } = PROJETO_DETALHE;
      const pct = calcularPctGeral(m);
      document.getElementById('pill-proc-pct').textContent = pct + '%';
      document.getElementById('proc-pct-hero').textContent = pct + '%';
      document.getElementById('proc-titulo').textContent = m.titulo;
      document.getElementById('proc-subtitulo').textContent = 'Perfil ' + m.perfil + ' • Formato ' + m.proporcao + ' • Voz: ' + m.modo_voz;

      const badge = document.getElementById('proc-status-badge');
      badge.className = 'badge b-' + m.status;
      badge.textContent = (tarefaAtiva ? 'RODANDO: ' + tarefaAtiva.tipo : m.status).replace(/_/g, ' ');
      document.getElementById('proc-bar').style.width = pct + '%';

      const ordem = [
        ['ingestao', 'Ingestão', '1'],
        ['roteiro', 'Roteiro', '2'],
        ['midia', 'Imagens', '3'],
        ['audio', 'Áudio 48k', '4'],
        ['previa', 'Prévia', '5'],
        ['qualidade', 'Qualidade', '6'],
        ['final', 'Final 100%', '7'],
      ];
      let ultimoDetalhe = '';
      document.getElementById('proc-etapas-rail').innerHTML = ordem.map(([k, nome, num]) => {
        const e = m.etapas[k] || { status: 'pendente', progresso_pct: 0 };
        if (e.detalhe) ultimoDetalhe = nome + ': ' + e.detalhe;
        const icone = e.status === 'concluido' ? '✓' : e.status === 'pausado' ? '❚❚' : e.status === 'erro' ? '!' : num;
        return '<div class="step-pill ' + e.status + '">' +
          '<div class="step-dot">' + icone + '</div>' +
          '<div style="font-weight:750; font-size:12px;">' + nome + '</div>' +
          '<div class="mono" style="color:var(--muted); margin-top:2px; font-size:10.5px;">' + (e.progresso_pct || 0) + '%</div>' +
        '</div>';
      }).join('');
      document.getElementById('proc-detalhe-ativo').textContent = ultimoDetalhe || 'Aguardando execução.';

      const btnAgente = document.getElementById('btn-copiar-pedido-agente');
      if (btnAgente) {
        btnAgente.classList.toggle('hidden', m.status !== 'aguardando_roteiro');
      }

      document.getElementById('proc-locucao-txt').value = locucaoElevenLabs || '';
      const editor = document.getElementById('proc-roteiro-txt');
      if (document.activeElement !== editor) {
        editor.value = roteiroTexto || '';
      }
      document.getElementById('proc-trocar-voz').value = m.modo_voz;

      const segs = m.segmentos || [];
      document.getElementById('proc-resumo-cenas').textContent = segs.length + ' segmento(s)';
      const grid = document.getElementById('proc-grid-cenas');
      if (!segs.length) {
        grid.className = '';
        grid.innerHTML = '<div class="empty-state">As miniaturas de cada cena aparecerão aqui assim que a prévia iniciar.</div>';
      } else {
        grid.className = 'scenes-grid';
        const baseProj = '/f/' + m.caminhos.pasta_projeto + '/';
        grid.innerHTML = segs.map((s) => {
          const imgTag = s.miniatura
            ? '<img src="' + baseProj + s.miniatura + '?t=' + encodeURIComponent(m.atualizado_em) + '" alt="' + s.cena_id + '" />'
            : '<span>' + (m.intermediarios_limpos ? 'Intermediários limpos' : 'Aguardando render') + '</span>';
          const esc = s.escala_renderizada ? (s.escala_renderizada === 1 ? '1.0x Lossless' : s.escala_renderizada + 'x Prévia') : '—';
          return '<div class="scene-card">' +
            '<div class="scene-thumb">' + imgTag + '</div>' +
            '<div class="scene-body">' +
              '<div>' +
                '<div style="display:flex; justify-content:space-between; font-weight:800;">' +
                  '<span>' + s.cena_id + '</span>' +
                  '<span class="mono" style="color:var(--accent);">' + s.duracao_s + 's</span>' +
                '</div>' +
                '<div style="color:var(--muted); font-size:11.5px; margin:4px 0 10px;">' + s.tipo + ' • ' + esc + '</div>' +
              '</div>' +
              '<button class="btn" style="width:100%; padding:7px 10px; font-size:11.5px;" onclick="executarPipeline(\\'previa\\', \\'' + s.cena_id + '\\')">↻ Re-renderizar cena</button>' +
            '</div>' +
          '</div>';
        }).join('');
      }
    }

    function renderizarTelaFinal() {
      if (!PROJETO_DETALHE) return;
      const { manifesto: m } = PROJETO_DETALHE;
      document.getElementById('fin-titulo').textContent = m.titulo;

      const videoEl = document.getElementById('fin-video');
      const srcFinal = m.caminhos.output_final_mp4 ? '/f/' + m.caminhos.output_final_mp4 : null;
      const srcPrevia = m.caminhos.previa_mp4 ? '/f/' + m.caminhos.pasta_projeto + '/' + m.caminhos.previa_mp4 : null;
      const melhorSrc = srcFinal || srcPrevia;
      document.getElementById('fin-alvo-label').textContent = srcFinal ? 'MP4 DEFINITIVO 100%' : srcPrevia ? 'PRÉVIA DE REVISÃO' : 'SEM VÍDEO';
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
        'Projeto: <code>' + m.caminhos.pasta_projeto + '</code><br/>' +
        'Entregável: <code>' + (m.caminhos.output_final_mp4 || 'gerado em output/ na aprovação') + '</code><br/>' +
        'Intermediários: <strong>' + (m.intermediarios_limpos ? 'Limpos (apenas roteiro, originais, áudio 48k e manifesto mantidos)' : 'Em disco para edição instantânea') + '</strong>';

      const q = m.qualidade;
      const qBadge = document.getElementById('fin-qual-badge');
      const qGrid = document.getElementById('fin-metricas-grid');
      const qLista = document.getElementById('fin-qual-lista');
      if (!q) {
        qBadge.className = 'badge b-aguardando_roteiro';
        qBadge.textContent = 'PENDENTE';
        qLista.innerHTML = '<div class="empty-state">Gere a prévia ou o vídeo final para calcular as métricas técnicas.</div>';
      } else {
        qBadge.className = 'badge ' + (q.aprovavel ? 'b-aprovado' : 'b-erro');
        qBadge.textContent = q.aprovavel ? 'APROVÁVEL' : 'REQUER AJUSTE';
        const mt = q.metricas;
        qGrid.innerHTML =
          '<div class="metric-tile"><span>Resolução / FPS</span><strong>' + mt.largura + '×' + mt.altura + ' @ ' + mt.fps + '</strong></div>' +
          '<div class="metric-tile"><span>Loudness</span><strong>' + (mt.lufs_integrado !== null ? mt.lufs_integrado + ' LUFS' : 'n/d') + '</strong></div>' +
          '<div class="metric-tile"><span>True Peak</span><strong>' + (mt.true_peak_dbtp !== null ? mt.true_peak_dbtp + ' dBTP' : 'n/d') + '</strong></div>' +
          '<div class="metric-tile"><span>Luminância (YAVG)</span><strong>' + (mt.brilho_medio_yavg ?? 'n/d') + '</strong></div>';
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
        boxAssets.innerHTML = '<div class="empty-state" style="padding:18px;">Nenhuma mídia externa avulsa neste projeto (apenas fontes OFL e foley base).</div>';
      } else {
        boxAssets.innerHTML = '<div class="grid-2">' + assetsReut.map((a) => {
          const chk = a.reutilizavel ? 'checked' : '';
          const prom = a.promovido_em_assets ? '<div style="color:var(--ok); font-size:11.5px; margin-top:3px;">Salvo em ' + a.promovido_em_assets + '</div>' : '';
          return '<label class="scope-card">' +
            '<input type="checkbox" class="chk-asset-reut" value="' + a.id + '" ' + chk + ' />' +
            '<div><code>' + a.caminho_no_projeto + '</code><div style="font-size:12px; color:var(--muted); margin-top:2px;">Origem: ' + a.origem + '</div>' + prom + '</div>' +
          '</label>';
        }).join('') + '</div>';
      }
    }

    function renderizarAcervo() {
      const el = document.getElementById('acervo-lista');
      const itens = ESTADO.acervo?.itens || [];
      if (!itens.length) {
        el.className = '';
        el.innerHTML = '<div class="empty-state">Nenhum asset promovido ainda. Ao aprovar vídeos marcando boas imagens ou sons como reutilizáveis, eles aparecem aqui automaticamente.</div>';
        return;
      }
      el.className = 'scenes-grid';
      el.innerHTML = itens.map((it) => {
        const preview = it.tipo === 'imagem'
          ? '<img src="/f/' + it.caminho_relativo + '" alt="' + it.id + '" />'
          : '<span class="mono">' + it.tipo.toUpperCase() + '</span>';
        return '<div class="scene-card">' +
          '<div class="scene-thumb">' + preview + '</div>' +
          '<div class="scene-body">' +
            '<div class="mono" style="font-size:11px; word-break:break-all;">' + it.caminho_relativo + '</div>' +
            '<div style="color:var(--muted); font-size:11.5px; margin-top:5px;">' + it.licenca + ' • ' + (it.tags || []).join(', ') + '</div>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    async function copiarLocucao() {
      const txt = document.getElementById('proc-locucao-txt').value;
      if (!txt.trim()) { avisa('Não há texto de locução neste roteiro.'); return; }
      await navigator.clipboard.writeText(txt);
      avisa('Texto limpo copiado para colar no ElevenLabs!');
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
        avisa('Áudio enviado! Iniciando sincronia e prévia...');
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
        avisa('Roteiro salvo! Cenas inalteradas permanecem em cache.');
        await abrirProjeto(PROJETO_ATUAL_ID, false);
      } catch (e) { avisa(e.message); }
    }

    async function executarPipeline(ateEtapa, somenteCenaId) {
      if (!PROJETO_ATUAL_ID) { avisa('Crie ou selecione um projeto primeiro.'); return; }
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
      box.innerHTML = '<div style="font-size:12.5px; color:var(--muted);">Buscando "' + q + '"...</div>';
      try {
        const res = await api('/api/midia/buscar?q=' + encodeURIComponent(q));
        if (!res.resultados.length) {
          box.innerHTML = '<div style="font-size:12.5px; color:var(--muted);">Nenhuma foto livre encontrada.</div>';
          return;
        }
        window._ULTIMA_BUSCA_IMG = res.resultados;
        box.innerHTML = res.resultados.map((r, idx) => {
          const thumb = r.url_download.startsWith('local://') ? '/f/' + r.url_download.slice(8) : r.url_download;
          return '<div class="scene-card">' +
            '<div class="scene-thumb"><img src="' + thumb + '" alt="" /></div>' +
            '<div class="scene-body">' +
              '<div style="font-weight:700; font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">' + r.titulo + '</div>' +
              '<div style="color:var(--muted); font-size:11px; margin:3px 0 8px;">' + r.provedor + '</div>' +
              '<button class="btn" style="width:100%; padding:6px; font-size:11px;" onclick="baixarFotoParaProjeto(' + idx + ')">+ Usar no Projeto</button>' +
            '</div>' +
          '</div>';
        }).join('');
      } catch (e) {
        box.innerHTML = '<div style="color:var(--err); font-size:12.5px;">' + e.message + '</div>';
      }
    }

    async function baixarFotoParaProjeto(idx) {
      if (!PROJETO_ATUAL_ID || !window._ULTIMA_BUSCA_IMG?.[idx]) {
        avisa('Crie ou selecione um projeto antes de baixar a foto.');
        return;
      }
      try {
        const r = await api('/api/projetos/' + encodeURIComponent(PROJETO_ATUAL_ID) + '/midia', {
          method: 'POST',
          body: JSON.stringify({ item: window._ULTIMA_BUSCA_IMG[idx] }),
        });
        avisa('Foto adicionada em ' + r.caminho);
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
        avisa('Aprovação iniciada: gerando MP4 100% e limpando intermediários...');
        await carregarEstado();
      } catch (e) {
        avisa(e.message);
      } finally {
        btn.disabled = false;
      }
    }

    async function rodarLimpeza(simular) {
      const escopos = [...document.querySelectorAll('.chk-limpeza:checked')].map((c) => c.value);
      if (!escopos.length) { avisa('Selecione ao menos um escopo.'); return; }
      const confirmacao = document.getElementById('input-confirmar-limpeza').value.trim();
      try {
        const res = await api('/api/limpeza', {
          method: 'POST',
          body: JSON.stringify({ escopos, simular, confirmacao }),
        });
        const detalhes = res.por_escopo.map((e) => e.escopo + ': ' + e.arquivos + ' arq (' + fmtBytes(e.bytes) + ')').join(' • ');
        document.getElementById('simular-limpeza-box').textContent =
          (res.simulado ? 'Simulação: ' : 'Limpeza concluída: ') +
          res.total_arquivos + ' arquivo(s) (' + fmtBytes(res.total_bytes) + ') — ' + detalhes;
        if (!simular) {
          document.getElementById('input-confirmar-limpeza').value = '';
          PROJETO_ATUAL_ID = null;
          PROJETO_DETALHE = null;
          avisa('Limpeza executada!');
          await carregarEstado();
        }
      } catch (e) { avisa(e.message); }
    }

    async function copiarPedidoParaAgente() {
      if (!PROJETO_DETALHE?.manifesto) return;
      const m = PROJETO_DETALHE.manifesto;
      const cmd = 'Continue o projeto ' + m.id + ' (' + m.caminhos.pasta_projeto + '): pesquise o tema "' + (m.tema_inicial || m.titulo) + '", escreva o roteiro.txt obedecendo estritamente a perfis/' + m.perfil + '/REGRAS.md e atualize o projeto.';
      await navigator.clipboard.writeText(cmd);
      avisa('Instrução copiada! Cole no chat do seu Agente aberto no projeto.');
    }

    let ULTIMA_ASSINATURA = '';
    setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const p = await api('/api/pulso');
        if (ULTIMA_ASSINATURA && p.assinatura !== ULTIMA_ASSINATURA) {
          ULTIMA_ASSINATURA = p.assinatura;
          await carregarEstado();
        } else if (!ULTIMA_ASSINATURA) {
          ULTIMA_ASSINATURA = p.assinatura;
        }
      } catch {
        // Servidor reiniciando
      }
    }, 1800);

    carregarEstado();
  </script>
</body>
</html>`;
}
