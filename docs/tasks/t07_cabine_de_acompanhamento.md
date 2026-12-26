# T07: Cabine para acompanhar, ver, editar e citar

**Objetivo:** o usuário trabalha com o agente aberto no projeto e usa a Cabine como apoio.
**Fonte:** pedido do usuário de 2026-12-25 (`docs/tasks/README.md`).

## Decisões
- A página deixa de criar projeto por formulário. Quem cria é o agente. A rota `POST /api/projetos` continua.
- "Citar" vira um **recado**: o usuário escreve na Cabine, o recado vai para um arquivo da pasta do projeto, e o agente lê esse arquivo.
- Sem framework, sem etapa de build e sem recurso da internet (fonte, script ou ícone).

## Onde cada peça vai
- `cabine/pagina/index.html`, `cabine/pagina/estilo.css` e `cabine/pagina/*.js` (módulos ES, no máximo 200 linhas cada). `cabine/pagina.ts` some.
- `engine/ciclo/recados.ts`: `listarRecados`, `adicionarRecado`, `resolverRecado`.
- Rotas novas em `cabine/servidor.ts` ou em arquivo próprio de rotas.

## Recados
1. O arquivo é `recados.md` na pasta do projeto, uma linha por recado: `- [ ] #1 2026-12-25 14:03 | cena:abertura | Troque a foto.` Resolvido usa `[x]`. O alvo é `geral`, `cena:<id>`, `roteiro`, `video:<mm:ss>` ou `arquivo:<nome>`.
2. `POST /api/projetos/<id>/recados` com `{ alvo, texto }`: `201` e `{ recado }`. Quebra de linha vira espaço, e `|` no texto é aceito. Texto vazio ou com mais de 1000 caracteres, ou alvo fora do formato: `400`, sem gravar.
3. `GET /api/projetos/<id>/recados`: `{ recados: [{ numero, criado_em, alvo, texto, resolvido }] }`, os abertos primeiro. Sem arquivo: lista vazia.
4. `POST /api/projetos/<id>/recados/<numero>/resolver`: `200`. Número inexistente: `404` com `Recado não encontrado.`
5. `npm run -s cli -- recados <id>` lista os abertos; `--resolver=<numero>` resolve. Sem id, lista os abertos de todos os projetos.
6. O número nunca se repete no projeto. Linha escrita à mão fora do formato é preservada e ignorada.
7. Recado novo ou resolvido muda `/api/pulso`, também quando o agente edita o arquivo.

## Arquivos
8. Arrastar arquivo para a página, ou escolher pelo botão, manda para `input/` pela rota atual. A página mostra o que está em `input/`.
9. Nome repetido em `input/` não sobrescreve: recebe sufixo `_2`, `_3`.

## Página
10. Um só painel: lista de projetos à esquerda; no centro, vídeo, cenas e roteiro; recados à direita. Em tela estreita (menos de 900 px), tudo em uma coluna, sem rolagem horizontal a partir de 360 px.
11. O topo do projeto mostra o título, o estado em linguagem comum e **uma** próxima ação. Exemplo: `Falta o áudio. Arraste o arquivo para cá.` ou `Vídeo pronto para você conferir.`
12. O vídeo mostra o final quando ele existe e é mais novo que a prévia; senão, a prévia. Um rótulo diz qual é.
13. Cada cena mostra miniatura, id, duração, `Citar` e `Refazer prévia`. Clicar na miniatura leva o vídeo ao início da cena. `Refazer prévia` mostra `previa_cena.mp4` ao terminar, com caminho de volta para o vídeo completo.
14. `Citar` existe na cena, no roteiro, no instante do vídeo e no arquivo. Abre o recado com o alvo preenchido.
15. O roteiro é editável, com `Salvar`. Erro de validação aparece junto do campo, e o texto digitado não se perde. Atualização automática nunca apaga edição não salva: mostra `O arquivo mudou no disco.` com a opção de recarregar.
16. Ações que ficam: gerar prévia, gerar vídeo final, aprovar (pede confirmação), copiar o texto da locução. Qualidade fica recolhida e mostra primeiro as falhas e os avisos.
17. Sem projeto: a página explica em até 3 passos como começar pelo agente, com um pedido de exemplo e o botão de copiar.
18. A limpeza sai da tela principal e fica em `Configurações`, com simulação e confirmação digitada. Acervo e busca de fotos ficam em `Arquivos`.
19. A página atualiza sozinha por `/api/pulso`, sem perder foco, rolagem, texto digitado nem posição do vídeo.
20. Todo texto vindo de dados entra por `textContent` ou por escape de `&`, `<`, `>`, `"` e `'`. Sem `onclick` montado com texto. Título `<img src=x onerror=...>` aparece como texto.
21. Erro da última tarefa (T04) aparece no topo do projeto.

## Visual
Moderno e simples: fundo neutro, uma cor de destaque, bastante espaço, sem gradiente, sem emoji e sem cartão dentro de cartão. Fonte do sistema. Tema claro e escuro pela preferência do sistema. Contraste mínimo de 4,5:1 no texto. Tudo funciona por teclado, com foco visível, e campos têm rótulo. `prefers-reduced-motion` respeitado.

## Nunca
- Nunca a página chama endereço externo, exceto as miniaturas da busca de fotos.
- Nunca um recado altera roteiro ou vídeo sozinho.
- Nunca se perde recado quando dois chegam juntos ao mesmo servidor.

## Esclarecimentos (dúvidas dos testes, 2026-12-25)
- Texto só com espaços ou quebras de linha conta como vazio.
- Deixar ou resolver recado não reserva o projeto: funciona com tarefa em andamento. As gravações em `recados.md` entram em fila, uma por vez.
- Número novo é o maior número do arquivo mais um. Se a pessoa apagar à mão a última linha, o número dela pode voltar. Não há contador separado.
- `video:mm:ss` aceita segundos de 00 a 59.
- `criado_em` usa a hora local do computador.
- Projeto inexistente nas rotas de recados: mesmo código e mesma mensagem das outras rotas de projeto.
- `recados --resolver` com número inexistente mostra `Recado não encontrado.` e sai com código 1.
- Upload com nome repetido: o sufixo vem antes da extensão (`foto_2.png`), sem diferença de maiúsculas.
- Caractere de controle no texto do recado vira espaço; no alvo, o alvo é inválido. Ao listar na CLI, caractere de controle escrito à mão no arquivo também sai como espaço.
- Linha com número fora de 1 a `Number.MAX_SAFE_INTEGER - 1` conta como linha fora do formato: é preservada e ignorada.
- A página identifica cada projeto por `<perfil>/<id>` em tudo: lista, seleção, rotas, rascunho e atualização. Dois projetos com o mesmo id em perfis diferentes nunca se misturam.
- Se `/api/estado` traz `projetos_invalidos`, a lista mostra uma linha discreta: `Não abriu: <perfil>/<pasta>`. Os outros projetos continuam normais.
- `Voltar ao vídeo completo` funciona também com tarefa em andamento.
- `Roteiro salvo.` fica na tela por pelo menos 5 s, ou até a pessoa editar de novo.
