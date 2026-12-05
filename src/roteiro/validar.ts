import { EFEITOS_VOZ, MOTORES_TTS, TRANSICOES, type EfeitoVoz, type Episodio } from './tipos.ts';

function errosEfeito(efeito: EfeitoVoz | undefined, onde: string): string[] {
  if (!efeito) return [];
  const nomes = Array.isArray(efeito) ? efeito : [efeito];
  return nomes
    .filter((n) => !(EFEITOS_VOZ as readonly string[]).includes(n))
    .map((n) => `${onde}: efeito de voz "${n}" nao existe (${EFEITOS_VOZ.join(', ')})`);
}

// Retorna a lista de erros (vazia = roteiro valido).
// `tiposCena` = cenas disponiveis (arquivos em src/video/cenas/).
export function validarEpisodio(ep: Episodio, tiposCena: string[]): string[] {
  const erros: string[] = [];
  if (!ep.serie) erros.push('falta "serie"');
  if (!ep.titulo) erros.push('falta "titulo"');
  if (!Number.isInteger(ep.episodio)) erros.push('"episodio" deve ser inteiro');
  const temFalas = Array.isArray(ep.cenas) && ep.cenas.some((c) => (c.falas?.length ?? 0) > 0);
  if (temFalas && (!ep.vozes || Object.keys(ep.vozes).length === 0)) erros.push('falta "vozes"');
  for (const [nome, v] of Object.entries(ep.vozes ?? {})) {
    const motor = v.motor ?? 'kokoro';
    if (!MOTORES_TTS.includes(motor)) erros.push(`voz "${nome}": motor "${motor}" nao existe (${MOTORES_TTS.join(', ')})`);
    if (motor === 'qwen' && !v.descricao && !v.referencia) erros.push(`voz "${nome}": qwen precisa de "descricao" ou "referencia"`);
    if ((motor === 'kokoro' || motor === 'magpie') && !v.voz) erros.push(`voz "${nome}": falta "voz"`);
    erros.push(...errosEfeito(v.efeito, `voz "${nome}"`));
  }
  if (!Array.isArray(ep.cenas) || ep.cenas.length === 0) {
    erros.push('"cenas" vazio');
    return erros;
  }

  const ids = new Set<string>();
  for (const [i, cena] of ep.cenas.entries()) {
    const onde = `cena ${i} (${cena.id ?? 'sem id'})`;
    if (!cena.id || !/^[a-z0-9_]+$/.test(cena.id)) erros.push(`${onde}: "id" deve ser snake_case`);
    if (ids.has(cena.id)) erros.push(`${onde}: id repetido`);
    ids.add(cena.id);
    if (!tiposCena.includes(cena.tipo)) {
      erros.push(`${onde}: tipo "${cena.tipo}" nao existe (disponiveis: ${tiposCena.join(', ')})`);
    }
    if (cena.transicao && !TRANSICOES.includes(cena.transicao)) {
      erros.push(`${onde}: transicao "${cena.transicao}" nao existe (${TRANSICOES.join(', ')})`);
    }
    for (const fala of cena.falas ?? []) {
      if (!ep.vozes?.[fala.quem]) erros.push(`${onde}: voz "${fala.quem}" nao definida em "vozes"`);
      if (!fala.texto?.trim()) erros.push(`${onde}: fala vazia`);
      erros.push(...errosEfeito(fala.efeito, onde));
    }
    for (const som of cena.sons ?? []) {
      if (!som.som) erros.push(`${onde}: som sem nome`);
      if ((som.em ?? 0) < 0) erros.push(`${onde}: "em" negativo`);
    }
  }
  return erros;
}
