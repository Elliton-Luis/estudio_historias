import { existsSync, readdirSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { DIR_PROJETOS } from '../caminhos.ts';

const ID_PROIBIDO = /\.\.|\\|^\/|^[a-z]:|\0/i;

export function validarIdProjeto(idProjeto: string): void {
  if (ID_PROIBIDO.test(idProjeto) || idProjeto.split('/').length > 2) throw new Error('Identificador de projeto inválido.');
}

function listarCandidatos(idProjeto: string): string[] {
  if (idProjeto.includes('/')) return [path.join(DIR_PROJETOS, idProjeto)];
  return readdirSync(DIR_PROJETOS, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => path.join(DIR_PROJETOS, d.name, idProjeto));
}

// Devolve "<perfil>/<id>" com o nome que está no disco: no Windows, "ID" e "id" abrem a mesma pasta.
export function localizarProjeto(idProjeto: string): string {
  validarIdProjeto(idProjeto);
  if (!existsSync(DIR_PROJETOS)) throw new Error(`Projeto "${idProjeto}" não encontrado.`);
  const pasta = listarCandidatos(idProjeto).find((c) => existsSync(path.join(c, 'manifesto.json')));
  if (!pasta) throw new Error(`Projeto "${idProjeto}" não encontrado em projetos/.`);
  return path.relative(realpathSync.native(DIR_PROJETOS), realpathSync.native(pasta)).replace(/\\/g, '/');
}
