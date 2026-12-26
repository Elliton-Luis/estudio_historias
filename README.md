# Estúdio de Histórias

Vídeos e documentários 2D feitos no seu computador, na vertical (`9:16`) ou na horizontal (`16:9`).
Você pede o vídeo a um agente de IA. O agente faz o trabalho. A Cabine mostra o resultado.

O projeto é de código aberto, para uso local e pessoal. O idioma padrão é `pt-br`, e você pode usar qualquer outro.

## Instalar

Antes, instale o Node.js 22.18+, o Python 3.11 a 3.14 e o FFmpeg. Funciona no Windows e no Linux.

```bash
git clone https://github.com/Elliton-Luis/cinova.git
cd cinova
npm run preparar                 # instala o que falta dentro do projeto
npm run preparar -- --verificar  # só confere
```

A voz local e o alinhamento fino (`.venv_ia`) são opcionais. Veja o [guia do agente](docs/guia_agente.md#9-instalação-opcional).

## Usar

1. Abra o seu agente de IA na pasta do projeto.
2. Peça o vídeo. Exemplo: "Faça um vídeo sobre a taxa de juros no modelo `colagem_editorial`."
3. Acompanhe na Cabine:

```bash
npm run cabine   # abra http://localhost:3000
```

Na Cabine, você pode:

- ver o vídeo, as cenas e a qualidade;
- ver o vídeo de exemplo de cada modelo;
- editar o roteiro;
- enviar o áudio e as fotos;
- citar uma cena ou um instante, para o agente corrigir;
- gerar e aprovar o vídeo.

Você escolhe se o vídeo tem legenda.

A Cabine não tem login e atende só o seu computador.

## Onde ficam os arquivos

| Pasta | Conteúdo |
|---|---|
| `input/` | Onde você coloca o áudio, o roteiro e as fotos. |
| `projetos/` | Um projeto por vídeo: `projetos/<perfil>/<id>/`. |
| `output/` | Os vídeos prontos: `output/<perfil>/<id>.mp4`. |
| `perfis/` | Os modelos de vídeo. |
| `assets/` | Fontes, sons, músicas e fotos para usar de novo. |

## Documentação

- [Guia do agente](docs/guia_agente.md): fluxo, comandos, roteiro e instalação opcional.
- [Arquitetura](docs/arquitetura.md): como o projeto funciona por dentro.
- [Perfis](docs/formatos/README.md): quando usar cada modelo.
- [Regras para agentes](AGENTS.md).
