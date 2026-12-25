import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DIR_PERFIS } from './caminhos.ts';
import type { PerfilVideo } from './contratos.ts';

// Descobre perfis automaticamente lendo perfis/<id>/perfil.json e REGRAS.md.
// Adicionar um novo perfil nunca exige alterar a engine.

export function listarIdsPerfis(): string[] {
  if (!existsSync(DIR_PERFIS)) return [];
  return readdirSync(DIR_PERFIS, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
    .map((d) => d.name)
    .filter((nome) => existsSync(path.join(DIR_PERFIS, nome, 'perfil.json')))
    .sort();
}

export function carregarPerfil(id: string): PerfilVideo {
  if (!/^[a-z0-9_]+$/.test(id)) {
    throw new Error(`Identificador de perfil inválido: "${id}" (use snake_case).`);
  }
  const pasta = path.join(DIR_PERFIS, id);
  const arqJson = path.join(pasta, 'perfil.json');
  if (!existsSync(arqJson)) {
    const disponiveis = listarIdsPerfis();
    throw new Error(`Perfil "${id}" não encontrado em perfis/. Disponíveis: ${disponiveis.join(', ') || 'nenhum'}`);
  }
  const perfil = JSON.parse(readFileSync(arqJson, 'utf-8')) as PerfilVideo;
  const arqRegras = path.join(pasta, 'REGRAS.md');
  if (existsSync(arqRegras)) {
    perfil.regras_md = readFileSync(arqRegras, 'utf-8');
  }
  return perfil;
}

export function listarPerfis(): PerfilVideo[] {
  return listarIdsPerfis().map(carregarPerfil);
}
