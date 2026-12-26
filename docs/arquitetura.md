# Arquitetura

O sistema gera vídeos **100% 2D** (`9:16` e `16:9`) por código, no Windows e no Linux. Ele tem **3 camadas**.

```
├── engine/          # 1. núcleo técnico, sem estilo
│   ├── contratos.ts # interfaces entre perfis, pipeline, render e adaptadores
│   ├── ambiente/    # escolhe Python, modo gráfico e codificador em cada sistema
│   ├── roteiro/     # leitura, validação, idiomas, prompt e adaptadores de LLM
│   ├── audio/       # alinhamento, TTS, foley e mixagem em 48 kHz
│   ├── midia/       # acervo e busca de fotos livres
│   ├── video/       # composição 2D no Remotion
│   ├── render/      # segmentos por cena, composição do MP4 e qualidade
│   └── ciclo/       # orquestrador, manifesto, recados, aprovação e limpeza
│
├── perfis/          # 2. modelos de vídeo (regras, tema, foley, cenas 2D e exemplo)
│   ├── _base/
│   ├── colagem_editorial/
│   ├── documentario_escuro/
│   ├── arquivo_historico/
│   └── minimalista_dados/
│
├── cabine/          # 3. Cabine web (pagina/) e linha de comando
│
├── assets/          # fontes, sons, músicas, fotos e indice.json
├── input/           # fila temporária, vazia após a ingestão
├── projetos/        # <perfil>/<data_nome>/manifesto.json
└── output/          # <perfil>/<id>.mp4
```

## Instalação (`cabine/preparar.ts`)

`npm run preparar` instala os pacotes Node, o `.venv`, o `requirements.txt` e o Chrome do Remotion.
Ele só confere o Node.js, o FFmpeg e o Python do sistema. Com `--verificar`, ele não instala nada.

## Etapas do projeto (`manifesto.json`)

Cada etapa guarda `status`, `progresso_pct` e `hash_entrada`.

1. **Ingestão:** move os arquivos de `input/` para `originais/`.
2. **Roteiro:** valida o `roteiro.txt` contra o `perfil.json`. Com áudio externo ausente, o projeto para em `aguardando_audio`.
3. **Mídia:** usa as fotos do projeto e do acervo. Cena sem foto e com `busca_imagem`: busca no Wikimedia Commons, no Openverse ou no Pexels (com chave). O `manifesto.json` guarda a foto de cada cena.
4. **Áudio:** alinha o áudio externo às palavras, ou cria as falas por TTS. Depois mixa `audio_final.wav` em 48 kHz.
5. **Prévia:** renderiza cada cena em um clipe próprio e monta `intermediarios/previa.mp4`.
6. **Qualidade:** mede LUFS, True Peak, margem fala×fundo, YAVG e resolução. O projeto fica em `em_revisao`.
7. **Final:** gera `output/<perfil>/<id>.mp4` em escala 1.0.

## Render

- Cada quadro sai do navegador em JPEG 100, na prévia e no final.
- Cada cena vira um clipe H.264 CRF 0 `yuv444p` em `intermediarios/cenas/`. A engine reaproveita os clipes das cenas que não mudaram.
- A prévia usa escala 0.5 quando mais de 25 s de cenas faltam no cache de escala 1.0. Senão, usa escala 1.0.
- O vídeo final usa `libx264 -preset slow -crf 18`, com teto de 8 Mbps, BT.709 e AAC 48 kHz. Os 4 perfis não têm grão (`grao_1080p: 0`).
- A engine grava o MP4 em um arquivo temporário. Se a geração falha, o vídeo anterior continua igual.

## Prévia de uma cena

`conferir --cena=<id_cena>` grava `intermediarios/previa_cena.mp4`, com o trecho de áudio e de legendas da cena.
A prévia completa, a folha de contato, a qualidade e o estado não mudam.

## Aprovação

O vídeo final guarda uma assinatura do roteiro, da voz, do áudio, das fotos e do perfil.
O `aprovar` exige essa assinatura igual à do projeto atual e uma qualidade sem falhas. `--forcar` ignora só a qualidade.
A aprovação guarda os assets marcados em `assets/` e apaga apenas `intermediarios/`.

## Idiomas

O padrão é `pt-br`, e a engine aceita qualquer código de idioma (`engine/roteiro/idiomas.ts`).
Textos sem espaços, como japonês e chinês, são divididos em palavras por `Intl.Segmenter`.
Se a maioria das palavras usa outro alfabeto, o alinhamento é proporcional, sem o modelo fonético.

## Cabine

- Atende só em `127.0.0.1`, sem login. Ela recusa pedidos de outra origem.
- Faz uma operação por vez em cada projeto.
- A página lê `/api/pulso` e atualiza sozinha.
- Ela serve para acompanhar, ver, editar e citar. Quem cria o projeto é o agente.
- Os recados ficam em `recados.md`, na pasta do projeto (`engine/ciclo/recados.ts`).
- Cada perfil mostra o `exemplo.mp4`. O comando `gerar-exemplo` refaz o vídeo.

## Limpeza (`engine/ciclo/limpeza_fabrica.ts`)

Exige `CONFIRMAR_LIMPEZA` e aceita simulação. Tem 4 escopos:

- `intermediarios`: apaga as pastas `intermediarios/`.
- `assets_baixados`: apaga fotos e músicas do acervo e o `assets/indice.json`. Apaga também os `.wav` de `assets/sons/` que não são do foley do projeto. Mantém as fontes e o foley.
- `projetos_e_outputs`: esvazia `input/`, `projetos/` e `output/`.
- `configuracoes`: volta o `cabine_config.json` ao padrão. Nunca toca no `.env`.

As variáveis de ambiente estão no [guia do agente](guia_agente.md#10-variáveis-de-ambiente).
