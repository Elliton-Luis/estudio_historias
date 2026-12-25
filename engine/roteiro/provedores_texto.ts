import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { AdaptadorTexto, MensagemChat } from '../contratos.ts';

export type IdProvedorTexto = 'nvidia' | 'api' | 'agy' | 'opencode';

async function requisitarOpenAiCompat<T>(
  nomeExibicao: string,
  baseUrl: string,
  chave: string | undefined,
  rota: string,
  corpo?: object,
): Promise<T> {
  const url = URL.parse(baseUrl);
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error(`${nomeExibicao}: URL base inválida.`);
  }
  let resposta: Response;
  try {
    resposta = await fetch(url.href.replace(/\/+$/, '') + rota, {
      method: corpo ? 'POST' : 'GET',
      headers: {
        ...(corpo ? { 'Content-Type': 'application/json' } : {}),
        ...(chave ? { Authorization: `Bearer ${chave}` } : {}),
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(corpo ? 300_000 : 12_000),
    });
  } catch (e) {
    if (e instanceof Error && e.name === 'TimeoutError') throw new Error(`${nomeExibicao}: tempo limite excedido.`);
    throw new Error(`${nomeExibicao}: falha de conexão.`);
  }
  if (!resposta.ok) {
    throw new Error(`${nomeExibicao}: HTTP ${resposta.status} ao acessar ${rota}.`);
  }
  return (await resposta.json()) as T;
}

