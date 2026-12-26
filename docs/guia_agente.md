# Guia do agente: do tema ao vídeo aprovado

## 1. Antes de começar

1. Execute `npm run preparar -- --verificar`. Se faltar um item, execute `npm run preparar`.
2. Execute `npm run -s cli -- recados <id_projeto>`, se o projeto já existe.
3. Leia `perfis/<id>/REGRAS.md` do perfil escolhido.
4. Consulte os perfis, as cenas e os sons.

```bash
npm run -s cli -- perfis
npm run -s cli -- referencia cenas --perfil=colagem_editorial
npm run -s cli -- referencia sons
```

## 2. Projeto novo

Escreva o roteiro, valide o arquivo e crie o projeto.

```bash
npm run -s roteiro -- validar <arquivo> --perfil=<id>
npm run -s cli -- criar --perfil=<id> --roteiro=<arquivo>
```

O `criar` move os arquivos de `input/` para `projetos/<perfil>/<id>/originais/`. Ele também grava `locucao_elevenlabs.txt`.

| Voz | Como pedir | O que acontece |
|---|---|---|
| Áudio externo (ElevenLabs) | `--modo-voz=externo` | O projeto espera em `aguardando_audio`. |
| Sem narração | `--sem-voz` | Só os efeitos sonoros do perfil. |
| Voz local Kokoro | `--modo-voz=tts_kokoro` | Exige os modelos da seção 9. |
| NVIDIA Magpie | `--modo-voz=tts_magpie` | Exige `NVIDIA_API_KEY` no `.env`. |

Sem `--modo-voz`, um roteiro `colagem_editorial` sem linha `@narrador` fica sem narração.
Com o áudio já em `input/`, use `--avancar` para gerar a prévia na mesma execução.

## 3. Projeto só com tema

O comando `criar --tema="..."` deixa o projeto em `aguardando_roteiro`, com o `prompt_roteiro.txt`.

1. Pesquise o tema.
2. Escreva `roteiro.txt` na pasta do projeto.
3. Execute `npm run -s roteiro -- validar <pasta>/roteiro.txt --perfil=<id>`.
4. Execute `npm run -s roteiro -- locucao <pasta>/roteiro.txt`.
5. Grave a saída em `<pasta>/locucao_elevenlabs.txt`, em UTF-8. No PowerShell 5.1, o `>` grava UTF-16.

## 4. Áudio externo

1. Entregue o texto de `locucao_elevenlabs.txt` ao usuário.
2. Peça o áudio em `input/`. O usuário também pode enviar o áudio pela Cabine.
3. Execute `npm run -s cli -- anexar-audio <id_projeto>`.
4. Execute `npm run -s conferir -- <id_projeto>`.

## 5. Prévia e qualidade

1. Execute `npm run -s cli -- recados <id_projeto>`.
2. Execute `npm run -s conferir -- <id_projeto>`. A engine refaz só as cenas que mudaram.
3. Abra `intermediarios/conferir.jpg` e confira margens, contraste e tipografia.
4. Mostre ao usuário LUFS, True Peak, YAVG e margem fala×fundo.
5. Diga que nenhuma pessoa assistiu nem ouviu o vídeo.

Para ver uma só cena, use `--cena=<id_cena>`. A engine grava `intermediarios/previa_cena.mp4`. A prévia completa, a qualidade e o estado não mudam.

## 6. Recados do usuário

O usuário cita uma cena, o roteiro, um instante ou um arquivo na Cabine. O recado fica em `recados.md`, na pasta do projeto.

```bash
npm run -s cli -- recados                                  # abertos de todos os projetos
npm run -s cli -- recados <id_projeto>
npm run -s cli -- recados <id_projeto> --resolver=<numero>
```

Se dois perfis têm o mesmo id, use `<perfil>/<id>`. Um recado não altera o roteiro nem o vídeo.

## 7. Vídeo final e aprovação

1. Execute `npm run -s produzir -- <id_projeto>`. O vídeo sai em `output/<perfil>/<id>.mp4`.
2. Peça a confirmação do usuário.
3. Execute `npm run -s aprovar -- <id_projeto>`.

Regras da aprovação:

- Sem vídeo final, o `aprovar` gera o vídeo antes.
- Se o projeto mudou depois do vídeo final, o `aprovar` recusa. Execute `produzir` de novo.
- Se a qualidade tem falha, o `aprovar` recusa. `--forcar` ignora só essa falha, com ordem do usuário.
- A aprovação guarda os assets marcados em `assets/` e apaga `intermediarios/`.

## 8. Formato de `roteiro.txt`

