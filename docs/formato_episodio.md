# Formato do episodio

Cada parte e um arquivo. Mudar uma parte so refaz o que depende dela.

```
series/<serie>/
  elenco.json                vozes da serie (todos os episodios usam)
  <ep>/
    episodio.json            titulo, trilha, efeitos de tela
    cenas/
      01_<id>.json           uma cena por arquivo; a ordem vem do nome
      02_<id>.json
    build/                   gerado (falas, sons, clipes das cenas, audio mixado)
    <serie>_epNN.mp4         video final
```

| voce muda | o que e refeito |
|---|---|
| texto/voz/efeito de uma fala | so aquela fala + mixagem (+ a cena, se a legenda mudou) |
| som, volume, trilha | so a mixagem (segundos) |
| params/transicao de uma cena | so o clipe daquela cena |
| codigo de um tipo de cena (`src/video/cenas/x.tsx`) | so as cenas daquele tipo |
| codigo comum (efeitos, legendas, blocos 3D) | todas as cenas |

## Estilos (`estilos/<nome>.json`)

O episodio aponta `"estilo": "<nome>"` e herda: visual 3D, efeitos de tela, legenda, transicao padrao,
musica e dinamica. Qualquer campo pode ser sobrescrito no `episodio.json`.

| estilo | 3D | musica |
|---|---|---|
| `terror_ps2` | ps2 | tensa |
| `terror` | moderno | tensa |
| `misterio` | moderno | misterio |
| `aventura_ps2` | ps2 | epica |
| `drama` | moderno | melancolica |
| `comedia` | moderno | alegre |

```jsonc
{
  "descricao": "...",
  "visual3d": { "modo": "ps2", "pixelizacao": 0.34, "dither": 0.1, "scanlines": 0.06, "texturas_pixeladas": true },
  "efeitos": { "grao": 0.08, "vinheta": 0.8, "cintilacao": 0.05 },
  "legenda": { "fonte": "DejaVu Sans Condensed", "tamanho": 80, "cor": "#f2efe9", "destaque": "#e0392b", "caixa_alta": true, "contorno": 3 },
  "transicao": "fade",
  "musica": { "genero": "tensa", "bpm": 78, "tom": "D", "volume": 0.42 },
  "dinamica": { "zoom": 0.06, "tremor_impacto": 1.0 }
}
```

- `visual3d.modo`: `moderno` (liso) ou `ps2` (baixa resolucao serrilhada, texturas pixeladas, pontilhado, linhas de TV).
- `musica.genero`: `tensa`, `misterio`, `epica`, `melancolica`, `alegre`.
- `dinamica.zoom`: zoom lento em cada cena; `tremor_impacto`: forca do tremor de tela nas pancadas.

## Musica

Cada cena define `"musica": 0..1` (intensidade); sem o campo, herda a da cena anterior.
Camadas entram com a intensidade: pad > 0.02, baixo > 0.2, arpejo > 0.4, percussao > 0.6, cordas > 0.8.
Use 0 para silencio (ex.: final no escuro). A musica abaixa sozinha durante as falas.

## Legendas

Corridas: as palavras acendem no momento exato em que sao faladas (alinhamento automatico),
sem pontuacao travando a leitura, em duas linhas que rolam. Escreva falas como se fala:
frases corridas com virgulas, sem "..." nem muitos pontos (isso tambem deixa a narracao mais natural).

## elenco.json

```json
{
  "vozes": {
    "protagonista": { "motor": "magpie", "voz": "Magpie-Multilingual.ES-US.Diego.Calm", "velocidade": 1.15, "efeito": "grave", "cor": "#e0392b" },
    "entidade": { "motor": "magpie", "voz": "Magpie-Multilingual.EN-US.Sofia.Fearful", "efeito": "demonio", "cor": "#ff1a1a", "tremor": true }
  }
}
```

`cor` = cor da palavra em destaque na legenda; `tremor` = legenda tremendo.
Um episodio pode sobrescrever ou criar vozes em `episodio.json > vozes`.

## episodio.json

