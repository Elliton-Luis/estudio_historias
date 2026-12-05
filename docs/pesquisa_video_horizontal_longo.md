# Pesquisa: vídeos horizontais longos feitos com IA

**Objetivo:** reunir evidências e recomendações para avaliar uma futura evolução do estúdio para vídeos horizontais de até 10 minutos, produzidos sem editor humano e com elementos fáceis de alterar.

**Estado:** pesquisa e proposta técnica; nada aqui foi implementado ou aprovado como decisão. O próximo modelo deve validar as recomendações contra o código e as preferências vigentes antes de alterar o pipeline.

**Pesquisa consultada em:** 2026-11-29.

## Resumo executivo

- A base técnica ajuda: os episódios já têm resolução/FPS na timeline, duração em frames, cenas independentes, cache por cena, montagem com FFmpeg e faixas de áudio separadas.
- A saída e o conteúdo atuais são verticais: o padrão é 1080×1920, e várias cenas posicionam elementos assumindo coordenadas de retrato. Trocar apenas largura/altura não produz enquadramento horizontal de qualidade.
- Dez minutos a 24 fps equivalem a **14.400 frames**. Não há um limite de duração visível no cálculo da timeline, mas renderizar essa quantidade exige medir tempo, memória, armazenamento temporário e comportamento de falha. A medição atual é só um episódio de 62 segundos.
- Para facilitar mudanças, manter roteiro, cenas, prompts e referências dos recursos como dados estruturados por tomada; evitar um único vídeo gerado monolítico. Alterar um recurso deve invalidar e renderizar somente as tomadas que o usam, mantendo áudio e demais cenas em cache quando possível.
- Qualidade depende sobretudo de roteiro claro, progressão e variedade visual com continuidade. IA deve apoiar criação e revisão; validação automatizada não substitui assistir e ouvir a exportação completa.

## O que existe hoje no projeto

Fonte observada no checkout em 2026-11-29:

- `src/pipeline/timeline.ts`: padrão 1080×1920 a 24 fps; a timeline calcula a duração total a partir das cenas e falas.
- `src/roteiro/tipos.ts`: `Formato` já guarda `largura`, `altura` e `fps`; cada episódio pode sobrescrever o formato.
- `src/video/raiz.tsx`: a composição principal de episódio recebe dimensões e duração da timeline via `calculateMetadata`.
- `src/pipeline/render.ts`: renderiza trechos por cena e usa hash para cache; o arquivo final combina os clipes e áudio via FFmpeg. A saída final é redimensionada para as dimensões indicadas pelo formato, mas isso não rearranja o conteúdo da cena.
- `docs/arquitetura.md`: medição publicada é de 62 s / 13 cenas. Não é uma estimativa confiável para 10 minutos nem para 1920×1080.
- `docs/guia_agente.md` e `docs/preferencias.md`: recomendam dinamismo, cortes, música coerente, narração clara e conferência de volume. As regras atuais são para vídeos curtos e estilos verticais; não aplicar automaticamente a mesma cadência de corte a um vídeo longo.
- Exemplos em `src/video/cenas/` contêm coordenadas fixas do quadro retrato; cada cena precisa de enquadramento/adaptação horizontal real, não só upscale ou letterbox.

### Implicações técnicas

1. Há suporte parcial a duração longa e dimensões configuráveis na timeline, mas não existe evidência de validação de ponta a ponta a 16:9 e 10 minutos.
2. A montagem atual usa `scale=largura:altura:flags=neighbor`; pode deformar o clipe se a proporção de origem e destino divergir. A política de escala deve preservar proporção e definir explicitamente crop, barras ou composição por layout.
3. A concatenação depende de clipes com streams/codec/time base compatíveis (ver documentação do FFmpeg). Transições, timestamps, áudio, capítulos e interrupção/retomada precisam ser testados com um episódio longo.
4. O hash/cache atual inclui formato e código comum/cena, mas uma futura biblioteca de imagens/vídeos gerados também deve incluir no hash o identificador/versão do recurso e os parâmetros relevantes. Caso contrário, trocar um asset pode deixar cache velho.
5. Remotion aceita dimensões, FPS e duração em frames na composição; a documentação também descreve renderização por trechos e opções para controlar concorrência/memória. Isso comprova flexibilidade da ferramenta, não que o pipeline atual aguente qualquer duração sem ajustes.

