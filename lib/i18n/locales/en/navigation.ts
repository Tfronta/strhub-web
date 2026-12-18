export default {
nav: {
  home: "Home",
  catalog: "Catalog",
  basics: "Foundations",
  blog: "Community",
  tools: "Tools",
  projects: "Resources",
  about: "About",
  search: "Search",
  mixProfiles: "Mixtures",
  globalFrequencies: "Global Frequencies",
  datasets: "Data",
  verified: "Verified",
  menu: {
    exploreFrequencies: "Explore frequencies",
    exploreFrequenciesDesc: "Charts by population and dataset",
    downloadDatasets: "Download datasets",
    downloadDatasetsDesc: "Tables in Excel, CSV and JSON",
    referenceProjects: "Reference projects",
    referenceProjectsDesc: "1000 Genomes, gnomAD and other genomic resources",
    igvViewer: "IGV Viewer",
    igvViewerDesc: "Browse reads at STR loci on hg38",
    motifExplorer: "STR Motif Explorer",
    motifExplorerDesc: "Internal structure of each marker",
    fastaGenerator: "FASTA Generator",
    fastaGeneratorDesc: "Simplified motif-based sequence constructs",
    toolsCatalog: "Tools and pipelines",
    toolsCatalogDesc: "Open-source software for STR analysis",
    searchPlaceholder: "Search markers, tools, articles",
    searchOpen: "Search",
    searchClose: "Close search",
  },
},
search: {
  title: "Search Results",
  placeholder: "Search markers, tools, articles...",
  noResults: "No results found",
  noResultsDescription: "No content found for",
  trySearching: "Try searching for:",
  resultsFor: "Results for",
  found: "Found",
  result: "result",
  results: "results",
  startSearch: "Start your search",
  enterSearchTerm: "Enter a search term to find content across STRhub",
  types: {
    markers: "Markers",
    markerSections: "Marker Sections",
    tools: "Tools",
    blog: "Articles",
    page: "Pages",
  },
  suggestions: {
    markers: "Marker names (FGA, D18S51, TH01)",
    tools: "Tool names (HipSTR, STRspy, GangSTR)",
    topics: "Topics (frequencies, genotyping, analysis)",
  },
},
home: {
  title: "STRhub",
  subtitle: "Central Hub for",
  tagline: "Open-access platform for forensic STR analysis and visualization",
  description: "From CE to NGS: integrated tools for forensic genetics and population studies",
  searchPlaceholder: "Search markers, tools, articles...",
  searchButton: "Search Database",
  exploreButton: "Explore Catalog",
  exploreSectionTitle: "Explore STRhub",
  featuresSectionTitle: "Platform Features",
  explore: {
    basics: {
      title: "Foundations",
      description: "Learn fundamental concepts: CRAM/BAM/SAM, flanking regions, and key bioinformatics terms",
    },
    catalog: {
      title: "Catalog",
      description:
        "Browse STR markers with complete genomic context, population data, allele frequencies, variant structures and advanced analysis features.",
    },
    datasets: {
      title: "Frequencies and Datasets",
      description:
        "Explore population allele frequencies across cohorts and download tables in Excel, CSV, and JSON",
    },
    mixProfiles: {
      title: "Mix Profiles",
      description: "Simulate, visualize, and compare STR mixture profiles for CE and NGS data",
    },
    tools: {
      title: "Tools & Pipelines",
      description:
        "Tools and analysis workflows for STR marker genotyping and evaluation.",
    },
    verified: {
      title: "STRhub Verified",
      description:
        "Containerized reproducibility evaluation and audit reports for STR analysis software",
    },
    fastaGenerator: {
      title: "FASTA Generator",
      description: "Simplified motif-based STR sequence constructs with GRCh38 reference flanks",
    },
    igvViewer: {
      title: "IGV Viewer",
      description: "One-click integration with IGV for genomic visualization and analysis",
    },
    projects: {
      title: "Projects",
      description:
        "Explore major international genomic projects advancing STR research and human genetic diversity",
    },
    motifExplorer: {
      title: "STR Motif Explorer",
      description: "Interactively explore STR repeat motifs across markers and allele structures.",
    },
    communityHub: {
      title: "Community Hub",
      description: "User experiences, tutorials, updates, and collaborative research discussions",
    },
    about: {
      title: "About",
      description: "Learn about our mission, team, and how to contribute to the STRhub community",
    },
  },
  features: {
    integratedDatabase: {
      title: "Integrated STR Database",
      description:
        "Access CODIS and non-CODIS markers with allele frequencies, flanking sequences, and population data across AFR, NAM, EAS, CSA, and EUR groups",
    },
    visualizationSuite: {
      title: "Visualization Suite",
      description:
        "Interactive charts, electropherograms, and IGV integration for comprehensive genomic visualization and analysis",
    },
    mixtureSimulation: {
      title: "Mixture Simulation Engine",
      description:
        "Generate and compare STR mixture profiles for both CE and NGS data with customizable contributor ratios",
    },
    fastaMetadata: {
      title: "FASTA Generator",
      description:
        "Simplified motif-based STR sequence constructs with configurable GRCh38 reference flanks, exported as FASTA or CSV",
    },
    educationalResources: {
      title: "Educational Resources",
      description:
        "Comprehensive tutorials covering bioinformatics fundamentals, file formats, and STR analysis best practices",
    },
    communityCollaboration: {
      title: "Community & Collaboration",
      description:
        "Stay updated with latest research, share experiences, and collaborate with the global forensic genetics community",
    },
  },
  featuredTitle: "Featured Markers",
  viewAll: "View All Markers",
  getStarted: "Get Started",
  learnMore: "Learn More",
  footer: {
    joinDiscussion: "Join the discussion",
    mission: "Advancing genetic research through collaborative science.",
    community: "Built for the global research community",
    citeLabel: "How to cite STRhub:",
    citeJournal: "International Journal of Legal Medicine (2026)",
    referenceProjects: "Reference projects",
    contactCollaborate: "Contact and collaborate",
  },
},
} as const
