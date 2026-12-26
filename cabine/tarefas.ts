type TarefaAtiva = { tipo: string; iniciada_em: string };
export type IniciarTarefa = (tipo: string, trabalho: () => Promise<unknown>) => void;

const reservados = new Set<string>();
const tarefasAtivas = new Map<string, TarefaAtiva>();
const ultimosErros = new Map<string, string>();
let contadorDeErros = 0;
let criacoesEmAndamento = 0;

export class ErroProjetoOcupado extends Error {
  constructor() {
    super('Aguarde a tarefa em andamento terminar.');
    this.name = 'ErroProjetoOcupado';
  }
}

function rodarTarefa(referencia: string, tipo: string, trabalho: () => Promise<unknown>): void {
  ultimosErros.delete(referencia);
  tarefasAtivas.set(referencia, { tipo, iniciada_em: new Date().toISOString() });
  trabalho()
    .catch((erro) => {
      console.error(`[Cabine] Erro na tarefa "${tipo}" do projeto ${referencia}:`, erro);
      ultimosErros.set(referencia, erro instanceof Error ? erro.message : String(erro));
      contadorDeErros++;
    })
    .finally(() => {
      tarefasAtivas.delete(referencia);
      reservados.delete(referencia);
    });
}

// Libera o projeto no fim do pedido, salvo se o pedido iniciou uma tarefa: aí a tarefa libera.
export async function comProjetoReservado(
  referencia: string,
  pedido: (iniciarTarefa: IniciarTarefa) => Promise<void>,
): Promise<void> {
  if (reservados.has(referencia)) throw new ErroProjetoOcupado();
  reservados.add(referencia);
  let viraTarefa = false;
  try {
    await pedido((tipo, trabalho) => {
      viraTarefa = true;
      rodarTarefa(referencia, tipo, trabalho);
    });
  } finally {
    if (!viraTarefa) reservados.delete(referencia);
  }
}

// A criação só conhece o projeto no meio do pedido: conta como operação desde o começo.
export async function comCriacaoDeProjeto(
  pedido: (reservar: (referencia: string) => IniciarTarefa) => Promise<void>,
): Promise<void> {
  let reservado: string | undefined;
  let viraTarefa = false;
  criacoesEmAndamento++;
  try {
    await pedido((referencia) => {
      reservados.add(referencia);
      reservado = referencia;
      return (tipo, trabalho) => {
        viraTarefa = true;
        rodarTarefa(referencia, tipo, trabalho);
      };
    });
  } finally {
    criacoesEmAndamento--;
    if (reservado && !viraTarefa) reservados.delete(reservado);
  }
}

export function haOperacaoEmAndamento(): boolean {
  return criacoesEmAndamento > 0 || reservados.size > 0;
}

export function lerTarefaAtiva(referencia: string): { tipo: string; iniciada_em: string } | null {
  return tarefasAtivas.get(referencia) ?? null;
}

// Chave "<perfil>/<id>": dois perfis podem ter projetos com o mesmo id.
export function listarTarefas(): Record<string, TarefaAtiva> {
  return Object.fromEntries(tarefasAtivas);
}

export function resumirTarefasParaPulso(): { ativas: string[]; erros: number } {
  return { ativas: [...tarefasAtivas.keys()], erros: contadorDeErros };
}

export function lerUltimoErro(referencia: string): string | null {
  return ultimosErros.get(referencia) ?? null;
}

export function esquecerErros(): void {
  ultimosErros.clear();
}
