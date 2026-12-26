# AGENTS.md

Regras para qualquer agente de IA neste projeto. O projeto não exige um agente específico.

## Fluxo principal (agente + Cabine)

Este é um estúdio de vídeos **100% 2D** (`9:16` e `16:9`), de uso local e pessoal, com código aberto.
O usuário abre o repositório no agente e pede o vídeo. **O trabalho pesado fica no agente.**
A Cabine (`http://localhost:3000`) serve para acompanhar, ver, editar e citar. Ela atualiza sozinha por `/api/pulso`.

- **Recados:** execute `npm run -s cli -- recados <id_projeto>` ao começar e antes de cada nova prévia. Depois de atender um recado, execute o mesmo comando com `--resolver=<numero>`.
- **Projeto novo:** leia `perfis/<perfil>/REGRAS.md`, pesquise o tema, escreva o roteiro e crie o projeto com `--roteiro`. Para áudio externo, junte `--modo-voz=externo`.
- **Projeto em `aguardando_roteiro`:** siga a seção 3 de `docs/guia_agente.md`.
- **Áudio:** peça ao usuário o áudio do ElevenLabs em `input/`. Depois anexe o áudio, gere a prévia e mostre os números de `qualidade`.
- **LLM externo** (`nvidia`, `api`, `agy`, `opencode`): é só uma alternativa opcional.
- **Legenda:** é escolha do usuário. Se ele ainda não disse, pergunte antes de escrever o roteiro. Use `legendas: true` ou `legendas: false` no cabeçalho.
- **Idioma:** o padrão é `pt-br`. Aceite qualquer idioma que o usuário pedir.

O projeto tem **3 camadas independentes**:

1. **`engine/`**: núcleo técnico, sem estilo. **Nunca coloque `if (perfil === ...)` na `engine/`.**
2. **`perfis/`**: modelos de vídeo fechados (`perfil.json`, `REGRAS.md` e cenas 2D). Para criar um perfil, crie uma pasta em `perfis/`, sem alterar a `engine/`.
3. **`cabine/`**: interface web local e linha de comando.

## Antes de qualquer vídeo, leia (nesta ordem)

1. `docs/guia_agente.md`: fluxo, formato do `roteiro.txt`, comandos e regras de qualidade.
2. `docs/formatos/README.md` e `perfis/<id>/REGRAS.md`: regras de cada perfil.
3. `docs/preferencias.md`: preferências do usuário.
4. `docs/arquitetura.md`: contratos, `manifesto.json` e detalhes da engine.

## Comandos

```bash
npm run preparar                                            # instala o que falta (Windows e Linux); -- --verificar só confere
npm run cabine                                              # sobe a Cabine em http://localhost:3000
npm run -s cli -- listar                                    # lista input/ e os projetos
npm run -s cli -- perfis                                    # lista os perfis
npm run -s cli -- referencia [cenas|sons] [--perfil=<id>]   # catálogo de cenas 2D e sons
npm run -s roteiro -- prompt "tema" --perfil=<id> [--idioma=<codigo>]
npm run -s roteiro -- validar roteiro.txt --perfil=<id>     # valida sem gravar
npm run -s roteiro -- locucao roteiro.txt                   # mostra o texto da locução
npm run -s cli -- criar --perfil=<id> [--roteiro=<arquivo>] [--tema="..."] [--idioma=<codigo>] [--avancar]
npm run -s cli -- anexar-audio <id_projeto> [<audio.mp3>]   # anexa o áudio (ou puxa de input/)
npm run -s cli -- recados [<id_projeto>] [--resolver=<numero>]
npm run -s cli -- gerar-exemplo --perfil=<id>               # refaz o vídeo de exemplo do perfil
npm run -s conferir -- <id_projeto> [--cena=<id_cena>]      # prévia + folha de contato + qualidade
npm run -s produzir -- <id_projeto>                         # vídeo final em output/
npm run -s qualidade -- <id_projeto>                        # LUFS, True Peak, YAVG e margem fala×fundo
npm run -s aprovar -- <id_projeto>                          # guarda assets e apaga intermediarios/
npm run -s limpar -- [--escopos=...] [--simular]            # só apaga com --confirmar=CONFIRMAR_LIMPEZA
npm test && npm run -s typecheck
```

## Regras de código

- **Foco 100% 2D:** não reintroduzir `three.js` / R3F sem pedido explícito do usuário.
- **TypeScript direto no Node (type stripping):** imports com extensão `.ts`/`.tsx`, `import type` para tipos, sem `enum`/`namespace`. O código do Node (`engine/`, `cabine/`) nunca importa `.tsx` direto. Os metadados das cenas ficam em `perfis/catalogo_cenas.ts`. Os componentes `.tsx` entram por `perfis/registro_cenas.ts`, no pacote do Remotion.
- **Animação determinística:** sempre derivada de `useCurrentFrame()` e `random(seed)` do Remotion (nunca `Math.random()` ou `Date.now()`).
- **Sem arquivos JSON gerados para roteiro:** a engine lê o `roteiro.txt` direto. O estado da produção fica só em `manifesto.json`, e o relatório técnico em `qualidade.json`.
- **Armazenamento limpo:** `input/` fica sempre vazio após a ingestão. `aprovar` apaga apenas `intermediarios/` e preserva `roteiro.txt`, `originais/`, `audio_final.wav`, `qualidade.json`, `manifesto.json` e o vídeo em `output/<perfil>/`.
- **Aprovação:** só com confirmação do usuário. O vídeo final precisa combinar com o projeto atual. `--forcar` ignora só as falhas de qualidade.
- **Segurança:** nunca ler nem exibir o conteúdo de `.env`. Nomes em `snake_case` e português.

## Não fazer

- Não versionar `projetos/`, `output/`, `input/*`, `out/`, `.mp4`, `.mkv`, `.venv`, `node_modules` ou modelos TTS.
  - Única exceção: `perfis/<id>/exemplo.mp4`, para quem baixa o projeto ver os modelos.
- Não adicionar serviços pagos ou que exigem conta sem autorização.
- Nada de música, imagem, fonte ou marca com direitos restritos: apenas fontes OFL, foley próprio e mídias livres (CC0 / Domínio Público / CC-BY com origem registrada).
- Não declarar que um vídeo está aprovado apenas porque renderizou: confira e mostre os números de `qualidade` e informe explicitamente que o vídeo/áudio não foi assistido/ouvido por humano.