## Recomendações de qualidade narrativa

Estas são hipóteses de trabalho para validar com testes, não regras rígidas de montagem:

- Começar com a pergunta, conflito, promessa ou imagem que justifica o vídeo. Nos primeiros 30 segundos, entregar algo que corresponda ao título/miniatura e orientar o espectador sobre o que vai descobrir.
- Dar ao vídeo uma estrutura identificável: abertura; contexto mínimo; blocos/capítulos com objetivos distintos; mudança ou descoberta; clímax/conclusão; encerramento que resolve a promessa. Em mistério/terror, manter perguntas abertas de forma intencional, pagando algumas antes do final.
- Cada bloco deve acrescentar informação, consequência, contraste ou mudança emocional. Evitar alongar a duração por repetição, pausas vazias, narração que apenas descreve o que já está visível ou uma sequência de imagens sem causalidade.
- Variar enquadramento, distância, movimento, composição, texto na tela e ritmo em função do que a narração diz. Não impor corte a cada poucos segundos: o padrão de 1,5–3 s foi validado para curtas neste projeto, não para todo conteúdo de 10 minutos.
- Usar cenas de apoio para demonstrar a informação específica narrada: mapas, diagramas, documentos fictícios, detalhes do ambiente, reconstituições, comparações e imagens de consequência. Manter cada plano legível e com assunto principal claro.
- Planejar pausas, música e efeitos como uma curva dramática. Voz inteligível em primeiro plano, níveis consistentes, sem mascarar consoantes; efeitos sincronizados com ações visíveis ou eventos da história.
- Capítulos/títulos na tela podem organizar episódios longos; usar com parcimônia, hierarquia consistente e texto que não concorra com a imagem.
- Não confundir corte frequente com dinamismo. Movimento pode ser câmera, mudança de foco visual, informação nova, ação, animação tipográfica ou mudança de som; cada movimento deve servir a uma função.

## Recomendações para produção com IA e edição localizada

### Fonte de verdade editável

Representar o episódio como dados, não como um único prompt longo. Para cada tomada, guardar pelo menos:

- ID estável e ordem; capítulo; duração/meta de duração.
- Função narrativa e frase/trecho de narração associado.
- Tipo de mídia (cena procedural, imagem gerada, clipe gerado, gráfico/tipografia, arquivo livre de direitos) e caminho/versionamento do asset.
- Prompt positivo, restrições/negative prompt quando o modelo suportar, seed quando disponível, modelo/provedor e versão, dimensões e parâmetros usados.
- Personagens/objetos presentes, descrição de continuidade, referência visual e estado (figurino, posição, hora, iluminação, objetos carregados).
- Composição: plano, posição, área segura para texto/legendas, movimento de câmera e ação por intervalo.
- Áudio relacionado: voz, texto, faixa, efeitos e marcas de sincronização.

Separar esses dados em camadas lógicas (episódio, capítulo, tomada, recurso e áudio), mesmo que o primeiro protótipo use um só JSON validado. Não fazer do prompt de IA a única cópia do roteiro ou das escolhas visuais.

### Consistência visual