```txt
titulo: Título Editorial Claro
perfil: documentario_escuro
formato: 16:9
idioma: pt-br

== abertura doc_abertura | dissolve 4.5s | chapeu="CAPÍTULO 01" titulo="A Arquitetura da Decisão" subtitulo="Subtítulo conciso"
narrador: Texto natural falado nesta cena.

== evidencia doc_foto_texto | dissolve 6.0s | busca_imagem="central bank building" fonte="ARQUIVO" titulo="Previsibilidade" texto="Síntese analítica enxuta."
narrador: Quando o comando fica claro, o prêmio de risco recua.
```

### Legenda

A legenda é escolha do usuário. Se ele ainda não disse, pergunte antes de escrever o roteiro.

- `legendas: true` no cabeçalho coloca a legenda.
- `legendas: false` no cabeçalho tira a legenda. Use só `true` ou `false`, porque qualquer outro valor desliga.
- Sem a linha, vale o padrão do perfil. Os 4 perfis atuais mostram legenda.
- `legenda_tira` é um texto de cena do `colagem_editorial`. A linha `legendas:` não controla esse texto.

### Idioma

- A linha `idioma:` define o idioma do projeto. Sem a linha, vale `pt-br`.
- Qualquer código serve, como `en-us` ou `ja`. A opção `--idioma` vence a linha.
- As vozes locais têm padrão só para alguns idiomas. Kokoro: `pt`, `en`, `es`, `fr`, `it`, `hi`, `ja` e `zh`. Magpie: `pt`, `en` e `es`.
- Para outro idioma, declare `@narrador` ou use áudio externo.
- Para fixar uma voz local, escreva no cabeçalho `@narrador: kokoro pm_alex | vel 1.05 | idioma pt-br`.

### Cuidados

- Nunca use `|` dentro do valor de um parâmetro, porque `|` separa as colunas da linha `==`. Em listas (`itens`, `legenda_tira`), use `;`.
- Respeite `cenas_permitidas` e `max_chars_param` de `perfis/<id>/perfil.json`.

## 9. Instalação opcional

Voz local Kokoro, sem chave. No Windows, use o Git Bash.

```bash
mkdir -p assets/modelos_tts
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
curl -fL "$base/kokoro-v1.0.onnx" -o assets/modelos_tts/kokoro-v1.0.onnx
curl -fL "$base/voices-v1.0.bin" -o assets/modelos_tts/voices-v1.0.bin
```

Alinhamento fino (MMS_FA) para o áudio externo. Sem ele, a engine estima o tempo de cada palavra.

```bash
# Linux
python3 -m venv .venv_ia
.venv_ia/bin/python -m pip install torch torchaudio -r requirements_ia.txt

# Windows
py -3 -m venv .venv_ia
.venv_ia\Scripts\python -m pip install torch torchaudio -r requirements_ia.txt
```

## 10. Variáveis de ambiente

Coloque as variáveis no `.env`. O modelo é o `.env.exemplo`. O `preparar`, o `studio` e o `npm test` não leem o `.env`.

| Variável | Efeito |
|---|---|
| `HS_GL` | Força o modo gráfico do render: `angle`, `swangle`, `egl`, `swiftshader` ou `vulkan`. |
| `HS_CODIFICADOR` | `gpu` usa a placa de vídeo no vídeo final. O padrão é o `libx264`. |
| `HS_CHROME` | Caminho de outro Chrome para o render. |
| `HS_NAVEGADORES` | Número de navegadores do render. Padrão: até 3. |
| `HS_CONCORRENCIA` | Quadros ao mesmo tempo em cada navegador. |
| `HS_TTS_PARALELO` | Falas do Magpie ao mesmo tempo. Padrão: 4. |
| `HS_RAIZ_DADOS` | Outra pasta para `assets/`, `input/`, `projetos/` e `output/`. |
| `HS_IA_URL`, `HS_IA_CHAVE` | API compatível com OpenAI, para o provedor `api`. |
| `NVIDIA_API_KEY` | Roteirista NVIDIA e voz Magpie. |
| `NVIDIA_TTS_FUNCTION_ID` | Outra função do Magpie. |
| `PEXELS_API_KEY` | Liga a busca de fotos no Pexels. |
| `PORT` | Porta da Cabine. Padrão: 3000. |

## 11. Regras para mudar o código

- `engine/` e `cabine/` rodam direto no Node, só com `.ts`. Os componentes `.tsx` entram por `perfis/registro_cenas.ts` e `engine/video/`.
- Carregue as fontes com `staticFile('fontes/<arquivo>.ttf')`. Nunca monte o caminho com `new URL(..., import.meta.url)`.
