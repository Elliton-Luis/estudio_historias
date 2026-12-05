import type { Cena, Episodio, FalaTimeline, Formato, ManifestoFalas, SomTimeline, Timeline } from '../roteiro/tipos.ts';

export const FORMATO_PADRAO: Formato = { largura: 1080, altura: 1920, fps: 24 };

// Momentos de pancada dentro de cada som (s desde o inicio do som) e a forca do tremor de tela
export const IMPACTOS: Record<string, [number, number][]> = {
  impacto: [[0.05, 1]],
  batidas: [[0.1, 0.55], [0.95, 0.55], [1.8, 0.6]],
  porta_batendo: [[0.02, 1]],
  trovao: [[0.05, 0.8]],
  celular_caindo: [[0.02, 0.7], [0.21, 0.3]],
  ossos: [[0.05, 0.35], [0.6, 0.35]],
};

// Respiros em segundos (ritmo de terror = pausas longas)
export const RITMO = { pausaInicial: 0.25, intervalo: 0.25, pausaFinal: 0.45 };

function sonsKit(cena: Cena, fps: number, duracao = Infinity): NonNullable<Cena['sons']> {
  if (cena.tipo !== 'kit_suspense' || cena.params?.sons_auto !== true) return [];
  const marcas = [
    { em: cena.params.luz_em, som: 'zumbido_falhando', volume: .22, duracao: .9, exige: 1 },
    { em: cena.params.falha_pitch_em, som: 'distorcao_fita', volume: .24, duracao: .42, exige: fps },
  ];
  return marcas.flatMap(({ em, som, volume, duracao: d, exige }) => {
    if (typeof em !== 'number' || !Number.isFinite(em) || em < 0 || Math.round(em * fps) + exige > duracao) return [];
    if (cena.sons?.some((s) => s.som === som && Math.round((s.em ?? 0) * fps) === Math.round(em * fps))) return [];
    return [{ som, em, volume, duracao: Math.min(d, (duracao - Math.round(em * fps)) / fps) }];
  });
}

// Converte o roteiro + duracoes reais das falas em uma timeline em frames.
export function montarTimeline(ep: Episodio, falas: ManifestoFalas): Timeline {
  const formato = ep.formato ?? FORMATO_PADRAO;
  const f = (seg: number) => Math.round(seg * formato.fps);

  const tl: Timeline = {
    titulo: ep.titulo,
    formato,
    duracao: 0,
    cenas: [],
    falas: [],
    sons: [],
    efeitos: ep.efeitos ?? {},
    visual3d: ep.visual3d,
    legenda: ep.legenda,
    dinamica: ep.dinamica,
    impactos: [],
    pixel: ep.pixel ?? 1,
    gancho: ep.gancho ? { texto: ep.gancho.texto, ate: ep.gancho.ate ?? 2.5 } : undefined,
    legendas: ep.legendas ?? true,
    estilos: Object.fromEntries(
      Object.entries(ep.vozes).map(([nome, v]) => [nome, { cor: v.cor, tremor: v.tremor }]),
    ),
  };

  let cursor = 0; // frame de inicio da cena atual
  let intensidade = 0.5;
  const segmentos: { inicio: number; fim: number; intensidade: number }[] = [];
  for (const cena of ep.cenas) {
    const vozInicio = cena.params?.voz_inicio;
    let t = f(typeof vozInicio === 'number' && Number.isFinite(vozInicio) && vozInicio >= 0 ? vozInicio : RITMO.pausaInicial);
    for (const [i, fala] of (cena.falas ?? []).entries()) {
      const chave = `${cena.id}_${i}`;
      const audio = falas[chave];
      if (!audio) throw new Error(`audio da fala ${chave} nao encontrado (rode a etapa de audio)`);
      t += f(fala.pausa_antes ?? 0);
      const duracao = Math.max(1, f(audio.duracao));
      const ft: FalaTimeline = { arquivo: audio.arquivo, quem: fala.quem, texto: fala.texto, inicio: cursor + t, duracao };
      if (audio.palavras) ft.palavras = audio.palavras.map((p) => (p ? [f(p[0]), f(p[1])] : null));
      tl.falas.push(ft);
      t += duracao + f(RITMO.intervalo);
    }
    const temFalas = (cena.falas ?? []).length > 0;
    const fimFalas = temFalas ? t - f(RITMO.intervalo) + f(RITMO.pausaFinal) : 0;
    const falhaVoz = cena.tipo === 'fita_corrompida' && ['metal', 'reverso', 'subgrave'].includes(String(cena.params?.voz_falha));
    const duracao = falhaVoz ? f(2) : Math.max(f(cena.duracao_min ?? 0), fimFalas, 1);

    for (const som of [...(cena.sons ?? []), ...sonsKit(cena, formato.fps, duracao)]) {
      const inicio = cursor + f(som.em ?? 0);
      const s: SomTimeline = { arquivo: `sons/${som.som}.wav`, inicio, volume: som.volume ?? 1 };
      if (som.duracao === 'cena') s.duracao = Math.max(1, cursor + duracao - inicio);
      else if (typeof som.duracao === 'number') s.duracao = f(som.duracao);
      tl.sons.push(s);
      for (const [dt, forca] of IMPACTOS[som.som] ?? []) {
        tl.impactos!.push({ frame: inicio + f(dt), forca: forca * (som.volume ?? 1) });
      }
    }

    // Se a cena tem texto digitado e nao possui som explicito de teclado, adiciona automaticamente
    if (cenaDigitaTexto(cena) && !(cena.sons ?? []).some((s) => s.som === 'teclado')) {
      const inicioFrame = inicioDigitacao(cena, formato.fps);
      const durFrames = Math.min(duracao - inicioFrame, duracaoDigitacao(cena, formato.fps));
      if (durFrames > 0) {
        tl.sons.push({
          arquivo: 'sons/teclado.wav',
          inicio: cursor + inicioFrame,
          duracao: durFrames,
          volume: 0.28,
        });
      }
    }

    tl.cenas.push({
      id: cena.id,
      tipo: cena.tipo,
      transicao: cena.transicao ?? ep.transicao_padrao ?? 'fade',
      params: cena.params ?? {},
      inicio: cursor,
      duracao,
    });
    if (ep.musica) {
      intensidade = cena.musica ?? intensidade;
      segmentos.push({ inicio: cursor, fim: cursor + duracao, intensidade });
    }
    cursor += duracao;
  }

  tl.duracao = cursor;
  if (ep.musica) {
    tl.musica = {
      genero: ep.musica.genero ?? 'tensa',
      volume: ep.musica.volume ?? 0.5,
      bpm: ep.musica.bpm ?? 76,
      semente: ep.musica.semente ?? 1,
      tom: ep.musica.tom ?? 'D',
      arquivo: ep.musica.arquivo ?? '',
      segmentos,
    };
  }
  if (ep.trilha) tl.trilha = { arquivo: `sons/${ep.trilha.som}.wav`, volume: ep.trilha.volume ?? 0.4 };
  return tl;
}