- Definir antes da geração uma bíblia visual curta: estilo, paleta, lentes/enquadramentos, luz, textura, proporção, regras de tipografia e exemplos de “não fazer”.
- Criar referências aprováveis por personagem, objeto e cenário. Reutilizar referências/IDs e descrições invariáveis em todas as tomadas; não depender apenas de repetir texto no prompt.
- Preferir uma imagem-base aprovada por tomada e animação controlada (parallax, pan/zoom, camadas, iluminação/partículas) quando isso mantiver melhor a identidade e facilitar corrigir um detalhe.
- Usar vídeo generativo em trechos selecionados para ações/movimentos que realmente precisem dele. Tratar duração, estabilidade temporal, anatomia, geometria e continuidade como riscos a conferir; dividir ações complexas em tomadas curtas e compreensíveis.
- Gerar texto, placas, documentos, interfaces e legendas como camadas editáveis no compositor sempre que possível; modelos de imagem podem escrever texto incorreto.
- Guardar assets por episódio e ID de tomada, sem nomes opacos como única identificação. Registrar origem/licença e prompt junto do arquivo.

### Mudança localizada e cache

- Alterar uma frase deve refazer TTS, alinhamento, legendas e mixagem afetados; não deve regenerar imagens independentes.
- Alterar prompt/referência/seed de uma tomada deve invalidar somente a tomada e as composições que a utilizam; a trilha e outras tomadas não devem ser invalidadas sem dependência explícita.
- Alterar duração pode deslocar sincronias posteriores. Recalcular timestamps/capítulos/legendas automaticamente, sem regenerar recursos visuais não afetados.
- Manter manifesto de dependências (episódio → tomada → assets/voz/som) e hashes por entrada. O cache precisa refletir conteúdo do asset, versão do modelo e parâmetros, e não apenas o nome do arquivo.
- Permitir que um asset seja substituído manualmente por uma geração nova sem editar código ou reescrever o episódio.
- Guardar prompt e arquivo final gerado juntos. Isso permite repetir uma geração, mas não promete resultado pixel-idêntico se o modelo remoto for alterado ou não garantir determinismo.

### Revisão automatizada e qualidade verificável

- Automatizar verificações objetivas: dimensões/proporção/FPS, duração e streams; ausência de tela preta ou mídia ausente; limites de áudio/clipping/silêncio inesperado; legendas fora da tela; continuidade dos timestamps; recursos sem licença/origem conhecida.
- Gerar proxies/folhas de contato por capítulo, uma prévia de baixa resolução e marcadores para os pontos de revisão. Para 10 min, não depender de uma única folha de contato com quadros esparsos: ela pode esconder falhas entre amostras.
- Um modelo multimodal pode sinalizar divergência entre narração e imagem, texto ilegível, personagem inconsistente e trechos repetitivos. Usá-lo como segunda leitura com timestamps/evidências e nível de confiança, não como prova de que o vídeo está bom.
- Revisar o vídeo completo e ouvir o áudio completo antes de declarar qualidade. Se a condição for “somente IA, sem revisão humana”, registrar claramente essa limitação e usar validações automáticas + revisão multimodal como salvaguardas imperfeitas.
- Quando publicado, usar os dados reais de retenção por momento para descobrir quedas, repetições e segmentos fortes. O relatório do YouTube demora normalmente 1–2 dias e pode destacar intro, top moments, spikes e dips; não há fórmula universal de retenção que substitua esses dados.

## Parâmetros de formato e exportação a considerar

- **Proposta inicial para protótipo:** 1920×1080, 16:9, 24 fps para manter a preferência atual do projeto. Fazer comparação de render/qualidade antes de assumir essa combinação como padrão. 30 fps é alternativa caso o movimento/conteúdo demande; não misturar FPS sem necessidade.
- Para 10 min: a 24 fps = 14.400 frames; a 30 fps = 18.000 frames. Estimar custo com teste instrumentado e extrapolar com margem, medindo cada etapa, consumo de RAM/VRAM, espaço temporário, taxa de falha e retomada.
- Manter H.264 em MP4 como opção de compatibilidade inicial. O guia do YouTube recomenda 16:9 em computador, H.264, progressivo, AAC e áudio 48 kHz; para SDR recomenda BT.709. Para 1080p SDR, seus bitrates de referência variam por FPS (8 Mbps em 24/25/30; 12 Mbps em 48/50/60). São recomendações de upload, não garantia visual; validar o encoder local e qualidade em movimento/grão.
- Usar `+faststart` na entrega MP4 (já presente na montagem do projeto). Conferir stream, FPS, resolução, duração, proporção, codec e áudio com ferramenta de inspeção após exportar.
- Criar uma composição/layout horizontal responsiva e revisar zonas seguras, margens, legibilidade em celular e posição de legenda. Não esticar nem centralizar simplesmente o enquadramento vertical.
- Para facilidade de correção e estabilidade, renderizar clipes por tomada/capítulo e compor a saída final depois. A decisão entre um render inteiro e renders em blocos deve vir de benchmark; segmentação facilita retomar, mas concatenação exige formatos/streams compatíveis.

