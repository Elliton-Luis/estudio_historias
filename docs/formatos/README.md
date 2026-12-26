# Perfis de Vídeo 2D (Video Profiles)

Cada perfil vive em `perfis/<id>/` com seu contrato técnico (`perfil.json`) e suas diretrizes editoriais estritas (`REGRAS.md`). Novos perfis podem ser adicionados criando uma nova pasta em `perfis/` sem modificar a `engine/`.

| Perfil (`id`) | Proporção padrão | Identidade visual e quando usar | Regras estritas |
|---|---|---|---|
| `colagem_editorial` | `9:16` (aceita `16:9`) | Mesa analógica de papel (`#F1ECE1` / `#FAF7F1`), recortes, carimbos, balança/gráficos, `Archivo` + `DM Serif Display` e foley tátil automático (com ou sem voz). Veja também [colagem_editorial.md](colagem_editorial.md). | `perfis/colagem_editorial/REGRAS.md` |
| `documentario_escuro` | `16:9` (aceita `9:16`) | Documentário cinematográfico escuro (`#0B0D12`) com destaque ouro (`#E8B949`), `Barlow Condensed` + `Oswald` + `EB Garamond` e fotos com Ken Burns suave. | `perfis/documentario_escuro/REGRAS.md` |
| `arquivo_historico` | `16:9` (aceita `9:16`) | Dossiê investigativo sobre mesa escura (`#171411`), fotografias em ficha creme (`#E6DEC8`), `Cinzel` + `Special Elite`. | `perfis/arquivo_historico/REGRAS.md` |
| `minimalista_dados` | `9:16` (aceita `16:9`) | Grade técnica escura (`#0E1318`) com destaque ciano (`#38BDF8`), `Archivo` + `IBM Plex Mono`, foco em indicadores, economia e tecnologia. | `perfis/minimalista_dados/REGRAS.md` |

Cada perfil tem um vídeo de exemplo em `perfis/<id>/exemplo.mp4`. A Cabine mostra o vídeo em `Modelos`.

Os formatos de analog horror ainda não têm perfil neste projeto.
