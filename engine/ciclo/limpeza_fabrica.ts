import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { ambienteDoPython, localizarPython } from '../ambiente/python.ts';
import {
  ARQ_CONFIG_CABINE,
  ARQ_INDICE_ASSETS,
  DIR_ASSETS,
  DIR_ENGINE,
  DIR_INPUT,
  DIR_OUTPUT,
  DIR_PROJETOS,
} from '../caminhos.ts';
import type { EscopoLimpeza } from '../contratos.ts';
import { listarSonsDisponiveis } from '../roteiro/validar.ts';

export const TOKEN_CONFIRMACAO_LIMPEZA = 'CONFIRMAR_LIMPEZA';

export type ResumoEscopoLimpeza = {
  escopo: EscopoLimpeza;
  arquivos: number;
  bytes: number;
  caminhos_exemplo: string[];
};

export type ResultadoLimpezaFabrica = {
  simulado: boolean;
  executado_em: string;
  total_arquivos: number;
  total_bytes: number;
  por_escopo: ResumoEscopoLimpeza[];
};

function medirPastaOuArquivo(alvo: string): { arquivos: number; bytes: number } {
  if (!existsSync(alvo)) return { arquivos: 0, bytes: 0 };
  const st = statSync(alvo);
  if (st.isFile()) return { arquivos: 1, bytes: st.size };
  let arquivos = 0;
  let bytes = 0;
  for (const d of readdirSync(alvo, { withFileTypes: true })) {
    const sub = medirPastaOuArquivo(path.join(alvo, d.name));
    arquivos += sub.arquivos;
    bytes += sub.bytes;
  }
  return { arquivos, bytes };
}

function listarFilhosExcetoGitkeep(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => n !== '.gitkeep')
    .map((n) => path.join(dir, n));
}

function encontrarPastasIntermediarios(): string[] {
  const achadas: string[] = [];
  if (!existsSync(DIR_PROJETOS)) return achadas;
  for (const perfilDir of readdirSync(DIR_PROJETOS, { withFileTypes: true })) {
    if (!perfilDir.isDirectory()) continue;
    const pPerfil = path.join(DIR_PROJETOS, perfilDir.name);
    for (const projDir of readdirSync(pPerfil, { withFileTypes: true })) {
      if (!projDir.isDirectory()) continue;
      const interm = path.join(pPerfil, projDir.name, 'intermediarios');
      if (existsSync(interm)) achadas.push(interm);
    }
  }
  return achadas;
}

function alvosEscopo(escopo: EscopoLimpeza): string[] {
  if (escopo === 'intermediarios') {
    return encontrarPastasIntermediarios();
  }
  if (escopo === 'assets_baixados') {
    const alvos = [
      ...listarFilhosExcetoGitkeep(path.join(DIR_ASSETS, 'imagens')),
      ...listarFilhosExcetoGitkeep(path.join(DIR_ASSETS, 'musicas')),
    ];
    if (existsSync(ARQ_INDICE_ASSETS)) alvos.push(ARQ_INDICE_ASSETS);
    // Sons extras nao pertencentes ao catalogo sintetico base de sfx.py
    const sonsBase = new Set(listarSonsSinteticosBase());
    const pastaSons = path.join(DIR_ASSETS, 'sons');
    if (existsSync(pastaSons)) {
      for (const arq of readdirSync(pastaSons)) {
        if (arq.endsWith('.wav') && !sonsBase.has(arq.slice(0, -4))) {
          alvos.push(path.join(pastaSons, arq));
        }
      }
    }
    return alvos;
  }
  if (escopo === 'projetos_e_outputs') {
    return [
      ...listarFilhosExcetoGitkeep(DIR_INPUT),
      ...listarFilhosExcetoGitkeep(DIR_PROJETOS),
      ...listarFilhosExcetoGitkeep(DIR_OUTPUT),
    ];
  }
  if (escopo === 'configuracoes') {
    return existsSync(ARQ_CONFIG_CABINE) ? [ARQ_CONFIG_CABINE] : [];
  }
  return [];
}

function listarSonsSinteticosBase(): string[] {
  const py = localizarPython('principal');
  if (!py) return listarSonsDisponiveis();
  const r = spawnSync(py, [path.join(DIR_ENGINE, 'audio/sfx.py'), '--listar'], {
    encoding: 'utf-8',
    env: ambienteDoPython(),
  });
  if (r.status !== 0) return listarSonsDisponiveis();
  return r.stdout
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// Operacao explicita e confirmada de limpeza seletiva ou modelo de fabrica (Diretriz 10).
export function executarLimpezaFabrica(opts: {
  escopos: EscopoLimpeza[];
  simular?: boolean;
  confirmacao?: string;
}): ResultadoLimpezaFabrica {
  const escoposUnicos = [...new Set(opts.escopos)];
  const simular = Boolean(opts.simular);

  if (!simular && opts.confirmacao !== TOKEN_CONFIRMACAO_LIMPEZA) {
    throw new Error(
      `Confirmação explícita obrigatória para executar limpeza. Envie "${TOKEN_CONFIRMACAO_LIMPEZA}".`,
    );
  }

  const por_escopo: ResumoEscopoLimpeza[] = [];
  let total_arquivos = 0;
  let total_bytes = 0;

  for (const escopo of escoposUnicos) {
    const alvos = alvosEscopo(escopo);
    let arqEscopo = 0;
    let bytesEscopo = 0;
    for (const alvo of alvos) {
      const m = medirPastaOuArquivo(alvo);
      arqEscopo += m.arquivos;
      bytesEscopo += m.bytes;
      if (!simular && existsSync(alvo)) {
        const st = statSync(alvo);
        if (st.isDirectory()) rmSync(alvo, { recursive: true, force: true });
        else unlinkSync(alvo);
      }
    }
    por_escopo.push({
      escopo,
      arquivos: arqEscopo,
      bytes: bytesEscopo,
      caminhos_exemplo: alvos.slice(0, 6),
    });
    total_arquivos += arqEscopo;
    total_bytes += bytesEscopo;
  }

  return {
    simulado: simular,
    executado_em: new Date().toISOString(),
    total_arquivos,
    total_bytes,
    por_escopo,
  };
}
