# Formato: analog horror (validado em 2026-11-20)

Transmissao de emergencia em fita VHS velha, preto e branco, pictogramas 2D simples, lista de instrucoes
do tipo "Se voce perceber X, nao faca Y, faca isso". Molde: `series/avisos_noturnos/ep01/roteiro.txt`
(copie e troque so a historia). Fluxo geral em `docs/guia_agente.md`.

## Fixo
- `estilo: analog_horror` (P&B, distorcao de fita global, legenda mono, musica tensa baixa, transicao glitch).
- `trilha: drone .05`. Duracao 50-60 s, 12-14 cenas.
- **Voz (robotica, permitida so em terror/analog horror):** `@aviso: magpie PT-BR.Diego | grave+monotono_suave+robotico | #f2f2f2 | vel 1.1`;
  susto: `@voz: =aviso | grave+monotono_suave+robotico+distorcido | #ffffff | tremor`.

## Estrutura
1. `noite close=true olhos_abrem=.3 olhar=camera distorcao=.6` + `gancho:` curto. Fala 1 = a regra completa.
2. `alerta` de abertura: `cabecalho="ALERTA NOTURNO Nº <n>" icone=alerta numero=""` + `~ alerta_emergencia 0 v.3`.
   Fala oficial e fria ("Este e um aviso do Sistema de Alerta Noturno...").
3. Alternar 3-4 vezes: `alerta numero=N texto="ACAO CURTA" rodape="detalhe"` -> cena ilustrando (`noite` / `janela`).
   Instrucoes no imperativo, frases curtas; cada uma revela um detalhe perturbador. A ameaca cresce a cada volta
   (`lua_aproxima`, `distorcao` maior, musica m.3 -> m.45).
4. Cena `m0` com `~ estatica 0 v.12 dcena` (silencio antes do susto).
5. Susto: `flash m.6 | distorcao=1 ...` + `impacto` + `distorcao_fita`; a voz diz a excecao que torna tudo inutil.
6. Fim: `alerta invertido=true cabecalho="FIM DA TRANSMISSÃO" texto="<ameaca final>" distorcao=.4 m0`
   + `~ tom_teste 0 v.15 dcena`, rodape com chamada ("PARTE 2 · COMENTE SE...").

## Pecas
- Cenas: `alerta` (cartela), `noite` (lua com rosto, pessoa de palito, casa, arvores), `janela` (cortinas, silhueta),
  e tambem `panfleto`, `institucional`, `sala_escura` (ver fita_encontrada). Ameaca nova? variacao com params, P&B e traco simples.
- Sons: `alerta_emergencia`, `distorcao_fita`, `tom_teste`, `estatica`, `impacto`, `passos`, `rangido`.

> Personagens alem do narrador: vozes puras de `docs/vozes.md`.
