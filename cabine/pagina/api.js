async function pedir(rota, opcoes = {}) {
  const resposta = await fetch(rota, opcoes);
  const corpo = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(corpo.erro ?? `Erro ${resposta.status} na Cabine.`);
  return corpo;
}

const enviarJson = (rota, metodo, dados) =>
  pedir(rota, { method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });

const rotaDoProjeto = (id, resto = '') => `/api/projetos/${encodeURIComponent(id)}${resto}`;

export const lerPulso = () => pedir('/api/pulso');
export const lerEstado = () => pedir('/api/estado');
export const lerProjeto = (id) => pedir(rotaDoProjeto(id));
export const lerRecados = (id) => pedir(rotaDoProjeto(id, '/recados'));
export const criarRecado = (id, alvo, texto) => enviarJson(rotaDoProjeto(id, '/recados'), 'POST', { alvo, texto });
export const resolverRecado = (id, numero) => enviarJson(rotaDoProjeto(id, `/recados/${numero}/resolver`), 'POST', {});
export const salvarRoteiro = (id, roteiroTexto, modoVoz) =>
  enviarJson(rotaDoProjeto(id, '/roteiro'), 'PUT', { roteiroTexto, modoVoz });
export const executar = (id, ateEtapa, somenteCenaId) =>
  enviarJson(rotaDoProjeto(id, '/executar'), 'POST', { ateEtapa, somenteCenaId });
export const aprovar = (id, idsAssetsReutilizaveis) =>
  enviarJson(rotaDoProjeto(id, '/aprovar'), 'POST', { idsAssetsReutilizaveis });
export const usarAudioDeInput = (id) => enviarJson(rotaDoProjeto(id, '/audio'), 'POST', {});
export const usarFoto = (id, item) => enviarJson(rotaDoProjeto(id, '/midia'), 'POST', { item });
export const buscarFotos = (consulta) => pedir(`/api/midia/buscar?q=${encodeURIComponent(consulta)}`);
export const limpar = (dados) => enviarJson('/api/limpeza', 'POST', dados);

export const enviarParaInput = (arquivo) =>
  pedir('/api/input/upload', {
    method: 'POST',
    headers: { 'X-Nome-Arquivo': encodeURIComponent(arquivo.name), 'Content-Type': 'application/octet-stream' },
    body: arquivo,
  });

export function enderecoDeMidia(caminho, versao) {
  const rota = `/f/${caminho.split('/').map(encodeURIComponent).join('/')}`;
  return versao ? `${rota}?v=${encodeURIComponent(versao)}` : rota;
}
