import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ARQ_CONFIG_CABINE } from '../engine/caminhos.ts';
import type { ModoVozProjeto, ProporcaoTela } from '../engine/contratos.ts';

export type ConfigCabine = {
  perfil_padrao: string;
  proporcao_padrao?: ProporcaoTela;
  modo_voz_padrao: ModoVozProjeto;
  provedor_texto: string;
  modelo_texto?: string;
  auto_avancar_previa: boolean;
};

export const CONFIG_PADRAO: ConfigCabine = {
  perfil_padrao: 'colagem_editorial',
  modo_voz_padrao: 'externo',
  provedor_texto: 'nvidia',
  auto_avancar_previa: true,
};

export function carregarConfigCabine(): ConfigCabine {
  if (!existsSync(ARQ_CONFIG_CABINE)) return { ...CONFIG_PADRAO };
  try {
    const lido = JSON.parse(readFileSync(ARQ_CONFIG_CABINE, 'utf-8')) as Partial<ConfigCabine>;
    return { ...CONFIG_PADRAO, ...lido };
  } catch {
    return { ...CONFIG_PADRAO };
  }
}

export function salvarConfigCabine(parcial: Partial<ConfigCabine>): ConfigCabine {
  const nova = { ...carregarConfigCabine(), ...parcial };
  writeFileSync(ARQ_CONFIG_CABINE, JSON.stringify(nova, null, 2) + '\n', 'utf-8');
  return nova;
}
