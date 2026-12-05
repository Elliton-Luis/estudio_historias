import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const provedores = {
  agy: 'agy (Antigravity)',
  nvidia: 'NVIDIA Build (nuvem)',
  api: 'API compatível com OpenAI',
  opencode: 'OpenCode',
} as const;

export type Provedor = keyof typeof provedores;
export type Mensagem = { role: 'system' | 'user' | 'assistant'; content: string };

type Api = 'nvidia' | 'api';
type Cli = Exclude<Provedor, Api>;

async function executarCli(cli: Cli, args: string[], timeout: number): Promise<string> {
  const cwd = await mkdtemp(path.join(tmpdir(), 'estudio_ia_'));
  const env: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: '1' };
  delete env.NVIDIA_API_KEY;
  delete env.HS_IA_CHAVE;
  if (cli === 'opencode') {
    const permission = { '*': 'deny' };
    Object.assign(env, { OPENCODE_CONFIG_CONTENT: JSON.stringify({ permission, agent: { plan: { permission } } }) });
  }
  try {
    return await new Promise((resolve, reject) => {
      const processo = execFile(cli, args, { cwd, env, timeout, maxBuffer: 2 * 1024 * 1024 }, (erro, stdout, stderr) => {
        if (!erro) { resolve(stdout); return; }
        const nome = provedores[cli];
        const saida = stderr + stdout;
        reject(new Error(erro.code === 'ENOENT' ? `${cli} não encontrado no PATH.`
          : /free usage limit reached|rate limit|too many requests/i.test(saida) ? `${nome}: limite de uso atingido. Escolha outro modelo ou tente mais tarde.`
          : erro.killed ? `${nome}: tempo limite excedido.`
          : `${nome}: comando falhou. Confira o login e se o modelo está disponível.`));
      });
      processo.stdin?.end();
    });
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

async function requisitar<T>(provedor: Api, rota: string, corpo?: object): Promise<T> {
  const nome = provedores[provedor];
  const chave = (provedor === 'nvidia' ? process.env.NVIDIA_API_KEY : process.env.HS_IA_CHAVE)?.trim();
  if (provedor === 'nvidia' && !chave) throw new Error('NVIDIA_API_KEY não encontrada. Confira o .env.');
  const base = provedor === 'nvidia' ? 'https://integrate.api.nvidia.com/v1' : process.env.HS_IA_URL?.trim();
  if (!base) throw new Error('Configure HS_IA_URL com o endereço base da API (geralmente termina em /v1).');
  const url = URL.parse(base);
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('HS_IA_URL deve ser um endereço HTTP(S) sem credenciais, query ou fragmento.');
  }
  let resposta: Response;
  try {
    resposta = await fetch(url.href.replace(/\/+$/, '') + rota, {
      method: corpo ? 'POST' : 'GET',
      headers: { ...(corpo ? { 'Content-Type': 'application/json' } : {}), ...(chave ? { Authorization: `Bearer ${chave}` } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(corpo ? 600_000 : 10_000),
    });
  } catch (erro) {
    if (erro instanceof Error && erro.name === 'TimeoutError') throw new Error(`${nome}: tempo limite excedido.`);
    throw new Error(`${nome}: sem conexão. Verifique sua conexão.`);
  }
  if (!resposta.ok) {
    const dicas: Record<number, string> = { 401: 'Confira a autenticação.', 403: 'Confira o acesso ao modelo.', 404: 'Confira o ID do modelo ou o endereço do servidor.', 429: 'Confira o limite de uso e tente novamente.' };
    throw new Error(`${nome}: HTTP ${resposta.status}. ${dicas[resposta.status] ?? 'Tente outro modelo ou confira o servidor.'}`);
  }
  try {
    return await resposta.json() as T;
  } catch {
    throw new Error(`${nome}: resposta não é JSON válido.`);
  }
}

export async function listarModelos(provedor: Provedor): Promise<string[]> {
  let resposta: string[] | undefined;
  if (provedor === 'nvidia' || provedor === 'api') {
    resposta = (await requisitar<{ data?: { id: string }[] }>(provedor, '/models'))?.data?.map((m) => m.id)
      .filter((id) => id && !/(?:embed|nemoguard|safety|translate|detector|gliner|starcoder|ising-calibration|nvclip)/i.test(id));
  } else {
    const saida = await executarCli(provedor, provedor === 'agy' ? ['models'] : ['models', '--pure'], 20_000);
    const formato = provedor === 'agy' ? /^([\w.-]+)\t/ : /^([\w.-]+\/[\w./:-]+)$/;
    resposta = saida.split(/\r?\n/).flatMap((linha) => linha.trim().match(formato)?.[1] ?? []);
  }
  return [...new Set(resposta ?? [])].filter((id) => typeof id === 'string' && id.trim()).sort();
}

export async function gerarTexto(provedor: Provedor, modelo: string, messages: Mensagem[]): Promise<string> {
  let texto: string | undefined;
  if (provedor === 'nvidia' || provedor === 'api') {
    const resp = await requisitar<{ choices?: { finish_reason?: string; message?: { content?: string } }[] }>(provedor, '/chat/completions', {
      model: modelo, messages, stream: false, ...(provedor === 'nvidia' ? { max_tokens: 4096 } : {}),
    });
    const escolha = resp?.choices?.[0];
    if (escolha?.finish_reason === 'length') throw new Error('O modelo atingiu o limite de texto. Tente outro modelo ou uma ideia mais curta.');
    texto = escolha?.message?.content;
  } else {
    const prompt = 'Apenas escreva o roteiro solicitado. Não use ferramentas, arquivos ou comandos.\n\n' + messages
      .map(({ role, content }) => `${{ system: 'INSTRUÇÕES', user: 'PEDIDO', assistant: 'RASCUNHO A CORRIGIR' }[role]}:\n${content}`).join('\n\n');
    if (provedor === 'agy') {
      const saida = await executarCli(provedor, ['--model', modelo, '--mode', 'plan', '--sandbox', '--output-format', 'json', '--print-timeout', '5m', '--print', prompt], 310_000);
      const resultado = JSON.parse(saida) as { status?: string; response?: string };
      if (resultado.status !== 'SUCCESS') throw new Error('agy não concluiu o pedido. Confira se o modelo está disponível.');
      texto = resultado.response;
    } else {
      const saida = await executarCli(provedor, ['run', '--pure', '--agent', 'plan', '--format', 'json', '--print-logs', '--log-level', 'ERROR', '--model', modelo, prompt], 180_000);
      const eventos = saida.split(/\r?\n/).filter((linha) => linha.startsWith('{')).map((linha) => JSON.parse(linha) as { type: string; part?: { text?: string } });
      if (eventos.some((evento) => evento.type === 'error')) throw new Error('OpenCode não concluiu o pedido. Confira o acesso e o limite de uso do modelo.');
      texto = eventos.filter((evento) => evento.type === 'text').map((evento) => evento.part?.text ?? '').join('\n');
    }
  }
  if (typeof texto !== 'string' || !texto.trim()) throw new Error('O modelo não devolveu texto. Escolha um modelo de chat.');
  return texto.trim();
}
