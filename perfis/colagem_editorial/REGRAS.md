# Formato: colagem_editorial (validado em 2026-12-25)

Minidocumentário e jornalismo explicativo vertical (`1080×1920`, `24 fps`) em **colagem analógica de papel**: folhas com textura real de fibra de celulose, cartões recortados à mão com sombras curtas, tipografia editorial (`Archivo ExtraBold` + `DM Serif Display` + `IBM Plex Mono` + `Special Elite`), metáforas visuais físicas (painel rasgado, primeira página de jornal com grifo, fichas conectadas a régua, balança de precisão ou termostato) e carimbos de borracha com falhas reais de tinta.

Funciona **com narração** (legendas saem automaticamente em tiras de papel recortado sincronizadas na fala) ou **sem narração** (usando `legenda_tira="Frase 1;Frase 2"` nas cenas). Todo o **foley tátil** é injetado automaticamente nos tempos exatos de cada animação se a cena não declarar linhas `~`.

Molde de referência: `exemplos/colagem_editorial.txt`.

## Regras fixas de direção (para qualquer IA reproduzir o mesmo nível)

1. **Cabeçalho obrigatório:**
   - `estilo: colagem_editorial` (`pixel: 1` nítido 1080p, sem VHS, sem tremor de câmera, sem música sintética invasiva — o ritmo vem do foley tátil de papel, régua, balança, ticker e carimbo).
   - Voz (quando narrado): pura, limpa e sem efeitos (`@narrador: kokoro pm_alex | vel 1.2 | idioma pt-br` localmente, ou `magpie EN-US.Leo.Calm` em inglês).
2. **Estrutura clássica em 5 atos (24 a 45 segundos, 5 cenas):**
   - **Ato 1 — Gancho imediato (`colagem_duelo` ou `termostato`):** abre nos primeiros 0,4 s mostrando o contraste concreto (ex.: `DÓLAR RECUA` vs `IBOVESPA SOBE +0,63%`) e cola a etiqueta central do gatilho (`etiqueta="GATILHO: ..."`).
   - **Ato 2 — Contexto (`colagem_jornal`):** folha nova desliza sobre a mesa com recorte de jornal, gravura editorial (`icone=coletiva|banco|grafico|industria|documento`), marcador dourado grifando o protagonista/tema (`destaque="..."`), despacho de teletipo e carimbo de borracha (`carimbo="..."`).
   - **Ato 3 — Progressão (`colagem_pilares`):** explica *por que* aconteceu em 3 fichas curtas e objetivas (`p1_*`, `p2_*`, `p3_*`), conectadas por traço vertical a régua e selos verdes de verificação.
   - **Ato 4 — Escala / Mecânica (`colagem_balanca` ou `termostato`):** mostra a relação de causa e efeito física — a balança inclina do fator que cede (`esq_topo` / `esq_base`) para o fator que vence (`dir_topo` / `dir_base`), disparando a curva de tendência após a linha tracejada (`marco="..."`) até cravar o `selo_valor`.
   - **Ato 5 — Payoff / Síntese (`colagem_sintese`):** consolida os 2 resultados lado a lado (`c1_*` e `c2_*`), entrega uma reflexão madura na ficha `nota_texto` (*Leitura da Mesa*) e fecha com o carimbo final e campainha sóbria.
3. **Limites de texto nos cartões (nunca estoure os recortes):**
   - `topo_titulo`, `base_titulo`, `c1_titulo`, `c2_titulo`: **1 a 2 palavras** (máx. 14 caracteres).
   - `topo_verbo`, `base_verbo`: **1 palavra** (`RECUA`, `SOBE`, `CAI`, `ACELERA`).
   - `base_valor`, `selo_valor`, `c1_valor`, `c2_valor`: número/dado curto (`+0,63%`, `13,25%`, `▼ Recuo`, `R$ 5,80`).
   - `carimbo`: **2 a 3 palavras** em caixa alta (máx. 22 caracteres, ex.: `EQUIPE ECONÔMICA`, `SINAL AO MERCADO`).
   - `p1_detalhe`, `p2_detalhe`, `p3_detalhe`: **até 55 caracteres** cada.
   - `resumo` (jornal) e `nota_texto` (síntese): **1 frase enxuta de até 115 caracteres**.
   - Nunca invente números que não estejam no fato real; quando um dado exato não foi informado, use rótulos qualitativos fiéis (`▼ Recuo`, `▲ Alta`, `Alívio`).
   - Nunca use `|` dentro de valores de parâmetros; para separar frases em `legenda_tira`, use `;`.

## Peças do perfil
- Cenas dedicadas: `colagem_duelo`, `colagem_jornal`, `colagem_pilares`, `colagem_balanca`, `colagem_sintese` e `termostato`.
- Sons de foley dedicados (injetados automaticamente se omitidos): `papel_deslizando`, `papel_pousando`, `ticker_bolsa`, `regua_mesa`, `balanca_metal`, `cliques_botao`, `riser_suave`, `carimbo_borracha`, `whoosh_grave`, `sino_fechamento`.
