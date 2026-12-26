# Guia do Agente: Tema ou Roteiro → Vídeo 2D Aprovado

Manual direto para produzir vídeos neste estúdio mantendo separação entre `engine/`, `perfis/` e `cabine/`.

## 1. Fluxo de Produção

1. **Conferir perfis e cenas permitidas:**
   ```bash
   npm run -s cli -- perfis
   npm run -s cli -- referencia cenas --perfil=colagem_editorial
   npm run -s cli -- referencia sons
   ```
   Leia sempre `perfis/<id>/REGRAS.md` do perfil escolhido antes de redigir um roteiro.
2. **Entradas agnósticas (`input/` ou CLI/Cabine):**
   - **Roteiro + Áudio ElevenLabs em `input/`:** basta rodar `npm run -s cli -- criar --perfil=<id> --avancar`. Os arquivos saem de `input/` para `projetos/<perfil>/<id>/originais/` (`input/` fica limpo) e a prévia já é gerada e medida.
   - **Apenas Tema (fluxo padrão com Agente aberto no projeto):** você (agente) pesquisa o tema, lê `perfis/<id>/REGRAS.md`, escreve `roteiro.txt` e cria/atualiza o projeto. O sistema gera `locucao_elevenlabs.txt` limpo e pausa em `aguardando_audio` até o usuário colocar o MP3/WAV do ElevenLabs em `input/` (ou enviar pela Cabine Web em `http://localhost:3000`, que reflete ao vivo toda mudança feita no disco pelo agente). Provedores LLM externos (`nvidia`/`api`) são apenas fallbacks opcionais.
   - **Sem Narração (Foley + Tiras) ou Fallback TTS:** passe `--sem-voz`, `--modo-voz=tts_kokoro` ou `--modo-voz=tts_magpie`.
3. **Revisar Prévia e Qualidade:**
   - `npm run -s conferir -- <id_projeto>` gera/atualiza apenas os segmentos alterados, monta `intermediarios/conferir.jpg` + `previa.mp4` e roda a avaliação automática de qualidade (`qualidade.json`).
   - Abra `intermediarios/conferir.jpg` com `read_file` para inspecionar visualmente margens, contraste e tipografia.
4. **Render Definitivo e Aprovação:**
   - `npm run -s produzir -- <id_projeto>` gera o MP4 definitivo 100% em `output/<perfil>/<id>.mp4` e deixa o projeto em `em_revisao`.
   - Somente após confirmação do usuário, `npm run -s aprovar -- <id_projeto>` promove os assets marcados para `assets/` e apaga `intermediarios/`.
   - Sempre reporte os números medidos em `qualidade` (LUFS, True Peak, YAVG, margem fala×fundo) e avise que o vídeo/áudio não foi assistido/ouvido por humano.

## 2. Formato de `roteiro.txt` (lido direto em memória)

```txt
titulo: Título Editorial Claro
perfil: documentario_escuro
formato: 16:9

# Opcional apenas para fallback TTS (@narrador não é exigido com áudio ElevenLabs ou --sem-voz):
@narrador: kokoro pm_alex | vel 1.05 | idioma pt-br

== abertura doc_abertura | dissolve 4.5s | chapeu="CAPÍTULO 01" titulo="A Arquitetura da Decisão" subtitulo="Subtítulo conciso"
narrador: Texto natural falado nesta cena.

== evidencia doc_foto_texto | dissolve 6.0s | busca_imagem="central bank building" fonte="ARQUIVO" titulo="Previsibilidade" texto="Síntese analítica enxuta."
narrador: Quando o comando fica claro, o prêmio de risco recua.
```

### Armadilhas conhecidas (evite)

- **Nunca use `|` dentro do valor de um parâmetro:** `|` separa as colunas da linha `==`. Para listas dentro de parâmetros (`itens`, `legenda_tira`), use `;`.
- **Respeite `cenas_permitidas` e `max_chars_param` de `perfis/<id>/perfil.json`:** o validador bloqueia cenas fora do perfil e emite avisos se textos ultrapassarem a zona segura.
- **Node vs Browser JSX:** `engine/` e `cabine/` rodam direto no Node com type stripping (apenas `.ts`). Componentes `.tsx` só devem ser importados a partir de `perfis/registro_cenas.ts` / `engine/video/` (empacotados pelo Webpack do Remotion). Metadados de cenas para CLI/prompt ficam em `perfis/catalogo_cenas.ts`.
- **Fontes OFL no Remotion:** carregadas via `staticFile('fontes/<arquivo>.ttf')` a partir do diretório público preparado pelo renderizador — nunca use `new URL(\`...\${var}\`, import.meta.url)` dinâmico no Webpack 5.
