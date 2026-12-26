# AGENTS.md

Regras para qualquer agente de IA neste projeto. Nenhuma integração com um agente específico é necessária.

## Contexto e Fluxo Principal (Agente + Cabine Web)

Estúdio modular de vídeos e documentários **100% 2D** (9:16 vertical e 16:9 horizontal). **O fluxo principal de uso é o usuário abrir este repositório em qualquer Agente de IA e ir construindo os vídeos junto com o agente**, enquanto acompanha visualmente cada etapa, cena e métrica na **Cabine Web** (`http://localhost:3000`, que sincroniza sozinha em tempo real via `/api/pulso` sempre que `manifesto.json` ou `input/` mudam no disco):
- Se o usuário iniciar um projeto pela Cabine apenas com um **Tema**, o projeto fica em `aguardando_roteiro` em `projetos/<perfil>/<id>/`: você (agente) pesquisa o tema, lê `perfis/<perfil>/REGRAS.md`, escreve o `roteiro.txt` validado e roda `atualizarRoteiroProjeto` (ou salva e valida via CLI), entregando `locucao_elevenlabs.txt` para o ElevenLabs.
- Assim que o usuário colocar o áudio do ElevenLabs em `input/` (ou enviar pela Cabine), anexe/avance a prévia e mostre os números de `qualidade`. As chamadas de LLM externas (`nvidia` / `api`) existem **apenas como fallback** opcional.

A aplicação é organizada rigorosamente em **3 camadas independentes**:
1. **`engine/`** — Núcleo técnico agnóstico de estilos (parser em memória, contratos plugáveis, alinhamento de áudio externo ElevenLabs + fallback TTS, mixagem 48 kHz, render incremental por segmento com prévia inteligente, validação automática de qualidade e limpeza seletiva de fábrica). **Nunca coloque `if (perfil === ...)` na `engine/`.**
2. **`perfis/`** — Video Profiles fechados e previsíveis (`perfil.json` + `REGRAS.md` estrito + cenas 2D). Novos perfis são adicionados criando uma pasta em `perfis/` sem alterar a `engine/`.
3. **`cabine/`** — Interface web local moderna (`http://localhost:3000`) e CLI unificado.

## Antes de qualquer vídeo, leia (nesta ordem)

1. `docs/guia_agente.md`: fluxo completo `input/ -> projetos/ -> output/`, formato do `roteiro.txt`, pausa para ElevenLabs e regras de qualidade.
2. `docs/formatos/README.md` e `perfis/<id>/REGRAS.md`: regras limitantes de cada perfil.
3. `docs/preferencias.md`: histórico criativo e preferências do usuário.
4. `docs/arquitetura.md`: contratos, máquina de estados (`manifesto.json`) e detalhes da engine.

## Comandos

```bash
npm run cabine                                              # sobe a Cabine Web moderna em http://localhost:3000
npm run -s cli -- perfis                                    # lista perfis disponíveis
npm run -s cli -- referencia [cenas|sons] [--perfil=<id>]   # catálogo de cenas 2D e sons
npm run -s roteiro -- prompt "tema" --perfil=<id>           # instruções estritas do perfil para chat externo
npm run -s roteiro -- validar roteiro.txt --perfil=<id>     # valida sintaxe e limites do perfil sem gravar
npm run -s cli -- criar --perfil=<id> [--tema="..."]        # cria projeto (ingere e limpa input/ automaticamente)
npm run -s cli -- anexar-audio <id_projeto> [<audio.mp3>]   # anexa áudio ElevenLabs (ou puxa de input/)
npm run -s conferir -- <id_projeto> [--cena=<id_cena>]      # prévia incremental + folha de contato + qualidade.json
npm run -s produzir -- <id_projeto>                         # MP4 definitivo 100% lossless + qualidade.json
npm run -s qualidade -- <id_projeto>                        # exibe métricas LUFS, True Peak, YAVG e margem fala×fundo
npm run -s aprovar -- <id_projeto>                          # promove assets reutilizáveis e apaga intermediarios/
npm run -s limpar -- [--escopos=...] [--simular]            # limpeza seletiva / modelo de fábrica
npm test && npm run -s typecheck
```

## Regras de código

- **Foco 100% 2D:** não reintroduzir `three.js` / R3F sem pedido explícito do usuário.
- **TypeScript direto no Node (type stripping):** imports com extensão `.ts`/`.tsx`, `import type` para tipos, sem `enum`/`namespace`. Código executado no Node (`engine/`, `cabine/`) nunca importa `.tsx` diretamente (metadados de cenas ficam em `perfis/catalogo_cenas.ts`; componentes React `.tsx` ficam em `perfis/registro_cenas.ts`, carregado pelo bundle do Remotion).
- **Animação determinística:** sempre derivada de `useCurrentFrame()` e `random(seed)` do Remotion (nunca `Math.random()` ou `Date.now()`).
- **Sem arquivos JSON gerados para roteiro:** `roteiro.txt` é lido direto em memória; o estado da produção vive exclusivamente em `manifesto.json` e o relatório técnico em `qualidade.json`.
- **Armazenamento limpo:** `input/` fica sempre vazio após ingestão; `aprovar` apaga apenas `intermediarios/`, preservando `roteiro.txt`, `originais/`, `audio_final.wav`, `qualidade.json`, `manifesto.json` e o entregável em `output/<perfil>/`.
- **Segurança:** nunca ler nem exibir o conteúdo de `.env`. Nomes em `snake_case` e português.

## Não fazer

- Não versionar `projetos/`, `output/`, `input/*`, `out/`, `.mp4`, `.mkv`, `.venv`, `node_modules` ou modelos TTS.
- Não adicionar serviços pagos ou que exigem conta sem autorização.
- Nada de música, imagem, fonte ou marca com direitos restritos: apenas fontes OFL, foley próprio e mídias livres (CC0 / Domínio Público / CC-BY com origem registrada).
- Não declarar que um vídeo está aprovado apenas porque renderizou: confira e mostre os números de `qualidade` e informe explicitamente que o vídeo/áudio não foi assistido/ouvido por humano.
