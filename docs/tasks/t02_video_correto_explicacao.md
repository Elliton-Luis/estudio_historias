# T02: explicação

A T02 garante que o vídeo aprovado é o vídeo que o projeto descreve hoje.

## 1. A foto sumia no vídeo final
**Antes:** o sistema buscava a foto na primeira execução e a colocava só na memória. A segunda execução reusava o cache, sem a foto. A prévia mostrava a imagem, o final não, e a qualidade dizia "ok".

**Agora** (`engine/midia/imagens_das_cenas.ts`), em toda execução:
```ts
const vinculos = manterVinculosValidos(roteiro, manifesto.imagens_por_cena ?? {}, pastaAbs); // lê a escolha gravada
...
const caminho = await buscarImagemDaCena(cena, busca, manifesto, pastaAbs); // só busca se a cena não tem foto
if (caminho) vinculos[cena.id] = { caminho, busca };
...
manifesto.imagens_por_cena = vinculos;          // grava no manifesto qual foto é de qual cena
aplicarVinculosDeImagens(roteiro, vinculos);    // põe a foto na cena antes do render
```
O vínculo cai se a cena some, se a busca muda ou se o arquivo é apagado. O `roteiro.txt` nunca é alterado. Alternativa descartada: escrever a imagem no roteiro, porque ele é do usuário.

## 2. Dava para aprovar um vídeo antigo
**Agora** (`engine/ciclo/assinatura_final.ts`), o render final grava uma assinatura:
```ts
const conteudo = JSON.stringify({ roteiro, modo_voz, audio, vinculos, imagens_escritas, perfil }); // tudo que muda o vídeo
return createHash('sha1').update(conteudo).digest('hex');
```
E a aprovação compara:
```ts
if (manifesto.etapas.final.hash_entrada !== calcularAssinaturaFinal(manifesto)) throw new ErroFinalDesatualizado();
```
A regra vale também com `--forcar`, que só pula falha de qualidade. O cálculo acontece antes do render: uma edição durante o render deixa o vídeo como antigo.

## 3. Dava para aprovar sem vídeo
`aprovarProjeto` tenta gerar o MP4 e confere de novo. Se ele não existe, o projeto não muda de estado e nada é apagado.

## 4. Prévia de uma cena
**Antes:** 2 s de vídeo com 4 s de áudio, por cima da prévia completa.
**Agora** (`engine/ciclo/previa_de_cena.ts`): o vídeo sai em `intermediarios/previa_cena.mp4`, com o trecho certo do áudio e das legendas. A prévia completa, a folha de contato, a qualidade e o estado não mudam.

## 5. Qualidade honesta
Três avisos novos em `engine/render/avisos_de_qualidade.ts`: `midia_imagem_ausente`, `audio_sincronia_estimada` e `medicao_ausente`. Antes, uma medida que falhava contava como boa.

## Sobra algo solto? Abre brecha?
- **Solto:** a assinatura não cobre o arquivo de música nem os sons. Se alguém trocar um deles sem mudar o nome, o final antigo ainda é aceito.
- **Solto:** `--forcar` não tem efeito junto com `--cena`.
- **Solto:** `aprovarProjeto` tem cerca de 65 linhas, acima do limite de 40.
- **Projeto antigo:** o final gerado antes desta versão não tem a assinatura nova. É preciso gerar o vídeo final de novo antes de aprovar.
- **Brecha:** a T02 não abre nenhuma conhecida.

## Revisão e provas
- O revisor devolveu uma vez: faltava provar qual trecho do áudio e das legendas entra na prévia de cena. Os dois testes novos falham quando o corte sai.
- **Provado:** suíte com 88 testes de Node e 3 de Python, e typecheck, antes dos dois testes novos, que passam sozinhos. Render real com a foto conferida num quadro do MP4.
- **Provado por defeito recolocado:** foto que some, final antigo mesmo forçado, aprovado sem MP4, prévia de cena por cima da completa.
- **Sem teste:** trocar no disco uma imagem escrita com `imagem="..."` depois do final. O código trata esse caso.
- **Sem prova:** o alinhador real de áudio em Python e a busca de foto com rede de verdade.
- Nenhum humano assistiu aos vídeos.
