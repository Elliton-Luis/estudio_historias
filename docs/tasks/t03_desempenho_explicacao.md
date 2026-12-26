# T03: explicação

A T03 diminui o vídeo final, acelera a geração e deixa a Cabine responder durante o trabalho.

## 1. Tamanho do vídeo final
**Antes:** placa de vídeo com teto de 11 a 12 Mbps e grão, cerca de 80 MB por minuto já sem o grão. O grão é ruído, e ruído gasta espaço.

**Agora** (`engine/ambiente/video.ts` e `engine/render/composicao_mp4.ts`): `libx264 -preset slow -crf 18 -maxrate 8M -bufsize 16M`, com grão 0 nos quatro perfis. Na medida de um vídeo de colagem de 24 s, deu 27,5 MB por minuto, com VMAF 95,8 contra 96,9 antes. A placa de vídeo só entra com `HS_CODIFICADOR=gpu`.

## 2. JPEG no lugar de PNG
Cada quadro passa do navegador para o FFmpeg em JPEG 100. O JPEG usa outra matriz de cor, então a composição converte:
```ts
`scale=...:in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv` // de JPEG para vídeo HD
```
Sem essa linha, as cores mudariam. O filtro também usa `flags=lanczos+accurate_rnd+full_chroma_int`: sem isso, o FFmpeg do Ubuntu 24.04 errava um azul em 5 pontos. A maior diferença medida foi 3 em 255.

## 3. Menos cenas refeitas
**Antes:** o identificador de cada cena incluía o instante em que ela começa. Aumentar a primeira cena refazia todas.
**Agora** (`engine/render/hash_segmento.ts`): o identificador só tem o que aparece na tela:
```ts
return [{ posicao, texto, duracao, palavras, inicio: f.inicio - c.inicio }]; // tempo da fala contado a partir da cena
```

## 4. A Cabine não trava mais
**Antes:** `spawnSync` parava o Node inteiro enquanto o FFmpeg ou o Python rodava.
**Agora** (`engine/ambiente/processos.ts`): `executarProcesso` usa `spawn` e devolve uma promessa. As medidas de qualidade rodam ao mesmo tempo. O Remotion só carrega quando um render começa, então a Cabine abre mais rápido.

## 5. Vídeo trocado só quando está pronto
```ts
await codificarMp4(opts, temporario);            // escreve em arquivo temporário na mesma pasta
await trocarVideoAnterior(temporario, destino);  // o antigo muda de nome, o novo entra e o antigo é apagado
```
Se a geração falha, o vídeo anterior continua igual. A troca em dois passos (`engine/render/troca_do_video.ts`) funciona com o vídeo aberto na própria Cabine. A troca direta falhava no Windows, e a revisão achou isso com um navegador real. Se outro programa bloqueia o arquivo, a engine tenta por 5 s e avisa.

O navegador do render agora tem até 120 s para responder, no lugar de 30 s. Com o PC ocupado, o render parava com erro.

## Sobra algo solto? Abre brecha?
- **Solto:** o teto de 8 Mbps usa uma reserva de 16 Mb. Um clipe muito curto e muito agitado pode passar da média.
- **Solto:** `renderizarProjeto2D`, `avaliarQualidadeProjeto` e `renderizarSegmentos` passam de 40 linhas.
- **Cenas antigas:** o identificador mudou, então o primeiro render de cada projeto refaz todas as cenas.
- **Solto:** se o computador desliga entre os dois passos da troca, o vídeo anterior fica com o nome `.antigo`, e a geração seguinte o apaga.
- **Brecha:** nenhuma conhecida. Os processos rodam sem shell.

## Provas
- Suíte completa desta versão (T03, T04 e T07 juntas): 530 de 530, e typecheck sem erro.
- Geração real com o vídeo aberto e pausado na Cabine: o novo entrou, e não sobrou arquivo.
- Render real de 4 s: H.264 High, BT.709, 4,9 Mbps, quadro conferido. O final saiu em 13 s, sem refazer cena.
- **Sem prova:** placa de vídeo real no render completo e o alinhador real em Python.
- Nenhum humano assistiu aos vídeos.

## Medidas de 2026-12-26: antes e depois

Mesmo PC com Windows, vídeo de colagem de 11 s com 3 cenas. "Antes" é o commit `ef8d881`, e "agora" é o `779f83c`. São duas rodadas, em ordem invertida. A prévia tem uma rodada só.

| Etapa | Antes | Agora |
|---|---|---|
| Vídeo final do zero | 45 s e 44 s | 68 s e 49 s |
| Vídeo final depois de mudar 1 cena | 44 s e 48 s | 39 s e 41 s |
| Prévia depois de mudar 1 cena | 51 s | 25 s |
| Tamanho do vídeo final | 15,0 MB | 5,1 MB |

- **Vídeo do zero:** ficou mais lento. O final agora usa o processador (`libx264 -preset slow`), que leva 22 s neste vídeo. A placa de vídeo levava 5 s, mas o arquivo ficava 3 vezes maior.
- **Mudar uma cena:** ficou mais rápido, porque a engine refaz só essa cena. Antes ela refazia as três. O ganho deve crescer com o número de cenas, mas ninguém mediu um vídeo longo.
- **JPEG no lugar de PNG:** não mostrou ganho neste vídeo.

O `preset medium` leva 16 s no lugar de 22 s, com a mesma qualidade (SSIM 0,992) e um arquivo 8% maior. O `slow` fica, porque o usuário pediu o menor arquivo.
