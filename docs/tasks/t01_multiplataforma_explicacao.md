# T01: explicação

A T01 faz o projeto instalar, testar e renderizar no Windows e no Linux sem configuração manual.

## 1. A Cabine não subia no Windows
**Antes:** o código comparava `import.meta.url` com `file://` mais o caminho do arquivo. No Windows o endereço tem `file:///C:/...`, a comparação nunca era verdadeira, e o programa terminava sem erro.

**Agora** (`cabine/servidor.ts`):
```ts
function iniciadoPelaLinhaDeComando(): boolean {
  const arquivo = process.argv[1];                      // caminho que o Node recebeu
  return Boolean(arquivo) && existsSync(arquivo)
    && realpathSync(arquivo) === fileURLToPath(import.meta.url); // compara caminho com caminho, sem link
}
```
Porta ocupada mostra uma mensagem e sai com código 1.

## 2. O Python tem lugar diferente em cada sistema
**Antes:** `.venv/bin/python` fixo e, na falta dele, `python3`. No Windows, os dois falham.

**Agora** (`engine/ambiente/python.ts`):
```ts
const executavel = plataforma === 'win32' ? ['Scripts', 'python.exe'] : ['bin', 'python']; // layout do venv
for (const pasta of PASTAS_POR_USO[uso]) { ... }  // 'ia' tenta .venv_ia e depois .venv
```
Sem ambiente Python, o erro diz `Rode "npm run preparar"`. Todo processo Python recebe `PYTHONUTF8=1`, para os acentos não quebrarem no Windows.

## 3. A legenda falhava com `C:\`
**Antes:** o caminho completo ia dentro do filtro `ass=`, que usa `:` e `\` como separadores.

**Agora** (`engine/render/renderizador.ts`):
```ts
const pastaDeExecucao = opts.legendasAss ? path.dirname(path.resolve(opts.legendasAss)) : undefined; // o FFmpeg roda na pasta da legenda
if (opts.legendasAss) filtros.push(`ass=${path.basename(opts.legendasAss)}`);                        // e recebe só o nome do arquivo
```
Alternativa descartada: escapar o caminho em dois níveis. É frágil com aspas e acentos.

## 4. GPU e codificador
`escolherGl` usa a GPU, salvo no Linux sem `/dev/dri/renderD128`. `escolherCodificador` codifica um clipe curto de verdade em cada opção e fica com a primeira que funciona. `HS_GL` e `HS_CODIFICADOR` forçam a escolha. A T03 muda o padrão do vídeo final para `libx264`, por causa do tamanho.

## 5. Os testes mexiam nos projetos reais
**Antes:** um teste rodava a limpeza de verdade em `projetos/`.

**Agora** (`engine/caminhos.ts`):
```ts
export const RAIZ_DADOS = path.resolve(process.env.HS_RAIZ_DADOS || RAIZ); // sem a variável, nada muda
export const DIR_PROJETOS = path.join(RAIZ_DADOS, 'projetos');             // os testes apontam para uma pasta temporária
```
`tests/ambiente_isolado.ts` define a variável e aborta o teste se ela for ignorada.

## 6. Instalação
`npm run preparar` confere e instala o que falta. `--verificar` só confere. Ele não usa `sudo`, não instala pacote do sistema e não lê o `.env`. O `numpy` foi para `2.4.6`, que aceita Python 3.11. O Remotion foi para `4.0.551`, e `npm audit` mostra 0 vulnerabilidades (eram 12).

## Sobra algo solto? Abre brecha?
- **Solto:** `export` de `comporMp4FinalOuPrevia` ainda sem uso fora do arquivo.
- **Brecha:** não. O servidor continua só em `127.0.0.1`. A proteção contra outros sites é a T04.

## Revisão e provas
- O revisor devolveu uma vez: um teste passava do tempo com a máquina carregada, e faltavam testes para as fontes da Cabine e para `PYTHONUTF8`. Corrigido. A segunda rodada aprovou.
- **Provado no Windows:** 47 testes de Node, 3 de Python e typecheck.
- **Provado no Linux** (contêiner `node:22-bookworm`, sem GPU): `npm run preparar`, typecheck, 44 testes de Node e 3 de Python. Os 3 testes de Node criados na revisão entraram depois da cópia usada e ainda não rodaram no Linux.
- **Sem prova no Linux:** um vídeo completo renderizado e o uso de GPU.
- **Sem prova:** NVENC, AMF e a CI no GitHub.
- **Sem teste:** `preparar` rodado duas vezes (conferido à mão) e o retorno para `libx264` (conferido à mão; o teste entra na T03).

## Acerto de 2026-12-26: versão do Python
**Antes:** `preparar` usava o Python padrão do Windows. Com o 3.15, a instalação falhava, porque o `onnxruntime` só tem pacote pronto do 3.11 ao 3.14. O teste do GitHub achou o defeito.
**Agora** (`cabine/preparacao/sistema.ts`): se o Python padrão não serve, `preparar` procura do 3.14 ao 3.11 entre os instalados. Um `.venv` com versão que não serve é refeito.
```ts
const refazer = foraDoIntervalo && !venvEhLink(); // `venv --clear` seguiria o link e apagaria a pasta de destino
```
- **Solto:** quem tem só o Python 3.15 precisa instalar outro. A mensagem mostra o comando.
- **Sem prova:** o gerenciador novo de Python para Windows. A variável que impede o download automático vem da documentação oficial.

## Acerto de 2026-12-26: discos diferentes e áudio que é link

O GitHub testa o Windows com o projeto em `D:` e a pasta temporária em `C:`. Isso mostrou um defeito que um PC com um disco só não mostra.

**Fontes em outro disco** (`cabine/arquivos_servidos.ts`):

```ts
if (!estaDentro(DIR_PROJETOS, arquivo)) return false;
```

Entre dois discos, `path.relative` devolve um caminho absoluto. A Cabine tratava a fonte como arquivo de um projeto, não achava a pasta e respondia 500. Agora a função `estaDentro` decide primeiro se o arquivo está em `projetos/`. A proteção contra link que sai do projeto continua igual.

**Áudio que é link** (`engine/ciclo/orquestrador.ts`):

```ts
if (lstatSync(origem).isSymbolicLink()) {
  copyFileSync(origem, destino);
  rmSync(origem, { force: true });
  return;
}
```

Antes, um link em `input/` ia para o projeto como link. Agora o projeto recebe o conteúdo, e só o link sai de `input/`. O arquivo original nunca muda. Se a cópia falhar, o link fica. Um link fora de `input/` é só copiado.

**Mensagem de falha** (`cabine/gerar_exemplo.ts`): se o processo morrer sem escrever nada, `gerar-exemplo` mostra o código de saída.

**Testes:** o `fs.cpSync` do Node 22 no Windows derruba o processo quando o caminho tem acento. Os testes agora copiam arquivo a arquivo com a função `copiar`. O código do projeto não usa `cpSync`.

**Ponta solta:** um link quebrado em `input/` faz a lista de `input/` falhar. Isso já existia antes deste acerto.