## Teste de viabilidade recomendado antes de uma migração completa

Executar primeiro um piloto de 60–90 segundos em 16:9, com o estilo que mais interessa, sem alterar os vídeos verticais existentes:

1. Escolher uma história com abertura, 2–3 blocos, mudança visual e conclusão; escrever roteiro e storyboard/timeline antes dos assets.
2. Criar poucas cenas horizontais representativas: personagem consistente, ambiente amplo, close, gráfico/documento legível, movimento e legenda.
3. Gerar/revisar assets com IA, registrar prompts/referências/modelos, e manter itens editáveis em camadas.
4. Medir cada etapa e testar cache: alterar uma frase, um asset, a duração de uma cena e o formato; observar exatamente o que recalcula.
5. Conferir sincronização de fala/música/efeitos, cortes/transições e reprodução do arquivo inteiro. Fazer inspeção multimodal por trechos como suporte, não substituto.
6. Se o piloto passar, testar 3–5 minutos e só então 8–10 minutos. Comparar duração real de render, taxa de falha, memória, espaço em disco e custo de geração de assets.

Critérios de aprovação a definir com o usuário: idioma, gênero/formato narrativo, uso de imagem estática animada versus vídeo generativo, nível de realismo, presença/estilo de legendas, política de música/voz, tempo máximo aceitável de render, ferramentas/provedores autorizados e quanto de revisão humana é permitido.

## Fontes consultadas

Documentação consultada em 2026-11-29. Requisitos da plataforma e opções das ferramentas podem mudar; conferir novamente na implementação.

- Remotion, **Composition** — dimensões, FPS, duração em frames, props e schema: <https://www.remotion.dev/docs/composition>
- Remotion, **renderMedia()** — renderização programática, frame range, concorrência, codecs e controle de memória: <https://www.remotion.dev/docs/renderer/render-media>
- Remotion, **Edit default props visually** — edição visual de props, controles por schema e render com input props: <https://www.remotion.dev/docs/visual-editing>
- Remotion, **Encoding Guide** — tradeoffs de codec, CRF, bitrate e aceleração: <https://www.remotion.dev/docs/encoding>
- YouTube Help, **Recommended upload encoding settings** — proporção 16:9, codecs, FPS, bitrate e BT.709 SDR: <https://support.google.com/youtube/answer/1722171?hl=en>
- YouTube Help, **Measure key moments for audience retention** — interpretação de intro, top moments, spikes e dips, e uso de analytics: <https://support.google.com/youtube/answer/9314415?hl=en>
- W3C WAI, **Captions/Subtitles** — conteúdo não verbal relevante, sincronização e necessidade de revisar legendas automáticas: <https://www.w3.org/WAI/media/av/captions/>
- FFmpeg, **Formats / concat demuxer** — compatibilidade de streams e ajuste de timestamps ao concatenar: <https://ffmpeg.org/ffmpeg-formats.html#concat>

## Recado para o próximo modelo

Este documento é briefing de pesquisa, não autorização para escolher serviços pagos, alterar configurações, substituir formatos verticais nem implementar todas as propostas. Antes de codificar, verificar as versões atuais do projeto, confirmar limites de custo/provedores e propor uma arquitetura compatível com o pipeline existente. A prioridade é provar com um piloto que um elemento pode ser alterado sem regenerar o vídeo inteiro e que o resultado horizontal funciona visual e narrativamente.
