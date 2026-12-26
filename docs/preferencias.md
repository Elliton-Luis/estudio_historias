# Preferencias do usuario

O que o usuario ja pediu, aprovou ou rejeitou. Vale para todos os videos, salvo pedido contrario.
Atualize quando ele der uma opiniao nova (com a data).

## Estrutura narrativa

Estrutura padrão dos vídeos, incluindo minidocumentários (2026-11-29):

1. **Gancho (primeiros 3 s):** despertar curiosidade imediata e criar uma expectativa clara para parar a rolagem.
2. **Contextualização:** explicar rapidamente a premissa, o tema ou o problema com só o contexto necessário.
3. **Progressão:** desenvolver o assunto com pequenas descobertas ou recompensas pelo caminho.
4. **Escala:** introduzir um obstáculo, uma reviravolta ou uma dificuldade que aumente a tensão ou o interesse.
5. **Payoff:** entregar no clímax e na resolução o que o gancho prometeu.

## Audio
- A narracao manda. Som de fundo so preenche o silencio; efeitos nunca podem ficar altos ou atrapalhar a fala (2026-11-20, pedido 2x).
- **Musicas de fundo**: sempre colocar musicas de fundo coerentes com o estilo e atmosfera do video (ex.: faixas reais de `assets/musicas/` ou trilha procedural de terror/suspense; 2026-11-20: "vamos colocar musicas de fundo, musicas coerentes com o estilo do video").
- **Texto digitado na tela**: sempre que for digitar ou o texto aparecer digitado (ex.: cartela `alerta`, `monitor`, `necropsia_1991`), coloque o som de teclado (`teclado`) acompanhando a digitacao (2026-11-20: "sempre que for digitar coloque o som de teclado, sempre que o texto aparecer digiitado"). O pipeline tambem injeta automaticamente se nao houver som explicito.
- Confira sempre com `npm run -s qualidade -- <id_projeto>`.

## Narracao
- **Vozes puras e limpas, SEM efeitos de voz** (2026-11-20: "evite usar efeitos nas vozes, quero elas puras, limpas").
  Nao use `grave`, `locutor`, `transmissao`, `sussurrado`, `distorcido` etc. `vel` (velocidade) pode ajustar o ritmo.
  **Excecao: voz robotica so em terror e analog horror** (2026-11-20). O guia de vozes do projeto antigo não veio para este projeto.
- **Narrador padrao: `magpie EN-US.Leo.Calm`.** Narradores comuns sempre Calm ou Neutral (de preferencia Calm),
  de preferencia homem. Cada voz tem um papel fixo.
- **Variedade de vozes**: cada personagem com uma voz diferente; nao repetir sempre a mesma voz de narrador.
  O catalogo de vozes ouvidas ficou no projeto antigo.
