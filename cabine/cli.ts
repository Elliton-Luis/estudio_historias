import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, RAIZ_DADOS } from '../engine/caminhos.ts';
import {
  executarLimpezaFabrica,
  TOKEN_CONFIRMACAO_LIMPEZA,
} from '../engine/ciclo/limpeza_fabrica.ts';
import {
  anexarAudioAoProjeto,
  aprovarProjeto,
  avancarOuRetomarProjeto,
  carregarManifestoPorId,
  criarProjeto,
  inspecionarInput,
  separarProjetos,
} from '../engine/ciclo/orquestrador.ts';
import type { EscopoLimpeza, ModoVozProjeto, ProporcaoTela } from '../engine/contratos.ts';
import { carregarPerfil, listarPerfis } from '../engine/perfis_loader.ts';
import { montarPromptExterno } from '../engine/roteiro/gerador.ts';
import { normalizarIdioma } from '../engine/roteiro/idiomas.ts';
import { extrairTextoLocucaoElevenLabs, interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { listarSonsDisponiveis, validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { listarCenasDoPerfil, listarTodasCenas } from '../perfis/catalogo_cenas.ts';
import { avisarInvalidos, rodarComandoRecados } from './cli_recados.ts';
import { gerarExemploDoPerfil } from './gerar_exemplo.ts';

function parsearFlags(args: string[]): { pos: string[]; flags: Record<string, string | boolean> } {
  const pos: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (const a of args) {
    if (a.startsWith('--')) {
      const sem = a.slice(2);
      const eq = sem.indexOf('=');
      if (eq > 0) flags[sem.slice(0, eq)] = sem.slice(eq + 1);
      else flags[sem] = true;
    } else {
      pos.push(a);
    }
  }
  return { pos, flags };
}

function lerArquivoOuStdin(caminho: string): string {
  return readFileSync(caminho === '-' ? 0 : caminho, 'utf-8');
}

function formatarBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function imprimirQualidade(idProjeto: string): void {
  const m = carregarManifestoPorId(idProjeto);
  if (!m.qualidade) {
    console.log(`Projeto "${m.id}" ainda não possui relatório de qualidade. Rode previa ou produzir primeiro.`);
    process.exitCode = 1;
    return;
  }
  const q = m.qualidade;
  console.log(`=== Relatório de Qualidade: ${m.titulo} (${m.id}) ===`);
  console.log(`Alvo avaliado : ${q.alvo_avaliado} | Aprovável: ${q.aprovavel ? 'SIM' : 'NÃO'}`);
  console.log(
    `Vídeo         : ${q.metricas.largura}x${q.metricas.altura} @ ${q.metricas.fps}fps | ${q.metricas.duracao_video_s}s | ${q.metricas.bitrate_kbps} kbps | YAVG: ${q.metricas.brilho_medio_yavg ?? 'n/d'}`,
  );
  console.log(
    `Áudio         : ${q.metricas.duracao_audio_s}s | LUFS: ${q.metricas.lufs_integrado ?? 'n/d'} | True Peak: ${q.metricas.true_peak_dbtp ?? 'n/d'} dBTP | Margem Fala×Fundo: ${q.metricas.margem_fala_fundo_db ?? 'n/d'} dB`,
  );
  for (const item of q.itens) {
    const tag = item.status === 'ok' ? '[OK]' : item.status === 'aviso' ? '[AVISO]' : '[FALHA]';
    console.log(`  ${tag} (${item.categoria}) ${item.mensagem}`);
  }
  console.log('Nota: métricas medidas automaticamente; vídeo/áudio não foram assistidos/ouvidos por humano nesta etapa.');
  if (!q.aprovavel) process.exitCode = 1;
}

async function main(): Promise<void> {
  const [cmd = 'ajuda', ...resto] = process.argv.slice(2);
  const { pos, flags } = parsearFlags(resto);

  if (cmd === 'roteiro') {
    const sub = pos[0] ?? 'ajuda';
    const perfilId = String(flags.perfil ?? flags.estilo ?? 'colagem_editorial');
    const semVoz = Boolean(flags['sem-voz']);
    const modoVoz = (semVoz ? 'sem_voz' : (flags['modo-voz'] ?? 'externo')) as ModoVozProjeto;
    const proporcao = flags.formato ? (String(flags.formato) as ProporcaoTela) : undefined;
    const idioma = typeof flags.idioma === 'string' ? flags.idioma : undefined;
    const duracao = flags.duracao ? Number(flags.duracao) : undefined;

    if (sub === 'prompt') {
      const tema = pos.slice(1).join(' ').trim();
      if (!tema) throw new Error('Uso: npm run roteiro -- prompt "Tema do vídeo" [--perfil=colagem_editorial]');
      process.stdout.write(
        montarPromptExterno({
          perfilId,
          tema,
          proporcao,
          idioma: normalizarIdioma(idioma),
          modoVoz,
          duracaoAlvoS: duracao,
        }),
      );
      return;
    }

    if (sub === 'validar') {
      const arq = pos[1];
      if (!arq) throw new Error('Uso: npm run roteiro -- validar <roteiro.txt | -> [--perfil=...]');
      const bruto = lerArquivoOuStdin(arq);
      const parsed = interpretarRoteiro(bruto, {
        ...(flags.perfil || flags.estilo ? { perfilPadrao: perfilId } : {}),
        ...(proporcao ? { proporcaoForcada: proporcao } : {}),
      });
      const perfil = carregarPerfil(flags.perfil || flags.estilo ? perfilId : parsed.perfil);
      const modoInferido: ModoVozProjeto = semVoz
        ? 'sem_voz'
        : flags['modo-voz']
          ? modoVoz
          : parsed.cenas.every((c) => c.falas.length === 0)
            ? 'sem_voz'
            : Object.keys(parsed.vozes).length > 0
              ? 'tts_kokoro'
              : 'externo';
      const val = validarRoteiroContraPerfil(parsed, perfil, modoInferido);
      if (!val.valido) {
        console.error(val.erros.join('\n'));
        process.exit(1);
      }
      console.log(`OK: "${parsed.titulo}" | perfil=${perfil.id} | formato=${parsed.formato.proporcao} | cenas=${parsed.cenas.length}`);
      for (const av of val.avisos) console.log(`  aviso: ${av}`);
      return;
    }

    if (sub === 'importar') {
      const arq = pos[1];
      if (!arq) throw new Error('Uso: npm run roteiro -- importar <roteiro.txt | -> [--perfil=...]');
      const bruto = lerArquivoOuStdin(arq);
      const m = await criarProjeto({
        ...(flags.perfil || flags.estilo ? { perfilId } : {}),
        ...(proporcao ? { proporcao } : {}),
        ...(flags['modo-voz'] || semVoz ? { modoVoz } : {}),
        roteiroTexto: bruto,
        idioma,
        consumirInput: Boolean(flags['consumir-input']),
        autoAvancarPrevia: false,
      });
      console.log(m.caminhos.pasta_projeto);
      return;
    }

    if (sub === 'locucao') {
      const arq = pos[1];
      if (!arq) throw new Error('Uso: npm run roteiro -- locucao <roteiro.txt>');
      const parsed = interpretarRoteiro(lerArquivoOuStdin(arq));
      console.log(extrairTextoLocucaoElevenLabs(parsed));
      return;
    }

    throw new Error(`Subcomando de roteiro desconhecido: "${sub}" (use prompt | validar | importar | locucao)`);
  }

  if (cmd === 'criar') {
    const perfilId = flags.perfil ? String(flags.perfil) : undefined;
    const proporcao = flags.formato ? (String(flags.formato) as ProporcaoTela) : undefined;
    const modoVoz = flags['sem-voz']
      ? 'sem_voz'
      : flags['modo-voz']
        ? (String(flags['modo-voz']) as ModoVozProjeto)
        : undefined;
    const roteiroTexto = flags.roteiro ? readFileSync(String(flags.roteiro), 'utf-8') : undefined;
    const tema = flags.tema ? String(flags.tema) : pos.join(' ').trim() || undefined;

    const m = await criarProjeto({
      perfilId,
      proporcao,
      modoVoz,
      tema,
      roteiroTexto,
      idioma: typeof flags.idioma === 'string' ? flags.idioma : undefined,
      consumirInput: flags['sem-input'] ? false : true,
      provedorTexto: flags.provedor ? String(flags.provedor) : undefined,
      modeloTexto: flags.modelo ? String(flags.modelo) : undefined,
      autoAvancarPrevia: Boolean(flags.avancar),
    });
    console.log(`Projeto criado: ${m.id} (${m.status})`);
    console.log(`Pasta         : ${m.caminhos.pasta_projeto}`);
    // Só com o tema, o caminho já está no manifesto, mas o arquivo só nasce com o roteiro.
    if (m.caminhos.locucao_elevenlabs && existsSync(path.join(RAIZ_DADOS, m.caminhos.pasta_projeto, m.caminhos.locucao_elevenlabs))) {
      console.log(`Texto Locução : ${path.join(m.caminhos.pasta_projeto, m.caminhos.locucao_elevenlabs)}`);
    }
    return;
  }

  if (cmd === 'anexar-audio') {
    const id = pos[0];
    if (!id) throw new Error('Uso: npm run cli -- anexar-audio <id_projeto> [<caminho_audio>]');
    const m = anexarAudioAoProjeto(id, pos[1]);
    console.log(`Áudio vinculado: ${m.caminhos.audio_original} -> status=${m.status}`);
    return;
  }

  if (cmd === 'previa' || cmd === 'conferir') {
    const id = pos[0];
    if (!id) throw new Error('Uso: npm run conferir -- <id_projeto> [--cena=<id_cena>]');
    const m = await avancarOuRetomarProjeto(id, {
      ateEtapa: 'previa',
      somenteCenaId: flags.cena ? String(flags.cena) : undefined,
      forcar: Boolean(flags.forcar),
    });
    if (flags.cena) {
      console.log(`Prévia da cena: ${path.join(m.caminhos.pasta_projeto, m.caminhos.previa_cena_mp4 ?? '')}`);
      return;
    }
    console.log(`Prévia pronta : ${path.join(m.caminhos.pasta_projeto, m.caminhos.previa_mp4 ?? '')}`);
    if (m.caminhos.folha_contato) {
      console.log(`Folha contato : ${path.join(m.caminhos.pasta_projeto, m.caminhos.folha_contato)}`);
    }
    imprimirQualidade(m.id);
    return;
  }

  if (cmd === 'produzir' || cmd === 'retomar') {
    const id = pos[0];
    if (!id) throw new Error('Uso: npm run produzir -- <id_projeto> [--previa]');
    const ateEtapa = flags.previa ? 'previa' : 'final';
    const m = await avancarOuRetomarProjeto(id, {
      ateEtapa,
      forcar: Boolean(flags.forcar),
    });
    if (m.status === 'aguardando_audio' || m.status === 'aguardando_roteiro') {
      console.log(`Fluxo pausado em "${m.status}". Confira ${m.caminhos.pasta_projeto}.`);
      return;
    }
    console.log(`Render (${ateEtapa}) concluído -> status=${m.status}`);
    if (m.caminhos.output_final_mp4) console.log(`MP4 Final     : ${m.caminhos.output_final_mp4}`);
    imprimirQualidade(m.id);
    return;
  }

  if (cmd === 'qualidade' || cmd === 'volume') {
    const id = pos[0];
    if (!id) throw new Error('Uso: npm run qualidade -- <id_projeto>');
    imprimirQualidade(id);
    return;
  }

  if (cmd === 'aprovar') {
    const id = pos[0];
    if (!id) throw new Error('Uso: npm run aprovar -- <id_projeto> [--forcar]');
    const m = await aprovarProjeto(id, { forcarAprovacao: Boolean(flags.forcar) });
    console.log(`Projeto APROVADO : ${m.id}`);
    console.log(`Output final     : ${m.caminhos.output_final_mp4}`);
    console.log(`Intermediários   : removidos (${Boolean(m.intermediarios_limpos)})`);
    return;
  }

  if (cmd === 'gerar-exemplo') {
    if (typeof flags.perfil !== 'string') throw new Error('Uso: npm run -s cli -- gerar-exemplo --perfil=<id>');
    console.log(`Exemplo gerado : ${await gerarExemploDoPerfil(flags.perfil)}`);
    return;
  }

  if (cmd === 'recados') {
    rodarComandoRecados(pos[0], flags.resolver);
    return;
  }

  if (cmd === 'limpar') {
    const escoposRaw = flags.escopos
      ? String(flags.escopos).split(',').map((s) => s.trim())
      : ['intermediarios', 'assets_baixados', 'projetos_e_outputs', 'configuracoes'];
    const escopos = escoposRaw as EscopoLimpeza[];
    const simular = Boolean(flags.simular) || !flags.confirmar;
    const res = executarLimpezaFabrica({
      escopos,
      simular,
      confirmacao: flags.confirmar ? String(flags.confirmar) : undefined,
    });
    console.log(
      `${res.simulado ? '[SIMULAÇÃO DRY-RUN]' : '[LIMPEZA EXECUTADA]'} ${res.total_arquivos} arquivo(s), ${formatarBytes(res.total_bytes)}`,
    );
    for (const e of res.por_escopo) {
      console.log(`  - ${e.escopo}: ${e.arquivos} arquivo(s) (${formatarBytes(e.bytes)})`);
    }
    if (res.simulado) {
      console.log(`Para confirmar a execução real, adicione: --confirmar=${TOKEN_CONFIRMACAO_LIMPEZA}`);
    }
    return;
  }

  if (cmd === 'perfis' || cmd === 'referencia') {
    const sub = pos[0];
    if (sub === 'sons') {
      console.log(listarSonsDisponiveis().join('\n'));
      return;
    }
    if (sub === 'cenas') {
      const cenas = flags.perfil
        ? listarCenasDoPerfil(carregarPerfil(String(flags.perfil)).cenas_permitidas)
        : listarTodasCenas();
      for (const c of cenas) {
        console.log(`[${c.tipo}] ${c.exemplo.descricao}`);
        for (const p of c.parametros) console.log(`  ${p}`);
      }
      return;
    }
    for (const p of listarPerfis()) {
      console.log(`${p.id.padEnd(22)} | ${p.proporcao_padrao} | ${p.nome} — cenas: ${p.cenas_permitidas.join(', ')}`);
    }
    return;
  }

  if (cmd === 'listar') {
    const inp = inspecionarInput();
    console.log(
      `input/: ${inp.roteiros.length} roteiro(s), ${inp.audios.length} áudio(s), ${inp.imagens.length} imagem(ns)`,
    );
    const { projetos: projs, invalidos } = separarProjetos();
    avisarInvalidos(invalidos);
    if (!projs.length) {
      console.log('Nenhum projeto em projetos/.');
      return;
    }
    for (const p of projs) {
      console.log(`${p.id.padEnd(36)} | ${p.perfil.padEnd(20)} | ${p.status.padEnd(18)} | ${p.titulo}`);
    }
    return;
  }

  console.log(`Estúdio de Histórias 2D (${RAIZ})
Comandos:
  npm run cabine                                          Sobe a Cabine Web em http://localhost:3000
  npm run cli -- listar                                   Lista fila input/ e projetos existentes
  npm run cli -- perfis | referencia [cenas|sons]         Catálogo de perfis, cenas 2D e sons
  npm run cli -- criar --perfil=<id> [--tema="..."]       Cria projeto (ingere input/ automaticamente)
  npm run cli -- anexar-audio <id_projeto> [<audio.mp3>]  Anexa áudio externo (ElevenLabs) ao projeto
  npm run cli -- gerar-exemplo --perfil=<id>              Refaz o vídeo de exemplo do modelo
  npm run cli -- recados [<id_projeto>] [--resolver=<n>]  Lista ou resolve os recados deixados na Cabine
  npm run conferir -- <id_projeto> [--cena=<id>]          Renderiza prévia incremental + avalia qualidade
  npm run produzir -- <id_projeto>                        Renderiza MP4 definitivo 100% + avalia qualidade
  npm run qualidade -- <id_projeto>                       Exibe métricas LUFS, True Peak, YAVG e regras
  npm run aprovar -- <id_projeto>                         Promove assets marcados e apaga intermediários
  npm run limpar -- [--escopos=...] [--simular]           Limpeza seletiva / modelo de fábrica`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
});
