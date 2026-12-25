# Arquitetura

O sistema gera vídeos e documentários **100% 2D** (9:16 e 16:9) diretamente por código, dividido em **3 camadas estritas**:

```
estudio_historias/
├── engine/          # 1. ENGINE (núcleo técnico puro, cego a estilos)
│   ├── contratos.ts # Interfaces entre perfis, pipeline, render e adaptadores
│   ├── roteiro/     # Parser em memória, validação por perfil, prompt e adaptadores LLM
│   ├── audio/       # Alinhamento MMS_FA/proporcional (ElevenLabs + TTS), foley e mix 48 kHz
│   ├── midia/       # Acervo reutilizável (assets/indice.json) + Wikimedia/Openverse/Pexels
│   ├── video/       # Composição 2D Remotion agnóstica de perfil
│   ├── render/      # Segmentos lossless incrementais, prévia inteligente e qualidade.ts
│   └── ciclo/       # Orquestrador com manifesto.json, retomada, aprovação e limpeza de fábrica
│
├── perfis/          # 2. VIDEO PROFILES (regras estritas, tema, foley e cenas 2D)
│   ├── _base/       # Kit 2D compartilhado (fontes OFL, texturas canvas, cenas documentais)
│   ├── colagem_editorial/
│   ├── documentario_escuro/
│   ├── arquivo_historico/
│   └── minimalista_dados/
│
├── cabine/          # 3. CABINE (interface web local http://localhost:3000 + CLI)
│
├── assets/          # Acervo reutilizável (fontes/, sons/, musicas/, imagens/ + indice.json)
├── input/           # Fila temporária sempre limpa após ingestão
├── projetos/        # Estado vivo e histórico reprodutível (<perfil>/<data_slug>/manifesto.json)
└── output/          # MP4s definitivos 100% aprovados (<perfil>/<id>.mp4)
```

## Pipeline Modular e Máquina de Estados (`manifesto.json`)

Cada projeto percorre etapas independentes com `status`, `progresso_pct` e `hash_entrada` salvos a cada passo:

1. **`ingestao`**: move arquivos de `input/` (roteiro, áudio ElevenLabs, fotos) para `projetos/<perfil>/<id>/originais/`, deixando `input/` imediatamente limpo.
2. **`roteiro`**: valida `roteiro.txt` em memória contra `perfil.json`, ou elabora o roteiro a partir de um tema obedecendo ao `REGRAS.md` do perfil e extrai `locucao_elevenlabs.txt`.
   - *Pausa Agnóstica:* quando o modo de voz é `externo` (ElevenLabs) e o áudio ainda não foi enviado, o pipeline pausa automaticamente em `aguardando_audio` para aprovação do roteiro e gravação da locução.
3. **`midia`**: consulta primeiro `assets/indice.json` (custo zero); se necessário, busca imagens livres sem chave (Wikimedia Commons / Openverse, ou Pexels se `PEXELS_API_KEY` estiver configurada).
4. **`audio`**: alinha o áudio único do ElevenLabs palavra a palavra às cenas (ou sintetiza falas em cache via fallback Kokoro/Magpie), injeta o `foley_padrao` declarativo do perfil e mixa `audio_final.wav` em **48 kHz** (`-16 LUFS` com sidechain ducking e limitador True Peak).
5. **`previa`**: renderiza segmentos independentes (`intermediarios/cenas/<cena>_e<escala>_<hash>.mkv`, PNG + H.264 CRF 0 `yuv444p`) e extrai miniaturas por cena.
   - *Regra de Prévia Inteligente:* usa `escala = 0.5` apenas quando há **> 25 s** de cenas fora do cache `1.0x`. Em vídeos curtos ou quando apenas 1–2 cenas foram editadas (≤ 25 s), renderiza já em `1.0x` para reaproveitar os mesmos clipes sem perda na exportação final.
6. **`qualidade`**: mede automaticamente via `ebur128`, `ffprobe` e `signalstats` (`LUFS`, `True Peak dBTP`, margem fala×fundo, luminância `YAVG`, resolução e limites de texto do perfil), gravando `qualidade.json`. O projeto entra em `em_revisao` (render concluído ≠ vídeo aprovado).
7. **`final` & Aprovação**: garante composição 100% (`escala = 1.0`, grão `1x1` nativo do perfil, BT.709 TV range, QSV 11 Mbps ou `libx264 slow crf 16` + AAC 48 kHz) em `output/<perfil>/<id>.mp4`, promove assets marcados como reutilizáveis para `assets/` (deduplicados por SHA-1) e remove **apenas** `intermediarios/`.

## Limpeza de Fábrica (`engine/ciclo/limpeza_fabrica.ts`)

Exige confirmação explícita (`CONFIRMAR_LIMPEZA`) e suporta simulação (`dry-run`) em 4 escopos independentes:
- `intermediarios`: apaga pastas `intermediarios/` mantendo projetos, originais e outputs.
- `assets_baixados`: limpa imagens/músicas promovidas e `assets/indice.json`, preservando fontes OFL e foley sintético base.
- `projetos_e_outputs`: esvazia `input/`, `projetos/` e `output/`.
- `configuracoes`: restaura `cabine_config.json` para os padrões de fábrica (sem nunca tocar em `.env`).