- Ritmo agil, nada arrastado: `vel` ~1.2 para narrador (2026-11-20: "deixar um pouco mais rapida").
- **Gancho imediato nos primeiros 3 segundos + Narrador neutro masculino**: mesmo em suspense, todo vídeo precisa de um gancho forte nos primeiros 3s, ritmo ágil e um narrador masculino em tom neutro (`magpie ES-US.Diego.Neutral`) explicando claramente o que está acontecendo (2026-11-20).
- **Idioma (2026-12-25)**: o padrão é `pt-br`, e qualquer idioma é aceito ("idioma padrão pt-br, mas nada deve impedir o ingles ou quaquer idioma"). Esta decisão substitui "apenas vídeos em inglês" (2026-11-21).
- **Narração aprovada para vídeos em inglês (2026-11-21)**: manter a narração aprovada no `ep10` (`magpie EN-US.Leo.Calm | | #f4f4f4 | vel 1.3 | idioma en-US`).
- **Emoção certa nos personagens (2026-11-21)**: usar as emoções adequadas nas vozes dos atores/personagens (ex.: `Fearful`, `Sad`, `Angry`, `Calm`, `Neutral` no Magpie) para passar exatamente a emoção da cena, mantendo as vozes puras (sem efeitos).
- **Anúncio de vítimas sempre ao fim + mesmo narrador (2026-11-21 / 2026-11-22)**: números de vítimas/baixas devem aparecer apenas no encerramento do vídeo, nunca na abertura. Manter **sempre o mesmo narrador** (`magpie EN-US.Leo.Calm`, `vel 1.38`) em todos os vídeos; apenas o prólogo `WARNING` do episódio 1 usa a voz grave (`magpie EN-US.Ray.Calm`, `vel 1.4`). Personagens com cadência corrida e natural (`vel 1.32–1.42`, sem pausas excessivas).
- **Horários, datas e números (2026-11-21 / 2026-11-22)**: horários sempre em formato numérico (`H:MM AM/PM`, ex.: `2:21 AM`, `3:17 AM`, `9:40 AM`), datas no formato americano (`MM/DD/YYYY`, ex.: `11/04/1992`), e **todos os números nas falas sempre em algarismos** (`001`, `9,418`, `2.2 meters`, `2 millimeters`), nunca por extenso.
- **Hook intrigante no fim (2026-11-21)**: sempre fechar com um gancho sombrio e intrigante para o próximo vídeo em inglês, sem soar marketing (ex.: `"NEXT FILE: SPECIMEN #002 — IT ONLY MOVES WHILE YOU SLEEP."`).
- Voz de narracao ja aprovada antes: `magpie ES-US.Diego.Calm` (hoje sem efeito).
- Rejeitada: `ES-US.Diego.PleasantSurprised` (tom ruim).
- Vozes roboticas: so em terror e analog horror. Em outros generos (ex.: o VHS de laboratorio) ele pediu para tirar.
  Nivel aprovado: `grave+monotono_suave+robotico` (`monotono_total+maquina` foi robotico demais).
- Todas as vozes do catalogo (Magpie e Kokoro) foram ouvidas e aprovadas em 2026-11-20, cada uma no seu papel.

## Visual
- **Perfil `colagem_editorial` aprovado e portátil entre IAs (2026-12-25)**: estética de colagem analógica de papel (`#ECE5D8` / `#F1ECE1` / `#FAF7F1` / `#E5DEC9`), tipografia OFL versionada em `assets/fontes/` (`Archivo` + `DM Serif Display` + `IBM Plex Mono` + `Special Elite`), 5 cenas paramétricas em 5 atos (`colagem_duelo`, `colagem_jornal`, `colagem_pilares`, `colagem_balanca` / `termostato`, `colagem_sintese`), tiras de papel na legenda e foley tátil injetado automaticamente na timeline (`docs/formatos/colagem_editorial.md`).
- **Composição e ritmo (2026-12-10):** preservar a clareza do conteúdo, mas variar a forma de mostrá-lo. Por exemplo, abrir com um detalhe em movimento e revelar o contexto no corte seguinte. A narração deve guiar a descoberta: levantar a pergunta e dar tempo para perceber a resposta na imagem.
- **Cold Storage #003 (2026-11-22)**: manter o canídeo e as cenas de CFTV com aparência de desenho 2D plano, evitando sombreado volumétrico e ampliação em perspectiva na investida.
- **Épico 2D (2026-11-21)**: tom sério e solene, humanos detalhados, cores lavadas, cenário distante desfocado com efeitos de fundo. Só som ambiente e sonoplastia; sem música.
- Gosta de videos dinamicos: cortes a cada 1.5-3 s, zoom, camera mudando (2026-11-20: "deixe mais dinamico").
- Gosta de cenas mais detalhadas quando pede "nao tao simples"; P&B com traco simples so no analog horror.
- **Noite P&B na análise de cenário (Caderno de Campo)**: quando estiver analisando o cenário à noite, o visual deve ser sempre preto e branco, com exceção de elementos vermelhos e amarelos usados unicamente para chamar atenção **somente quando o texto pedir**; se não pedir, manter tudo preto e branco (2026-11-20).
- **Sigilo e Tom no Caderno de Campo (2026-11-20)**: embora os bichos possam ser vistos, tudo sempre deve ser meio secreto e nada exposto demais; manter tom sério e contínuo do início ao fim, dinâmico e claro sobre o que está acontecendo sem expor demais.
- **Criaturas borradas e 24 fps (2026-11-20)**: nunca deixar o bicho todo definido, nem por 1 segundo — deve ser mal definido como uma lembrança borrada. Todo vídeo deve ser renderizado a **24 fps**.
- **Fitas governamentais — música e dinamismo (2026-11-21)**: aumentar um pouco a música de fundo nas fitas do governo (mantendo a fala clara no `npm run -s qualidade -- <id_projeto>`) e deixar tudo menos estático: mesmo sem coisas novas acontecendo, focar em elementos da tela (cortes/zoom) e incluir micro-movimentos sutis de tensão (ex.: olhos que abrem e fecham no nada).
- **Temas/ambientes escuros, P&B e sombras (2026-11-21)**: focar em temas mais sombrios e ambientes mais escuros, de preferência em preto e branco; usar cor apenas quando o elemento visível for muito importante na cena, preferindo figuras como sombras (ex.: uma sombra com a voz da mãe) em vez de exposição literal.
- **Fitas governamentais — corrupção e sincronia (2026-11-21)**: 2–3 flashes de cenas futuras com quedas de tom de 1 s, criatura levemente desfocada e nenhuma contagem de fitas. Toda ação descrita tem de acontecer na animação e ter som correspondente quando aplicável.

