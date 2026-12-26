# Estúdio de Histórias — Engine 2D Modular

Engine local de vídeos e documentários **100% 2D** (Shorts `9:16` e Longos `16:9`), construída em **3 camadas desacopladas**:

- **`engine/`** — Núcleo técnico puro (leitura/validação de roteiro em memória, sincronia palavra a palavra de áudio externo **ElevenLabs** + fallback TTS Kokoro/NVIDIA Magpie, busca de imagens livres sem chave, renderização incremental por segmentos lossless com prévia inteligente, validação automática de qualidade e limpeza seletiva de fábrica).
- **`perfis/`** — Pacotes visuais e editoriais fechados (`colagem_editorial`, `documentario_escuro`, `arquivo_historico`, `minimalista_dados`), cada um com `perfil.json` e `REGRAS.md` estrito.
- **`cabine/`** — Painel Web moderno rodando em `http://localhost:3000` + CLI unificado.

## Instalação

Requisitos: **Node.js 22.18+**, **Python 3.11+** e **FFmpeg** no `PATH`.

```bash
npm run preparar                 # instala o que falta no Windows e no Linux
npm run preparar -- --verificar  # só confere
```

*(Opcional — Fallback TTS local Kokoro sem chave)*:
```bash
mkdir -p assets/modelos_tts
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
curl -fL "$base/kokoro-v1.0.onnx" -o assets/modelos_tts/kokoro-v1.0.onnx
curl -fL "$base/voices-v1.0.bin" -o assets/modelos_tts/voices-v1.0.bin
```

*(Opcional — Alinhamento fonético MMS_FA para sincronia fina de áudio externo)*:
```bash
# Linux
python3 -m venv .venv_ia
.venv_ia/bin/python -m pip install torch torchaudio -r requirements_ia.txt

# Windows
py -3 -m venv .venv_ia
.venv_ia\Scripts\python -m pip install torch torchaudio -r requirements_ia.txt
```

## Uso Rápido — Cabine Web (`localhost`)

```bash
npm run cabine
# Abra http://localhost:3000
```

Na Cabine você conta com 4 visões diretas:
1. **Criar Vídeo:** solte arquivos na pasta `input/` (ou envie pelo navegador), escolha o **Perfil**, proporção (`9:16` ou `16:9`) e origem da voz (**ElevenLabs**, **Sem Narração / Foley**, ou **Fallback TTS**). Ao iniciar, `input/` volta a ficar limpo automaticamente.
2. **Processo & Cenas:** acompanhe `%` de cada etapa, copie o texto limpo para o ElevenLabs quando o projeto pausar em `aguardando_audio`, veja as miniaturas de cada cena, busque fotos livres sem chave (Wikimedia Commons / Openverse) e edite `roteiro.txt` reconstruindo apenas a cena alterada.
3. **Vídeo Final & Qualidade:** assista à prévia ou ao MP4 100%, confira o checklist automático (`LUFS`, `True Peak`, margem fala×fundo, luminância `YAVG`, sincronia), escolha quais imagens/sons salvar em `assets/` e clique em **Aprovar & Limpar Intermediários**.
4. **Acervo & Fábrica:** navegue pelos assets reutilizáveis e execute a **Limpeza de Fábrica** com simulação prévia (`dry-run`) e escopos independentes.

## Uso Rápido — CLI

```bash
# 1. Testar exemplo pronto em Colagem Editorial (9:16, sem voz, foley tátil automático):
cp exemplos/colagem_editorial.txt input/
npm run -s cli -- criar --perfil=colagem_editorial --sem-voz --avancar

# 2. Listar projetos, ver relatório de qualidade e aprovar (gera MP4 100% em output/ e limpa intermediários):
npm run -s cli -- listar
npm run -s qualidade -- <id_projeto>
npm run -s aprovar -- <id_projeto>

# 3. Fluxo com Tema -> Texto p/ ElevenLabs -> Áudio Externo:
npm run -s roteiro -- prompt "Como a taxa de juros esfria a inflação" --perfil=documentario_escuro --formato=16:9
# Após colocar o áudio do ElevenLabs em input/:
npm run -s cli -- anexar-audio <id_projeto>
npm run -s produzir -- <id_projeto>

# 4. Simular Limpeza de Fábrica (dry-run):
npm run -s limpar -- --simular
```

## Testes e Verificação de Tipos

```bash
npm test && npm run typecheck
```
