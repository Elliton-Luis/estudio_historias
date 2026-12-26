# T08: vídeo de exemplo em cada modelo

**Objetivo:** a pessoa escolhe o modelo vendo o estilo, não lendo sobre ele.
**Fonte:** pedido do usuário de 2026-12-25: "seria bom nos modelos no web terem videos de exemplo, descrição não vale de nada, faça um video de 10s pode ser em baixa qualidade, mas mostrando cada genero claramente".
**Depende de:** T01, T02 e T03.

## Onde cada peça vai
- `perfis/<id>/exemplo.txt`: roteiro do exemplo.
- `perfis/<id>/exemplo.mp4`: vídeo pronto, versionado. É a única exceção à regra "não versionar `.mp4`" do `AGENTS.md`, porque quem baixa o projeto precisa ver os modelos sem renderizar.
- `perfis/<id>/corte_do_exemplo.json`: segundos que o comando corta do começo, para o vídeo abrir com a cena montada.
- `perfis/<id>/exemplo_midia/`: fotos usadas e `ORIGEM.md` com autor, licença e endereço de cada uma.

## Comportamentos
1. Os 4 perfis têm vídeo de 9,5 a 10,5 s, na proporção padrão do perfil, com o lado menor em 540 px, e no máximo 1,5 MB.
2. Cada vídeo mostra de 3 a 4 cenas, com as cenas mais típicas do perfil. Dois exemplos nunca usam o mesmo tema nem a mesma sequência de cenas.
3. O estilo aparece no primeiro segundo. Nenhuma foto faltando. Quadro vazio só na troca de cena, por até 0,3 s. Pausa de leitura depois da animação: até 1,7 s. Movimento lento e visível da foto conta como animação.
4. Os títulos, os números e as citações ficam legíveis em 270 px de largura. O texto de apoio pode pedir a janela maior. Dados e frases são claramente fictícios ou genéricos: nada de pessoa, empresa ou marca real.
5. Fotos só em domínio público ou CC0, com a origem registrada.
6. Sem narração, com os efeitos sonoros do perfil.
7. `npm run -s cli -- gerar-exemplo --perfil=<id>` refaz o vídeo a partir de `exemplo.txt`, sem deixar projeto em `projetos/` nem arquivo em `output/`. Se a geração falha, o comando mostra o erro e mantém o vídeo anterior. O vídeo novo só entra se tiver imagem e de 9,5 a 10,5 s. `corte_do_exemplo.json` inválido gera um erro claro antes do render; sem o arquivo, o corte é 0. Se a qualidade reprova, o comando mostra os avisos.
8. `GET /api/estado` traz em cada perfil `video_exemplo`: `/modelos/<id>.mp4` ou `null`. `GET /modelos/<id>.mp4` serve o arquivo com suporte a `Range`; perfil inexistente ou sem vídeo: `404`.
9. Perfil sem vídeo continua funcionando, e a página mostra só o nome.
10. Na página, `Modelos` mostra cada vídeo sem som, em repetição, só enquanto está visível. Com `prefers-reduced-motion`, fica parado com botão de tocar. Clicar abre maior, com som. O nome do modelo aparece; a descrição longa não.
11. Cada modelo tem o botão `Usar este modelo`, que copia um pedido pronto para o agente, com o id do perfil.

## Nunca
- Nunca a rota de modelos entrega outro arquivo de `perfis/`.
