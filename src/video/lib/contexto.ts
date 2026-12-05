import { createContext, useContext } from 'react';
import type { Dinamica, Visual3D } from '../../roteiro/tipos.ts';

// Configuracao visual do episodio (vinda do estilo) disponivel para qualquer cena.
export type ContextoVisual = { visual3d: Visual3D; dinamica: Dinamica };

export const Contexto = createContext<ContextoVisual>({ visual3d: { modo: 'moderno' }, dinamica: {} });
export const useVisual = () => useContext(Contexto);