```json
{
  "serie": "terceiro_andar",
  "episodio": 1,
  "titulo": "Três Batidas",
  "estilo": "terror_ps2",
  "trilha": { "som": "zumbido_luz", "volume": 0.06 },
  "vozes": {}
}
```

## cenas/NN_id.json

```jsonc
{
  "id": "suplica",                 // snake_case, unico no episodio
  "tipo": "porta",                 // arquivo em src/video/cenas/
  "transicao": "corte",            // fade (padrao) | glitch | flash | corte
  "duracao_min": 6,                // segundos; a cena cresce para caber as falas
  "params": { "pes": true, "batidas": [0.2], "legenda": "alto" },
  "falas": [
    { "quem": "mulher", "texto": "Por favor, abre!", "efeito": "abafado", "pausa_antes": 1.2 }
  ],
  "sons": [
    { "som": "batidas", "em": 0.2, "volume": 1.0 },
    { "som": "fogo", "em": 0, "volume": 0.4, "duracao": "cena" }   // "cena" = para no fim da cena
  ]
}
```

`params.legenda: "alto"` sobe a legenda (use quando ela cobrir o ponto principal da cena).
`params.zoom` muda o zoom lento so desta cena. `"musica": 0.7` define a intensidade da musica.
Cena `porta`: `"planos": [["geral", 0], ["fresta", 2.3], ["macaneta", 4]]` corta a camera (geral, fresta, olho, corrente, macaneta).

## Tipos de cena

O painel (`npm run painel`) lista todos com descricao e params; no Studio, pasta **pecas**.

| tipo | 2D/3D | o que mostra |
|---|---|---|
| `titulo` | 2D | cartela com letras falhando, brasas e fumaca |
| `corredor` | 3D | corredor do predio: ladrilho, papel de parede, portas numeradas, porta entreaberta com vizinha, vulto |
| `porta` | 3D | dentro do apartamento: luz por baixo da porta, sombra de pes, porta tremendo com as batidas |
| `olho_magico` | 3D | visao olho-de-peixe; a figura queimada aparece e se aproxima |
| `jornal` | 2D | recorte de jornal antigo sob lanterna, zoom e circulo vermelho no detalhe |
| `vulto` | 3D | figura que avanca a cada falha de luz, apagao final |

## Motores de voz

| motor | onde roda | voz |
|---|---|---|
| `kokoro` | local, CPU | `voz`: `pm_alex`, `pm_santa`, `pf_dora`; `velocidade` |
| `magpie` | NVIDIA Build (API) | `voz`: `Magpie-Multilingual.PT-BR.Diego/Louise/Isabela`, ou de outros idiomas com emocao (`EN-US.Sofia.Fearful`, `ES-US.Diego.Calm`...) |
| `qwen` | local, GPU Intel | `descricao` da voz em texto, ou `referencia` (.wav) para clonar |

`velocidade` funciona em todos (nos motores nao-kokoro e aplicada sem mudar o tom).

## Efeitos de voz

`grave`, `demonio`, `monstro`, `fantasma`, `radio`, `eco`, `distorcido`, `agudo`, `abafado` (atras da porta), `sussurrado` (sussurro real).
Na voz (padrao do personagem) ou na fala. Combine em lista: `["agudo", "eco"]`.

## Sons

| tipo | sons |
|---|---|
| ambiente (loop) | `drone`, `vento`, `chuva`, `zumbido_luz`, `fogo` |
| pontuais | `batidas`, `passos`, `impacto`, `rangido`, `porta_batendo`, `trovao`, `arranhao`, `goteira`, `relogio`, `sino`, `interfone` |
| tensao | `tensao`, `batimento`, `respiracao`, `sussurro`, `estatica` |

Som proprio: salve `assets/sons/<nome>.wav` (tem prioridade sobre o sintetizado).

## Pedido de video (chat)

Diga a ideia, o estilo e, se quiser, duracao e personagens. O Claude escreve o roteiro neste formato,
cria tipos de cena novos quando a historia pede (ver docs/arquitetura.md) e gera o video.
