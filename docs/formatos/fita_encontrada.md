# Formato: fita encontrada (rascunho, 2026-11-20)

Analog horror em 3 atos: vinheta institucional + diretrizes em panfleto -> quebra para gravacao caseira em
primeira pessoa -> criatura. Molde: `series/defesa_civil/ep01/roteiro.txt`. Baseado num roteiro do usuario.

- `estilo: analog_fita` (P&B com fantasma cromatico cinza, curvatura de TV de tubo), `trilha: drone .05`, ~75 s.
- Vozes: narrador oficial robotico `magpie PT-BR.Diego | grave+monotono_suave+robotico | vel 1.1` (robo permitido em analog horror);
  morador `magpie PT-BR.Diego` puro; susto `=narrador | grave+monotono_suave+robotico+distorcido | tremor | vel .7`.
- Cenas: `institucional` (orgao, ano) -> `panfleto` (regras numeradas, `desenho=casa_x|tv_ouvidos|janela_batidas`,
  `falha_em` + `texto_falha` corrompe a ultima regra, `subliminar=` 2 quadros do rosto) -> `sala_escura`
  (`vista=sala|tela|sofa|olhos|chao`, `neve_em=0` vira estatica total, `figura_em`, `pes_em`).
- Criatura: `src/video/componentes/observador.tsx` ("O Observador de Estatica"), move-se a 15 fps em saltos.
- Sons: `estatica` (baixo, v.12), `ruido_branco`, `respiracao`, `radio_ossos`, `grito_metalico` (muito cheio: v.2), `batidas`.
