# T04: a Cabine só obedece ao próprio usuário

**Objetivo:** impedir que outro site aberto no navegador comande a Cabine, sem login e sem passo extra. Impedir também que dois pedidos estraguem o mesmo projeto.
**Fonte:** análise de 2026-12-25; o usuário confirmou que a Cabine é sempre local.
**Revisão do contrato:** devolvido uma vez por um revisor; os 11 pontos dele estão resolvidos abaixo.

## Onde cada peça vai
- `cabine/protecao.ts`: `verificarOrigemLocal(req): string | null` (motivo da recusa ou `null`).
- `cabine/tarefas.ts`: tarefas ativas, reserva de projeto e último erro, tirados de `servidor.ts`.
- `cabine/porta.ts`: detecção de porta ocupada.
- A página fica na T07. Esta task muda só o servidor e a engine.

## Origem
1. `Host` válido: `localhost`, `127.0.0.1` ou `[::1]`, com ou sem porta, sem diferença de maiúsculas. Outro valor: `403` e `{ "erro": "Acesso permitido só pelo endereço local da Cabine." }`, em toda rota e método. Sem `Host` em HTTP/1.1, vale o `400` do próprio Node.
2. Método diferente de `GET` e `HEAD` com `Origin`: aceita só se `Origin` é `http://` mais o `Host` do pedido. Outro valor, inclusive `null`: `403` e `{ "erro": "Pedido de outra origem recusado." }`. Sem `Origin` (curl, CLI): aceita. A comparação não diferencia maiúsculas.
3. A recusa acontece antes de ler o corpo e sem efeito em disco.

## Entradas
4. Id de projeto com `..` (em qualquer posição, inclusive `a..b`), `\`, barra inicial, letra de unidade ou caractere nulo: `400` com `Identificador de projeto inválido.` O formato `<perfil>/<id>` continua válido e abre exatamente aquele projeto, mesmo que outro perfil tenha o mesmo id. A regra vale em `carregarManifestoPorId`, para a CLI também. As operações da engine chamadas pela Cabine recebem `<perfil>/<id>`.
5. `POST /midia`: `url_download` aceita `https://` ou `local://assets/...`. Outro protocolo, `local://` com `..` ou fora de `assets/`: `400` com `Endereço de imagem inválido.` A regra vale em `materializarImagemNoProjeto`.
   - `local://` válido com arquivo inexistente, ou que aponta para uma pasta: `400` com `Imagem do acervo não encontrada.`, sem acesso à rede.
   - Redirecionamento: segue no máximo 5, e cada endereço precisa ser `https://`. Um `Location` relativo é resolvido sobre o endereço atual. Fora disso: `Endereço de imagem inválido.`
   - Mais de 25 MB: para o download, `400` com `Imagem excede o limite de 25 MB.`, e nada fica no disco.
   - `buscarImagens` descarta resultado que não é `https://` nem `local://`, para a busca não oferecer foto que a regra recusa. O descarte acontece antes de contar o limite.

## Um pedido por vez em cada projeto
6. Cada projeto, identificado por `<perfil>/<id>` do manifesto resolvido (nunca pelo texto da URL), aceita uma operação de cada vez. `PUT roteiro`, `POST audio` e `POST midia` **reservam** o projeto do início ao fim do pedido. `executar` e `aprovar` ocupam até a tarefa acabar.
7. Projeto ocupado: `409` com `Aguarde a tarefa em andamento terminar.`, sem efeito em disco. A reserva é feita antes de esperar o corpo ou o download, e sempre é liberada, inclusive com erro ou conexão interrompida. A limpeza também responde `409` enquanto há reserva, com a mensagem atual dela.
8. O manifesto é lido depois da reserva, e nunca antes.

| Par ao mesmo tempo, no mesmo projeto | Resultado |
|---|---|
| `midia` e `executar` | O primeiro a chegar roda; o segundo recebe `409` |
| `midia` e `midia` | O primeiro roda; o segundo recebe `409` |
| `roteiro` ou `audio` e `executar` | O primeiro roda; o segundo recebe `409` |
| Operações em projetos diferentes | As duas rodam |

9. `POST aprovar`, nesta ordem: projeto ocupado (`409`, item 7); vídeo antigo, por `verificarFinalAtualizado` (`409` com a mensagem dela). Nos dois casos nenhuma tarefa começa. Outro erro dela segue a regra geral (`400`). Para distinguir, a T02 passa a lançar a classe exportada `ErroFinalDesatualizado`.

## Erro de tarefa
10. Falha de tarefa em segundo plano: `GET /api/projetos/<id>` traz `erroUltimaTarefa: string | null`, e `/api/pulso` muda. A assinatura do pulso leva um contador, então a mesma mensagem duas vezes muda o pulso duas vezes. Só uma tarefa que **começa** limpa o erro; pedido recusado não limpa. A limpeza de `projetos_e_outputs` esquece todos os erros; a simulação da limpeza não esquece nenhum.

