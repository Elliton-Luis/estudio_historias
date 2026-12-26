import net from 'node:net';

const PRAZO_CONEXAO_MS = 500;
const ENDERECOS_LOCAIS = ['127.0.0.1', '::1'];

function conectar(host: string, port: number): Promise<boolean> {
  return new Promise((resolver) => {
    const soquete = net.connect({ host, port });
    const responder = (atendeu: boolean) => {
      soquete.destroy();
      resolver(atendeu);
    };
    soquete.setTimeout(PRAZO_CONEXAO_MS, () => responder(false));
    soquete.once('connect', () => responder(true));
    soquete.once('error', () => responder(false));
  });
}

// Só conecta, nunca escuta: no Windows, escutar não falha quando outro programa usa o outro endereço.
export async function portaEstaOcupada(porta: number): Promise<boolean> {
  const respostas = await Promise.all(ENDERECOS_LOCAIS.map((host) => conectar(host, porta)));
  return respostas.includes(true);
}
