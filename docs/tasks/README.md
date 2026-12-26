# Tasks

Cada task tem um contrato (`t0N_<assunto>.md`) e, no fim, uma explicação (`t0N_<assunto>_explicacao.md`).

## Decisões do usuário (2026-12-25)

| Decisão | Palavras do usuário | Alternativa descartada |
|---|---|---|
| A Cabine é sempre local, de uso pessoal e de código aberto. Não terá login. | "A cabine sempre será local, não um site mesmo, uso pessoal e opensource" | Autenticação |
| O projeto funciona no Windows e no Linux com seleção automática. | "fazer funcionar no windows e no linux sem dor de cabeça? tipo autoseleção" | Configuração manual por sistema |
| O render usa JPEG 100 na prévia e no final. | "se não [for visível], vamos no JPEG mesmo" | PNG no final |
| O idioma padrão é `pt-br`, e qualquer idioma é aceito. | "idioma padrão pt-br, mas nada deve impedir o ingles ou quaquer idioma" | Só `pt-br` e `en-us` |
| O trabalho acontece direto na `main`. | "não precisa da branch, esse projeto é direto na main" | Branch por task |
| O trabalho pesado fica no agente. A Cabine serve para acompanhar, ver, editar e citar. | "a ideia é a pessoa abrir o agente no projeto e usar o web para acompanhar ver e editar ou citar algo, por exemplo por arquivos na pasta [...] o bruto é no agente" | Criar o vídeo pela Cabine |
| Visual novo e README simples. | "mude também o visual, deixando mais moderno e simples"; "atualize o README, deixe bem simples" | Manter o visual atual |
| O vídeo final não tem grão e tem teto de 8 Mbps. | "preciso que ele seja o menor possivel sem compressões na qualidade visual"; "pode desligar o grão e usar teto de 8mbps" | 11 Mbps fixos com grão. No projeto `videos/`, o usuário já não viu diferença a 8 Mbps (2026-12-18) |
| Cada modelo mostra um vídeo de exemplo de 10 s na Cabine. | "descrição não vale de nada, faça um video de 10s [...] mostrando cada genero claramente" | Só nome e descrição |
| A legenda é escolha do usuário em cada vídeo. O agente pergunta antes de escrever o roteiro. | "a legeneda é escolha do user né?" (2026-12-26) | Legenda sempre ligada |

Medida que apoia o JPEG: quadro JPEG 100 contra PNG tem PSNR médio de 50 dB. A codificação final sozinha tem 38 dB.

## Ordem

1. `t01_multiplataforma.md`
2. `t02_video_correto.md`
3. `t03_desempenho.md`
4. `t04_protecao_da_cabine.md`
5. `t05_idiomas.md`
6. `t07_cabine_de_acompanhamento.md`
7. `t08_videos_dos_modelos.md`
8. `t06_documentacao.md` (por último, porque descreve o resultado)
