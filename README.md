# estudio_historias

Transforma um roteiro de texto em vídeo vertical (1080×1920), com cenas 2D/3D, narração, legendas, efeitos e trilha. Qualquer IA que consiga devolver texto pode escrever o roteiro. O estúdio gera o MP4 no seu computador, sem depender do chat ou de uma API de vídeo.

## Pipeline

```
estilo + elenco.json + episodio.json + cenas/*.json
   │ validar
   ├─► falas (TTS + efeitos de voz + tempo de cada palavra)   cache por fala
   ├─► sons (sintetizados ou arquivos proprios)
   ├─► timeline.json (tudo em frames)
   ├─► musica.wav (compositor procedural, segue a intensidade das cenas)
   ├─► audio.wav (mixagem; a musica abaixa quando alguem fala)
   ├─► clipes por cena (Remotion + three.js)                   cache por cena
   └─► mp4 final (junta clipes e áudio, amplia e imprime as legendas)
```

## Instalação

Na raiz do repositório, use **Node.js 22.18+**, **Python 3.12+**, `curl` e **FFmpeg no PATH** (com `libx264` e filtro `ass`). Instale a fonte DejaVu Sans para as legendas. Os comandos abaixo são para Linux/macOS; no Windows, use WSL2.

No Ubuntu/Debian: `sudo apt install python3-venv ffmpeg curl fonts-dejavu-core`. Node.js pode ser instalado com seu gerenciador de versões.

```bash
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
mkdir -p assets/modelos_tts
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
curl -fL "$base/kokoro-v1.0.onnx" -o assets/modelos_tts/kokoro-v1.0.onnx
curl -fL "$base/voices-v1.0.bin" -o assets/modelos_tts/voices-v1.0.bin
```

O Remotion baixa o navegador de render no primeiro uso. Se o download automático falhar, use um Chrome/Chromium instalado (`export HS_CHROME=/caminho/para/chromium`). Depois da instalação, renderizar com Kokoro não exige chave nem internet.

## Primeiro vídeo, sem IA

```bash
episodio=$(npm run -s roteiro -- importar exemplos/roteiro.txt)
npm run -s produzir -- "$episodio"
```

Para testar direto o perfil **`colagem_editorial`** (documentário em colagem de papel com textura real de fibra, tipografia OFL inclusa em `assets/fontes/`, gráficos/balança/carimbos e foley tátil automático — funciona até sem instalar modelos de voz):

```bash
episodio=$(npm run -s roteiro -- importar exemplos/colagem_editorial.txt --estilo=colagem_editorial --sem-voz)
npm run -s produzir -- "$episodio"
```

O caminho do MP4 aparece no terminal. Edite o `roteiro.txt` dentro da pasta do episódio e rode `produzir` de novo para reaproveitar as falas e cenas cujo conteúdo não mudou.

## Criar com qualquer chat ou agente

1. Gere o prompt (por exemplo, no perfil validado `colagem_editorial`, com narração Kokoro ou `--sem-voz` apenas com foley e tiras de papel):
   ```bash
   # Documentário em colagem editorial (com foley + tiras de papel, sem voz):
   npm run -s roteiro -- prompt "Dólar recua e Ibovespa sobe após anúncio econômico" --estilo=colagem_editorial --segundos=25 --sem-voz

   # Ou com narração local Kokoro:
   npm run -s roteiro -- prompt "Por que o Banco Central sobe a taxa Selic?" --estilo=colagem_editorial --segundos=30
   ```
2. Cole o resultado em **qualquer IA** (Claude, ChatGPT, Gemini, Qwen, DeepSeek, Ollama...). Salve a resposta como `resposta.txt`. Um agente com acesso ao repositório pode fazer isso seguindo [AGENTS.md](AGENTS.md) e [docs/formatos/colagem_editorial.md](docs/formatos/colagem_editorial.md).
3. Importe e renderize com o mesmo estilo escolhido:

   ```bash
   episodio=$(npm run -s roteiro -- importar resposta.txt --estilo=colagem_editorial --sem-voz)
   npm run -s produzir -- "$episodio"
   ```

Se o roteiro for rejeitado, mande os erros ao chat e peça a correção do texto completo. `validar` verifica sem gravar; `validar -` e `importar -` aceitam entrada padrão. O modo portátil usa as cenas do catálogo, áudio procedural e Kokoro local em português do Brasil ou inglês americano (`--idioma=en-us` no `prompt` ou `gerar`). `--estilo` é opcional e o padrão é `neutro`. `npm run -s roteiro -- --help` lista os estilos e opções.

## Automatizar com uma API de chat

Para Ollama, LM Studio ou outro servidor que implemente `POST /chat/completions` no formato OpenAI, copie `.env.exemplo` para `.env` e configure `HS_IA_URL` (ex.: `http://localhost:11434/v1`), `HS_IA_MODELO` e, se necessário, `HS_IA_CHAVE`. O modelo precisa devolver texto no campo `choices[0].message.content`.

