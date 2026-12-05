import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { coletarPecas, coletarSons, RAIZ } from '../painel/dados.ts';
import { carregarEstilo } from './carregar.ts';
import { compilarRoteiro, interpretarRoteiro } from './compacto.ts';
import { gerarTexto, type Mensagem, type Provedor } from './provedores.ts';
import { validarEpisodio } from './validar.ts';

const lerDoc = (arquivo: string) => readFileSync(path.join(RAIZ, 'docs', arquivo), 'utf-8');
const vozesKokoro = { 'pt-br': ['pm_alex', 'pm_santa', 'pf_dora'], 'en-us': ['am_adam', 'am_michael', 'af_heart'] };
export type Idioma = keyof typeof vozesKokoro;
const pecasParaIdeia = (pecas: ReturnType<typeof coletarPecas>, ideia: string) => {
  const citadas = new Set(ideia.toLowerCase().match(/\b[a-z0-9_]+\b/g));
  return pecas.filter((p) => !/^anexo_\d+a$/.test(p.tipo) || citadas.has(p.tipo));
};

export function montarPrompt(estilo: string, ideia: string, segundos: number, pecas = coletarPecas(), sons = catalogoSons(), idioma: Idioma = 'pt-br'): Mensagem[] {
  const formatos = lerDoc('formatos/README.md');
  const molde = formatos.split('\n').find((linha) => linha.split('|')[3]?.trim() === `\`${estilo}\``)?.match(/\]\(([a-z_]+\.md)\)/)?.[1];
  const voz = vozesKokoro[idioma][0];
  return [{
    role: 'system',
    content: `Escreva um roteiro de vídeo vertical de aproximadamente ${segundos} segundos, em ${idioma === 'pt-br' ? 'português do Brasil' : 'inglês americano'}.
Sua única saída é roteiro.txt no formato abaixo: texto puro, sem Markdown, comentários ou explicações.
Inclua titulo:, gancho:, pelo menos uma voz e uma cena com fala. Use o estilo selecionado: ${estilo}.
Não defina serie: ou episodio:. Não invente cenas, nomes de sons ou recursos externos.
Use apenas vozes locais Kokoro (${vozesKokoro[idioma].join(', ')}), no formato @narrador: kokoro ${vozesKokoro[idioma][0]} | vel 1.2 | idioma ${idioma}.
Use música procedural do tema: não inclua a linha musica:.
O orçamento aproximado é de ${Math.round(segundos * 2.1)} palavras faladas; a soma das durações mínimas não deve exceder ${segundos}s.

TEMA SELECIONADO (configuração aplicada pelo renderizador):
${JSON.stringify(carregarEstilo(estilo), null, 2)}

${molde ? `MOLDE DO TEMA (adapte ao tempo e à ideia, sem copiar a história):\n${lerDoc(`formatos/${molde}`)}\n\n` : ''}Mostre a promessa do gancho logo no começo. Faça cada cena avançar a história e entregue a promessa no final.

FORMATO E REGRAS DO ROTEIRO:
titulo: Nome do vídeo
estilo: ${estilo}
gancho: Texto na abertura | 2
@narrador: kokoro ${voz} | vel 1.2 | idioma ${idioma}
== abertura TIPO | corte 3s m.2 | chave=valor texto="com espaço" | plano 0, plano 2
~ SOM 0 v.2
narrador (.2): Texto falado.

TIPO, planos e parâmetros vêm do catálogo abaixo. Os IDs devem ser únicos, em snake_case.
Planos e sons são opcionais; só use se existirem no catálogo. Não use | dentro de um parâmetro.
A duração inclui o tempo das falas e não é garantida pelo número indicado na cena (é o mínimo).

CENAS DISPONÍVEIS E SEUS PARÂMETROS:
${pecasParaIdeia(pecas, ideia).map((p) => `[${p.tipo}] ${p.descricao}\n${p.params.join('\n')}`).join('\n')}

SONS PERMITIDOS: ${sons.join(', ')}
Em conflito com o guia ou o molde, prevalecem as restrições no início desta mensagem.`,
  }, { role: 'user', content: ideia }];
}

const catalogoSons = () => coletarSons().filter((s) => s.sintetizado).map((s) => s.nome);

