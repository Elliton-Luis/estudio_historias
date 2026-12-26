# T02: o vídeo final é o vídeo conferido

**Objetivo:** corrigir três defeitos reproduzidos: a foto some no render seguinte, `aprovar` aceita MP4 antigo e `--cena` estraga a prévia.
**Fonte:** pedido do usuário de 2026-12-25 ("corrija esses problemas").

## Onde cada peça vai
- `engine/midia/imagens_das_cenas.ts`: `resolverImagensDasCenas(...)`, tirada do orquestrador.
- `engine/ciclo/assinatura_final.ts`: `calcularAssinaturaFinal(manifesto): string` e `verificarFinalAtualizado(manifesto): void`.
- `engine/contratos.ts`: campos novos opcionais. Manifesto antigo, sem eles, continua válido.

## Imagens
Campo novo `imagens_por_cena?: Record<string, { caminho: string; busca?: string }>`.
1. Em **toda** execução, a imagem vinculada entra em `cena.params.imagem` antes da timeline, mesmo com a etapa `midia` concluída.
2. `imagem="..."` escrita no roteiro vence o vínculo e não consome foto avulsa.
3. Vínculo com o mesmo `busca` e arquivo existente é reaproveitado, sem rede. Mudou o texto de `busca_imagem` ou sumiu o arquivo: resolve de novo.
4. Foto avulsa é imagem de `manifesto.assets` que nenhuma cena usa e que não veio de busca automática (campo novo `automatica?: true` no asset). Ela vai, na ordem, para cenas `doc_foto_cheia` e `doc_foto_texto` sem imagem. Uma foto nunca vai para duas cenas por vínculo automático.
5. Cena removida do roteiro perde o vínculo.
6. Busca sem resultado ou sem rede não derruba o render, e a execução seguinte tenta de novo.
7. Cena de foto (item 4), ou cena com `busca_imagem`, sem arquivo de imagem no fim gera o item de qualidade `midia_imagem_ausente`, categoria `video`, status `aviso`, mensagem `Cena "<id>" está sem imagem.`

## Aprovação
8. A assinatura final cobre: `roteiro.txt`, `modo_voz`, o áudio original (tamanho e data), `imagens_por_cena` com tamanho e data de cada arquivo e o conteúdo de `perfil.json`. O render final concluído grava a assinatura em `etapas.final.hash_entrada`.
9. Existe MP4 final e a assinatura mudou: `aprovarProjeto` lança `O roteiro, o áudio, as imagens ou o perfil mudaram depois do vídeo final. Gere o vídeo final de novo e confira antes de aprovar.` Nada muda no manifesto nem em `intermediarios/`. `forcarAprovacao` não pula esta regra. Manifesto antigo, com hash no formato velho, conta como mudado.
10. Não existe MP4 final: continua como hoje, gera o final e aprova se a qualidade permitir.
11. Existe MP4 final atual, mas a última qualidade é de `previa`: a aprovação avalia de novo o MP4 final antes de decidir. Ela não renderiza de novo.
12. `verificarFinalAtualizado(manifesto)` lança o erro do item 9 ou não faz nada. O erro é da classe exportada `ErroFinalDesatualizado`. A Cabine usa essa função na T04.

20. `aprovarProjeto` nunca marca `aprovado` sem MP4 final existente. Se ele não existe depois da tentativa de gerar, lança `O projeto ainda não tem vídeo final. Resolva a pendência e gere o vídeo antes de aprovar.` O status fica como o pipeline deixou, e `intermediarios/` continua. `forcarAprovacao` não pula esta regra. (Defeito antigo, achado durante a task.)
21. Foto anexada depois do final e ainda sem vínculo não torna o final antigo.

## Prévia de uma cena
13. Com `somenteCenaId`, a saída é `intermediarios/previa_cena.mp4`, com o áudio cortado no trecho da cena (desvio máximo de 0,1 s entre vídeo e áudio). Grava `caminhos.previa_cena_mp4`.
14. Ela não altera `previa.mp4`, `caminhos.previa_mp4`, `conferir.jpg`, `qualidade`, `qualidade.json`, as etapas `previa` e `qualidade`, nem o `status` que o projeto tinha antes. Em `segmentos`, atualiza só a entrada da cena; as outras ficam. Se a lista está vazia, entra só essa cena.
15. Cena inexistente: lança `Cena "<id>" não existe no roteiro.` antes de renderizar, sem mudar o manifesto.
16. A CLI mostra o caminho da prévia da cena e não imprime o relatório de qualidade nesse caso.
17. `somenteCenaId` com `ateEtapa: 'final'` lança `A prévia de uma cena não vale para o vídeo final.`

## Qualidade honesta
18. Áudio externo alinhado por estimativa (`metodo` igual a `proporcional`) gera `audio_sincronia_estimada`, categoria `audio`, status `aviso`, mensagem `Sincronia das palavras estimada, sem alinhamento fonético. Confira as legendas ouvindo o vídeo.` A timeline leva `metodo_alinhamento?`.
19. Medida nula de True Peak, LUFS ou brilho gera `medicao_ausente`, status `aviso`, com o nome da medida. LUFS e True Peak de projeto sem voz e sem som ficam fora.

## Nunca
- Nunca um projeto aprovado aponta para MP4 feito com outra entrada.
- Nunca o render apaga ou troca o `roteiro.txt`.

## Corridas
CLI e Cabine no mesmo projeto ao mesmo tempo: fora do escopo. Duas tarefas na Cabine: T04.

## Não mexer
Hash de segmento, formato do quadro e chamadas síncronas (T03). Rotas da Cabine (T04).
