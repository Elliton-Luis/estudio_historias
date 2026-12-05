# Vozes

Todas sem efeito (preferencia do usuario). Ouca o catalogo: `assets/vozes/catalogo_vozes.mp4`
(numero + nome na tela; amostras soltas em `assets/vozes/amostras/<id>.wav`).
Regerar/ampliar: edite `src/audio/ferramentas/vozes_candidatas.json` e rode
`.venv/bin/python src/audio/ferramentas/amostras_vozes.py` (so gera o que falta).

## Status

| status | significado |
|---|---|
| aprovada | o usuario ouviu e gostou (2026-11-20): use no papel indicado |
| candidata | ainda nao avaliada: pode usar, mas prefira as aprovadas |
| rejeitada | nao use |

## Motores

- **magpie** (API NVIDIA, creditos gratis): 3 vozes nativas pt-BR (Diego, Louise, Isabela, sem emocao) e 11 vozes
  de outros idiomas que tambem falam portugues, com sotaque leve e emocoes (Calm, Neutral, Happy, Sad, Angry, Fearful).
  Elenco: `magpie ES-US.Diego.Calm` (o prefixo `Magpie-Multilingual.` e opcional no roteiro).
  Lista completa: `.venv/bin/python src/audio/ferramentas/listar_vozes_magpie.py`.
- **kokoro** (local, CPU, gratis): `pm_alex`, `pm_santa`, `pf_dora`. Rapido, menos natural.
- **qwen** (local, GPU Intel, Apache 2.0): voz criada por descricao em ingles (idade, timbre, ritmo, sotaque
  "Brazilian Portuguese"). Variedade ilimitada; a mesma descricao sempre gera a mesma voz (cache em `assets/vozes/`).
  Elenco: `{"motor": "qwen", "descricao": "Brazilian Portuguese male narrator, 45, deep velvety voice..."}`.
  No roteiro.txt: `@narrador: qwen "descricao em ingles" | | #cor` (ver `vozes_candidatas.json` para exemplos).

## Regras (usuario, 2026-11-20)

1. **Cada voz tem um papel fixo** (tabela abaixo). Use a voz do papel; nao troque papeis entre videos.
2. **Narrador padrao: `magpie EN-US.Leo.Calm`.** Narradores comuns sempre Calm ou Neutral (de preferencia Calm),
   de preferencia masculinos.
3. **Vozes puras, sem efeito.** Unica excecao: **voz robotica so em terror e analog horror** (ver abaixo).
4. Personagens diferentes = vozes diferentes.

## Papeis (todas aprovadas)

| papel | elenco no roteiro.txt | id da amostra |
|---|---|---|
| **narrador padrao** (qualquer genero) | `magpie EN-US.Leo.Calm` | magpie_en_leo_calm |
| narrador alternativo (2o narrador, serie paralela) | `magpie ES-US.Diego.Calm` | magpie_es_diego_calm |
| narrador neutro / documentario / noticia | `magpie ES-US.Diego.Neutral` | magpie_es_diego_neutral |
| narradora (so se pedirem voz feminina) | `magpie ES-US.Isabela.Calm` | magpie_es_isabela_calm |
| locutor animado / comedia / chamada final | `magpie ES-US.Diego.Happy` | magpie_es_diego_happy |
| protagonista masculino jovem | `magpie PT-BR.Diego` | magpie_ptbr_diego |
| protagonista feminina | `magpie PT-BR.Isabela` | magpie_ptbr_isabela |
| sistema / computador / anuncio oficial | `magpie PT-BR.Louise` | magpie_ptbr_louise |
| homem adulto grave (cientista, autoridade, vilao calmo) | `magpie EN-US.Ray.Calm` | magpie_en_ray_calm |
| homem adulto comum (pai, policial, vizinho) | `magpie EN-US.Jason.Calm` | magpie_en_jason_calm |
| homem mais velho / professor / estrangeiro | `magpie FR-FR.Pascal.Calm` | magpie_fr_pascal_calm |
| homem em luto / drama | `magpie EN-US.Leo.Sad` | magpie_en_leo_sad |
| mulher adulta (mae, medica) | `magpie EN-US.Aria.Calm` | magpie_en_aria_calm |
| jovem / adolescente | `magpie EN-US.Mia.Calm` | magpie_en_mia_calm |
| mulher misteriosa | `magpie EN-US.Sofia.Calm` | magpie_en_sofia_calm |
| vitima com medo (terror) | `magpie EN-US.Sofia.Fearful` | magpie_en_sofia_fearful |
| reporter / atendente | `magpie ES-US.Isabela.Neutral` | magpie_es_isabela_neutral |
| amiga animada / comedia | `magpie ES-US.Isabela.Happy` | magpie_es_isabela_happy |
| mulher triste / drama | `magpie ES-US.Isabela.Sad` | magpie_es_isabela_sad |
| figurante masculino | `kokoro pm_alex` | kokoro_pm_alex |
| figurante masculino 2 | `kokoro pm_santa` | kokoro_pm_santa |
| figurante feminina | `kokoro pf_dora` | kokoro_pf_dora |

## Voz robotica (so terror e analog horror)

| papel | elenco |
|---|---|
| narrador/aviso robotico (aprovado no analog horror da lua) | `magpie PT-BR.Diego \| grave+monotono_suave+robotico` |
| voz do susto final | `=narrador \| grave+monotono_suave+robotico+distorcido \| tremor` |

Em qualquer outro genero, nada de voz robotica nem efeito.

## Qwen (vozes por descricao)

Instalado (modelos baixados), mas as amostras nao foram geradas: o usuario interrompeu em 2026-11-20.
Nao use sem pedido. Candidatas em `src/audio/ferramentas/vozes_candidatas.json`.
