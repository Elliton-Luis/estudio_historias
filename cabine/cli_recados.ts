import { separarProjetos } from '../engine/ciclo/orquestrador.ts';
import { ErroRecadoNaoEncontrado, listarRecados, resolverRecado, type Recado } from '../engine/ciclo/recados.ts';

const USO = 'Uso: npm run -s cli -- recados [<id_projeto>] [--resolver=<numero>]';

const formatar = (r: Recado): string => `#${r.numero} ${r.criado_em} | ${r.alvo} | ${r.texto}`;

const listarAbertos = (idProjeto: string): Recado[] => listarRecados(idProjeto).filter((r) => !r.resolvido);

export function avisarInvalidos(invalidos: string[]): void {
  for (const referencia of invalidos) console.log(`Projeto ignorado, manifesto inválido: ${referencia}`);
}

function resolverPelaLinha(idProjeto: string | undefined, numero: string | boolean): void {
  if (!idProjeto || typeof numero !== 'string') throw new Error(USO);
  if (!/^\d+$/.test(numero)) throw new ErroRecadoNaoEncontrado();
  const recado = resolverRecado(idProjeto, Number(numero));
  console.log(`Recado #${recado.numero} resolvido.`);
}

function imprimirAbertosDeTodos(): void {
  let total = 0;
  const { projetos, invalidos } = separarProjetos();
  avisarInvalidos(invalidos);
  for (const projeto of projetos) {
    const referencia = `${projeto.perfil}/${projeto.id}`;
    const abertos = listarAbertos(referencia);
    if (!abertos.length) continue;
    total += abertos.length;
    console.log(referencia);
    for (const recado of abertos) console.log(`  ${formatar(recado)}`);
  }
  if (!total) console.log('Nenhum recado aberto.');
}

export function rodarComandoRecados(idProjeto: string | undefined, resolver: string | boolean | undefined): void {
  if (resolver !== undefined) return resolverPelaLinha(idProjeto, resolver);
  if (!idProjeto) return imprimirAbertosDeTodos();
  const abertos = listarAbertos(idProjeto);
  console.log(abertos.length ? abertos.map(formatar).join('\n') : 'Nenhum recado aberto.');
}
