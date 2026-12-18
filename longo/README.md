# Fluxo Longo (YouTube 16:9)

Teste isolado para videos longos (1920x1080, 30fps) sincronizados com audio gravado por voce.

## Como usar

1. Crie uma pasta (ex.: `longo/meu_video/`) com:
   - `roteiro.txt` (usando os blocos `=== tipo | params ===`)
   - `audio.wav` ou `audio.mp3` (opcional no rascunho; obrigatorio para sincronizar no tempo real)
   - `imagens/` (se usar `imagem_cheia` ou `imagem_texto`)

2. Confira todas as telas em segundos antes de renderizar:
   ```bash
   node longo/produzir.ts longo/teste_piloto --conferir
   ```
   Abra `longo/teste_piloto/build/conferir.jpg`.

3. Gere o MP4 final:
   ```bash
   node longo/produzir.ts longo/teste_piloto
   ```
   Saida: `longo/teste_piloto/build/final.mp4` (com audio normalizado em -16 LUFS) ou `build/video_mudo.mp4` se ainda nao houver audio.

## Modelos de tela prontos

- `capa_capitulo`: `numero`, `titulo`, `subtitulo`
- `frase_impacto`: `texto`, `destaque` (palavras em cor de destaque), `autor`, `alinhamento=centro|esquerda`
- `lista_topicos`: `titulo`, `itens="Item 1;Item 2;Item 3"`
- `dado_destaque`: `valor`, `unidade`, `rotulo`, `contexto`
- `imagem_cheia`: `imagem`, `legenda`, `fonte`, `movimento=zoom_in|zoom_out|pan_direita|pan_esquerda`
- `imagem_texto`: `imagem`, `titulo`, `texto`, `lado=esquerda|direita`

## Transicoes suaves padronizadas

- `dissolve` (crossfade + micro-escala)
- `deslizar_cima` (desliza suave de baixo para cima)
- `deslizar_lado` (desliza suave horizontal)
- `zoom_suave` (zoom sutil + fade)
- `nenhuma`
