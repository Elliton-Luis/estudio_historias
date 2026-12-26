# T04 e T07: explicação

As duas vão no mesmo commit. A página antiga tinha uma falha de segurança que só a página nova fecha, e a proteção da T04 mexe nas mesmas rotas.

## 1. Só você comanda a Cabine (T04)
**Antes:** qualquer site aberto no navegador podia mandar pedidos para `localhost:3000`, inclusive a limpeza.

**Agora** (`cabine/protecao.ts`):
```ts
if (!HOST_LOCAL.test(host)) return 'Acesso permitido só pelo endereço local da Cabine.';     // barra domínio que aponta para o seu PC
return origem.toLowerCase() === `http://${host}`.toLowerCase() ? null : 'Pedido de outra origem recusado.'; // barra outro site
```
Toda resposta também proíbe moldura (`frame-ancestors 'none'`): sem isso, um site escondia a Cabine e aproveitava o seu clique.

## 2. Uma operação por vez em cada projeto (T04)
**Antes:** baixar uma foto durante o render gravava o manifesto antigo por cima do novo.

**Agora** (`cabine/tarefas.ts`):
```ts
if (reservados.has(referencia)) throw new ErroProjetoOcupado(); // responde 409
reservados.add(referencia);                                     // reserva antes de esperar corpo ou download
try { await pedido(...) } finally { if (!viraTarefa) reservados.delete(referencia); } // sempre libera
```

## 3. Arquivo fora do projeto não entra (T04)
O id aceita no máximo `<perfil>/<id>`. O manifesto não pode apontar para fora da própria pasta. Um arquivo citado no roteiro só vale na pasta do projeto ou em `assets/`, com extensão de imagem ou áudio. Antes, um manifesto forjado ou `imagem=.env` fazia a Cabine mostrar o `.env`.

## 4. Página nova (T07)
`cabine/pagina.ts` saiu. A página fica em `cabine/pagina/`, em HTML, CSS e módulos JS, sem framework, sem etapa de build e sem endereço externo. Ela mostra uma próxima ação, o vídeo, as cenas, o roteiro e os recados. Quem cria projeto é o agente. Todo texto entra por `textContent`, então um título com HTML aparece como texto.

## 5. Recados para o agente (T07)
Um recado é uma linha em `recados.md`, na pasta do projeto:
```ts
const linha = `- [ ] #${numero} ${criado_em} | ${recado.alvo} | ${recado.texto}\n`; // legível por pessoa e por agente
```
O agente lê com `npm run -s cli -- recados` e marca com `--resolver=<numero>`. Alternativa descartada: banco de dados, porque o arquivo já resolve e o agente lê direto.

## Sobra algo solto? Abre brecha?
- **Solto:** a CLI e a Cabine no mesmo projeto ao mesmo tempo não têm reserva entre si.
- **Solto:** `servidor.ts` e `cli.ts` passam de 200 linhas, e `criarServidorCabine` passa de 40.
- **Brecha aceita:** outro programa do seu próprio computador pode chamar a Cabine. Ele já teria acesso aos seus arquivos.
- **Mudança visível:** um projeto com manifesto estragado aparece como `Não abriu`, em vez de esvaziar a lista.

## Revisão e provas
- A segurança devolveu a primeira versão com três falhas que bloqueavam. Na segunda rodada, nenhuma se reproduziu, e ela aprovou.
- A revisão comum aprovou a T04. A T07 voltou uma vez, por misturar projetos de mesmo id em perfis diferentes.
- A página foi conferida em Chrome: 360 px, tema escuro, teclado, edição não salva e console sem erro.
