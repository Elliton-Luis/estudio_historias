# Arquitetura

Nao ha editor humano nem programa de edicao (Premiere, CapCut...). O video inteiro sai do codigo:

| programa | papel |
|---|---|
| Node.js + TypeScript | orquestra tudo (`src/cli/produzir.ts`): le o roteiro, calcula a timeline, chama as outras etapas |
| Remotion (React) + Chrome headless | desenha cada quadro das cenas (2D em SVG/HTML, 3D com three.js) e grava os clipes mudos |
| NVIDIA Magpie (API) / Kokoro (local) | sintetizam as falas (TTS) |
| ffmpeg | efeitos de voz, normalizacao, mixagem (sidechain), legendas ASS e junta video + audio no mp4 |
| Python + numpy | gera efeitos sonoros (`sfx.py`), musica procedural (`musica.py`) e efeitos de voz especiais (vocoder) |

## Etapas (cada uma so depende da saida da anterior)

| Etapa | Arquivo | Saida | Cache |
|---|---|---|---|
| Carregar | `src/roteiro/carregar.ts` | episodio completo (elenco + cenas/) | — |
| Validar | `src/roteiro/validar.ts` | lista de erros | — |
| Falas | `src/audio/tts.py` + `motores/*.py` + `efeitos_voz.py` | `build/falas/*.wav`, `falas.json` | hash de texto+voz+efeito |
| Sons | `src/audio/sfx.py` | `assets/sons/*.wav` -> `build/sons/` | arquivo existente |
| Timeline | `src/pipeline/timeline.ts` | `build/timeline.json` | — |
| Mixagem | `src/pipeline/mixagem.ts` | `build/audio.wav` (falas normalizadas a -16 LUFS em `build/falas_norm/`; musica, ambiente e efeitos abaixam sob a voz) | refeita sempre (segundos) |
| Conferencia | `src/cli/volume.ts` | relatorio fala x fundo | — |
| Video | `src/pipeline/render.ts` | `build/cenas/<id>_<hash>.mkv` (mudo, PNG + H.264 CRF 0 `yuv444p` sem perda, sem grão em baixa resolução) | hash da cena + codigo usado |
| Final | `render.ts > juntar` | `<serie>_epNN.mp4` (QSV 11 Mbps ou `x264 slow crf 16` BT.709 TV range, com grão nativo 1080p `1x1` pós-ampliação) | concat e recodificação com upscale/grão/legendas |

## Video (`src/video/`)

```
index.ts / raiz.tsx   composicoes: "episodio" (render) + pastas do Studio (pecas, episodios)
episodio.tsx          cenas em <Sequence> com <Transicao>, efeitos, legendas, audio (preview)
cenas/<tipo>.tsx      uma cena por arquivo: export default + export const exemplo
cenas/registro.ts     mapa tipo -> modulo
componentes/          efeitos.tsx (grao/vinheta), legendas.tsx, transicao.tsx, vhs.tsx (por cena),
                      analogico.tsx (fita velha global: P&B ou cor, aberracao, CRT, OSD), observador.tsx (criatura 2D)
three/                blocos 3D: corredor, porta_corredor, luz_teto, vulto, camera_trilho, texturas
lib/params.ts         PropsCena, Exemplo, leitores de params
lib/planos.ts         planoAtual(): cortes de camera dentro da cena
gerado/catalogo.json  episodios processados (gerado; nao versionar)
```

Regras: toda animacao vem de `useCurrentFrame()`; aleatoriedade so com `random(seed)`;
texturas sao geradas em canvas com cache (nenhum arquivo externo).

## Desempenho (medido em 2026-11-20, video de 62 s, 13 cenas, do zero)

| etapa | antes | agora | como |
|---|---|---|---|
| falas (12) | 21 s | 5 s | API em paralelo (4) + efeitos em paralelo; alinhamento das palavras roda junto com o video |
| video | 67 s | 35-42 s | 3 navegadores renderizando cenas ao mesmo tempo (o Chrome nao escala com abas no mesmo navegador) |
| final | 14 s | 8 s | codificador Intel QSV (`h264_qsv` a 11 Mbps, BT.709 TV range) + grão `1x1` nativo pós-ampliação; sem QSV cai no `libx264 -preset slow -crf 16` (`-tune grain` quando `grao >= 0.1`) |
| total | ~107 s | ~60 s | |

**Qualidade de codificação (aprovado em 2026-12-19):** os clipes intermediários em `render.ts` usam `imageFormat: 'png'` + H.264 `CRF 0` (`yuv444p` sem perda) sem renderizar o `<feTurbulence>` de grão na resolução reduzida (`1/pixel`). O grão entra apenas no `juntar()` em `1080x1920` (`noise=c0s=...:allf=t+u`) após `scale=...:flags=neighbor` e antes das legendas `.ass`, elevando o VMAF pós-TikTok de ~65 para ~76 em analog horror e de ~76 para ~95 em pixel art sem perda de velocidade.

Ajustes por variavel de ambiente: `HS_NAVEGADORES` (padrão até 3, se houver CPUs e cenas suficientes),
`HS_CONCORRENCIA` (até 4 abas por navegador por padrão), `HS_TTS_PARALELO` (padrão 4), `HS_CODIFICADOR=cpu` (força x264).
O bundle de exportação inclui apenas a composição de render, sem o catálogo do Studio e sem copiar os áudios e clipes de `build/`.
Ja medido e descartado: mais abas por navegador (nao acelera), `--gl=vulkan|egl|swangle` (igual ou muito mais lento).
Custo conhecido: o filtro de fita (`efeitos.analogico`) deixa a cena ~25% mais lenta.

O que mais economiza tempo no dia a dia e o cache: mudar uma fala refaz so ela; mudar uma cena refaz so o clipe;
mexer em som/volume refaz so a mixagem (segundos). Use `--cena=<id>` para testar uma cena e `conferir` (~10 s) antes de produzir.

## Como estender

- **Cena nova**: `src/video/cenas/<tipo>.tsx` com `export default` e `export const exemplo`
  (+ bloco `// params:` documentando os parametros, lido pelo painel). Registre em `registro.ts`.
- **Bloco 3D**: `src/video/three/`. Textura nova: funcao em `texturas.ts` (cacheada por nome).
- **Motor de voz**: `src/audio/motores/<motor>.py` lendo `trabalhos.json` e gravando cada `saida`;
  registre o venv em `MOTORES` (`tts.py`) e o nome em `MOTORES_TTS` (`tipos.ts`).
- **Efeito de voz**: cadeia ffmpeg em `EFEITOS` ou funcao numpy em `EFEITOS_PY` (`efeitos_voz.py`), com um comentario
  acima (vira a descricao no painel) e o nome em `EFEITOS_VOZ` (`tipos.ts`).
- **Som**: funcao com docstring em `sfx.py` registrada em `EFEITOS`, ou um .wav em `assets/sons/`.

## Proximos passos

1. Ativar o motor qwen (driver Intel) e testar vozes descritas.
2. Personagens .glb (Mixamo) no lugar das figuras de primitivas.
3. Pos-processamento 3D (bloom nas luzes).
4. Botao no painel para renderizar uma cena.
