export default {
marker: {
  backToCatalog: "Voltar ao Catálogo",
  backToGenomeExplorer: "Voltar ao Explorador do Genoma",
  tabs: {
    overview: "Visão Geral",
    isoalleles: "Isoalelos",
    frequencies: "Frequências",
    statistics: "Estatísticas",
    tools: "Ferramentas",
    igv: "Visualizador IGV",
    fasta: "Gerador FASTA",
  },
  sections: {
    overview: {
      description: "Informações básicas, coordenadas genômicas e dados de referência",
      tags: ["visão geral", "informações básicas", "coordenadas", "referência"],
    },
    frequencies: {
      description: "Distribuição de frequências alélicas e painéis populacionais",
      tags: ["frequências", "frequências alélicas", "dados populacionais", "estatísticas"],
    },
    variants: {
      description: "Alelos variantes, isoalelos e padrões de sequência",
      tags: ["variantes", "isoalelos", "sequências", "padrões alélicos"],
    },
    tools: {
      description: "Ferramentas e pipelines compatíveis para análise",
      tags: ["ferramentas", "pipelines", "análise", "compatibilidade"],
    },
  },
  basicInfo: "Informações Básicas",
  genomicCoords: "Coordenadas Genômicas",
  repeatRegion: "Região repetitiva",
  forwardStrandNote: "O motivo e as sequências são mostrados na fita direta (+) do GRCh38.",
  nistReference: "Referência NIST STRBase",
  nistDescription: "Informações de referência oficial do banco de dados NIST STRBase",
  chromosome: "Cromossomo",
  cytogeneticLocation: "Localização citogenética",
  motif: "Motivo",
  motifTemplate: "Modelo STRNaming (FSSG)",
  motifStrbase: "Motivo do STRbase (notação histórica)",
  alternativeMotifs: "Motivos alternativos (STRbase, notação histórica)",
  type: "Tipo",
  category: "Categoria",
  build: "Build",
  start: "Início",
  end: "Fim",
  referenceAllele: "Alelo de Referência",
  nomenclatureNotes: {
    d6s474:
      "Os kits que contam as repetições com o motivo de Hill, [AGAT]n [GATA]n, designam esta sequência do GRCh38 como alelo 17. O STRhub usa a designação harmonizada, 16, recomendada por {citation}.",
    dys612:
      "O Universal Analysis Software do ForenSeq reporta os alelos de DYS612 com seis repetições a menos. O STRhub numera os alelos sobre toda a região repetitiva, como recomendam {citation}.",
  },
  lastUpdated: "Última Atualização",
  commonAlleles: "Alelos Comuns",
  viewInBrowser: "Ver no Navegador Genômico UCSC",
  isoallelePatterns: "Padrões de Isoalelos",
  isoalleleDescription: "Padrões de sequência detalhados e variações para diferentes alelos",
  referenceSequences: "Sequências de referência verificadas contra NIST STRBase",
  reference: "Referência",
  nistVerified: "Verificado NIST",
  alleleFreqDistribution: "Distribuição de Frequência de Alelos",
  freqSourceNoteNGS:
    "As frequências NGS desta página vêm do **Projeto 1000 Genomas** (Frontanilla et al., 2022) e de **Ribeirão Preto, Brasil** (Valle-Silva et al., 2022). Ambos os estudos genotiparam dados de sequenciamento com o HipSTR e reportam os alelos por **comprimento de fragmento**, não por sequência.",
  freqSourceNoteCE:
    "As frequências CE dos grupos AFR a OCE vêm do **conjunto STRs Local do pop.STR / SP-SMART (CESGA)**: alelos por comprimento, de eletroforese capilar.",
  freqDescription: "Dados de frequência populacional para diferentes alelos",
  dataSource: "Fonte de dados: STRBase – NIST",
  ocePopulationInfo:
    "O conjunto de dados populacional da Oceania do pop.STR inclui os seguintes grupos populacionais: Bougainville (Melanésio NAN) e Nova Guiné (Papua).",
  additionalSourceInfo:
    "As frequências alélicas no STRhub são derivadas do conjunto de dados STRs Local do portal SP-SMART (CESGA), que inclui 3.809 indivíduos genotipados de diferentes populações.",
  datasetButton: "Conjunto de dados",
  originalPublicationButton: "Publicação original",
  populationGroup: "Grupo Populacional",
  populationLabels: {
    AFR: "África",
    NAM: "Nativo Americano",
    EAS: "Ásia Oriental",
    CSA: "Ásia Central e do Sul",
    EUR: "Europa",
    MES: "Oriente Médio",
    OCE: "Oceania",
    LAT: "América Latina",
    SAS: "Sul da Ásia",
  },
  frequencies: {
    groupPopStr: "pop.STR / SP-SMART",
    groupLatam: "América Latina",
    group1000G: "1000 Genomas (Frontanilla et al., 2022)",
    groupRao: "Ribeirão Preto (Valle-Silva et al., 2022)",
    superpopulation1000G: "Superpopulação {name} ({code}), Projeto 1000 Genomas",
    superpopulations1000G: {
      AFR: "africana",
      AMR: "americana miscigenada",
      EAS: "asiática oriental",
      EUR: "europeia",
      SAS: "sul-asiática",
    },
    compare1000GButton: "Comparar as {n}",
    compareSource1000G:
      "Superpopulações do Projeto 1000 Genomas: {pops} (Frontanilla et al., 2022). Cada ponto é uma frequência publicada; não se traça linha através de um alelo que uma população não tem.",
    compareSourcePopStr:
      "Grupos populacionais do pop.STR / SP-SMART: {pops}. Cada ponto é uma frequência publicada; não se traça linha através de um alelo que uma população não tem.",
    region: {
      latam: "LAT",
    },
    xstr: {
      populationLabel: "População",
      noTables:
        "Ainda não foi incorporada ao STRhub uma tabela publicada de frequências alélicas de X-STR para este locus.",
    },
    datasetNotes: {
      provenance:
        "Essas frequências são derivadas do conjunto de dados STRs Local do portal SP-SMART (CESGA), que inclui 3.809 indivíduos genotipados de populações diversas.",
      populationLabel: "Grupos populacionais incluídos",
      populationAfr:
        "Central African Republic (Biaka Pygmies), Democratic Republic of the Congo (Mbuti Pygmies), Kenya (Bantu N.E.), Namibia (San), Nigeria (Yoruba), Senegal (Mandenka), Somalia, and South Africa (Bantu).",
      populationNam:
        "Brazil (Karitiana), Brazil (Surui), Colombia (Colombian), Dominican Republic, Mexico (Maya), and Mexico (Pima).",
      populationEas:
        "Cambodia (Cambodian), China (Dai), China (Daur), China (Han), China (Hezhen), China (Lahu), China (Miaozu), China (Mongola), China (Naxi), China (Oroqen), China (She), China (Tu), China (Tujia), China (Xibo), China (Yizu), Japan (Japanese), and Siberia (Yakut).",
      populationCsa:
        "Populações agregadas como Ásia Central e do Sul no conjunto de dados STRs Local (pop.STR / SP-SMART, CESGA).",
      populationSas:
        "China (Uygur), Pakistan (Balochi), Pakistan (Brahui), Pakistan (Burusho), Pakistan (Hazara), Pakistan (Kalash), Pakistan (Makrani), Pakistan (Pathan), and Pakistan (Sindhi).",
      populationEur:
        "France (Basque), France (French), Italy (Bergamo – North Italian), Italy (Sardinian), Italy (Tuscan), N.W. Spain, Orkney Islands (Orcadian), Russia (Russian), Russia Caucasus (Adygei), Sweden, and U.S. Europeans.",
      populationMes:
        "Algeria (Mzab – Mozabite), Israel (Carmel – Druze), Israel (Central – Palestinian), and Israel (Negev – Bedouin).",
      populationOce:
        "Bougainville (NAN Melanesian) and New Guinea (Papuan).",
      populationLatam: "",
      title: "Notas sobre o conjunto de dados (importante)",
      shortLine1:
        "As frequências alélicas mostradas aqui vêm diretamente do conjunto de dados STRs Local do SP-SMART / pop.STR.",
      shortLine2:
        "O STRhub não modifica, infere, reconstrói nem reinterpreta qualquer componente do conjunto de dados STRs Local. Todas as limitações metodológicas originam-se exclusivamente da estrutura, da disponibilidade de metadados e das decisões de design da plataforma SP-SMART / pop.STR.",
      accordionTrigger: "Ler nota metodológica completa",
      full1:
        "Todas as frequências alélicas apresentadas nesta seção derivam diretamente do conjunto de dados STRs Local da plataforma SP-SMART / pop.STR (CESGA). As características e limitações metodológicas descritas aqui são inerentes ao conjunto de dados e à plataforma originais e não se originam do processamento ou da implementação do STRhub.",
      full2:
        "No pop.STR, a seleção de um “kit” atua apenas como um filtro de locos e não reflete a tecnologia de genotipagem utilizada nos estudos que contribuíram com os dados. O conjunto de dados STRs Local compila dados populacionais gerados principalmente por eletroforese capilar (CE), e não por NGS, e o SP-SMART não fornece metadados específicos de tecnologia em nível de loco. Portanto, o STRhub reproduz o conjunto de dados exatamente como ele é disponibilizado, sem reconstrução, sem harmonização além da nomenclatura e sem imputação.",
      full3:
        "Embora o STRs Local ofereça frequências alélicas harmonizadas para múltiplas populações, ele não constitui um painel de referência global unificado. O pop.STR disponibiliza as populações individualmente, o que é adequado para comparações forenses, mas não para análises agrupadas como PCA, STRUCTURE ou ADMIXTURE. Essas limitações refletem o design e o escopo da plataforma SP-SMART / pop.STR, e não uma restrição do STRhub.",
      referenceLabel: "Referência",
      referenceText:
        "Amigo J, Phillips C, Lareu MV, Carracedo A. The SNPforID and SP-SMART databases: Resources for forensic population genetics. Forensic Sci Int Genet. 2008;2(3):212–217. Dataset: http://spsmart.cesga.es/",
    },
    ngsDatasetDescription_raoValleSilva2022:
      "Estas frequências alélicas vêm de um estudo de sequenciamento de nova geração realizado em uma amostra populacional de Ribeirão Preto, São Paulo, Brasil (Valle-Silva et al., 2022). O STRhub mostra as frequências alélicas dos genótipos obtidos com o HipSTR nesse estudo (Tabela Suplementar 9). No STRhub, o rótulo RAO refere-se especificamente a este conjunto de dados NGS de Ribeirão Preto. Referência: Valle-Silva G, Frontanilla TS, Ayala J, Donadi EA, Simões AL, Castelli EC, Mendes-Junior CT. Forensic Sci Int Genet. 2022;58:102676. doi:10.1016/j.fsigen.2022.102676.",
    ngs1000G: {
      intro:
        "Essas frequências alélicas são derivadas de um estudo de sequenciamento de nova geração (NGS) publicado em 2022, baseado em 2.504 indivíduos pertencentes a 26 populações analisadas pelo Consórcio do Projeto 1000 Genomas.",
      populationGroupsLabel: "Populações incluídas",
      datasetNotesTitle: "Notas do conjunto de dados (importante)",
      datasetNotesParagraph1:
        "Neste estudo, os alelos de STR foram genotipados a partir de dados de sequenciamento do genoma completo com alta cobertura usando o software HipSTR. Todos os dados estão publicamente disponíveis como parte do conjunto de dados publicado.",
      datasetNotesParagraph2:
        "O STRhub não modifica, infere, reconstrói ou reinterpreta qualquer componente do conjunto de dados original de STR. Todas as limitações metodológicas decorrem exclusivamente do desenho do estudo original, da disponibilidade de metadados e do framework do qual esses dados foram derivados.",
      originalDatasetButton: "Dataset original",
      originalPublicationButton: "Publicação original",
    },
    openOriginalPaperButton: "Abrir artigo original",
    compareButton: "Comparar",
    compareTooltip:
      "Compara as populações AFR, NAM, EAS, CSA, EUR, MES e OCE do dataset SP-SMART/CESGA",
    ngs1000gTooltip:
      "Compara AFR, AMR, EAS, SAS e EUR do Projeto 1000 Genomas Fase 3",
    legendClickHint: "Clique em uma população na legenda para mostrar/ocultar",
    raoPopulationButtonTooltip:
      "Painel STR por NGS de uma amostra brasileira (Ribeirão Preto; Valle-Silva et al., 2022).",
    latam: {
      selectorHint: "Selecione uma população LAT para este marcador.",
      noDataForLocus: "Não há dados LAT disponíveis para este marcador.",
      sampleSize: "n = {n}",
      markerCount: "{count} marcadores STR",
    },
  },
  statistics: {
    title: "Estatísticas Populacionais",
    description: "Estatísticas resumidas para cada população CE (Illumina ForenSeq, pop.STR / SP-SMART).",
    population: "População",
    noData: "Nenhuma estatística populacional disponível para este marcador.",
    sourceIntro: "Fonte: SP-SMART / pop.STR (CESGA)",
    legendN: "N = tamanho amostral",
    legendHobs: "Hobs = heterozigosidade observada",
    legendHexp: "Hexp = heterozigosidade esperada",
    legendFis: "Fis = coeficiente de endogamia",
    legendFst: "Fst = índice de fixação",
    g1kTitle: "Parâmetros Forenses, 1000 Genomes (NGS)",
    g1kDescription:
      "Cinco grupos populacionais do Projeto 1000 Genomas (dados de alta cobertura do NYGC), genótipos obtidos com o HipSTR, conforme publicados em {citation}, Tabela Suplementar 3.",
    raoTitle: "Parâmetros Forenses, RAO (NGS)",
    raoDescription:
      "Amostra populacional brasileira de Ribeirão Preto, genótipos obtidos com o HipSTR, conforme publicados em {citation}, Tabela Suplementar 9.",
    parametersLegend:
      "N = indivíduos genotipados; Na = número de alelos; Ho = heterozigosidade observada; He = heterozigosidade esperada; MP = probabilidade de coincidência; PD = poder de discriminação; PIC = conteúdo de informação polimórfica; PE = poder de exclusão.",
  },
  toolsCompatibility: "Compatibilidade de Ferramentas e Pipelines",
  toolsDescription: "Ferramentas de análise STR e pipelines que suportam este marcador",
  supported: "Suportado",
  configurableRequiresTargets: "Configurável (requer alvos)",
  viewAllToolsPipelines: "Ver todas as ferramentas e pipelines",
  viewFullToolProfile: "Ver perfil completo da ferramenta",
  notSupported: "Não Suportado",
  originalPublication: "Publicação Original",
  githubRepository: "Repositório GitHub",
  technology: "Tecnologia",
  descriptionPattern: "{marker} é um lócus STR no cromossomo {chromosome}.",
  inputFormat: "Formato de Entrada",
  outputFormat: "Formato de Saída",
  nativePanels: "Arquivo bed original",
  panel: "Painel",
  configurable: "Configurável",
  wrapper: "Wrapper",
  onlineVersion: "Versão Online",
  lastChecked: "Última Verificação",
  noCompatibleTools: "Nenhuma ferramenta compatível encontrada para este marcador",
  configuration: "Configuração",
  targetFileFormat: "Formato de Arquivo de Destino",
  customizableTargets: "Destinos Personalizáveis",
  customizableTargetsLabel: "Destinos personalizáveis",
  flankingBpRecommended: "BP Flanqueante Recomendado",
  compatibility: "Compatibilidade",
  status: "Status",
  maintained: "Mantido",
  archived: "Arquivado",
  maintenance: "Manutenção",
  "maintenance.active": "Ativo",
  "maintenance.community-maintained": "Mantido pela Comunidade",
  "maintenance.limited": "Limitado",
  "maintenance.unmaintained": "Não Mantido",
  maintainer: "Mantenedor",
  license: "Licença",
  lastRelease: "Última Versão",
  ontModels: "Modelos ONT",
  dockerImage: "Imagem Docker",
  interfaces: "Interfaces",
  interfaceAvailable: "Interface disponível:",
  limitations: "Limitações",
  maintainerInitiatives: "Iniciativas do Mantenedor",
  repository: "Repositório",
  documentation: "Documentação",
  notes: "Notas",
  addNewTool: "Adicionar Nova Ferramenta",
  contactUs: "entrar em contato conosco",
  toolsDisclaimer: "Todas as ferramentas de software listadas nesta seção são recursos de acesso aberto e de terceiros. O STRhub não mantém relacionamento comercial com os desenvolvedores dessas ferramentas e não recebe compensação financeira por sua inclusão. O catálogo é fornecido exclusivamente para fins educacionais e de pesquisa.",
  toolsDisclaimerShort: "Ferramentas de terceiros em acesso aberto. Sem relação comercial.",
  toolsNote:
    "A compatibilidade da ferramenta se basa nas características do marcador e validação da comunidade. Se proporcionam repositorios GitHub e referências de publicação para cada ferramenta suportada. Sempre verifique a compatibilidade com seus requisitos específicos de análise e consulte as versões mais recentes.",
  igvViewer: "Visualizador Genômico IGV",
  igvDescription: "Visualização genômica interativa usando IGV.js",
  igvIntegration: "Integração do Visualizador IGV",
  igvText: "O navegador genômico interativo será carregado aqui mostrando o locus {marker}",
  launchIGV: "Iniciar Visualizador IGV",
  fastaGenerator: "Gerador de Sequência FASTA",
  fastaDescription: "Gere sequências FASTA para o marcador {marker}",
  flankingRegion: "Região Flanqueante (pb)",
  generateFasta: "Gerar Sequência FASTA",
  generatedSequence: "Sequência Gerada",
  downloadFasta: "Baixar FASTA",
  variantAlleles: "Alelos Variantes",
  variantAllelesDescription: "Todos os alelos variantes relatados no STRbase para este marcador",
  noVariantsForMarker: "Ainda não há variantes alélicas reportadas na STRbase para este marcador.",
  addNewVariant: "Adicionar uma nova variante",
  alleleDesignation: "Designação do Alelo",
  strnamingName: "Nome STRNaming 1.2.1 (ISFG minimum range)",
  strnamingNotAvailable: "n/a",
  strnamingNotCovered: "Esta sequência do STRbase não cobre o ISFG minimum range",
  variantNamesMethod:
    "As designações de alelo e as sequências são mostradas tal como relatadas no STRbase (NIST). Os nomes STRNaming não fazem parte do STRbase: foram gerados pelo STRhub a partir dessas sequências. Cada sequência do STRbase foi recortada no ISFG minimum range do locus{range}, sem acrescentar nem alterar nenhuma base, e esse segmento foi nomeado com o STRNaming 1.2.1, segundo as recomendações ISFG 2024.",
  variantNamesRule:
    "Um nome é mostrado só quando o seu alelo CE coincide com a designação de alelo do STRbase.",
  variantNamesRange: " ({range}, GRCh38, {fssg})",
  variantNamesAll: "As {total} sequências do STRbase deste marcador têm nome STRNaming.",
  variantNamesSome: "{ok} das {total} sequências do STRbase deste marcador têm nome STRNaming.",
  variantNamesNotCoveredOne: "1 sequência aparece como \"n/a\" porque não cobre todo o ISFG minimum range e por isso não pode ser nomeada.",
  variantNamesNotCoveredOther: "{n} sequências aparecem como \"n/a\" porque não cobrem todo o ISFG minimum range e por isso não podem ser nomeadas.",
  variantNamesHeldOne: "1 sequência aparece como \"sem nome (CE diferente)\" porque o alelo CE que o STRNaming dá não coincide com a designação de alelo do STRbase.",
  variantNamesHeldOther: "{n} sequências aparecem como \"sem nome (CE diferente)\" porque o alelo CE que o STRNaming dá não coincide com a designação de alelo do STRbase.",
  strnamingHeld: "sem nome (CE diferente)",
  strnamingHeldTitle: "O STRNaming dá CE{ce} para esta sequência sobre o ISFG minimum range; a designação do STRbase é {allele}",
  variantSourceSequences: "Sequências e designações de alelo",
  variantSourceCopy: "cópia incluída no STRhub",
  variantSourceVerified: "A cópia foi comparada com o STRbase online em {date} e é idêntica. A última atualização do STRbase é de {updated}.",
  variantSourceNames: "Nomes STRNaming",
  variantSourceNamesValue: "gerados pelo STRhub com o STRNaming 1.2.1 sobre o ISFG minimum range ({fssg})",
  sequence: "Sequência",
  noFrequenciesMessage:
    "Nenhum dado disponível. As frequências populacionais para este locus estão sendo curadas.",
  contributeDataCta: "Contribuir com dados",
  download: "Baixar",
  downloadCSV: "Baixar CSV",
  source: "Fonte",
  viewInStrbase: "Ver no STRBase",
  descriptionTemplate: "{marker} é um locus STR no cromossomo {chromosome}.",
  tools: {
    hipstr: {
      interfaces: {
        hipstrUi: {
          description:
            "Interface web desenvolvida e mantida pelo STRhub para executar, visualizar e explorar resultados do HipSTR de forma interativa.",
        },
      },
      limitations: {
        requiresAligned:
          "Requer arquivos BAM/CRAM alinhados e realiza realinhamento interno (FASTQ não suportado).",
        illuminaOnly:
          "Projetado para dados de leitura curta Illumina; não compatível com ONT ou PacBio.",
      },
      notes:
        "Mantido ativamente por Tamara Frontanilla como parte do projeto STRhub. O HipSTR-UI permite execução interativa, visualização de alelos e integração de dados populacionais para fluxos de trabalho forenses e de pesquisa.",
    },
    longtr: {
      config: {
        targetFileFormat:
          "BED: cromossomo, início (base 1), fim, motivo(s), nome opcional do locus",
      },
      limitations: {
        bamRequirements:
          "Requer BAM/CRAM de leituras longas com alinhamento sensível a indels (ordenado, indexado) e FASTA de referência compatível com o alinhamento.",
        activeDevelopment:
          "Em desenvolvimento ativo; parâmetros da CLI e formatos de saída podem mudar entre versões.",
      },
      notes:
        "LongTR inspira-se no arcabouço HipSTR e adapta-se a leituras longas PacBio HiFi e Oxford Nanopore, genotipando STRs e VNTRs em VCF compactado com bgzip. Disponível via conda (bioconda) ou GitHub.",
    },
    gangstr: {
      limitations: {
        illuminaOnly:
          "Otimizado para dados de leitura curta Illumina; não compatível com ONT ou PacBio.",
        requiresBamBed:
          "Requer alinhamento BAM/CRAM e arquivo BED com lóci definidos.",
      },
      notes:
        "GangSTR está integrado ao catálogo STRhub para benchmarking e comparação entre plataformas. Suporta análise baseada em lócus de expansões de repetições STR e é amplamente usado para conjuntos de dados Illumina em escala populacional.",
    },
    strspy: {
      config: {
        targetFileFormat:
          "BED ou JSON: definições de lócus STR e sequências flanqueadoras",
      },
      limitations: {
        longReadPanels:
          "Projetado para painéis STR forenses de leitura longa (ONT ou PacBio); requer um arquivo de referência de lóci.",
        notWgs: "Não projetado para aplicações de genoma completo (WGS).",
      },
      notes:
        "STRspy está integrado ao ecossistema STRhub para análise STR forense e populacional com dados de leitura longa (ONT ou PacBio). Seu design modular permite visualização, benchmarking e compatibilidade cruzada com conjuntos de dados HipSTR-UI.",
    },
    fdstools: {
      config: {
        targetFileFormat: "Definição de kit STR forense embutido ou personalizado",
      },
      limitations: {
        fastqOnly:
          "Aceita FASTQ de qualquer plataforma MPS; desde a versão 2.2.0, também BAM alinhados (Bam2fds).",
        homopolymerScrutiny:
          "Melhor adaptado a leituras curtas Illumina; aplicar escrutínio extra em plataformas propensas a erros de homopolímeros.",
      },
      notes:
        "FDSTools é um toolkit Python para análise de dados MPS forenses, incluindo caracterização de stutter, filtragem de ruído e detecção automática de alelos com nomenclatura STRNaming.",
    },
    straitrazor: {
      config: {
        targetFileFormat: "Painel FASTA ou CSV que define loci STR e motivos",
      },
      limitations: {
        fastqOnly:
          "Aceita FASTQ de qualquer plataforma MPS; BAM não suportado atualmente.",
        requiresPanel: "Requer configuração de painel.",
        homopolymerScrutiny:
          "Melhor adaptado a leituras curtas Illumina; aplicar escrutínio extra em plataformas propensas a erros de homopolímeros.",
        noAlignment:
          "Não realiza alinhamento de leituras; correspondência de motivo é direta.",
      },
      notes:
        "STRait Razor está incluído no ecossistema STRhub para análise STR forense direcionada. Seu algoritmo leve de correspondência de motivos o torna adequado para ensino e treinamento na interpretação de STR.",
    },
    toastr: {
      limitations: {
        forensicNgs:
          "Projetado para análise STR forense NGS; requer painel de referência STRaitRazor.",
        webInterfaceInactive:
          "Interface web inativa em alguns servidores legados.",
      },
      notes:
        "ToaSTR é uma ferramenta forense de genotipagem STR baseada em navegador para dados MPS, com modelagem de stutter sensível à sequência, chamada automática de alelos e relatórios em PDF. A distribuição em Docker (labconowl/toastr) funciona em macOS, Windows e Linux. Integrada ao STRhub para análise STR forense e validação de referências.",
    },
  },
  summary: {
    kind: {
      codis: "um dos 20 loci do núcleo CODIS",
      ess: "parte do European Standard Set",
      autosomal: "um STR autossômico fora do núcleo CODIS",
      x: "um STR do cromossomo X (X-STR)",
      y: "um STR do cromossomo Y (Y-STR)",
    },
    introTyped:
      "{name} é um locus de repetições curtas em tandem (STR) do tipo {type} no cromossomo {chromosome}{cytoband}, {kind}.",
    introUntyped:
      "{name} é um locus de repetições curtas em tandem (STR) no cromossomo {chromosome}{cytoband}, {kind}.",
    variants: "O STRbase registra {variants} em {designations}.",
    variantCount_one: "{count} variante de sequência",
    variantCount_other: "{count} variantes de sequência",
    designationCount_one: "{count} designação alélica",
    designationCount_other: "{count} designações alélicas",
    structureTitle: "Estrutura da sequência (FSSG)",
    structureSource:
      "Intervalo mínimo ISFG, bracketing e cobertura por kit segundo o Forensic Sequence Structure Guide, {version} ({strider}; distribuído como {file}).",
    canonicalLabel: "STRNaming Formatted ISFG Minimum Range for Common Alleles (FSSG)",
    referenceNameLabel: "Alelo de referência (GRCh38) nomeado com o STRNaming 1.2.1",
    historicalLabel: "Bracketing histórico (2016-2023)",
    minimumRangeLabel: "Intervalo mínimo ISFG (GRCh38)",
    basePairs: "{n} pb",
    kitsLabel: "Kits MPS que cobrem este locus",
    kitRange: "Intervalo sequenciado: {chrom}:{start}-{end} · {length} bp",
    kitColumn: "Coluna do FSSG: {column}",
    kitRestricted: "O FSSG restringe este locus ao kit indicado.",
    kitMinimumRange: "ISFG minimum range: {chrom}:{start}-{end} · {length} pb",
    kitCoversMinimum: "Cobre todo o ISFG minimum range.",
    kitPartialMinimum: "Não cobre todo o ISFG minimum range.",
    kitPartialLegend:
      "O intervalo do kit não cobre todo o ISFG minimum range deste locus ({range}), segundo os intervalos de kits do FSSG. As bases do minimum range que ficam fora do intervalo de um kit não são sequenciadas por esse kit; as bases completadas a partir da referência devem ser identificadas como tais.",
    fssgNotesLabel: "Notas do FSSG (em inglês, como o STRidER as publica)",
    variantsLabel: "Variantes conhecidas no locus e nos seus flancos (FSSG, {gnomad})",
    variantsIntro:
      "SNPs e indels que o FSSG lista na folha \"Variant Frequencies\" para o ISFG minimum range e os seus flancos, com a frequência do alelo alternativo nos cinco grupos populacionais do gnomAD que o FSSG apresenta. Coordenadas em GRCh38, fita direta; numa inserção, as duas bases da referência entre as quais ela cai.",
    variantColId: "rsID",
    variantColPosition: "Posição (GRCh38)",
    variantColChange: "Referência>alternativo",
    variantColRegion: "Localização",
    variantColNote: "Nota do FSSG (em inglês)",
    variantRegion: {
      before: "Flanco 5′",
      minimum: "ISFG minimum range",
      after: "Flanco 3′",
    },
    variantNoRs: "sem rsID",
    variantMinorOnly: "Para esta variante o FSSG dá apenas a frequência do alelo menor.",
    variantNoFrequency: "O FSSG não dá frequências para esta variante.",
    ceEquivalentLabel: "Equivalente CE da referência GRCh38 (FSSG)",
    crossReferenceLabel: "Sequência dada por referência no FSSG",
    crossReferenceNote:
      "O FSSG dá a sequência desta linha remetendo a outra linha, sem escrevê-la. O STRhub não mostra um nome STRNaming aqui até que essa sequência seja resolvida e revisada.",
    kitReversed: "Escrito no FSSG de {from} a {to} (fita reversa).",
    multiCopyIntro:
      "Este locus tem duas cópias no GRCh38, e o FSSG descreve cada uma em sua própria linha: {copies}. Os intervalos, equivalentes CE e nomes abaixo correspondem à cópia indicada acima de cada bloco. Um resultado de tipagem costuma listar os dois alelos do locus juntos; a ordem deles não indica de qual cópia física vem cada um.",
    frequenciesTitle: "Frequências alélicas em resumo",
    frequenciesIntro:
      "Alelo mais frequente por grupo populacional, com sua frequência e o tamanho amostral, nos dados de eletroforese capilar do",
    modalAlleleShort: "Alelo {allele}",
    sampleSize: "n = {n}",
    frequenciesTableCaption:
      "Frequências alélicas por grupo populacional (pop.STR, CE). Alelos ausentes em todos os grupos são omitidos.",
    openFrequencies: "Abrir os gráficos interativos de frequências",
    openVariants: "Ver as sequências das variantes",
    relatedTitle: "Marcadores relacionados",
    relatedSameChromosome: "Outros marcadores STR no cromossomo {chromosome}",
    relatedKind: {
      codis: "Outros loci do núcleo CODIS",
      ess: "Outros loci do European Standard Set",
      autosomal: "Outros STRs autossômicos",
      x: "Outros X-STRs",
      y: "Outros Y-STRs",
    },
    relatedCatalog: "Explorar o catálogo completo de marcadores STR",
  },
  repeatTypes: {
    tetranucleotide: "Tetranucleotídeo",
    trinucleotide: "Trinucleotídeo",
    pentanucleotide: "Pentanucleotídeo",
    hexanucleotide: "Hexanucleotídeo",
    dinucleotide: "Dinucleotídeo",
    mononucleotide: "Mononucleotídeo",
    complex: "Complexo",
  },
  categoryLabels: {
    codisCore: "STRs do núcleo CODIS",
    otherAutosomal: "STRs autossômicos (outros)",
    xStr: "STRs do cromossomo X",
    yStr: "STRs do cromossomo Y",
  },
},
overview: {
  motifExplorer: {
    title: "Explorar estrutura interna da sequência",
    desc: "Veja como o nome STRNaming do alelo de referência se posiciona sobre sua sequência: blocos de repetição, regiões flanqueadoras e variantes no flanco.",
    button: "Abrir STR Motif Explorer",
  },
  igvViewer: {
    title: "Ver as leituras neste locus",
    desc: "Abre o visualizador IGV integrado na janela hg38 deste marcador com uma amostra do 1000 Genomas.",
    button: "Abrir visualizador IGV",
  },
},
} as const
