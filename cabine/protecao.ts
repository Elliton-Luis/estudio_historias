import type { IncomingMessage } from 'node:http';

const HOST_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const METODOS_DE_LEITURA = new Set(['GET', 'HEAD']);

export function verificarOrigemLocal(req: IncomingMessage): string | null {
  const host = req.headers.host ?? '';
  if (!HOST_LOCAL.test(host)) return 'Acesso permitido só pelo endereço local da Cabine.';
  const origem = req.headers.origin;
  if (METODOS_DE_LEITURA.has(req.method ?? 'GET') || origem === undefined) return null;
  return origem.toLowerCase() === `http://${host}`.toLowerCase() ? null : 'Pedido de outra origem recusado.';
}
