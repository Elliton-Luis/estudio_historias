# Formato: Fitas Governamentais Recuperadas (2026-11-20)

Fitas magnéticas internas (treinamento, contenção ou instrução civil) produzidas entre 1988 e 1995 por um departamento governamental extinto ou sigiloso, encontradas em arquivo morto e digitalizadas.

## 1. Fixo
- `estilo: fitas_governamentais` (proporção 4:3 com barras pretas, degradação magnética com tracking instável, aberração cromática R/B nas letras brancas, cortes secos).
- `trilha: zumbido_fita .06` (chiado contínuo de cabeçote *tape hiss*).
- **Nomenclatura Oficial (Sem Nomes Populares)**: usar apenas designações numéricas (`SPECIMEN #001`, `ANOMALY-012`), data de catalogação no padrão americano (`MM/DD/YYYY`) e nível de risco.
- **Idioma (2026-11-21)**: produzir sempre em **inglês** (`idioma en-US`), tanto nas falas quanto nos textos em tela, carimbos e tarjas.
- **Horários, Datas e Números (2026-11-21 / 2026-11-22)**: horários sempre em formato numérico (`2:21 AM`, `6:15 AM`), datas no formato americano (`MM/DD/YYYY`, ex.: `11/04/1992`), e **números nas falas sempre em algarismos** (`001`, `9,418`, `2.2 meters`), nunca por extenso.
- **Aviso padrão das ligações (2026-11-22)**: antes de exibir gravações/chamadas 911, incluir sempre o aviso padrão do órgão: `"ALL RECORDINGS AND 911 CALLS IN THIS ARCHIVE WERE SEIZED BY THE FEDERAL CONTAINMENT AND CIVIL DEFENSE BUREAU."`, e manter a ficha inicial do espécime curta (apenas código + regra básica direta).
- **Sem contagem de fitas**: nunca revelar quantas fitas existem, nem na imagem nem na locução. Identificar por número individual (`TAPE #007`) e apontar para o próximo arquivo.
- **Voz e Emoções (2026-11-21 / 2026-11-22)**: usar **sempre o mesmo narrador** (`magpie EN-US.Leo.Calm | | #f4f4f4 | vel 1.38 | idioma en-US`) em todos os vídeos do começo ao fim; a **única exceção** é o prólogo de abertura (`WARNING`) do vídeo 1 (`#001`), que usa a voz grave (`magpie EN-US.Ray.Calm | | #e8e8e8 | vel 1.4`). Nos personagens, manter cadência corrida sem pausas artificiais (`vel 1.32–1.42`) e usar a emoção adequada do Magpie (`Fearful`, `Sad`, `Calm`, `Neutral`).
- **Anúncio de vítimas sempre ao fim (2026-11-21)**: contagens de vítimas/baixas devem aparecer exclusivamente no balanço final do registro, nunca no início.
- **Hook intrigante no encerramento (2026-11-21)**: sempre terminar com uma chamada sombria e intrigante para o próximo arquivo em inglês, sem tom comercial (ex.: `NEXT FILE: SPECIMEN #002 — DO NOT FALL ASLEEP.`).

## 2. Estética Visual & Sonora
- **Gancho Imediato (0-3s)**: abrir direto com um *cold open* tenso + fala de gancho nos primeiros 3s, seguido de calibração rápida (~0.8s) antes da ficha oficial.
- **Tipografia de Gerador de Caracteres (CG)**: texto duro em cortes secos sobre fundo azul-marinho (`#0b1a3a`), cinza-chumbo (`#23272b`) ou preto (`#060606`), com carimbo de data/hora (`REC // 11/04/1992`).
- **Ambientes Escuros, P&B e Sombras (2026-11-21)**: focar em temas de terror psicológico sombrio e ambientes mais escuros, de preferência em preto e branco; usar cor apenas quando o elemento visível for muito importante para a cena, e preferir representar figuras como sombras (ex.: uma sombra com a voz da mãe) em vez de exposição literal.
- **Áudio**: usar música de fundo tensa/suspense um pouco mais presente (ex.: `musica: arquivo=tensa/insistent_background_loop volume=0.35`, sempre conferindo com `npm run -s volume` para não cobrir a fala), combinada com *tape hiss*, bipes de calibração e cliques de fita.
- **Dinamismo sem perder o suspense (2026-11-21)**: evitar quadros estáticos demais; mesmo sem eventos novos acontecendo, variar o foco em elementos específicos da tela (cortes de plano/zoom a cada 1.5–3s) e inserir micro-movimentos sutis de tensão no ambiente (ex.: olhos que abrem e fecham no nada/escuro, oscilação leve de luz, movimentos lentos ou espasmos discretos).
- **Fita corrompida (2026-11-21)**: em 2–3 pontos, piscar por poucos quadros um trecho que só aparecerá mais tarde, com falha de tracking, e voltar ao plano atual. Na mesma marca, baixar o tom da mixagem por 1 segundo sem alterar o ritmo da fala. Manter a criatura com desfoque leve, sem contorno nítido.
- **Sincronia**: toda ação narrada precisa ocorrer na imagem, acompanhada do som correspondente quando aplicável. Conferir os quadros e as marcas do áudio nos momentos-chave, não só a aparência das cenas.
- **Ligação 911 visual e design (2026-11-22)**: nas chamadas 911, exibir os dois bustos estilo despacho/telemarketing (`CALLER // LINE 01` e `FCCDB DISPATCHER` com headset) soltando ondas sonoras alternadas conforme falam (e usar `sussurrado+abafado` quando a vítima estiver escondida). Manter figuras humanas com traços simples e naturais, e criaturas ameaçadoras com leve desfoque/sombra.

## 3. Peças do Estúdio
- Cenas dedicadas: `fita_gov` (`smpte`, `cg`, `ficha`, `boletim`, `diagrama`, `sinal_perdido`), `specimen_001` (`warning`, `blueprint`, `porch`, `hallway`, `forensic`), `specimen_002` (`blueprint` com bustos de despacho, `ceiling`, `bedside`, `forensic`).
- Efeitos de voz e som: `fita_velha` (em `efeitos_voz.py`), `sussurrado`, `abafado`, `calibracao_smpte`, `zumbido_fita`, `distorcao_fita`, `estalo_fita`.