## Processo
- **Arquitetura em 2 camadas para qualidade excepcional + gancho futuro de thumb (2026-12-19)**: separar claramente (1) **ajustes gerais / fluxo base** (codificação sem perda, sincronia palavra a palavra na voz gravada, perfis com fontes/paletas/texturas/curvas/foley, tratamento de fotos e conferência automática) de (2) **ajustes específicos de cada vídeo** (direção visual própria, metáforas animadas sob medida por episódio — nível da cena Termostato — combinadas com as fotos do usuário, para que o vídeo nunca pareça template genérico). Manter a arquitetura limpa para acoplar geração de **thumbnail (`thumb`)** apenas no futuro.
- **Foco em documentários autorais multi-perfil (2026-12-19)**: o estúdio deve funcionar por perfis reutilizáveis (`colagem_editorial`, `documentario_escuro`, `arquivo_historico`, `minimalista_dados`) prontos tanto para **9:16 (1080×1920)** quanto para **16:9 (1920×1080)**, sem retrabalho a cada vídeo. Fluxo principal: o usuário grava o áudio, escreve o roteiro e envia fotos; o sistema sincroniza na voz real e monta o vídeo no perfil escolhido.
- **Benchmarks e testes técnicos em trechos curtos (2026-12-19)**: ao testar melhorias de pipeline, codificação ou efeitos em vídeos de teste, renderizar e medir apenas um trecho representativo curto (~8–10 s / 2–3 cenas) em vez do episódio inteiro, evitando turnos extras, tempo de CPU e gasto desnecessário de tokens (e reaproveitando o cache local sem chamar APIs de TTS).
- Reaproveitar sprites, cenários e efeitos prontos antes de escrever animações novas, para reduzir tokens e tempo de montagem (2026-11-21).
- Terminal (`npm run -s cli -- criar --provedor=<id> --modelo=<modelo>`): escolher entre agy, NVIDIA Build (chave existente) e OpenCode, e depois selecionar o modelo (2026-11-21).
- Formatos aprovados viram documentos em `docs/formatos/` (ver README la).
- Custos: so servicos gratis ou ja autorizados (magpie usa creditos gratis da NVIDIA).
