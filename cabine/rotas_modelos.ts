import { lstatSync } from 'node:fs';
import type http from 'node:http';
import path from 'node:path';
import { DIR_PERFIS } from '../engine/caminhos.ts';
import type { PerfilVideo } from '../engine/contratos.ts';
import { listarIdsPerfis, listarPerfis } from '../engine/perfis_loader.ts';
import { transmitirArquivo } from './arquivos_servidos.ts';
import { responderJson } from './pedido_e_resposta.ts';

const ROTA_DO_MODELO = /^\/modelos\/([a-z0-9_]+)\.mp4$/;

// Só o exemplo.mp4 de um perfil que existe; um link com esse nome não vale.
function localizarExemplo(idPerfil: string): string | null {
  if (!listarIdsPerfis().includes(idPerfil)) return null;
  const arquivo = path.join(DIR_PERFIS, idPerfil, 'exemplo.mp4');
  return lstatSync(arquivo, { throwIfNoEntry: false })?.isFile() ? arquivo : null;
}

export function listarPerfisComExemplo(): (PerfilVideo & { video_exemplo: string | null })[] {
  return listarPerfis().map((perfil) => ({
    ...perfil,
    video_exemplo: localizarExemplo(perfil.id) ? `/modelos/${perfil.id}.mp4` : null,
  }));
}

// Devolve false quando o pedido não é de um modelo.
export function atenderRotaDeModelos(req: http.IncomingMessage, res: http.ServerResponse, rota: string): boolean {
  const partes = req.method === 'GET' ? rota.match(ROTA_DO_MODELO) : null;
  if (!partes) return false;
  const arquivo = localizarExemplo(partes[1]);
  if (arquivo) transmitirArquivo(req, res, arquivo);
  else responderJson(res, 404, { erro: 'Modelo sem vídeo de exemplo.' });
  return true;
}
