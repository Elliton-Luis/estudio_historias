# T01: Windows e Linux com seleção automática

**Objetivo:** o projeto instala, testa e renderiza no Windows e no Linux sem configuração manual.
**Fonte:** pedido do usuário de 2026-12-25 (`docs/tasks/README.md`).
**Provado antes da task, no Windows:** `npm run cabine` termina sem servidor; `.venv/bin/python` não existe; o filtro `ass=` falha com `C:\`; `numpy==2.5.5` não instala no Python 3.11.

## Onde cada peça vai
- `engine/caminhos.ts`: caminhos de código e de dados.
- `engine/ambiente/python.ts`: `localizarPython(uso: 'principal' | 'ia', opcoes?: { raiz?: string; plataforma?: NodeJS.Platform }): string | null` e `exigirPython(uso, opcoes?): string`.
- `engine/ambiente/video.ts`: `escolherGl(opcoes?)` e `escolherCodificador(opcoes?)`.
- `cabine/preparar.ts`: comando `npm run preparar`. Pode ter arquivos auxiliares em `cabine/preparacao/`.
- `cabine/testar.ts`: executor do `npm test`.
- `tests/ambiente_isolado.ts`: pasta temporária dos testes (dono: agente de testes).

## Comportamentos
1. `HS_RAIZ_DADOS` define a pasta de dados. Sem ela, a pasta de dados é a raiz do repositório. `RAIZ_DADOS`, `DIR_INPUT`, `DIR_PROJETOS`, `DIR_OUTPUT`, `DIR_ASSETS`, `ARQ_CONFIG_CABINE` e `ARQ_INDICE_ASSETS` ficam nela. `RAIZ`, `DIR_ENGINE`, `DIR_PERFIS`, `DIR_CABINE` e o novo `DIR_FONTES` (`<RAIZ>/assets/fontes`) ficam sempre no repositório. Todo caminho relativo gravado no manifesto ou no acervo resolve por `RAIZ_DADOS`. O `sfx.py` também respeita `HS_RAIZ_DADOS`.
2. `localizarPython('principal')` devolve `<raiz>/.venv/Scripts/python.exe` no `win32` e `<raiz>/.venv/bin/python` nos outros. `'ia'` procura `.venv_ia` e depois `.venv`. Arquivo inexistente não conta. Sem nenhum, devolve `null`. A `raiz` padrão é o repositório.
3. `exigirPython` lança `Python do projeto não encontrado. Rode "npm run preparar".` quando `localizarPython` devolve `null`. Nenhum código usa `python3` solto. Exceção: `listarSonsSinteticosBase` mantém o retorno atual para `listarSonsDisponiveis()`.
4. Todo processo Python recebe `PYTHONUTF8=1`. O `tts.py` chama os motores com `sys.executable` e procura `.venv_ia` nos dois layouts (`Scripts/python.exe` e `bin/python`).
5. `npm run cabine` sobe o servidor nos dois sistemas, em caminho com espaço ou acento também. Importar `cabine/servidor.ts` não abre porta. Porta ocupada: escreve `A porta <N> já está em uso. Feche o outro programa ou defina PORT.` e sai com código 1.
6. A composição com legenda `.ass` funciona quando a pasta do projeto tem `:`, `\`, espaço, acento ou aspas simples. Solução pedida: executar o FFmpeg com `cwd` na pasta do `.ass` e usar só o nome do arquivo; os outros caminhos são absolutos.
7. `escolherGl({ plataforma, existeGpuLinux, variavel })`: `HS_GL` válido (`angle`, `swangle`, `egl`, `swiftshader`, `vulkan`) vence; `linux` sem `/dev/dri/renderD128` devolve `swangle`; o resto devolve `angle`. `HS_GL` inválido lança erro que lista os valores.
8. `escolherCodificador({ plataforma, variavel, testar })`: com `HS_CODIFICADOR=cpu`, devolve `libx264` sem testar nada. Senão testa, nesta ordem, `h264_nvenc`, `h264_qsv` e `h264_amf` (este só no `win32`), e devolve o primeiro que codifica de verdade um clipe curto. Nenhum funciona: `libx264`. O resultado real fica em memória até o processo acabar. Se o codificador escolhido falhar no vídeo final, o render refaz com `libx264`. Os argumentos atuais de `h264_qsv` e `libx264` não mudam.
9. `npm run preparar` faz, nesta ordem: confere Node >= 22.18; roda `npm ci` se falta `node_modules`; confere `ffmpeg` e `ffprobe` no PATH e o filtro `ass`; acha um Python >= 3.11 do sistema (`py -3`, `python`, `python3` no `win32`; `python3`, `python` nos outros); cria `.venv` se falta; instala `requirements.txt`; baixa o Chrome do Remotion; mostra a GPU e o codificador escolhidos. Rodar de novo não quebra nem recria o que está pronto.
10. `npm run preparar -- --verificar` só confere, sem instalar nem criar nada.
11. Cada item sai em uma linha `[OK]`, `[AVISO]` ou `[FALTA]`. Item obrigatório que falta mostra o comando de instalação do sistema (`winget install Gyan.FFmpeg`, `sudo apt install ffmpeg`, `winget install Python.Python.3.12`, `sudo apt install python3 python3-venv`), e o comando sai com código 1. O alinhamento fino (`.venv_ia`) ausente é `[AVISO]`.
12. `npm test` roda os testes de Node e depois os de Python, nos dois sistemas. Sai com 1 se um dos dois falhar, e roda os dois sempre. `npm test -- <arquivos.test.ts>` roda só esses arquivos e pula o Python.
13. `requirements.txt` instala no Python 3.11 a 3.13 (`numpy==2.4.6`). O README diz Python 3.11 a 3.14.
14. `npm run studio` funciona nos dois sistemas: usa `process.execPath` com o CLI do Remotion em `node_modules`, sem `npx`.
15. Os pacotes do Remotion sobem juntos para `4.0.551`, e `npm audit` não mostra item alto nem crítico. Se sobrar um sem correção publicada, declare qual.
16. Caminhos gravados no manifesto usam `/` nos dois sistemas (hoje `miniatura` sai com `\` no Windows).
17. A CI roda `npm ci`, `npm run preparar`, typecheck e `npm test` em `ubuntu-24.04` e `windows-latest`, com FFmpeg instalado, Python 3.12.

## Nunca
- Nunca um teste grava ou apaga em `input/`, `projetos/`, `output/`, `assets/` ou `cabine_config.json` do repositório.
- Nunca o `preparar` usa `sudo`, instala pacote do sistema ou lê o `.env`.
- Nunca se monta comando com `shell: true` e texto do usuário.

## Reaproveitar
`criarServidorCabine`, `listarSonsDisponiveis`, `comporMp4FinalOuPrevia`. O teste existente `tests/ciclo_cabine_limpeza.test.ts` passa a usar `tests/ambiente_isolado.ts` como primeiro import e cria o arquivo que serve por HTTP.

## Não mexer
Lógica de etapas do orquestrador, hash de segmento e formato PNG (T02 e T03).

## Acerto de 2026-12-26: versão do Python
O teste do GitHub no Windows achou o defeito: `py -3` pega o Python mais novo (3.15), e o `onnxruntime` só tem pacote pronto do 3.11 ao 3.14.
- A. `preparar` só aceita Python do 3.11 ao 3.14. Se o Python padrão está fora desse intervalo, procura os outros instalados, do mais novo ao mais antigo: `py -3.14` a `py -3.11` no Windows, `python3.14` a `python3.11` no Linux.
- B. Se só existe versão fora do intervalo, a mensagem `[FALTA]` diz a versão achada, o intervalo aceito e o comando de instalação de uma versão que serve.
- C. `.venv` criado com versão fora do intervalo: `preparar` cria de novo com `venv --clear` quando há um Python que serve. Com `--verificar`, só avisa. `.venv` dentro do intervalo nunca é refeito.
- D. O intervalo fica num só lugar do código.
- E. `.venv` que é link ou junção: `preparar` nunca usa `--clear` nele nem apaga o destino. Fora do intervalo, mostra `[FALTA]` e pede para a pessoa remover o link.
- F. As chamadas ao Python do sistema usam `PYTHON_MANAGER_AUTOMATIC_INSTALL=false`: `preparar` nunca faz o Windows baixar um Python sozinho.

## Acerto de 2026-12-26: projeto e pasta temporária em discos diferentes
No Windows do GitHub, o projeto fica em `D:` e a pasta temporária em `C:`, com nome curto (`RUNNER~1`). As fontes davam erro 500. Os testes de `gerar-exemplo` falhavam sem mensagem por outra causa: o `fs.cpSync` do Node 22 no Windows aborta com acento no caminho, e só os testes o usam.
- G. O projeto, a pasta de dados e a pasta temporária podem ficar em discos diferentes, e o caminho pode vir com nome curto do Windows. A Cabine, a CLI e `gerar-exemplo` funcionam igual. As proteções da T04 continuam.
- H. Quando `gerar-exemplo` falha, a mensagem sempre diz o motivo.
- I. Áudio que é link simbólico é sempre copiado, com o conteúdo do alvo: em `input/` ou fora dela, com ou sem caminho informado. O link e o alvo ficam onde estão, menos o link que está em `input/`, que sai da pasta depois da cópia.