## Porta
11. Antes de escutar, a Cabine tenta **conectar** em `127.0.0.1:<porta>` e `[::1]:<porta>`. Se alguém atende, ela não sobe e mostra a mensagem de porta ocupada da T01. O prazo de cada tentativa é 500 ms. Ela nunca abre porta para testar. Sistema sem IPv6: a tentativa em `::1` falha e não impede nada. O teste usa um servidor só em `::1`, e é pulado, com motivo, se a máquina não tem IPv6.

## Regras da revisão de segurança (2026-12-25)
12. Toda resposta, inclusive erro e recusa (salvo a recusa que o próprio Node gera antes de chegar à Cabine), leva `X-Frame-Options: DENY` e `Content-Security-Policy: frame-ancestors 'none'`. Motivo: outro site punha a Cabine numa moldura e aproveitava o clique do usuário.
13. Um id de projeto tem no máximo uma `/`. Mais de uma: `400` com `Identificador de projeto inválido.` Ao carregar um projeto, `pasta_projeto` do manifesto precisa ser a pasta onde o manifesto está; e nenhum caminho do manifesto que a engine lê, grava ou apaga em nome do projeto pode apontar para fora dela, salvo o entregável em `output/`. Fora disso: `Manifesto do projeto inválido.`, sem efeito em disco. A conferência usa o caminho real de cada caminho do manifesto e das pastas `originais/` e `intermediarios/`: se um deles é link para fora, o manifesto é inválido. Um link em outro arquivo da pasta não invalida o projeto; ele só não é servido nem usado (regra 17). A conferência não percorre a pasta inteira. Ela inclui os arquivos de nome fixo que a engine grava na pasta: `manifesto.json`, `recados.md`, `audio_final.wav`, `qualidade.json` e `prompt_roteiro.txt`. Manifesto criado pelo próprio sistema continua válido, com `/` ou com `\` nos caminhos. Motivo: um manifesto forjado fazia a Cabine devolver o `.env`.
14. A criação de projeto conta como operação em andamento. Do início do pedido, antes de ler o corpo, até o fim, a limpeza responde `409`. Assim que o id existe, o projeto fica reservado até a criação acabar ou falhar: `audio`, `midia`, `roteiro`, `executar` e `aprovar` respondem `409`. Duas criações ao mesmo tempo continuam permitidas.
15. Erro ao ler um arquivo servido (arquivo travado, apagado no meio) encerra só aquela resposta: `500` se nada foi enviado, conexão fechada se já começou. A Cabine continua no ar.
16. `ateEtapa` em `executar` aceita só `previa` e `final`; ausente ou `null` vale o padrão atual. Outro valor: `400` com `Etapa inválida.`, sem começar tarefa.
17. Arquivo citado no `roteiro.txt` (`imagem="..."`, música e áudio externo) só é usado se está na pasta do projeto ou em `assets/`, sem `..`, sem caminho absoluto e sem link que saia dali, e se tem extensão do seu tipo: imagem (`.png .jpg .jpeg .webp .gif .svg .avif`) ou áudio (`.mp3 .wav .m4a .ogg .flac .aac .opus`). `https://` e `data:image/` em `imagem` continuam como hoje. Fora disso, o arquivo conta como inexistente: a engine não o copia, não o lê e não o cita numa mensagem com conteúdo. A regra vale numa função só, usada por todos os pontos que leem arquivo citado no roteiro. Motivo: `imagem=.env` no roteiro copiava o arquivo para uma pasta que a Cabine serve.
18. Um `manifesto.json` ilegível ou sem os campos obrigatórios não derruba a lista: `/api/estado` e `/api/pulso` ignoram esse projeto e respondem `200` com os outros. Vale também para manifesto recusado pela regra 13 e para os comandos da CLI que listam projetos. O projeto não some em silêncio: `/api/estado` traz `projetos_invalidos: string[]` com `<perfil>/<pasta>`, e a CLI mostra `Projeto ignorado, manifesto inválido: <perfil>/<pasta>`.
19. Upload com nome vazio, `.`, `..`, com mais de 200 caracteres, terminado em ponto ou espaço, ou reservado do Windows (`con`, `nul`, `prn`, `aux`, `com1` a `com9`, `lpt1` a `lpt9`, com ou sem extensão): `400` com `Nome de arquivo inválido.` Vale em todo sistema. Nenhuma mensagem de erro da Cabine traz caminho absoluto do computador nesse caso.

O script no título de foto da busca (achado 3) é resolvido pela página nova da T07, que usa `textContent`. Por isso, T04 e T07 vão para o GitHub juntas.

## Nunca
- Nunca a Cabine escuta fora de `127.0.0.1`.
- Nunca a resposta traz conteúdo do `.env`.
- Nunca uma gravação usa manifesto lido antes da reserva.

## Fora do escopo
CLI e Cabine no mesmo projeto ao mesmo tempo.

## Reaproveitar
`servirArquivoSeguro`, `verificarFinalAtualizado` (T02), `responderJson`.
