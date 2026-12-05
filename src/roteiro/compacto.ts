// Roteiro compacto (roteiro.txt) -> episodio.json + cenas/NN_id.json
// Formato (docs/roteiro_compacto.md):
//   titulo: Nao Acenda a Luz            estilo: terror_ps2        gancho: texto | 2.5
//   trilha: zumbido_luz .06             musica: genero=tensa bpm=80
//   @homem: magpie ES-US.Diego.Calm | grave | #f0c75e | vel 1.05
//   @tel: =homem | grave+telefone | #6fd3ff | tremor
//   == id tipo | corte 4.6s m.15 | chave=valor chave="texto com espaco" lista=[1,2] | geral 0, rosto 2
//   ~ som em v.8 dcena
//   quem (.6) [efeito+efeito]: texto da fala
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { TRANSICOES, type Cena, type Episodio, type Voz } from './tipos.ts';

const valor = (v: string): unknown => {
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?\d*\.?\d+$/.test(v)) return Number(v);
  if (v.startsWith('[') || v.startsWith('{')) return JSON.parse(v);
  return v.replace(/^"|"$/g, '');
};

// separa por espacos respeitando "aspas" e [listas]
const tokens = (s: string) => s.match(/"[^"]*"|\S+=\[[^\]]*\]|\S+="[^"]*"|\S+/g) ?? [];

function params(s: string): Record<string, unknown> {
  const p: Record<string, unknown> = {};
  for (const t of tokens(s)) {
    const i = t.indexOf('=');
    if (i > 0) p[t.slice(0, i)] = valor(t.slice(i + 1));
  }
  return p;
}

function voz(def: string, vozes: Record<string, Voz>): Voz {
  const [base, ...resto] = def.split('|').map((x) => x.trim());
  let v: Voz;
  if (base.startsWith('=')) {
    const { efeito: _e, cor: _c, tremor: _t, ...herda } = vozes[base.slice(1)] ?? {};
    v = { ...herda };
  } else {
    const [motor, ...r] = base.split(/\s+/);
    const id = r.join(' ').replace(/^"|"$/g, '');
    if (motor === 'qwen') v = { motor: 'qwen', descricao: id };
    else if (motor === 'magpie') v = { motor: 'magpie', voz: id.startsWith('Magpie') ? id : `Magpie-Multilingual.${id}` };
    else v = { motor: 'kokoro', voz: id };
  }
  for (const r of resto) {
    if (r.startsWith('#')) v.cor = r;
    else if (r === 'tremor') v.tremor = true;
    else if (r.startsWith('vel ')) v.velocidade = Number(r.slice(4));
    else if (r.startsWith('idioma ')) v.idioma = r.slice(7).trim();
    else if (r) v.efeito = r.includes('+') ? r.split('+') : r;
  }
  return v;
}

