---
name: nova-historia
description: Transformar uma historia (ideia, roteiro ou sinopse + estilo) em video no estudio_historias. Use quando o usuario mandar uma historia, roteiro ou pedir um episodio novo ou ajustes em um episodio.
---

# Historia -> video

A fonte unica das regras e o projeto (vale para qualquer IA). Leia, nesta ordem:

1. `docs/guia_agente.md` (fluxo, formato do roteiro.txt, qualidade, armadilhas)
2. `docs/preferencias.md` (vozes, ritmo, audio)
3. `docs/formatos/README.md` (formatos validados; se combinar, abra o do formato e siga)

Resumo: escreva so `series/<serie>/<ep>/roteiro.txt` -> `npm run -s conferir` (ler `build/conferir.jpg`)
-> `npm run -s produzir` -> `npm run -s volume` (tem que dar OK) -> responder curto com o caminho do mp4.
