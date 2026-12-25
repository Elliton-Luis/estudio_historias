import type { ExemploCena } from './_base/params.ts';

export type EspecificacaoCatalogoCena = {
  tipo: string;
  arquivo_fonte: string; // relativo a perfis/
  exemplo: ExemploCena;
  parametros: string[];
};

export const METADADOS_CENAS: Record<string, EspecificacaoCatalogoCena> = {
  colagem_duelo: {
    tipo: 'colagem_duelo',
    arquivo_fonte: 'colagem_editorial/cenas/colagem_duelo.tsx',
    exemplo: {
      descricao:
        'Gancho em colagem de papel rasgado comparando dois movimentos opostos (ex.: Dólar recua × Ibovespa sobe +0,63%) com etiqueta central de gatilho.',
      segundos: 4.5,
      params: {
        boletim: 'BOLETIM DE PREGÃO • B3',
        status: 'REAÇÃO IMEDIATA',
        topo_chapeu: 'CÂMBIO COMERCIAL (USD/BRL)',
        topo_titulo: 'DÓLAR',
        topo_verbo: 'RECUA',
        topo_direcao: 'queda',
        topo_nota: 'MOEDA AMERICANA CEDE NO PREGÃO',
        base_chapeu: 'ÍNDICE BOVESPA • FECHAMENTO',
        base_titulo: 'IBOVESPA',
        base_verbo: 'SOBE',
        base_direcao: 'alta',
        base_valor: '+0,63%',
        etiqueta: 'GATILHO: EQUIPE ECONÔMICA',
      },
    },
    parametros: [
      'boletim="BOLETIM DE PREGÃO • B3": linha técnica superior',
      'status="REAÇÃO IMEDIATA": selo no canto direito',
      'topo_chapeu="CÂMBIO COMERCIAL": subtítulo do cartão superior',
      'topo_titulo="DÓLAR": indicador superior (1-2 palavras)',
      'topo_verbo="RECUA": verbo curto (RECUA, CAI, SOBE)',
      'topo_direcao=queda: queda ou alta',
      'topo_nota="MOEDA AMERICANA CEDE NO PREGÃO": nota inferior do cartão 1',
      'base_chapeu="ÍNDICE BOVESPA • FECHAMENTO": subtítulo do cartão inferior',
      'base_titulo="IBOVESPA": indicador inferior (1-2 palavras)',
      'base_verbo="SOBE": verbo curto',
      'base_direcao=alta: alta ou queda',
      'base_valor="+0,63%": número ou dado em destaque serif',
      'etiqueta="GATILHO: EQUIPE ECONÔMICA": fita escura central',
      'legenda_tira="": frases separadas por ; (apenas modo sem voz)',
      'destaque_tira="": palavras para destacar na tira',
    ],
  },
  colagem_jornal: {
    tipo: 'colagem_jornal',
    arquivo_fonte: 'colagem_editorial/cenas/colagem_jornal.tsx',
    exemplo: {
      descricao:
        'Recorte de jornal com manchete grifada, gravura editorial, tira de teletipo e carimbo de borracha.',
      segundos: 4.8,
      params: {
        chapeu: 'O FATOR POLÍTICO-ECONÔMICO',
        caderno: 'CADERNO DE MERCADOS',
        edicao: 'EDIÇÃO EXTRA',
        selo: 'COLETIVA OFICIAL',
        destaque: 'COMANDO',
        manchete: 'define equipe econômica',
        resumo: 'Definição encerra especulação e sinaliza previsibilidade aos agentes.',
        icone: 'coletiva',
        despacho: 'DESPACHO: NOMES CONFIRMADOS',
        status_despacho: 'MERCADO REAGE',
        carimbo: 'EQUIPE ECONÔMICA',
        cor_carimbo: 'vermelho',
      },
    },
    parametros: [
      'chapeu="O FATOR POLÍTICO-ECONÔMICO": título de seção no topo',
      'caderno="CADERNO DE MERCADOS": cabeçalho esquerdo do jornal',
      'edicao="EDIÇÃO EXTRA": cabeçalho direito do jornal',
      'selo="COLETIVA OFICIAL": linha datilografada acima da manchete',
      'destaque="TRABUCO": termo inicial grifado com marcador dourado',
      'manchete="define comando econômico": continuação da manchete',
      'resumo="Frase objetiva de até 115 caracteres.": linha fina editorial',
      'icone=coletiva: gravura (coletiva, banco, grafico, industria, documento)',
      'despacho="DESPACHO: NOMES CONFIRMADOS": tira de teletipo',
      'status_despacho="MERCADO REAGE": tag à direita do teletipo',
      'carimbo="EQUIPE ECONÔMICA": carimbo de borracha (2-3 palavras)',
      'cor_carimbo=vermelho: vermelho, verde ou ouro',
      'legenda_tira="": frases separadas por ; (apenas modo sem voz)',
      'destaque_tira="": palavras para destacar na tira',
    ],
  },
  colagem_pilares: {
    tipo: 'colagem_pilares',
    arquivo_fonte: 'colagem_editorial/cenas/colagem_pilares.tsx',
    exemplo: {
      descricao: 'Três fichas numeradas em papel sobrepostas explicando causas ou pilares.',
      segundos: 5.2,
      params: {
        chapeu: 'POR QUE O MERCADO REAGIU?',
        titulo: 'O tripé anunciado',
        p1_codigo: 'PASTA 01 • FISCAL',
        p1_titulo: 'FAZENDA & CONTAS',
        p1_detalhe: 'Âncora de gastos e trajetória da dívida',
        p2_codigo: 'PASTA 02 • MONETÁRIO',
        p2_titulo: 'MOEDA & JUROS',
        p2_detalhe: 'Coordenação técnica no controle da inflação',
        p3_codigo: 'PASTA 03 • REFORMAS',
        p3_titulo: 'PLANEJAMENTO',
        p3_detalhe: 'Destravamento de investimentos produtivos',
      },
    },
    parametros: [
      'chapeu="POR QUE O MERCADO REAGIU?": subtítulo superior dourado',
      'titulo="O tripé anunciado": título editorial em serif',
      'p1_codigo="PASTA 01 • FISCAL": código da 1ª ficha',
      'p1_titulo="FAZENDA & CONTAS": título curto da 1ª ficha',
      'p1_detalhe="Explicação curta de até 55 caracteres": detalhe da 1ª ficha',
      'p2_codigo="PASTA 02 • MONETÁRIO": código da 2ª ficha',
      'p2_titulo="MOEDA & JUROS": título curto da 2ª ficha',
      'p2_detalhe="Explicação curta de até 55 caracteres": detalhe da 2ª ficha',
      'p3_codigo="PASTA 03 • REFORMAS": código da 3ª ficha',
      'p3_titulo="PLANEJAMENTO": título curto da 3ª ficha',
      'p3_detalhe="Explicação curta de até 55 caracteres": detalhe da 3ª ficha',
      'legenda_tira="": frases separadas por ; (apenas modo sem voz)',
      'destaque_tira="": palavras para destacar na tira',
    ],
  },
  colagem_balanca: {
    tipo: 'colagem_balanca',
    arquivo_fonte: 'colagem_editorial/cenas/colagem_balanca.tsx',
    exemplo: {
      descricao: 'Balança mecânica de precisão pesando dois fatores + gráfico de curva com marco e selo.',
      segundos: 5.0,
      params: {
        chapeu: 'A MECÂNICA DO PREGÃO',
        titulo: 'MENOS RISCO, MAIS BOLSA',
        esq_topo: 'PRÊMIO DE RISCO',
        esq_base: 'DÓLAR ▼',
        dir_topo: 'PREVISIBILIDADE',
        dir_base: 'COMANDO TÉCNICO',
        grafico_chapeu: 'FLUXO COMPRADOR NA B3',
        grafico_titulo: 'Ibovespa acelera após anúncio',
        marco: 'ANÚNCIO',
        direcao_curva: 'alta',
        selo_valor: '+0,63%',
      },
    },
    parametros: [
      'chapeu="A MECÂNICA DO PREGÃO": subtítulo superior',
      'titulo="MENOS RISCO, MAIS BOLSA": título forte em caixa alta',
      'esq_topo="PRÊMIO DE RISCO": prato esquerdo linha 1 (fator que cede)',
      'esq_base="DÓLAR ▼": prato esquerdo linha 2',
      'dir_topo="PREVISIBILIDADE": prato direito linha 1 (fator que vence)',
      'dir_base="EQUIPE TRABUCO": prato direito linha 2',
      'grafico_chapeu="FLUXO COMPRADOR NA B3": subtítulo do gráfico',
      'grafico_titulo="Ibovespa acelera após anúncio": título em serif do gráfico',
      'marco="ANÚNCIO": rótulo da linha tracejada vertical',
      'direcao_curva=alta: alta ou queda',
      'selo_valor="+0,63%": selo cravado no fim da curva',
      'legenda_tira="": frases separadas por ; (apenas modo sem voz)',
      'destaque_tira="": palavras para destacar na tira',
    ],
  },
  colagem_sintese: {
    tipo: 'colagem_sintese',
    arquivo_fonte: 'colagem_editorial/cenas/colagem_sintese.tsx',
    exemplo: {
      descricao: 'Fechamento editorial com dois cartões de saldo comparativo, nota de síntese e carimbo.',
      segundos: 4.6,
      params: {
        chapeu: 'SÍNTESE DO FECHAMENTO',
        titulo: 'O saldo do anúncio',
        c1_chapeu: 'MOEDA AMERICANA',
        c1_titulo: 'DÓLAR',
        c1_valor: '▼ Recuo',
        c1_cor: 'vermelho',
        c1_nota: 'Descompressão com fim da incerteza',
        c2_chapeu: 'BOLSA BRASILEIRA',
        c2_titulo: 'IBOVESPA',
        c2_valor: '+0,63%',
        c2_cor: 'verde',
        c2_nota: 'Entrada de fluxo comprador',
        nota_titulo: 'LEITURA DA MESA:',
        nota_texto: 'O anúncio trocou dúvida por direção.',
        carimbo: 'SINAL AO MERCADO',
        cor_carimbo: 'verde',
      },
    },
    parametros: [
      'chapeu="SÍNTESE DO FECHAMENTO": subtítulo superior',
      'titulo="O saldo do anúncio": título principal em serif',
      'c1_chapeu="MOEDA AMERICANA": subtítulo do cartão esquerdo',
      'c1_titulo="DÓLAR": título do cartão esquerdo',
      'c1_valor="▼ Recuo": saldo curto do cartão esquerdo',
      'c1_cor=vermelho: vermelho, verde ou ouro',
      'c1_nota="Nota curta de até 48 caracteres": rodapé do cartão esquerdo',
      'c2_chapeu="BOLSA BRASILEIRA": subtítulo do cartão direito',
      'c2_titulo="IBOVESPA": título do cartão direito',
      'c2_valor="+0,63%": saldo curto do cartão direito',
      'c2_cor=verde: verde, vermelho ou ouro',
      'c2_nota="Nota curta de até 48 caracteres": rodapé do cartão direito',
      'nota_titulo="LEITURA DA MESA:": cabeçalho da ficha final',
      'nota_texto="Conclusão madura de até 115 caracteres.": síntese editorial',
      'carimbo="SINAL AO MERCADO": carimbo final (2-3 palavras)',
      'cor_carimbo=verde: verde, vermelho ou ouro',
      'legenda_tira="": frases separadas por ; (apenas modo sem voz)',
      'destaque_tira="": palavras para destacar na tira',
    ],
  },
  termostato: {
    tipo: 'termostato',
    arquivo_fonte: 'colagem_editorial/cenas/termostato.tsx',
    exemplo: {
      descricao:
        'Metáfora em colagem de papel: termômetro de pressão/preços subindo, mostrador girando da zona verde para a vermelha e carimbo.',
      segundos: 7.3,
      params: {
        chapeu: 'UM TERMOSTATO',
        rotulo_termometro: 'PREÇOS',
        palavra_destaque: 'Selic',
        carimbo: 'AUMENTA',
      },
    },
    parametros: [
      'chapeu="UM TERMOSTATO": título superior',
      'rotulo_termometro="PREÇOS": rótulo vertical ao lado do tubo',
      'palavra_destaque="Selic": palavra em serif abaixo do mostrador',
      'carimbo="AUMENTA": carimbo vermelho de impacto',
      'legenda_tira="": frases separadas por ; (apenas modo sem voz)',
      'destaque_tira="": palavras para destacar na tira',
    ],
  },
  doc_abertura: {
    tipo: 'doc_abertura',
    arquivo_fonte: '_base/cenas_documentario.tsx',
    exemplo: {
      descricao: 'Capa de capítulo documental adaptada ao tema do perfil (9:16 e 16:9).',
      segundos: 4.5,
      params: { chapeu: 'CAPÍTULO 01', titulo: 'A Arquitetura da Decisão', subtitulo: 'O momento em que a história mudou de direção' },
    },
    parametros: [
      'chapeu="CAPÍTULO 01": marcador superior em destaque',
      'titulo="Título Principal": título de abertura (até 55 caracteres)',
      'subtitulo="Subtítulo opcional": linha complementar (até 90 caracteres)',
    ],
  },
  doc_citacao: {
    tipo: 'doc_citacao',
    arquivo_fonte: '_base/cenas_documentario.tsx',
    exemplo: {
      descricao: 'Frase de impacto ou citação revelada palavra por palavra com termos em destaque.',
      segundos: 5,
      params: { texto: 'Consistência não vem de inspiração. Vem de método.', destaque: 'consistência método', autor: 'Nota Editorial' },
    },
    parametros: [
      'texto="Frase forte e enxuta": citação principal (até 110 caracteres)',
      'destaque="palavra1 palavra2": termos que recebem a cor de destaque do perfil',
      'autor="Autor ou Fonte": assinatura opcional',
      'alinhamento=centro: centro ou esquerda',
    ],
  },
  doc_topicos: {
    tipo: 'doc_topicos',
    arquivo_fonte: '_base/cenas_documentario.tsx',
    exemplo: {
      descricao: 'Lista numerada progressiva de 2 a 4 pontos-chave no ritmo da explicação.',
      segundos: 6,
      params: { titulo: 'Os três movimentos decisivos', itens: 'Controle do risco imediato;Reorganização das metas;Sinal claro aos agentes' },
    },
    parametros: [
      'titulo="Título da lista": cabeçalho superior',
      'itens="Ponto 1;Ponto 2;Ponto 3": 2 a 4 itens curtos separados por ;',
    ],
  },
  doc_dado: {
    tipo: 'doc_dado',
    arquivo_fonte: '_base/cenas_documentario.tsx',
    exemplo: {
      descricao: 'Número ou indicador estatístico gigante com rótulo e contexto.',
      segundos: 4.5,
      params: { valor: '+0,63%', rotulo: 'de alta no fechamento do Ibovespa', contexto: 'Reação imediata à definição da equipe econômica.' },
    },
    parametros: [
      'valor="92%": número curto de alto impacto',
      'unidade="": unidade opcional ao lado do valor',
      'rotulo="Explicação direta do número": título abaixo do dado',
      'contexto="Contexto complementar curto": nota opcional',
    ],
  },
  doc_foto_cheia: {
    tipo: 'doc_foto_cheia',
    arquivo_fonte: '_base/cenas_documentario.tsx',
    exemplo: {
      descricao: 'Fotografia em destaque com movimento Ken Burns suave e moldura do perfil.',
      segundos: 5.5,
      params: { imagem: '', busca_imagem: 'stock exchange trading floor', legenda: 'Pregão reage à definição de nomes', fonte: 'ACERVO PÚBLICO', movimento: 'zoom_in' },
    },
    parametros: [
      'imagem="originais/foto.jpg": caminho relativo no projeto ou acervo (vazio se usar busca_imagem)',
      'busca_imagem="termo em ingles": termo para buscar foto livre caso imagem não seja informada',
      'legenda="Legenda editorial curta": descrição na base da moldura',
      'fonte="FONTE / ANO": crédito curto',
      'movimento=zoom_in: zoom_in, zoom_out, pan_direita ou pan_esquerda',
    ],
  },
  doc_foto_texto: {
    tipo: 'doc_foto_texto',
    arquivo_fonte: '_base/cenas_documentario.tsx',
    exemplo: {
      descricao: 'Composição dividida entre fotografia emoldurada pelo perfil e análise editorial.',
      segundos: 6,
      params: {
        imagem: '',
        busca_imagem: 'central bank building architecture',
        fonte: 'ANÁLISE',
        titulo: 'Previsibilidade no comando',
        texto: 'A definição antecipada reduz a volatilidade e destrava decisões de investimento.',
        lado: 'esquerda',
      },
    },
    parametros: [
      'imagem="originais/foto.jpg": caminho relativo da foto (vazio se usar busca_imagem)',
      'busca_imagem="termo em ingles": termo para busca automática caso não haja foto local',
      'fonte="CATEGORIA / DATA": etiqueta curta acima do título',
      'titulo="Título analítico curto": até 48 caracteres',
      'texto="Explicação editorial clara": até 135 caracteres',
      'lado=esquerda: esquerda ou direita (em 16:9)',
      'movimento=zoom_in: zoom_in ou zoom_out',
    ],
  },
};

export function listarTodasCenas(): EspecificacaoCatalogoCena[] {
  return Object.values(METADADOS_CENAS);
}

export function listarCenasDoPerfil(tiposPermitidos: string[]): EspecificacaoCatalogoCena[] {
  return tiposPermitidos
    .map((t) => METADADOS_CENAS[t])
    .filter((c): c is EspecificacaoCatalogoCena => Boolean(c));
}

export function caminhoRelativoFonteCena(tipo: string): string {
  return METADADOS_CENAS[tipo]?.arquivo_fonte ?? '_base/cenas_documentario.tsx';
}
