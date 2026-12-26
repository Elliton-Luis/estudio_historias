# T08: explicação

Cada modelo da Cabine mostra um vídeo de 10 segundos no próprio estilo. A descrição longa saiu.

## 1. Os quatro vídeos
Cada `perfis/<id>/exemplo.mp4` tem 10 s, lado menor de 540 px e menos de 800 KB. Os quatro usam o fluxo normal da engine, com temas diferentes. As fotos são de domínio público ou CC0, e `exemplo_midia/ORIGEM.md` guarda autor, licença e endereço.

## 2. A rota
`cabine/rotas_modelos.ts` só entrega o exemplo de um perfil que existe:
```ts
if (!listarIdsPerfis().includes(idPerfil)) return null;                                  // nome fora da lista: 404
return lstatSync(arquivo, { throwIfNoEntry: false })?.isFile() ? arquivo : null;         // link simbólico não vale
```
`GET /api/estado` traz `video_exemplo` em cada perfil: o endereço ou `null`.

## 3. A página
Os vídeos tocam sem som, em repetição e só quando estão visíveis. Clicar abre maior, com som. Com `prefers-reduced-motion`, eles ficam parados, com botão de tocar. `Usar este modelo` copia um pedido pronto para o agente.

A proporção do cartão vem do perfil, então o vídeo aparece inteiro, sem faixa preta.

## 4. Refazer um exemplo
`npm run -s cli -- gerar-exemplo --perfil=<id>`:
1. Copia o roteiro e as fotos para uma pasta temporária.
2. Executa `criar` e `produzir` nessa pasta, com `HS_RAIZ_DADOS`.
3. Reduz o vídeo com o FFmpeg.
4. Troca o vídeo anterior só no fim. Se um passo falha, o anterior continua.
5. Apaga a pasta temporária.

O comando não toca em `input/`, `projetos/` nem `output/`.

## Riscos
- **Risco:** o repositório cresce cerca de 4 MB com os vídeos e as fotos, e cresce de novo a cada vídeo refeito.
- **Solto:** o texto de apoio dos modelos `16:9` fica pequeno na miniatura. A janela maior resolve.
- **Solto:** o exemplo não muda sozinho quando o estilo do perfil muda. É preciso executar o comando.
- **Sem prova:** nenhuma pessoa assistiu aos vídeos nem ouviu o som. A conferência usou quadros parados.
- **Brecha:** nenhuma conhecida.
