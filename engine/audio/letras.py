"""Letras de qualquer alfabeto: o que conta no tempo de cada palavra e o que o modelo fonetico aceita."""

import re
import unicodedata

# Letras latinas que a decomposicao de acentos nao reduz a a-z.
LETRAS_ESPECIAIS = str.maketrans({"ß": "ss", "ø": "o", "æ": "ae", "œ": "oe", "ł": "l", "đ": "d", "ı": "i", "ﬀ": "ff", "ﬁ": "fi", "ﬂ": "fl", "ﬃ": "ffi", "ﬄ": "ffl"})
# Indicadores ordinais de "1º" e "2ª": a palavra continua contada como numero.
NAO_SAO_LETRAS = "ºª"
DURACAO_MINIMA_S = 0.1


def decompor(palavra: str) -> str:
    decomposta = unicodedata.normalize("NFD", palavra.lower().translate(LETRAS_ESPECIAIS))
    return "".join(c for c in decomposta if unicodedata.category(c) != "Mn")


def normalizar(palavra: str) -> str:
    return re.sub(r"[^a-z']", "", decompor(palavra))


def listar_letras(palavra: str) -> list[str]:
    return [c for c in decompor(palavra) if c.isalpha() and c not in NAO_SAO_LETRAS]


def cobre_modelo_fonetico(palavras: list[str]) -> bool:
    return all("a" <= c <= "z" for p in palavras for c in listar_letras(p))


def contar_para_tempo(palavra: str) -> int:
    if cobre_modelo_fonetico([palavra]):
        return len(normalizar(palavra))
    return len(listar_letras(palavra))


def no_modelo_fonetico(palavra: str) -> bool:
    return cobre_modelo_fonetico([palavra])


def texto_do_modelo(palavra: str) -> str:
    return normalizar(palavra) if no_modelo_fonetico(palavra) else ""


def excede_modelo_fonetico(palavras: list[str]) -> bool:
    com_letras = [p for p in palavras if listar_letras(p)]
    fora = sum(not no_modelo_fonetico(p) for p in com_letras)
    return fora * 2 > len(com_letras)


def tem_letra_fora_do_latim(texto: str) -> bool:
    return any(c.isalpha() and c != "µ" and c not in NAO_SAO_LETRAS and "LATIN" not in unicodedata.name(c, "") for c in texto)


def estimar_palavras_proporcional(palavras: list[str], inicio_s: float, fim_s: float) -> list[list[float] | None]:
    dur = max(0.05, fim_s - inicio_s)
    pesos = [contar_para_tempo(p) + 2 if contar_para_tempo(p) else 0 for p in palavras]
    total = sum(pesos) or 1
    acc = 0
    saida: list[list[float] | None] = []
    for w in pesos:
        if w == 0:
            saida.append(None)
            continue
        ini = inicio_s + (acc / total) * dur
        acc += w
        fim = inicio_s + (acc / total) * dur
        saida.append([round(ini, 3), round(fim, 3)])
    return saida


def preencher_pelas_vizinhas(palavras: list[str], tempos: list, duracao_s: float) -> list:
    """Palavra com letra fora do modelo recebe o intervalo entre as vizinhas alinhadas."""
    saida = list(tempos)
    i = 0
    while i < len(saida):
        if saida[i] is not None:
            i += 1
            continue
        fim_trecho = i
        while fim_trecho < len(saida) and saida[fim_trecho] is None:
            fim_trecho += 1
        fora = [p if not no_modelo_fonetico(p) else "" for p in palavras[i:fim_trecho]]
        quantas = sum(bool(p) for p in fora)
        if quantas:
            fim = saida[fim_trecho][0] if fim_trecho < len(saida) else duracao_s
            ini = saida[i - 1][1] if i else 0.0
            # Sem folga entre as vizinhas, toma o fim da anterior para a palavra aparecer.
            minimo = DURACAO_MINIMA_S * quantas
            if fim - ini < minimo:
                ini = max(saida[i - 1][0] if i else 0.0, fim - minimo)
            saida[i:fim_trecho] = estimar_palavras_proporcional(fora, ini, fim)
        i = fim_trecho
    return saida
