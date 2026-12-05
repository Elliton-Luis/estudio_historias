import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs, stripVTControlCharacters } from 'node:util';
import { RAIZ } from '../painel/dados.ts';
import { listarEstilos } from '../roteiro/carregar.ts';
import { gerarRoteiro, importarRoteiro, montarPrompt, salvarRoteiro } from '../roteiro/gerar.ts';

const ajuda = `Uso:
  npm run -s roteiro -- prompt "ideia" [--estilo=neutro] [--segundos=30] [--idioma=pt-br|en-us]
  npm run -s roteiro -- validar resposta.txt [--estilo=neutro]
  npm run -s roteiro -- importar resposta.txt [--estilo=neutro]
  npm run -s roteiro -- gerar "ideia" [--modelo=ID] [--estilo=neutro] [--segundos=30] [--idioma=pt-br|en-us]

Em validar/importar, use - no lugar do arquivo para ler da entrada padrão.
Em gerar, configure HS_IA_URL, HS_IA_MODELO e, se necessário, HS_IA_CHAVE.
Estilos: ${listarEstilos().join(', ')}`;

async function executar() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      estilo: { type: 'string' },
      segundos: { type: 'string' },
      idioma: { type: 'string' },
      modelo: { type: 'string' },
    },
  });
  if (values.help || !positionals.length) return console.log(ajuda);
  const [acao, entrada] = positionals;
  if (positionals.length !== 2 || !entrada.trim()) throw new Error(ajuda);
  const estilo = values.estilo ?? 'neutro';
  if (acao === 'importar' || acao === 'validar') {
    if (values.segundos || values.idioma || values.modelo) throw new Error('Use apenas --estilo neste comando.');
    const roteiro = importarRoteiro(readFileSync(entrada === '-' ? 0 : entrada, 'utf8'), estilo);
    return console.log(acao === 'validar' ? 'Roteiro válido.' : path.relative(RAIZ, salvarRoteiro(roteiro)));
  }
  if (acao !== 'prompt' && acao !== 'gerar') throw new Error(ajuda);
  const segundos = Number(values.segundos ?? '30');
  if (!Number.isInteger(segundos) || segundos < 5 || segundos > 180) throw new Error('Use duração inteira de 5 a 180 segundos.');
  const idioma = values.idioma ?? 'pt-br';
  if (idioma !== 'pt-br' && idioma !== 'en-us') throw new Error('Use pt-br ou en-us.');
  if (acao === 'prompt') {
    if (values.modelo) throw new Error('--modelo é usado apenas em gerar.');
    const [instrucao, pedido] = montarPrompt(estilo, entrada, segundos, undefined, undefined, idioma);
    return console.log(`${instrucao.content}\n\nIDEIA DO VÍDEO:\n${pedido.content}`);
  }
  const modelo = (values.modelo ?? process.env.HS_IA_MODELO)?.trim();
  if (!modelo) throw new Error('Informe --modelo ou configure HS_IA_MODELO.');
  const roteiro = await gerarRoteiro('api', modelo, estilo, entrada, segundos, () => console.error('Corrigindo o roteiro…'), idioma);
  console.log(path.relative(RAIZ, salvarRoteiro(roteiro)));
}

try {
  await executar();
} catch (erro) {
  console.error(stripVTControlCharacters((erro as Error).message));
  process.exitCode = 1;
}
