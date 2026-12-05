# Guia do agente: ideia -> video

Manual completo para qualquer IA (Claude, opencode, Codex, Gemini...) produzir videos neste projeto
com a mesma qualidade. Leia inteiro antes do primeiro video. Ordem de leitura:

1. este arquivo (fluxo, formato do roteiro, regras de qualidade, armadilhas)
2. `docs/formatos/README.md` se o pedido combinar com um dos formatos
3. `docs/preferencias.md` apenas para sessões que sigam as séries originais
4. `docs/arquitetura.md` so se for mexer no codigo

## 1. Fluxo

**Roteiro portátil:** use `npm run -s roteiro -- prompt "ideia"` para obter o formato e os catálogos. Salve a resposta e passe por `npm run -s roteiro -- validar resposta.txt` ou `npm run -s roteiro -- importar resposta.txt`. Este último imprime a pasta a passar a `produzir`. Use o mesmo `--estilo` nos dois passos. Para narrar localmente nesses comandos, use as vozes Kokoro pedidas no prompt. O [exemplo](../exemplos/roteiro.txt) já roda sem IA.

1. **Entender o pedido.** Ideia, estilo, duracao (padrao 45-70 s), tom. Pergunte so o essencial.
   Se o usuario colar um roteiro pronto, siga-o (pode comprimir a duracao; avise).
2. **Formato validado?** Veja `docs/formatos/README.md`. Se combinar, use o molde e os itens fixos dele.
3. **Referencia (uma vez por sessao):** `npm run -s referencia -- cenas` (cenas e parametros),
   `-- efeitos`, `-- estilos`. Para suspense, comece por `npm run -s referencia -- kit`: combina cenários, sprites e efeitos pelo roteiro. Para som e musica: `npm run -s biblioteca -- genero <genero>` devolve so o que
   serve aquele genero (trilhas com duracao + categorias de som + sons sintetizados). Nao leia `src/` nem o
   `indice.json` inteiro.
4. **Escrever** `series/<serie>/<ep>/roteiro.txt` (formato na secao 2). E o unico arquivo que voce edita
   num episodio; `episodio.json` e `cenas/*.json` sao gerados a partir dele.
5. **Cena nova** so se nenhum tipo existente servir (secao 5).
6. **Conferir o visual:** `npm run -s conferir -- series/<serie>/<ep>` e abra so `build/conferir.jpg`
   (uma imagem com 2 quadros por cena, ~10 s). Corrija e repita ate ficar bom.
7. **Produzir:** `npm run -s produzir -- series/<serie>/<ep>` (so refaz o que mudou).
8. **Conferir o audio:** `npm run -s volume -- series/<serie>/<ep>`. Tem que dar `OK`.
9. **Responder curto:** caminho do mp4, duracao, o que foi feito, o que nao foi verificado
   (voce nao ouve o audio nem assiste o mp4: diga isso). Nao cole logs.

## 2. Formato do roteiro.txt

```
titulo: O Lago Que Transforma Animais em Pedra
estilo: documentario_pixel            (arquivo em estilos/)
gancho: TEXTO CURTO DE IMPACTO | 2.4  (texto grande nos primeiros 2.4 s)
trilha: drone .05                     (som ambiente em loop + volume)
musica: genero=tensa bpm=70           (opcional; senao vem do estilo)
osd: PLAY ▶|EXP-50|12 MAR 1994|03:12  (opcional: texto de fita VHS na tela, estilos com "analogico")

@narrador: magpie EN-US.Leo.Calm | | #ffd23f | vel 1.2
@vizinha: magpie PT-BR.Isabela | | #ff2a2a
            motor voz | efeitos (com +) | cor da legenda | tremor (legenda treme) | vel (velocidade)
            =outro copia motor e voz de outro personagem

== id tipo | transicao 4.5s m.6 | chave=valor txt="com espaco" lista=[0.3,3] | plano 0, plano 2.5
~ som 1.2 v.4 dcena
quem (.3) [efeito]: fala corrida, com virgulas
```

- Linha `==` = uma cena, em 4 partes separadas por `|`:
  1. `id tipo` (id unico, tipo de `npm run -s referencia -- cenas`)
  2. transicao (`corte`, `fade`, `glitch`, `flash`), duracao minima `4.5s`, musica `m0`..`m1` (intensidade)
  3. parametros da cena (`chave=valor`). Comuns a todas: `zoom=.15`, `distorcao=0..1`, `legenda=alto`, `vhs=true`
  4. cortes de camera: `nome segundo, nome segundo` (nomes em `params planos` de cada cena)
- `~ som inicio vVolume dDuracao`: som sintetizado (`npm run -s referencia -- sons`) ou da biblioteca
  (`categoria/nome`). `dcena` = dura ate o fim da cena.
- `silencio_em` e `silencio_duracao` nos parâmetros da cena cortam toda a mixagem, inclusive música e trilha, no intervalo local indicado em segundos.
- Fala: `quem (pausa_antes) [efeito extra]: texto`. A cena dura o tempo das falas + respiros.

### Armadilhas do formato (ja aconteceram)

- Em fitas governamentais, uma abertura longa de cartelas pode esconder a história. Abra com uma consequência concreta para alguém e mostre em cena o que muda quando a pessoa segue ou quebra a regra. Use as cartelas para apoiar essa sequência.

- **Nunca use `|` dentro de um parametro**: ele separa as partes da linha. Para listas de texto use `;`
  (ex.: `linhas="LINHA 1;LINHA 2"`).
- **Decimais dentro de `[listas]` precisam do zero**: `[0.2,3]`, nao `[.2,3]` (fora de listas, `.2` funciona).
- Parametros como `distorcao=` vao na **3a parte**, nao junto da transicao.
- Efeito de voz novo precisa existir em `src/audio/efeitos_voz.py` **e** em `EFEITOS_VOZ` (`src/roteiro/tipos.ts`).