export function interpretarRoteiro(texto: string, dir: string): Episodio {
  const nomePasta = path.basename(dir);
  const ep: Episodio = {
    serie: path.basename(path.dirname(dir)),
    episodio: Number(nomePasta.replace(/\D/g, '')) || 1,
    titulo: nomePasta,
    vozes: Object.create(null),
    cenas: [],
  };
  let cena: Cena | null = null;

  texto.split('\n').forEach((bruta, n) => {
    const l = bruta.trim();
    if (!l || l.startsWith('#')) return;
    const erro = (m: string) => new Error(`roteiro.txt linha ${n + 1}: ${m}\n  ${l}`);
    try {
      if (l.startsWith('==')) {
        const [cab, opcoes = '', ps = '', planos = ''] = l.slice(2).split('|').map((x) => x.trim());
        const [id, tipo] = cab.split(/\s+/);
        if (!id || !tipo) throw erro('cena precisa de "== id tipo"');
        cena = { id, tipo, params: params(ps), falas: [], sons: [] };
        for (const o of tokens(opcoes)) {
          if ((TRANSICOES as readonly string[]).includes(o)) cena.transicao = o as Cena['transicao'];
          else if (/^\d*\.?\d+s$/.test(o)) cena.duracao_min = Number(o.slice(0, -1));
          else if (/^m\d*\.?\d+$/.test(o)) cena.musica = Number(o.slice(1));
        }
        if (planos) cena.params!.planos = planos.split(',').map((x) => { const [p, t] = x.trim().split(/\s+/); return [p, Number(t)]; });
        ep.cenas.push(cena);
      } else if (l.startsWith('@')) {
        const i = l.indexOf(':');
        ep.vozes[l.slice(1, i).trim()] = voz(l.slice(i + 1).trim(), ep.vozes);
      } else if (l.startsWith('~')) {
        if (!cena) throw erro('som antes de qualquer cena');
        const [som, em = '0', ...r] = l.slice(1).trim().split(/\s+/);
        const s: NonNullable<Cena['sons']>[number] = { som, em: Number(em) };
        for (const x of r) {
          if (x.startsWith('v')) s.volume = Number(x.slice(1));
          if (x.startsWith('d')) s.duracao = x === 'dcena' ? 'cena' : Number(x.slice(1));
        }
        cena.sons!.push(s);
      } else if (/^\w+\s*:/.test(l) && !cena) {
        const i = l.indexOf(':');
        const k = l.slice(0, i).trim();
        const v = l.slice(i + 1).trim();
        if (k === 'titulo') ep.titulo = v;
        else if (k === 'estilo') ep.estilo = v;
        else if (k === 'gancho') { const [t, ate] = v.split('|').map((x) => x.trim()); ep.gancho = { texto: t, ate: ate ? Number(ate) : undefined }; }
        else if (k === 'trilha') { const [som, vol] = v.split(/\s+/); ep.trilha = { som, volume: vol ? Number(vol) : undefined }; }
        else if (k === 'musica') ep.musica = params(v);
        else if (k === 'legendas' && (v === 'true' || v === 'false')) ep.legendas = v === 'true';
        else if (k === 'osd') ep.efeitos = { ...ep.efeitos, osd: v };
        else if (k === 'serie') ep.serie = v;
        else if (k === 'episodio') ep.episodio = Number(v);
        else throw erro(`campo desconhecido "${k}"`);
      } else {
        const m = l.match(/^(\w+)\s*(?:\((-?\d*\.?\d+)\))?\s*(?:\[([^\]]+)\])?\s*:\s*(.+)$/);
        if (!m || !cena) throw erro('linha nao reconhecida (fala precisa de "quem: texto" dentro de uma cena)');
        const [, quem, pausa, efeito, texto] = m;
        cena.falas!.push({ quem, texto, ...(pausa ? { pausa_antes: Number(pausa) } : {}), ...(efeito ? { efeito: efeito.includes('+') ? efeito.split('+') : efeito } : {}) });
      }
    } catch (e) {
      throw e instanceof SyntaxError ? erro(`valor invalido (${e.message})`) : e;
    }
  });

  return ep;
}

export function compilarRoteiro(dir: string): boolean {
  const arq = path.join(dir, 'roteiro.txt');
  if (!existsSync(arq)) return false;
  const pastaCenas = path.join(dir, 'cenas');
  const marca = path.join(pastaCenas, '.compilado');
  if (existsSync(marca) && statSync(marca).mtimeMs >= statSync(arq).mtimeMs) return false;

  const { cenas, ...meta } = interpretarRoteiro(readFileSync(arq, 'utf-8'), dir);
  if (cenas.some((c) => !/^[a-z0-9_]+$/.test(c.id))) throw new Error('id de cena deve ser snake_case');
  writeFileSync(path.join(dir, 'episodio.json'), JSON.stringify(meta, null, 2) + '\n');
  mkdirSync(pastaCenas, { recursive: true });
  for (const a of readdirSync(pastaCenas)) if (a.endsWith('.json')) unlinkSync(path.join(pastaCenas, a));
  cenas.forEach((c, i) => {
    if (!c.falas?.length) delete c.falas;
    if (!c.sons?.length) delete c.sons;
    writeFileSync(path.join(pastaCenas, `${String(i + 1).padStart(2, '0')}_${c.id}.json`), JSON.stringify(c, null, 2) + '\n');
  });
  writeFileSync(marca, '');
  return true;
}
