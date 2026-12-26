---
name: nova-historia
description: Transformar uma historia (ideia, roteiro ou sinopse + estilo) em video no estudio_historias. Use quando o usuario mandar uma historia, roteiro ou pedir um episodio novo ou ajustes em um episodio.
---

# Historia -> video

As regras do projeto são a fonte única. Leia nesta ordem:

1. `AGENTS.md`
2. `docs/guia_agente.md`
3. `docs/preferencias.md`
4. `docs/formatos/README.md` e `perfis/<id>/REGRAS.md` do perfil escolhido

Passos:

1. Escreva o roteiro e execute `npm run -s cli -- criar --perfil=<id> --roteiro=<arquivo>`. Para áudio externo, junte `--modo-voz=externo`.
2. Para ajustar um projeto, edite o `roteiro.txt` em `projetos/<perfil>/<id>/`.
3. Se o projeto espera áudio, peça o arquivo e execute `npm run -s cli -- anexar-audio <id_projeto>`.
4. Execute `npm run -s cli -- recados <id_projeto>` antes de cada prévia.
5. Execute `npm run -s conferir -- <id_projeto>` e abra `intermediarios/conferir.jpg`.
6. Execute `npm run -s produzir -- <id_projeto>`.
7. Execute `npm run -s qualidade -- <id_projeto>` e mostre os números.
8. Com a confirmação do usuário, execute `npm run -s aprovar -- <id_projeto>`.

Responda curto, com o caminho do MP4. Diga que nenhuma pessoa assistiu nem ouviu o vídeo.
