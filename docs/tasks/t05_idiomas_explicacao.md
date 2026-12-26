# T05: explicação

A T05 aceita vídeo em qualquer idioma. O português do Brasil continua como padrão, e a legenda em português e inglês não muda.

## 1. O idioma do projeto
**Antes:** a CLI só conhecia `pt-br` e `en-us`. Outro valor virava `pt-br` sem aviso.
**Agora** (`engine/roteiro/idiomas.ts`): `normalizarIdioma` aceita um código como `ja`, `es` ou `en-gb`. Vazio vira `pt-br`. Formato errado gera erro com exemplo.

O agente pode trocar a linha `idioma:` direto no `roteiro.txt`:
```ts
if (roteiro.idioma) manifesto.idioma = roteiro.idioma; // vale no próximo avanço; sem a linha, nada muda
```

## 2. A voz do idioma
**Antes:** sem voz declarada, o motor usava sempre a voz brasileira.
**Agora** (`engine/audio/vozes_das_falas.ts`): a engine procura a voz padrão do idioma. Voz declarada pelo nome continua a vencer. Se o motor não tem voz para o idioma, o erro diz o que fazer.

O áudio externo, como o do ElevenLabs, não passa por essa regra. Ele funciona em qualquer idioma.

## 3. Idiomas sem espaço entre as palavras
**Antes:** a divisão por espaços fazia de uma frase em japonês uma palavra só.
**Agora** (`engine/roteiro/palavras.ts`):
```ts
ESCRITA_SEM_ESPACO.test(pedaco) ? segmentarPedaco(pedaco, idioma) : [pedaco] // só japonês, chinês, tailandês, laosiano, khmer e birmanês
```
`segmentarPedaco` usa o `Intl.Segmenter` do Node. A pontuação fica presa à palavra vizinha. A legenda junta as palavras sem criar espaço.

## 4. O tempo de cada palavra
O modelo que alinha a voz só conhece as letras de `a` a `z`. Antes, uma palavra em russo não recebia tempo.
```python
return fora * 2 > len(com_letras)  # mais da metade das palavras fora do modelo: usa o tempo proporcional
```
Abaixo da metade, o alinhamento preciso continua. Só a palavra de fora, como `µg`, recebe o intervalo entre as vizinhas.

## Provas
- Suíte completa desta versão: 645 de 645 em Node, 16 de 16 em Python, e typecheck sem erro.
- Português e inglês, contra a versão anterior: 1500 legendas e 1600 alinhamentos aleatórios, sem diferença.
- Japonês e chinês: em 29.890 textos aleatórios, juntar as palavras devolveu o texto.

## Riscos
- **Risco:** projeto antigo renderiza as cenas de novo uma vez, porque os arquivos da legenda mudaram. O texto e os tempos em português ficam iguais.
- **Risco:** voz declarada sem idioma refaz a síntese uma vez.
- **Solto:** fora do latim, o tempo de cada palavra é uma estimativa pelo número de letras. A legenda pode adiantar ou atrasar.
- **Solto:** palavra fora do modelo entre duas palavras muito curtas pode passar até 45 ms do lugar certo. Isso não aparece na tela.
- **Sem prova:** a voz sintética em outros idiomas. O modelo do Kokoro não está instalado neste PC, e o Magpie é um serviço externo.
- **Brecha:** nenhuma conhecida.
