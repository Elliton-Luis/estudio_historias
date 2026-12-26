# T06: documentação que combina com o código

**Objetivo:** tirar referências ao projeto antigo e descrever o que as tasks T01 a T05, T07 e T08 mudaram.

1. `.claude/skills/nova-historia/SKILL.md` descreve o fluxo atual (`criar`, `conferir`, `produzir`, `qualidade`, `aprovar`).
2. `.claude/skills/video-analog-horror/` aponta para documentos que não existem. Não apagar: avisar no texto que o formato ainda não tem perfil neste projeto. O usuário decide depois.
3. `docs/preferencias.md`: não apagar preferência do usuário. Corrigir comandos e caminhos inexistentes e registrar a decisão de idioma de 2026-12-25 no lugar de "apenas vídeos em inglês".
4. README bem simples, com no máximo 60 linhas: o que é, instalar (2 comandos), usar (abrir o agente na pasta, pedir o vídeo, acompanhar na Cabine), onde ficam os arquivos e link para `docs/`. Detalhe técnico vai para `docs/`.
5. `AGENTS.md`, `docs/arquitetura.md` e `docs/guia_agente.md`: `npm run preparar`, Windows e Linux, JPEG 100, prévia de cena, regra de aprovação, recados da Cabine, idiomas, variáveis `HS_*`.
6. `.env.exemplo` e `remotion.config.ts` sem referência a arquivo que não existe.
7. Todo comando e caminho citado existe.
8. `AGENTS.md` manda o agente ler os recados do usuário (`npm run -s cli -- recados <id_projeto>`) ao começar e antes de cada nova prévia.
9. `AGENTS.md` registra `perfis/<id>/exemplo.mp4` como a única exceção à regra "não versionar `.mp4`".
10. As cenas de `docs/preferencias.md` e as regras do usuário continuam com o mesmo sentido. Nenhuma regra de `Não fazer` sai do `AGENTS.md`.
