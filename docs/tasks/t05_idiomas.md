# T05: qualquer idioma, com `pt-br` como padrão

**Objetivo:** aceitar qualquer idioma no roteiro, na voz, no alinhamento e nas legendas.
**Fonte:** "idioma padrão pt-br, mas nada deve impedir o ingles ou quaquer idioma" (2026-12-25).

## Onde cada peça vai
- `engine/roteiro/idiomas.ts`: `normalizarIdioma`, `nomeDoIdioma`, `vozPadraoDoIdioma`.
- `engine/roteiro/palavras.ts`: divisão de palavras.

## Comportamentos
1. `normalizarIdioma('en_US')` devolve `en-us`. Vale o formato `xx` ou `xxx` com partes extras de 2 a 8 letras ou números. Vazio ou ausente: `pt-br`. Outro valor lança `Idioma inválido: "<valor>". Use um código como pt-br, en-us ou ja.`
2. O tipo de `idioma` passa a `string` no manifesto e nas opções. Manifesto antigo continua válido.
3. `idioma: <código>` no cabeçalho do roteiro define o idioma do projeto. A opção explícita na criação vence o cabeçalho; sem os dois, `pt-br`. Atualizar o roteiro com `idioma:` atualiza o manifesto; sem a linha, o idioma fica.
4. `criar --idioma=<código>` e `roteiro prompt --idioma=<código>` aceitam qualquer idioma. Hoje `criar` ignora a opção.
5. (Retirado: a T07 tira o formulário de criação da página. A rota `POST /api/projetos` aceita qualquer idioma.)
6. O prompt mostra o nome em português e o código, como `Inglês (Estados Unidos) (en-us)`, e pede que falas e textos na tela saiam nesse idioma.
7. Voz do Kokoro sem voz declarada: `pt-*` `pm_alex`, `en-us` e `en` `am_adam`, `en-gb` `bm_george`, `es-*` `em_alex`, `fr-*` `ff_siwis`, `it-*` `im_nicola`, `hi-*` `hm_omega`, `ja-*` `jm_kumo`, `zh-*` `zm_yunxi`. O código também vale sem a parte regional (`es`, `fr`, `it`). O idioma enviado ao motor é o que ele aceita: `en` vira `en-us`, `fr` vira `fr-fr`, `pt` vira `pt-br`, `zh-*` vira `cmn`, `es-*`, `it-*`, `hi-*` e `ja-*` viram `es`, `it`, `hi` e `ja`.
8. Voz do Magpie sem voz declarada: `pt-*` `PT-BR.Diego`, `en-*` `EN-US.Leo`, `es-*` `ES-US.Diego`, com o idioma no formato `pt-BR`.
9. Idioma sem voz padrão: erro antes da síntese, `O <Kokoro|Magpie> não tem voz padrão para "<código>". Declare "@narrador: ..." no roteiro ou use áudio externo.` Voz declarada sempre vence. Ela recebe o idioma do projeto quando não traz `idioma`.
10. O alinhamento conta letras de qualquer alfabeto. No método proporcional, texto cirílico, árabe, grego, hindi ou japonês recebe tempo em cada palavra. Só pontuação isolada recebe `null`.
11. O método fonético só roda quando todas as palavras com letras viram `a-z` depois de tirar acentos. Senão usa o proporcional, e `metodo` diz `proporcional`. Letras latinas especiais convertem antes: `ß` `ss`, `ø` `o`, `æ` `ae`, `œ` `oe`, `ł` `l`, `đ` `d`, `ı` `i`.
12. Texto sem espaços (japonês, chinês, tailandês) é dividido em palavras por `Intl.Segmenter` no Node, e a legenda quebra linha sem criar espaço que o texto não tem. O `alinhar.py` recebe a lista de palavras pronta e não divide de novo. Textos com espaços têm a mesma divisão de hoje.
13. As legendas em português e inglês saem idênticas às de antes da task.

## Nunca
- Nunca um idioma é recusado com áudio externo ou sem voz.

## Fora do escopo
Fontes para alfabetos não latinos: o navegador e o FFmpeg usam a fonte do sistema. Interface da Cabine traduzida.

## Esclarecimentos (dúvidas dos testes, 2026-12-26)
- Comportamento 10: palavra só de números (`2024`) continua como hoje. A regra 13 vale mais.
- Comportamento 7: a voz padrão vale com e sem região em todas as famílias da lista (`pt`, `en`, `es`, `fr`, `it`, `hi`, `ja`, `zh`).
- Kokoro, idioma enviado: `en-gb` vai como `en-gb`; todo `pt-*` vai como `pt-br`; todo `fr-*` vai como `fr-fr`; outro `en-*` vai como `en-us`, com a voz `am_adam`.
- Magpie, idioma enviado: o idioma da voz (`PT-BR.Diego` recebe `pt-BR`, `EN-US.Leo` recebe `en-US`, `ES-US.Diego` recebe `es-US`). `pt`, `en` e `es` sem região também têm voz.
- Comportamento 6: para idioma sem voz padrão, o exemplo de `@narrador` traz `<voz do idioma>` no lugar do nome da voz.
- Comportamento 12: um trecho com espaços é dividido como hoje. `Intl.Segmenter` divide só o pedaço, entre espaços, que tem letra japonesa, chinesa, tailandesa, laosiana, khmer ou birmanesa. O idioma do segmentador é o do projeto.
- `--idioma` só com espaços conta como vazio: `pt-br`.
- `perfis/_base/legenda_perfil.tsx` usa a lista de palavras da timeline e não divide o texto de novo.
- Comportamento 3: editar a linha `idioma:` direto no `roteiro.txt` também vale. Ao avançar o projeto (`conferir`, `produzir`, prévia pela Cabine e prévia de cena), a engine lê o cabeçalho e atualiza o manifesto antes de escolher voz e alinhar.
- Comportamento 7: `@narrador: kokoro` ou `@narrador: magpie`, sem nome de voz, usa a voz padrão do idioma. A voz declarada pelo nome continua a vencer.
- Comportamento 11: o projeto só usa o método `proporcional` quando mais da metade das palavras tem letra fora do modelo fonético. Abaixo disso, o alinhamento fonético continua, e só a palavra com a letra de fora recebe tempo calculado pelas vizinhas. Exemplos: `µg`, `π` ou `β-caroteno` num texto em português. A ligadura `ﬁ` conta como `fi`.
- Comportamento 12: pontuação depois de um sinal de abertura fica com a palavra seguinte. `「…違う」` e `「——京都」` mantêm a ordem do texto, sem espaço novo. Juntar os termos na ordem sempre devolve o texto da fala, sem contar espaços.
- Comportamento 10: o alinhamento guardado antes desta task não vale para fala com letras fora do latim. Fala em português e inglês mantém o alinhamento guardado.