```bash
episodio=$(npm run -s roteiro -- gerar "Como funciona um relógio de sol?" --estilo=documentario_pixel)
npm run -s produzir -- "$episodio"
```

`npm run criar` também oferece um menu para APIs compatíveis, NVIDIA Build, Antigravity (`agy`) e OpenCode. `agy` e `opencode` precisam estar instalados e autenticados. Se um provedor não expõe uma API compatível, use o fluxo por texto.

### Extras opcionais

- **Vozes NVIDIA (Magpie):** `.venv/bin/python -m pip install nvidia-riva-client` e configure `NVIDIA_API_KEY` no `.env`.
- **Legendas sincronizadas + motor qwen** (venv `.venv_ia`):
  ```bash
  python3 -m venv .venv_ia
  .venv_ia/bin/pip install torch torchaudio --index-url https://download.pytorch.org/whl/xpu
  .venv_ia/bin/pip install -r requirements_ia.txt
  ```
  O alinhamento de palavras roda na CPU. O motor qwen precisa tambem de `sudo pacman -S intel-compute-runtime level-zero-loader`.
- **Biblioteca de áudio:** `npm run -s biblioteca -- baixar <categoria>`. A biblioteca baixada, os episódios locais e os arquivos gerados ficam fora do Git.

## Uso

```bash
npm run painel                                                # http://localhost:3000 (+ Studio :3001)
npm run produzir -- series/<serie>/<ep>                       # video (so refaz o que mudou)
npm run produzir -- series/<serie>/<ep> --cena=<id>           # so uma cena
npm run conferir -- series/<serie>/<ep>                        # folha de contato (1 imagem) em ~10s
npm run volume -- series/<serie>/<ep>                          # compara voz e fundo quando há pausas suficientes
npm run referencia                                            # cola de cenas, sons, efeitos, estilos
npm run biblioteca -- genero terror                           # trilhas e sons CC0 por genero (-- baixar para buscar mais)
npm test
```

Se o 3D sair preto: `--gl=swangle`. Se faltar memória: `HS_NAVEGADORES=1 HS_CONCORRENCIA=2 npm run produzir ...`.

## Estrutura

```
estilos/       um arquivo por estilo (visual 3D, legenda, transicao, musica, dinamica)
series/        <serie>/elenco.json, <serie>/<ep>/{episodio.json, cenas/, build/}
src/roteiro/   tipos, validacao, carregar.ts (estilo + elenco + episodio + cenas)
src/audio/     tts.py, motores/, efeitos_voz.py, alinhar.py, sfx.py, musica.py
src/pipeline/  timeline, audio, musica, mixagem, render (por cena), catalogo
src/video/     Remotion: episodio, cenas/, componentes/ (legendas, transicao, dinamica), three/ (tela3d, blocos, texturas)
src/painel/    painel local
assets/        sons/, vozes/, modelos_tts/
```

Para agentes de IA: [AGENTS.md](AGENTS.md) e [guia do agente](docs/guia_agente.md).
Detalhes tecnicos: [docs/formato_episodio.md](docs/formato_episodio.md) e [docs/arquitetura.md](docs/arquitetura.md).

## Dependências e mídias

O renderizador usa [Remotion](https://www.remotion.dev/docs/license), que tem termos de licença próprios. A tabela abaixo indica as origens das mídias usadas pelo projeto.

| item | origem | licenca |
|---|---|---|
| musica | `src/audio/musica.py` (composta por codigo) | propria |
| efeitos sonoros | `src/audio/sfx.py` (sintetizados) | propria |
| texturas, cenas, personagens | codigo do projeto | propria |
| fonte | DejaVu | livre (Bitstream Vera / dominio publico) |
| voz kokoro | Kokoro-82M | Apache 2.0 |
| voz magpie | NVIDIA Build (API) | conferir os termos de uso da NVIDIA para uso comercial |
| voz qwen | Qwen3-TTS | Apache 2.0 |

## Historico

- 2026-11-20: v6, guia para qualquer agente (docs/guia_agente.md, preferencias, formatos), conferencia de volume,
  normalizacao por fala, filtro de fita analogica, cenas de analog horror, laboratorio e fita encontrada.

- 2026-11-20: v1, estrutura modular e episodio piloto.
- 2026-11-20: v2, motores de voz, efeitos de voz e efeitos sonoros.
- 2026-11-20: v3, uma cena por arquivo, render por cena com cache, mixagem separada, painel local.
- 2026-11-20: v5, roteiro compacto (roteiro.txt), render em 1/pixel com ampliacao nearest (retro e ~2x mais rapido),
  legendas nitidas via ASS no ffmpeg (fora do cache das cenas), navegador unico, folha de contato, gancho,
  biblioteca de sons/musicas CC0, skill nova-historia, tempos por etapa.
- 2026-11-20: v4, projeto renomeado de horror_shorts para estudio_historias (generico); estilos;
  modo 3D PS2; musica procedural; legendas corridas com tempo real das palavras; tremor e zoom; cortes de camera.
