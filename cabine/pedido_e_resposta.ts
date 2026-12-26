import type http from 'node:http';

export function responderJson(res: http.ServerResponse, status: number, payload: unknown): void {
  const corpo = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(corpo);
}

export async function lerCorpoBuffer(req: http.IncomingMessage, maxBytes = 120 * 1024 * 1024): Promise<Buffer> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += b.byteLength;
    if (total > maxBytes) throw new Error('Payload excede o limite permitido (120 MB).');
    pedacos.push(b);
  }
  return Buffer.concat(pedacos);
}

export async function lerJson<T>(req: http.IncomingMessage): Promise<T> {
  const buf = await lerCorpoBuffer(req, 10 * 1024 * 1024);
  if (!buf.byteLength) return {} as T;
  return JSON.parse(buf.toString('utf-8')) as T;
}