async function executarCliSeguro(binario: 'agy' | 'opencode', args: string[], timeoutMs: number): Promise<string> {
  const cwd = await mkdtemp(path.join(tmpdir(), 'engine_ia_'));
  const env: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: '1' };
  delete env.NVIDIA_API_KEY;
  delete env.HS_IA_CHAVE;
  delete env.PEXELS_API_KEY;
  if (binario === 'opencode') {
    const permission = { '*': 'deny' };
    env.OPENCODE_CONFIG_CONTENT = JSON.stringify({ permission, agent: { plan: { permission } } });
  }
  try {
    return await new Promise((resolve, reject) => {
      const p = execFile(binario, args, { cwd, env, timeout: timeoutMs, maxBuffer: 2 * 1024 * 1024 }, (erro, stdout, stderr) => {
        if (!erro) {
          resolve(stdout);
          return;
        }
        const saida = stderr + stdout;
        if (erro.code === 'ENOENT') reject(new Error(`${binario} não encontrado no PATH.`));
        else if (/rate limit|too many requests|usage limit/i.test(saida)) reject(new Error(`${binario}: limite de uso atingido.`));
        else if (erro.killed) reject(new Error(`${binario}: tempo limite excedido.`));
        else reject(new Error(`${binario}: falha ao executar o modelo.`));
      });
      p.stdin?.end();
    });
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

export const adaptadorNvidia: AdaptadorTexto = {
  nome: 'nvidia',
  disponivel: () => Boolean(process.env.NVIDIA_API_KEY?.trim()),
  async listarModelos() {
    const chave = process.env.NVIDIA_API_KEY?.trim();
    if (!chave) throw new Error('NVIDIA_API_KEY não configurada.');
    const r = await requisitarOpenAiCompat<{ data?: { id: string }[] }>(
      'NVIDIA Build',
      'https://integrate.api.nvidia.com/v1',
      chave,
      '/models',
    );
    return (r.data ?? [])
      .map((m) => m.id)
      .filter((id) => id && !/(?:embed|nemoguard|safety|translate|detector|gliner|starcoder|nvclip)/i.test(id))
      .sort();
  },
  async gerar(mensagens: MensagemChat[], modelo = 'meta/llama-3.3-70b-instruct') {
    const chave = process.env.NVIDIA_API_KEY?.trim();
    if (!chave) throw new Error('NVIDIA_API_KEY não configurada.');
    const r = await requisitarOpenAiCompat<{ choices?: { finish_reason?: string; message?: { content?: string } }[] }>(
      'NVIDIA Build',
      'https://integrate.api.nvidia.com/v1',
      chave,
      '/chat/completions',
      { model: modelo, messages: mensagens, stream: false, max_tokens: 4096 },
    );
    const texto = r.choices?.[0]?.message?.content?.trim();
    if (!texto) throw new Error('NVIDIA Build não retornou conteúdo de texto.');
    return texto;
  },
};

export const adaptadorApiCompativel: AdaptadorTexto = {
  nome: 'api',
  disponivel: () => Boolean(process.env.HS_IA_URL?.trim()),
  async listarModelos() {
    const base = process.env.HS_IA_URL?.trim();
    if (!base) throw new Error('HS_IA_URL não configurada.');
    const r = await requisitarOpenAiCompat<{ data?: { id: string }[] }>(
      'API OpenAI-compatível',
      base,
      process.env.HS_IA_CHAVE?.trim() || undefined,
      '/models',
    );
    return (r.data ?? []).map((m) => m.id).filter(Boolean).sort();
  },
  async gerar(mensagens: MensagemChat[], modelo = 'default') {
    const base = process.env.HS_IA_URL?.trim();
    if (!base) throw new Error('HS_IA_URL não configurada.');
    const r = await requisitarOpenAiCompat<{ choices?: { message?: { content?: string } }[] }>(
      'API OpenAI-compatível',
      base,
      process.env.HS_IA_CHAVE?.trim() || undefined,
      '/chat/completions',
      { model: modelo, messages: mensagens, stream: false },
    );
    const texto = r.choices?.[0]?.message?.content?.trim();
    if (!texto) throw new Error('A API compatível não retornou texto.');
    return texto;
  },
};

export const adaptadorAgy: AdaptadorTexto = {
  nome: 'agy',
  disponivel: () => true,
  async listarModelos() {
    const s = await executarCliSeguro('agy', ['models'], 20_000);
    return [...new Set(s.split(/\r?\n/).flatMap((l) => l.trim().match(/^([\w.-]+)\t/)?.[1] ?? []))].sort();
  },
  async gerar(mensagens: MensagemChat[], modelo = 'gemini-2.5-pro') {
    const prompt =
      'Apenas escreva o roteiro solicitado no formato exato. Não use ferramentas, arquivos ou comandos.\n\n' +
      mensagens
        .map((m) => `${{ system: 'INSTRUÇÕES', user: 'TEMA', assistant: 'RASCUNHO ANTERIOR' }[m.role]}:\n${m.content}`)
        .join('\n\n');
    const saida = await executarCliSeguro(
      'agy',
      ['--model', modelo, '--mode', 'plan', '--sandbox', '--output-format', 'json', '--print-timeout', '5m', '--print', prompt],
      310_000,
    );
    const res = JSON.parse(saida) as { status?: string; response?: string };
    if (res.status !== 'SUCCESS' || !res.response?.trim()) throw new Error('agy não devolveu roteiro válido.');
    return res.response.trim();
  },
};

const ADAPTADORES: Record<IdProvedorTexto, AdaptadorTexto> = {
  nvidia: adaptadorNvidia,
  api: adaptadorApiCompativel,
  agy: adaptadorAgy,
  opencode: {
    nome: 'opencode',
    disponivel: () => true,
    async gerar(mensagens: MensagemChat[], modelo = 'default') {
      const prompt = mensagens.map((m) => `${m.role.toUpperCase()}:\n${m.content}`).join('\n\n');
      const saida = await executarCliSeguro(
        'opencode',
        ['run', '--pure', '--agent', 'plan', '--format', 'json', '--log-level', 'ERROR', '--model', modelo, prompt],
        180_000,
      );
      const partes = saida
        .split(/\r?\n/)
        .filter((l) => l.startsWith('{'))
        .map((l) => JSON.parse(l) as { type: string; part?: { text?: string } });
      const texto = partes.filter((p) => p.type === 'text').map((p) => p.part?.text ?? '').join('\n').trim();
      if (!texto) throw new Error('opencode não retornou texto.');
      return texto;
    },
  },
};

export function obterAdaptadorTexto(id?: string): AdaptadorTexto {
  if (id && id in ADAPTADORES) return ADAPTADORES[id as IdProvedorTexto];
  if (adaptadorNvidia.disponivel()) return adaptadorNvidia;
  if (adaptadorApiCompativel.disponivel()) return adaptadorApiCompativel;
  return adaptadorNvidia;
}

export function listarAdaptadoresTexto(): { id: IdProvedorTexto; disponivel: boolean }[] {
  return (Object.keys(ADAPTADORES) as IdProvedorTexto[]).map((id) => ({
    id,
    disponivel: ADAPTADORES[id].disponivel(),
  }));
}
