# Perfil: documentario_escuro (Regras Estritas)

Documentário cinematográfico escuro (`16:9` YouTube por padrão ou `9:16` Shorts), inspirado em ensaios visuais sóbrios: fundo `#0B0D12`, destaque dourado `#E8B949`, títulos condensados (`Barlow Condensed`), números em `Oswald` e corpo literário em `EB Garamond`.

## Regras Obrigatórias e Limitações
1. **Abertura:** abrir com `doc_abertura` ou `doc_foto_cheia` forte nos primeiros 4 segundos, entregando a tese central sem rodeios.
2. **Alternância visual:** nunca repetir o mesmo tipo de cena duas vezes seguidas; alternar entre imagens (`doc_foto_cheia`, `doc_foto_texto`), síntese textual (`doc_citacao`, `doc_topicos`) e evidência quantitativa (`doc_dado`).
3. **Fotografias:** sempre que usar `doc_foto_cheia` ou `doc_foto_texto` sem arquivo local definido, preencher `busca_imagem` com um termo descritivo em inglês para busca em acervo público livre, além de `legenda` e `fonte`.
4. **Limites rígidos de texto:**
   - `titulo`: máximo de 65 caracteres.
   - `subtitulo`: máximo de 110 caracteres.
   - `texto` (em `doc_foto_texto` ou `doc_citacao`): máximo de 145 caracteres.
   - `itens` (em `doc_topicos`): 2 a 4 itens separados por `;`, até 55 caracteres por item.
5. **Proibições:** não inventar estatísticas, não usar exclamações sensacionalistas, não usar `|` dentro de parâmetros e manter transições suaves (`dissolve` ou `zoom_suave`).