export function validarResposta(resposta: string, estilo: string, tipos: string[], sons: string[]) {
  carregarEstilo(estilo);
  const corpo = resposta.replace(/\r\n/g, '\n').trim().replace(/^```[\w-]*\s*\n([\s\S]+)\n```$/, '$1');
  if (corpo.length > 24_000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(corpo)) {
    throw new Error('Resposta longa demais ou com caracteres inválidos.');
  }
  const texto = [`estilo: ${estilo}`, ...corpo.split(/\r?\n/).filter((linha) => !/^\s*(estilo|serie|episodio)\s*:/.test(linha))].join('\n') + '\n';
  const ep = interpretarRoteiro(texto, path.join('historia', 'ep01'));
  const erros = validarEpisodio(ep, tipos);
  if (!/^\s*titulo\s*:\s*\S/m.test(corpo)) erros.push('Inclua titulo:');
  if (!ep.gancho?.texto) erros.push('Inclua gancho:');
  if (!ep.cenas.some((c) => c.falas?.length)) erros.push('Inclua ao menos uma fala.');
  if (ep.musica) erros.push('Remova musica: para herdar a música do tema.');
  for (const v of Object.values(ep.vozes)) {
    const idioma = (v.idioma ?? 'pt-br').toLowerCase();
    if (v.motor !== 'kokoro' || !Object.hasOwn(vozesKokoro, idioma) || !vozesKokoro[idioma as Idioma].includes(v.voz ?? '')) {
      erros.push('Use uma voz Kokoro do idioma indicado: pm_alex, pm_santa, pf_dora (pt-br) ou am_adam, am_michael, af_heart (en-us).');
    }
    if (v.velocidade !== undefined && !(v.velocidade >= 0.5 && v.velocidade <= 2)) erros.push('A velocidade de voz deve ficar entre 0.5 e 2.');
  }
  for (const s of [ep.trilha?.som, ...ep.cenas.flatMap((c) => c.sons?.map((som) => som.som) ?? [])]) {
    if (s !== undefined && !sons.includes(s)) erros.push(`Som não cadastrado: ${s}`);
  }
  if (erros.length) throw new Error(erros.slice(0, 8).join('\n'));
  return { texto, ep };
}

export function importarRoteiro(resposta: string, estilo: string) {
  return validarResposta(resposta, estilo, coletarPecas().map((p) => p.tipo), catalogoSons());
}

export async function gerarRoteiro(provedor: Provedor, modelo: string, estilo: string, ideia: string, segundos: number, corrigindo: () => void, idioma: Idioma = 'pt-br') {
  const pecas = coletarPecas();
  const tipos = pecasParaIdeia(pecas, ideia).map((p) => p.tipo);
  const sons = catalogoSons();
  const mensagens = montarPrompt(estilo, ideia, segundos, pecas, sons, idioma);
  const resposta = await gerarTexto(provedor, modelo, mensagens);
  try {
    return validarResposta(resposta, estilo, tipos, sons);
  } catch (erro) {
    corrigindo();
    mensagens.push({ role: 'assistant', content: resposta }, { role: 'user', content: `Corrija o roteiro e devolva o texto completo, sem explicações. Problemas:\n${(erro as Error).message}` });
    return validarResposta(await gerarTexto(provedor, modelo, mensagens), estilo, tipos, sons);
  }
}

export function salvarRoteiro({ ep, texto }: ReturnType<typeof validarResposta>, destino = path.join(RAIZ, 'series')): string {
  mkdirSync(destino, { recursive: true });
  const slug = ep.titulo.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 60).replace(/^_+|_+$/g, '') || 'historia';
  // Reserve uma série nova: não misture o elenco nem os episódios com uma série existente.
  for (let i = 1; ; i++) {
    const serie = path.join(destino, i === 1 ? slug : `${slug}_${i}`);
    if (existsSync(serie)) continue;
    try {
      mkdirSync(serie);
    } catch (erro) {
      if ((erro as NodeJS.ErrnoException).code === 'EEXIST') continue;
      throw erro;
    }
    const dir = path.join(serie, 'ep01');
    mkdirSync(dir);
    writeFileSync(path.join(dir, 'roteiro.txt'), texto, { flag: 'wx' });
    compilarRoteiro(dir);
    return dir;
  }
}
