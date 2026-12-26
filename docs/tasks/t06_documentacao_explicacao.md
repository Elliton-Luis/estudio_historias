# T06: explicação

Os documentos descrevem o projeto atual, e não mais o projeto antigo.

## O que mudou
- **`README.md`:** 59 linhas. Diz como baixar, instalar, pedir o vídeo ao agente e acompanhar na Cabine.
- **`AGENTS.md`:** o agente lê os recados ao começar e antes de cada prévia. Ele pergunta se o usuário quer legenda antes de escrever o roteiro.
- **`docs/guia_agente.md`:** fluxo completo, formato do roteiro, legenda, idioma e variáveis `HS_*`.
- **`docs/arquitetura.md`:** etapas, render, aprovação e limpeza, conferidos no código.
- **`docs/preferencias.md`:** nenhuma preferência saiu. A regra "apenas vídeos em inglês" deu lugar à decisão de 2026-12-25: `pt-br` como padrão e qualquer idioma aceito.
- **`.env.exemplo`:** saiu `HS_IA_MODELO`, que o código não lê.
- **`perfis/`:** dois textos ainda citavam o grão e um parâmetro antigo.

## Correções de código que saíram da conferência
```ts
escolherCodificadorDoFinal() // `preparar` e a composição usam a mesma função: a mensagem diz o codificador real
```
`criar --tema` só mostra o caminho da locução quando o arquivo existe.

## Riscos
- **Solto:** a skill `video-analog-horror` continua no projeto, com aviso de que não existe perfil para ela.
- **Solto:** `legendas:` só entende `true` e `false`. Outro valor desliga a legenda sem aviso.
- **Sem prova:** o download do Kokoro e a instalação do `.venv_ia` não foram executados.
- **Brecha:** nenhuma conhecida.