// Detecta se uma cena possui texto digitado na tela letra a letra
export function cenaDigitaTexto(cena: { tipo: string; params?: Record<string, unknown> }): boolean {
  if (cena.tipo === 'alerta' && typeof cena.params?.texto === 'string' && cena.params.texto.trim().length > 0) return true;
  if (cena.tipo === 'monitor' && typeof cena.params?.texto === 'string' && cena.params.texto.trim().length > 0) return true;
  if (cena.tipo === 'necropsia_1991' && (cena.params?.modo === 'abertura' || !cena.params?.modo) && typeof cena.params?.texto === 'string' && cena.params.texto.trim().length > 0) return true;
  return false;
}

export function inicioDigitacao(cena: { tipo: string }, _fps: number): number {
  if (cena.tipo === 'alerta') return 4;
  if (cena.tipo === 'monitor') return 3;
  if (cena.tipo === 'necropsia_1991') return 15;
  return 4;
}

export function duracaoDigitacao(cena: { tipo: string; params?: Record<string, unknown> }, _fps: number): number {
  const p = cena.params ?? {};
  if (cena.tipo === 'alerta') {
    const len = String(p.texto ?? '').trim().length;
    return Math.max(15, Math.round(len * 1.6));
  }
  if (cena.tipo === 'monitor') {
    const total = String(p.texto ?? '').split(';').join('').length;
    return Math.max(15, Math.round(total * 1.4));
  }
  if (cena.tipo === 'necropsia_1991') {
    const len = String(p.texto ?? '').trim().length;
    return Math.max(15, Math.round(len * 0.9));
  }
  return 30;
}

// Nomes de todos os sons usados (efeitos + trilha)
export function sonsUsados(ep: Episodio): string[] {
  const nomes = new Set<string>();
  for (const cena of ep.cenas) {
    for (const s of cena.sons ?? []) nomes.add(s.som);
    for (const s of sonsKit(cena, ep.formato?.fps ?? FORMATO_PADRAO.fps)) nomes.add(s.som);
    if (cenaDigitaTexto(cena)) nomes.add('teclado');
  }
  if (ep.trilha) nomes.add(ep.trilha.som);
  return [...nomes];
}
