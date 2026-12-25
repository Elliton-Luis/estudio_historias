import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DIR_ASSETS, DIR_ENGINE } from '../caminhos.ts';
import type { ModoVozProjeto, PerfilVideo, RoteiroParsed } from '../contratos.ts';

export type ResultadoValidacaoRoteiro = {
  valido: boolean;
  erros: string[];
  avisos: string[];
};

export function listarSonsDisponiveis(): string[] {
  const nomes = new Set<string>();
  const pastaSons = path.join(DIR_ASSETS, 'sons');
  if (existsSync(pastaSons)) {
    for (const arq of readdirSync(pastaSons)) {
      if (arq.endsWith('.wav')) nomes.add(arq.slice(0, -4));
    }
  }
  const arqSfx = path.join(DIR_ENGINE, 'audio/sfx.py');
  if (existsSync(arqSfx)) {
    const conteudo = readFileSync(arqSfx, 'utf-8');
    const bloco = conteudo.split('EFEITOS = {')[1]?.split('}')[0] ?? '';
    for (const m of bloco.matchAll(/"([a-z0-9_]+)"\s*:/g)) {
      nomes.add(m[1]);
    }
  }
  return [...nomes].sort();
}

const ehSnakeCase = (s: string) => /^[a-z0-9_]+$/.test(s);
const caminhoRelativoSeguro = (p: string) =>
  !path.isAbsolute(p) && !p.split(/[\\/]/).includes('..');

export function validarRoteiroContraPerfil(
  roteiro: RoteiroParsed,
  perfil: PerfilVideo,
  modoVoz: ModoVozProjeto = 'externo',
  sonsConhecidos: string[] = listarSonsDisponiveis(),
): ResultadoValidacaoRoteiro {
  const erros: string[] = [];
  const avisos: string[] = [];

  if (!roteiro.titulo.trim()) {
    erros.push('O roteiro precisa de um "titulo:" não vazio.');
  }
  if (roteiro.cenas.length === 0) {
    erros.push('O roteiro não possui nenhuma cena ("== id tipo").');
  }

  const minCenas = perfil.qualidade.min_cenas ?? 1;
  const maxCenas = perfil.qualidade.max_cenas ?? 60;
  if (roteiro.cenas.length > 0 && roteiro.cenas.length < minCenas) {
    avisos.push(`O perfil "${perfil.id}" recomenda ao menos ${minCenas} cenas (atual: ${roteiro.cenas.length}).`);
  }
  if (roteiro.cenas.length > maxCenas) {
    erros.push(`O perfil "${perfil.id}" permite no máximo ${maxCenas} cenas (atual: ${roteiro.cenas.length}).`);
  }

  const permitidas = new Set(perfil.cenas_permitidas);
  const sonsSet = new Set(sonsConhecidos);
  const idsVistos = new Set<string>();
  const limitesChars = perfil.qualidade.max_chars_param ?? {};

  for (const cena of roteiro.cenas) {
    if (!ehSnakeCase(cena.id)) {
      erros.push(`Cena "${cena.id}": identificador deve estar em snake_case (a-z, 0-9, _).`);
    }
    if (idsVistos.has(cena.id)) {
      erros.push(`Cena "${cena.id}": identificador duplicado no mesmo roteiro.`);
    }
    idsVistos.add(cena.id);

    if (!permitidas.has(cena.tipo)) {
      erros.push(
        `Cena "${cena.id}": tipo "${cena.tipo}" não faz parte do perfil "${perfil.id}". Permitidas: ${perfil.cenas_permitidas.join(', ')}.`,
      );
    }

    for (const [chave, valor] of Object.entries(cena.params)) {
      if ((chave === 'imagem' || chave === 'arquivo') && typeof valor === 'string' && valor.trim()) {
        if (!caminhoRelativoSeguro(valor.trim())) {
          erros.push(`Cena "${cena.id}": caminho inseguro em ${chave}="${valor}".`);
        }
      }
      const maxLen = limitesChars[chave];
      if (maxLen && typeof valor === 'string' && valor.length > maxLen) {
        avisos.push(
          `Cena "${cena.id}": parâmetro "${chave}" tem ${valor.length} caracteres (limite recomendado do perfil: ${maxLen}).`,
        );
      }
    }

    for (const s of cena.sons) {
      if (!ehSnakeCase(s.som) || !sonsSet.has(s.som)) {
        erros.push(`Cena "${cena.id}": som "${s.som}" não cadastrado na biblioteca de sons.`);
      }
      if (s.volume !== undefined && (s.volume <= 0 || s.volume > 2)) {
        erros.push(`Cena "${cena.id}": volume do som "${s.som}" deve ficar entre 0 e 2.`);
      }
    }

    if (modoVoz === 'tts_kokoro' || modoVoz === 'tts_magpie') {
      for (const f of cena.falas) {
        if (Object.keys(roteiro.vozes).length > 0 && !roteiro.vozes[f.quem]) {
          erros.push(`Cena "${cena.id}": voz "@${f.quem}" não foi declarada no cabeçalho.`);
        }
        if (!f.texto.trim()) {
          erros.push(`Cena "${cena.id}": fala de "${f.quem}" está vazia.`);
        }
      }
    }
  }

  const totalFalas = roteiro.cenas.reduce((acc, c) => acc + c.falas.length, 0);
  if (modoVoz !== 'sem_voz' && totalFalas === 0 && perfil.exige_fala_por_padrao) {
    avisos.push(`O perfil "${perfil.id}" espera narração, mas nenhuma linha de fala foi encontrada.`);
  }
  if (modoVoz === 'sem_voz') {
    for (const c of roteiro.cenas) {
      if (!c.duracao_min || c.duracao_min <= 0) {
        erros.push(`Cena "${c.id}": no modo sem voz, toda cena precisa informar duração explícita (ex.: 4.5s).`);
      }
    }
  }

  return { valido: erros.length === 0, erros, avisos };
}
