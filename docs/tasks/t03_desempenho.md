# T03: render mais rápido e Cabine sem travar

**Objetivo:** aplicar o JPEG 100, reaproveitar mais segmentos e liberar a Cabine durante o FFmpeg.
**Medidas de base (i5-1334U, 1080×1920):** PNG de 2,3 a 3,9 quadros/s; JPEG 100 com 4,3; 8 abas não superam 4.

## Onde cada peça vai
- `engine/ambiente/processos.ts`: `executarProcesso(comando, args, opcoes?): Promise<{ codigo: number | null; saida: string; erro: string }>`.
- `engine/render/hash_segmento.ts`: o cálculo do hash, tirado do renderizador. `renderizador.ts` reexporta `hashSegmentoCena`.

## Comportamentos
1. Todo segmento, em 0.5x e 1.0x, usa `imageFormat: 'jpeg'` e `jpegQuality: 100`. O segmento H.264 continua com CRF 0. O final reaproveita segmentos 1.0x da prévia.
2. A versão do hash muda, e nenhum segmento PNG antigo é reaproveitado.
3. O JPEG sai em faixa completa e matriz BT.601. A composição converte de verdade para BT.709, faixa TV, e os metadados combinam. Cor chapada da cena, lida do MP4 final, difere no máximo 4 de 255 por canal da cor original.
4. O hash não depende de `inicio` da cena. Mudar a duração da cena 1 não muda o hash da cena 2 quando o conteúdo dela é igual. Falas entram com início relativo à cena.
5. O hash muda quando muda o que aparece na tela: `duracao`, `params`, `tipo`, `transicao`, tema, vinheta, legenda, formato, escala, imagem, texto, tempo ou **posição na lista** das falas visíveis em `tira_papel` (a posição define a inclinação da tira), e ser ou não a primeira cena (a primeira não tem transição).
6. `executarProcesso` nunca usa shell, entrega a saída completa em UTF-8 e rejeita com `<comando> não encontrado. Rode "npm run preparar".` quando o executável não existe. Código de saída diferente de zero não rejeita: o chamador decide, com as mensagens de hoje.
7. Mixagem, voz, alinhamento, efeitos sonoros, miniaturas, composição e qualidade usam `executarProcesso`. Durante um processo longo, o laço de eventos do Node responde em menos de 200 ms. `spawnSync` só pode ficar em `cabine/preparar`, `cabine/testar.ts`, `cabine/studio.ts` e na listagem de sons da limpeza.
8. As medidas de qualidade rodam ao mesmo tempo. O relatório é igual ao da execução em sequência, inclusive na ordem dos itens.
9. A mesma entrada gera a mesma ordem de clipes e o mesmo resultado de antes, salvo o formato do quadro.
10. `grao_1080p` é `0` nos quatro perfis. O campo e o filtro continuam na engine, para um perfil futuro.
11. O vídeo final usa qualidade constante com teto: a taxa média do vídeo nunca passa de 8 Mbps, e cena parada gasta menos. Valores: seção "Codificação final".

12. Os pacotes do Remotion carregam só quando um render começa. Subir a Cabine, `--help` e `roteiro validar` não carregam `@remotion/*`. (Com a máquina ocupada, só importar o servidor levou 35 s.)

## Codificação final
Medida no exemplo de 24 s de `colagem_editorial`, 1080×1920, sem grão, contra a fonte sem perda:

| Configuração | MB por minuto | VMAF médio | Pior quadro |
|---|---|---|---|
| `h264_qsv` a 11 Mbps (antes) | 80,0 | 96,9 | 92,3 |
| `libx264` `slow` CRF 16 | 39,3 | 96,2 | 92,3 |
| **`libx264` `slow` CRF 18 (escolhida)** | **27,5** | **95,8** | **91,0** |
| `libx264` `slow` CRF 20 | 19,6 | 95,3 | 89,4 |
| `h264_qsv` `global_quality` 20 | 13,9 | 95,2 | 82,9 |
| `h264_qsv` `global_quality` 24 | 7,5 | 93,7 | 77,3 |

- Padrão do vídeo final: `libx264 -preset slow -crf 18 -maxrate 8M -bufsize 16M -pix_fmt yuv420p -profile:v high`, sem `-tune grain`. Isso substitui, no vídeo final, a escolha automática da T01.
- A placa fica só para quem pedir `HS_CODIFICADOR=gpu`: usa `escolherCodificador`, com `-b:v 8M -maxrate 8M -bufsize 16M`. Se falhar, volta para o padrão, e um teste prova esse retorno (pendência da revisão da T01). O motivo: no modo econômico, a placa cai para 82,9 no pior quadro.
- Prévia: `libx264 veryfast` CRF 20, como hoje.
- Áudio: AAC 192 kbps, como hoje.

## Nunca
- Nunca um segmento de conteúdo diferente é reaproveitado.
- Nunca fica `.parcial.mkv` contado como pronto.

## Não mexer
Número padrão de navegadores e de abas; regra de 25 s da prévia.

## Esclarecimentos (dúvidas dos testes, 2026-12-25)
- Item 7: a detecção de codificador em `engine/ambiente/video.ts` também usa `executarProcesso`. As exceções `cabine/preparar.ts` e `cabine/preparacao/` valem as duas.
- `avaliarQualidadeProjeto` e `resolverArquivoSom` passam a devolver promessa. O agente de testes adapta `tests/qualidade_honesta.test.ts` e os demais testes da T02 depois do commit dela.
13. (Acréscimo de 2026-12-26) Todo MP4 que a Cabine mostra (final, prévia e prévia de cena) é composto num arquivo temporário da mesma pasta e só troca o anterior quando termina com sucesso. Se a composição falha, o MP4 anterior continua igual e o temporário é apagado. Motivo: com a composição assíncrona, a Cabine podia abrir um arquivo pela metade. No Windows, se o arquivo antigo está aberto por outro programa, a troca tenta de novo por até 5 s e depois falha com `O vídeo anterior está aberto em outro programa. Feche-o e gere de novo.`
14. (Revisão da T03) O vídeo anterior aberto pela própria Cabine nunca impede a troca. Se a troca direta falha por arquivo aberto, o anterior é renomeado na mesma pasta, o novo entra no lugar e o anterior é apagado. Se o novo não entra, o anterior volta ao nome dele. A mensagem de arquivo aberto do item 13 só aparece quando nem renomear é possível, por outro programa. Restos `.parcial` e `.antigo` do mesmo vídeo são apagados no começo da composição seguinte, sem erro se um deles está em uso.
15. (Revisão da T03) O navegador do render tem até 120 s para responder, no lugar de 30 s. Motivo: com o computador ocupado, o render parava com erro.
16. A assinatura de código do segmento inclui o arquivo que divide as palavras da legenda.

## Acerto de 2026-12-26: arredondamento da cor
No FFmpeg 6.1 do Ubuntu 24.04, o azul `40,60,200` saía `39,58,195`. A conversão da composição passa a usar `accurate_rnd` e `full_chroma_int` junto do `lanczos`, na prévia e no final. Medido no mesmo Ubuntu: a maior diferença cai de 5 para 1 em 255, com leitura precisa. O limite de 4 do comportamento 3 não muda.
