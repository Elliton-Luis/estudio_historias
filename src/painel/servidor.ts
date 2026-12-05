// Painel local: npm run painel  ->  http://localhost:3000  (+ Remotion Studio em :3001)
// --sem-studio para abrir so o painel.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { abrirStudio, PORTA_STUDIO } from '../cli/studio.ts';
import { RAIZ } from './dados.ts';
import { pagina } from './pagina.ts';

const PORTA = Number(process.env.HS_PORTA_PAINEL ?? 3000);
const PERMITIDAS = ['series', 'assets'].map((p) => path.join(RAIZ, p) + path.sep);
const TIPOS: Record<string, string> = { '.wav': 'audio/wav', '.mp4': 'video/mp4', '.json': 'application/json', '.mp3': 'audio/mpeg' };

const servidor = createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORTA}`);

  if (url.pathname === '/') {
    try {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(pagina(PORTA_STUDIO));
    } catch (e) {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      res.end(String((e as Error).stack));
    }
    return;
  }

  if (url.pathname.startsWith('/f/')) {
    const alvo = path.resolve(RAIZ, decodeURIComponent(url.pathname.slice(3)));
    const tipo = TIPOS[path.extname(alvo)];
    if (!tipo || !PERMITIDAS.some((p) => alvo.startsWith(p)) || !existsSync(alvo)) {
      res.writeHead(404).end();
      return;
    }
    // suporte a Range: necessario para o navegador avancar/voltar no video
    const tamanho = statSync(alvo).size;
    const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
    if (range) {
      const ini = range[1] ? Number(range[1]) : 0;
      const fim = range[2] ? Number(range[2]) : tamanho - 1;
      res.writeHead(206, { 'content-type': tipo, 'content-range': `bytes ${ini}-${fim}/${tamanho}`, 'accept-ranges': 'bytes', 'content-length': fim - ini + 1, 'cache-control': 'no-cache' });
      createReadStream(alvo, { start: ini, end: fim }).pipe(res);
    } else {
      res.writeHead(200, { 'content-type': tipo, 'content-length': tamanho, 'accept-ranges': 'bytes', 'cache-control': 'no-cache' });
      createReadStream(alvo).pipe(res);
    }
    return;
  }

  res.writeHead(404).end();
});

servidor.listen(PORTA, '127.0.0.1', () => {
  console.log(`> painel: http://localhost:${PORTA}`);
  if (!process.argv.includes('--sem-studio')) {
    console.log(`> studio: http://localhost:${PORTA_STUDIO}`);
    abrirStudio(false);
  }
});