## 3. Regras de qualidade (o que o usuario aprovou)

**Gancho e ritmo**
- 0-2 s: a imagem mais forte + `gancho:` curto que cria uma pergunta. Flash-forward do climax funciona.
- Cortes a cada 1.5-3 s: use os planos de camera da cena (4a parte) e `zoom=`. Cena parada por mais de
  4 s sem corte = video lento (o usuario reclamou disso).
- Falas curtas e naturais, frases corridas com virgulas, sem reticencias. Pausas `(.1)`-`(.3)`.
- Musica sobe com a historia (`m.2` -> `m.7`). Silencio (`m0`) na cena antes do susto. Final com cliffhanger
  ou chamada ("parte 2", "comenta...").

**Trilha e sons**
- Generos: terror, analog_horror, suspense, misterio, curiosidades, comedia, alegre, aventura, acao, drama,
  romance, scifi, infantil, retro (`npm run -s biblioteca` mostra o mapa genero -> categorias).
- Trilha real: `musica: arquivo=<categoria>/<nome>` no cabecalho (escolha uma com duracao >= a do video, ou ela repete).
  Sem `musica:`, o estilo compoe uma trilha procedural (sempre funciona, menos variada).
- Som real: `~ <categoria>/<nome> v.3`. Procurar: `npm run -s biblioteca -- busca <palavra>` ou `-- lista <categoria>`.
- Faltou algo? `npm run -s biblioteca -- baixar <categoria>` (so CC0, confere a licenca de cada pagina;
  categorias e termos em `src/biblioteca/receita.json`; acrescente uma categoria la se precisar).

**Audio (regra mais cobrada pelo usuario)**
- A narracao manda. Fundo (musica, ambiente) so preenche o silencio; efeitos nao podem cobrir a voz.
- A mixagem ja normaliza cada fala para -16 LUFS e abaixa musica/ambiente/efeitos quando alguem fala.
- Volumes de partida: efeitos pontuais `v.2`-`v.4`, ambientes `dcena` `v.1`-`v.15`, ruido/estatica `v.1`-`v.15`.
  Sons de ruido (estatica, ruido_branco, grito_metalico) sao muito "cheios": comece baixo.
- Sempre rode `npm run -s volume`. Se nao der OK, baixe os `v.` nos segundos apontados.

**Visual**
- Abra o `conferir.jpg` e procure: cena escura demais, texto cortado nas bordas, quadro vazio,
  plano de camera cortando o assunto. O filtro de fita (`analogico`) escurece cinzas medios:
  desenhe cenas P&B com cinzas claros (a cena `sala_escura` compensa com `brilho=`).
- Tudo livre de direitos: nada de musica, imagem, fonte ou marca de terceiros.

## 4. Vozes

| motor | onde roda | custo | vozes |
|---|---|---|---|
| `magpie` | API NVIDIA Build | creditos gratis da conta (chave no `.env`, nunca leia esse arquivo) | `Magpie-Multilingual.PT-BR.Diego/Louise/Isabela`; com emocao: `ES-US.Diego.Calm`, `ES-US.Diego.PleasantSurprised`, `EN-US.Sofia.Fearful`... |
| `kokoro` | local (CPU) | gratis | `pm_alex`, `pm_santa`, `pf_dora` |
| `qwen` | local (GPU Intel) | gratis | descrita por texto (ainda nao ativado) |

Escolha as vozes em `docs/vozes.md` (catalogo ouvido pelo usuario). **Vozes puras: sem efeitos** (`docs/preferencias.md`).
Cada personagem com uma voz distinta. Efeitos de voz (`npm run -s referencia -- efeitos`) so com pedido explicito.

## 5. Criar uma cena nova

1. Copie a cena mais parecida em `src/video/cenas/<tipo>.tsx` (2D = SVG/HTML; 3D = `Tela3D` + blocos de `src/video/three/`).
2. Obrigatorio: `export default` (o componente), `export const exemplo` (descricao + params de teste) e um
   bloco de comentario `// params:` documentando cada parametro (vira a referencia para os proximos agentes).
3. Registre em `src/video/cenas/registro.ts`.
4. Regras: animacao so a partir de `useCurrentFrame()`; aleatoriedade so com `random(seed)` do Remotion
   (nunca `Math.random`/`Date.now`); toda `interpolate` precisa de intervalo crescente (cuidado com listas vazias).
   Cortes de camera: `planoAtual(params, s)` de `src/video/lib/planos.ts`.
5. `npm run -s typecheck`, depois `conferir`.

Blocos reutilizaveis: `src/video/componentes/` (ex.: `observador.tsx`, a criatura de analog horror)
e `src/video/three/` (3D). Som novo: funcao com docstring em `src/audio/sfx.py` registrada em `EFEITOS`.

## 6. Velocidade

- Itere com `conferir` (~10 s, sem gerar video) e so rode `produzir` quando o visual estiver certo.
- Mudou uma cena so? `npm run -s produzir -- <ep> --cena=<id>` e depois `produzir` (o resto vem do cache).
- Mudou so som/volume? `produzir` refaz so a mixagem e o final (~15 s).
- Nao apague `build/`: e o cache. Detalhes e variaveis de ajuste em `docs/arquitetura.md` (Desempenho).

## 7. Fechamento

- `npm test` e `npm run -s typecheck` passam.
- Video aprovado pelo usuario ("gostei", "ficou otimo")? Ofereca registrar o formato em `docs/formatos/`
  (copie o molde de `docs/formatos/analog_horror.md`) com a data e o roteiro de referencia.
- Preferencia nova do usuario (voz, ritmo, volume)? Anote em `docs/preferencias.md`.
