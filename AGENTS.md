# AGENTS.md

Regras para qualquer agente de IA neste projeto. Nenhuma integração com um agente específico é necessária.

## Contexto

Estudio de historias em video: o usuario descreve ideia + estilo (ou cola um roteiro) no chat; o agente escreve
`roteiro.txt` e gera o mp4 vertical (1080x1920). Nao ha editor humano: o video sai inteiro do codigo.

## Antes de qualquer video, leia (nesta ordem)

1. `docs/guia_agente.md`: fluxo completo, formato do roteiro, regras de qualidade, armadilhas ja vividas.
2. `docs/formatos/README.md`: consulte se o pedido mencionar um dos formatos.
3. `docs/preferencias.md`: histórico criativo das séries originais; só aplique quando relevante ao pedido.
4. `docs/arquitetura.md`: so se for mudar o pipeline. `docs/formato_episodio.md`: formato JSON interno.

## Comandos

```bash
npm run -s roteiro -- prompt "ideia"          # instruções e catálogo para chat externo ou agente
npm run -s roteiro -- validar resposta.txt    # sem render ou gravação
npm run -s roteiro -- importar resposta.txt   # grava o episódio; imprime a pasta
npm run -s referencia [-- cenas|sons|efeitos|estilos]   # o que existe (nao leia src/ para isso)
npm run -s biblioteca -- genero <genero>      # trilhas e sons de um genero (CC0); -- busca <palavra>, -- baixar <cat>
npm run -s conferir -- series/<serie>/<ep>    # folha de contato: leia so build/conferir.jpg
npm run -s produzir -- series/<serie>/<ep>    # mp4 final (so refaz o que mudou)
npm run -s volume -- series/<serie>/<ep>      # mede fala x fundo, quando há pausas suficientes
npm test && npm run -s typecheck
```

## Regras de codigo

- TypeScript roda direto no Node (type stripping): imports com extensao `.ts`/`.tsx`, `import type` para tipos, sem `enum`/`namespace`.
- Animacao SEMPRE derivada de `useCurrentFrame()`. Nunca `useFrame` do R3F, `Math.random()` ou `Date.now()`; use `random(seed)` do Remotion.
- Cena nova = `src/video/cenas/<tipo>.tsx` (export default + `export const exemplo` + bloco `// params:`) + registro em `cenas/registro.ts`.
- Episodios: edite so `series/<serie>/<ep>/roteiro.txt`; `episodio.json` e `cenas/*.json` sao gerados.
- Etapas independentes: audio nao depende do video e vice-versa.
- Blocos 3D em `src/video/three/`; blocos 2D reutilizaveis (ex.: criaturas) em `src/video/componentes/`.
- Efeito sonoro novo = funcao com docstring em `src/audio/sfx.py` registrada em `EFEITOS`, ou um .wav em `assets/sons/`.
- Efeito de voz novo = `src/audio/efeitos_voz.py` (com comentario acima) + nome em `EFEITOS_VOZ` (`src/roteiro/tipos.ts`).
- Nunca ler nem exibir o conteudo de `.env` (chave da NVIDIA).
- Nomes em snake_case e portugues, seguindo o padrao existente.

## Nao fazer

- Nao versionar `build/`, mp4, `.venv`, `node_modules` ou modelos TTS.
- Nao adicionar servicos pagos ou que exigem conta sem autorizacao.
- Nada de musica, imagem, fonte ou marca de terceiros: tudo livre de direitos.
- Nao declarar que o audio/video esta bom sem dizer que nao foi ouvido/assistido; mostre os numeros de `volume`.

## Aprendizado continuo

- Usuario aprovou um video? Registre o formato em `docs/formatos/`.
- Usuario deu uma preferencia? Anote em `docs/preferencias.md` com a data.
- Errou algo que outro agente tambem erraria? Acrescente em "Armadilhas" no `docs/guia_agente.md`.
