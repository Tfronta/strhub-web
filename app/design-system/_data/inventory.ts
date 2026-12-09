export type AuditStatus =
  | "canonical"
  | "strhub-pattern"
  | "forced-override"
  | "manual-html"
  | "unused";

export interface TokenSpecimen {
  name: string;
  cssVar: string;
  tailwindClass: string;
  foregroundVar?: string;
  lightOklch: string;
  darkOklch: string;
  role: string;
  auditNote?: string;
}

export const CORE_SURFACE_TOKENS: TokenSpecimen[] = [
  {
    name: "Background",
    cssVar: "--background",
    tailwindClass: "bg-background text-foreground",
    foregroundVar: "--foreground",
    lightOklch: "oklch(1 0 0)",
    darkOklch: "oklch(0.145 0 0)",
    role: "Lienzo principal de todas las páginas (#ffffff Light / #0a0a0a Dark Shadcn neutral)",
  },
  {
    name: "Foreground",
    cssVar: "--foreground",
    tailwindClass: "bg-foreground text-background",
    foregroundVar: "--background",
    lightOklch: "oklch(0.35 0.01 240)",
    darkOklch: "oklch(0.985 0 0)",
    role: "Texto principal (gris frío suave en Light, #fafafa en Dark)",
  },
  {
    name: "Card",
    cssVar: "--card",
    tailwindClass: "bg-card text-card-foreground",
    foregroundVar: "--card-foreground",
    lightOklch: "oklch(0.98 0.005 240)",
    darkOklch: "oklch(0.205 0 0)",
    role: "Tarjetas (#171717 en Dark, despegado naturalmente de #0a0a0a), header sticky y footer",
  },
  {
    name: "Popover",
    cssVar: "--popover",
    tailwindClass: "bg-popover text-popover-foreground",
    foregroundVar: "--popover-foreground",
    lightOklch: "oklch(1 0 0)",
    darkOklch: "oklch(0.205 0 0)",
    role: "Selects, Popovers, Tooltips y menús desplegables (#171717 en Dark)",
  },
  {
    name: "Primary",
    cssVar: "--primary",
    tailwindClass: "bg-primary text-primary-foreground",
    foregroundVar: "--primary-foreground",
    lightOklch: "oklch(0.6 0.15 200)",
    darkOklch: "oklch(0.922 0 0)",
    role: "CTAs principales, links activos, íconos destacados",
    auditNote:
      "Identidad dual: azul-cyan en Light (acompaña el #0099a3 del isologo) y blanco monocromo en Dark.",
  },
  {
    name: "Secondary",
    cssVar: "--secondary",
    tailwindClass: "bg-secondary text-secondary-foreground",
    foregroundVar: "--secondary-foreground",
    lightOklch: "oklch(0.65 0.12 190)",
    darkOklch: "oklch(0.269 0 0)",
    role: "Badges de atributo primario (Tools/Basics) y botón secundario",
    auditNote:
      "En Light es teal sólido con texto blanco; en Dark #262626.",
  },
  {
    name: "Muted",
    cssVar: "--muted",
    tailwindClass: "bg-muted text-muted-foreground",
    foregroundVar: "--muted-foreground",
    lightOklch: "oklch(0.96 0.005 240)",
    darkOklch: "oklch(0.269 0 0)",
    role: "Fondos suaves de sección, tabs, Skeleton (#262626 en Dark) y texto secundario",
  },
  {
    name: "Accent",
    cssVar: "--accent",
    tailwindClass: "bg-accent text-accent-foreground",
    foregroundVar: "--accent-foreground",
    lightOklch: "oklch(0.55 0.13 180)",
    darkOklch: "oklch(0.269 0 0)",
    role: "Hover por defecto de Shadcn en Button outline/ghost, Select y NavigationMenu",
    auditNote:
      "En Dark ya usa el #262626 oficial de Shadcn; queda revisar si en Light mantener teal oscuro o pasarlo a neutro.",
  },
  {
    name: "Destructive",
    cssVar: "--destructive",
    tailwindClass: "bg-destructive/10 text-destructive dark:bg-destructive/20",
    foregroundVar: "--destructive",
    lightOklch: "oklch(0.577 0.245 27.325)",
    darkOklch: "oklch(0.704 0.191 22.216)",
    role: "Errores y acciones destructivas (bg-destructive/10 text-destructive; dark /20)",
  },
  {
    name: "Success",
    cssVar: "--success",
    tailwindClass: "bg-success/10 text-success dark:bg-success/20",
    foregroundVar: "--success",
    lightOklch: "oklch(0.527 0.154 150.069)",
    darkOklch: "oklch(0.792 0.209 151.711)",
    role: "Validaciones exitosas y NIST Verified en verde (bg-success/10 text-success; dark /20)",
  },
  {
    name: "Warning",
    cssVar: "--warning",
    tailwindClass: "bg-warning/10 text-warning dark:bg-warning/20",
    foregroundVar: "--warning",
    lightOklch: "oklch(0.555 0.163 48.998)",
    darkOklch: "oklch(0.828 0.189 84.429)",
    role: "Advertencias metodológicas y notas críticas (bg-warning/10 text-warning; dark /20)",
  },
  {
    name: "Info",
    cssVar: "--info",
    tailwindClass: "bg-info/10 text-info dark:bg-info/20",
    foregroundVar: "--info",
    lightOklch: "oklch(0.52 0.145 235)",
    darkOklch: "oklch(0.746 0.16 232.661)",
    role: "Avisos informativos y notas técnicas (bg-info/10 text-info; dark /20)",
  },
  {
    name: "Border / Input",
    cssVar: "--border",
    tailwindClass: "bg-border text-foreground",
    lightOklch: "oklch(0.9 0.005 240)",
    darkOklch: "oklch(0.32 0 0) / input 0.36",
    role: "Bordes generales y contornos de Input, Select y Textarea",
  },
];

export const CHART_TOKENS = [
  {
    name: "Chart 1",
    cssVar: "--chart-1",
    light: "oklch(0.6 0.15 200)",
    dark: "oklch(0.7 0.15 200)",
  },
  {
    name: "Chart 2",
    cssVar: "--chart-2",
    light: "oklch(0.65 0.12 190)",
    dark: "oklch(0.75 0.12 190)",
  },
  {
    name: "Chart 3",
    cssVar: "--chart-3",
    light: "oklch(0.55 0.13 180)",
    dark: "oklch(0.65 0.13 180)",
  },
  {
    name: "Chart 4",
    cssVar: "--chart-4",
    light: "oklch(0.5 0.1 210)",
    dark: "oklch(0.6 0.1 210)",
  },
  {
    name: "Chart 5",
    cssVar: "--chart-5",
    light: "oklch(0.7 0.08 170)",
    dark: "oklch(0.8 0.08 170)",
  },
];

export interface ContainerUsageRow {
  route: string;
  file: string;
  rootTag: string;
  containerClasses: string;
  verticalPadding: string;
  headingPattern: string;
  status: AuditStatus;
  note: string;
}

export const CONTAINER_USAGE_MAP: ContainerUsageRow[] = [
  {
    route: "/ (Home)",
    file: "app/HomePageClient.tsx",
    rootTag: "<div / section>",
    containerClasses: "container mx-auto (dentro de section px-4)",
    verticalPadding: "py-20 (Hero) / py-16 (Secciones)",
    headingPattern: "<h1> text-4xl md:text-5xl font-bold + .text-gradient",
    status: "strhub-pattern",
    note: "Única vista con Hero centrado. .text-gradient no tiene regla activa en app/globals.css.",
  },
  {
    route: "/catalog",
    file: "app/catalog/page.tsx",
    rootTag: "<div / section>",
    containerClasses: "container mx-auto px-4",
    verticalPadding: "py-8",
    headingPattern: "<PageTitle /> (text-3xl font-bold tracking-tight)",
    status: "strhub-pattern",
    note: "Alineado a container mx-auto px-4 y <PageTitle />.",
  },
  {
    route: "/marker/[id]",
    file: "app/marker/[id]/MarkerView.tsx",
    rootTag: "<div / section>",
    containerClasses: "container mx-auto px-4",
    verticalPadding: "py-6",
    headingPattern: "<h1> manual text-2xl font-semibold + Badge de categoría",
    status: "forced-override",
    note: "Encabezado compacto en fila con el chip de categoría del locus.",
  },
  {
    route: "/datasets",
    file: "app/datasets/page.tsx",
    rootTag: "<div / section>",
    containerClasses: "container mx-auto px-4",
    verticalPadding: "py-6",
    headingPattern: "<PageTitle />",
    status: "strhub-pattern",
    note: "Root <main> duplicado eliminado; alineado a container mx-auto px-4.",
  },
  {
    route: "/tools",
    file: "app/tools/page.tsx",
    rootTag: "<div / section>",
    containerClasses: "container mx-auto (dentro de section px-4 en las 5 secciones)",
    verticalPadding: "pt-8 pb-2 / pt-4 pb-6 / py-12",
    headingPattern: "<PageTitle />",
    status: "strhub-pattern",
    note: "Alineadas las 5 secciones a container mx-auto, <PageTitle /> y botones sin rounded-sm.",
  },
  {
    route: "/tools/fasta-generator, /igv-viewer & /str-motif-explorer",
    file: "app/tools/*/page.tsx",
    rootTag: "<div / section>",
    containerClasses: "container mx-auto px-4",
    verticalPadding: "py-8",
    headingPattern: "<PageTitle />",
    status: "strhub-pattern",
    note: "Las 3 herramientas internas ahora comparten container mx-auto px-4 py-8, <PageTitle /> y controles Shadcn estándar (h-9 text-sm).",
  },
  {
    route: "/basics & /basics/[locale]/[slug]",
    file: "app/basics/BasicsPageClient.tsx",
    rootTag: "<div / section>",
    containerClasses: "container mx-auto px-4",
    verticalPadding: "py-8 (lista) / pt-8 + py-6 (artículo)",
    headingPattern: "<PageTitle /> en lista; <h1> text-3xl font-bold mb-4 en artículo",
    status: "strhub-pattern",
    note: "Tablas #cms-body ya tokenizadas en globals.css para Light y Dark mode.",
  },
  {
    route: "/mix-profiles",
    file: "app/mix-profiles/page.tsx",
    rootTag: "<div / section>",
    containerClasses: "container mx-auto px-4",
    verticalPadding: "py-8",
    headingPattern: "<PageTitle />",
    status: "strhub-pattern",
    note: "Root <main> duplicado eliminado y botón Quick Guide migrado a <Button variant='outline'>.",
  },
  {
    route: "/about & /projects",
    file: "app/about/page.tsx",
    rootTag: "<div / section>",
    containerClasses: "container mx-auto px-4",
    verticalPadding: "py-8",
    headingPattern: "<PageTitle />",
    status: "strhub-pattern",
    note: "Alineados a container mx-auto px-4; About conserva border-l-[#0099a3] a revisar.",
  },
  {
    route: "/verified (Catálogo)",
    file: "components/verified/verified-list.tsx",
    rootTag: "<div / section>",
    containerClasses: "container mx-auto px-4",
    verticalPadding: "py-8",
    headingPattern: "<PageTitle />",
    status: "strhub-pattern",
    note: "CTAs principales migrados a <Button asChild>; cards de estado internas pendientes de revisar.",
  },
  {
    route: "/verified/[slug] & /verified/trial & /verified/requirements",
    file: "components/verified/report/verified-report-body.tsx",
    rootTag: "<div / section>",
    containerClasses: "max-w-4xl mx-auto px-4",
    verticalPadding: "py-8 (report/trial) / py-10 (requirements)",
    headingPattern: "<PageTitle /> en requirements; Cover <h1> text-3xl sm:text-4xl en certificado",
    status: "forced-override",
    note: "Revisar juntos si estandarizar todas las sub-rutas de lectura en max-w-4xl.",
  },
  {
    route: "/verified/submit, /check, /how-to-read, /manual & editorial-review",
    file: "components/verified/verified-start.tsx",
    rootTag: "<div / section>",
    containerClasses: "max-w-3xl mx-auto px-4",
    verticalPadding: "py-10 (py-8 en manual)",
    headingPattern: "<PageTitle /> unificado en las 5 sub-rutas",
    status: "forced-override",
    note: "<main> duplicados eliminados y <PageTitle /> adoptado; queda definir max-w-3xl vs max-w-4xl.",
  },
];

export interface ComponentInventoryEntry {
  name: string;
  source: string;
  category:
    | "Acciones y Navegación"
    | "Superficies y Contenedores"
    | "Badges y Estados"
    | "Formularios y Filtros"
    | "Overlays y Feedback"
    | "Código, Tablas y Dominio"
    | "Shadcn Instalado Sin Uso";
  filesCount: number;
  instancesCount?: number;
  overridesCount?: number;
  status: AuditStatus;
  usedIn: string[];
  variantsUsed: string;
  forcedStylesSummary: string;
}

export const COMPONENT_INVENTORY: ComponentInventoryEntry[] = [
  // Acciones y Navegación
  {
    name: "Button",
    source: "components/ui/button.tsx",
    category: "Acciones y Navegación",
    filesCount: 39,
    instancesCount: 140,
    overridesCount: 72,
    status: "forced-override",
    usedIn: ["Home", "Catalog", "Tools", "FASTA", "IGV", "Motif Explorer", "Datasets", "Basics", "Verified", "Admin"],
    variantsUsed: "outline (76), default (44), ghost (19), secondary (1) · sizes: sm (102), default (37), icon (1)",
    forcedStylesSummary:
      "51% fuerza alturas/radios/texto: h-7 rounded-full text-xs (Tools filtros), h-8 rounded-sm (Tools), h-11 text-base (FASTA), h-10 (Home/FASTA). Size 'lg' nunca se usa.",
  },
  {
    name: "CTAs <Link> / <button> manuales",
    source: "verified-list.tsx, platform-selector-card.tsx, mix-profiles/page.tsx",
    category: "Acciones y Navegación",
    filesCount: 6,
    status: "manual-html",
    usedIn: ["Verified Catalog", "Verified Report", "Mix Profiles", "Error"],
    variantsUsed: "bg-primary manual, border hover:bg-muted manual, rounded-xl border hover:bg-accent",
    forcedStylesSummary:
      "Reconstruyen <Button> a mano (principalmente para usar hover:bg-muted y evitar el hover teal de bg-accent en Light mode).",
  },
  {
    name: "NavigationMenu",
    source: "components/ui/navigation-menu.tsx",
    category: "Acciones y Navegación",
    filesCount: 1,
    instancesCount: 1,
    overridesCount: 1,
    status: "forced-override",
    usedIn: ["GlobalHeader"],
    variantsUsed: "Desktop dropdowns (Datasets, Tools) + links directos",
    forcedStylesSummary:
      "GlobalHeader fuerza flex-row, text-base, !bg-transparent y hover:bg-muted para anular flex-col y bg-accent del default de Shadcn.",
  },
  {
    name: "Tabs",
    source: "components/ui/tabs.tsx",
    category: "Acciones y Navegación",
    filesCount: 4,
    instancesCount: 4,
    overridesCount: 3,
    status: "forced-override",
    usedIn: ["Datasets", "DownloadPanel", "MarkerView", "MarkdownEditor"],
    variantsUsed: "TabsList + TabsTrigger",
    forcedStylesSummary:
      "3 de 4 pisan TabsList con bg-muted/50 p-0 rounded-md border-0 y alturas h-9 o h-10. Además Verified arma un tablist de chips rounded-full a mano.",
  },

  // Superficies y Contenedores
  {
    name: "Card (Shadcn + overrides)",
    source: "components/ui/card.tsx",
    category: "Superficies y Contenedores",
    filesCount: 25,
    instancesCount: 86,
    overridesCount: 69,
    status: "forced-override",
    usedIn: ["Home", "Catalog", "MarkerView", "Tools", "FASTA", "IGV", "Motif Explorer", "Datasets", "Basics", "About", "Verified Start"],
    variantsUsed: "1 componente base con 5 estilos superpuestos por className",
    forcedStylesSummary:
      "80% pisa className: (1) border-0 bg-gradient-to-br from-card to-card/50, (2) hover:from-primary/5 to-accent/5, (3) border-l-4 border-l-[#0099a3], (4) blue/green/purple-50 en Catalog, (5) Card base con dark:shadow-[0_20px_40px_rgba(0,0,0,0.6)].",
  },
  {
    name: "Paneles / Tarjetas <div> manuales",
    source: "components/verified/** (15+ archivos)",
    category: "Superficies y Contenedores",
    filesCount: 16,
    status: "manual-html",
    usedIn: ["Verified List", "Verified Report", "Verified Requirements", "Verified How-to-read"],
    variantsUsed: "rounded-lg border bg-card p-4/p-5, bg-muted/35, border-teal-600/35 bg-teal-50/20",
    forcedStylesSummary:
      "Evitan <Card> para no heredar py-6 ni la sombra pesada en Dark; mezclan rounded-md y rounded-lg y paddings p-3 a p-6.",
  },
  {
    name: "PageTitle",
    source: "components/page-title.tsx",
    category: "Superficies y Contenedores",
    filesCount: 20,
    status: "strhub-pattern",
    usedIn: ["Basics", "Catalog", "Datasets", "Tools", "FASTA", "IGV", "Motif Explorer", "TutorialPage", "Mix Profiles", "Projects", "About", "Privacy", "Verified (8 vistas)"],
    variantsUsed: "title (text-3xl font-bold tracking-tight) + description opcional (text-lg text-muted-foreground)",
    forcedStylesSummary:
      "Unificado en 20 rutas. Solo quedan distintos por diseño: Hero Home (text-5xl), MarkerView (text-2xl inline con badge), ArticlePageClient y Cover de certificado.",
  },
  {
    name: "Accordion & Collapsible",
    source: "components/ui/accordion.tsx, collapsible.tsx",
    category: "Superficies y Contenedores",
    filesCount: 2,
    status: "canonical",
    usedIn: ["MarkerView (Accordion)", "IGV Viewer (Collapsible)"],
    variantsUsed: "Estándar Shadcn (nota: Verified creó su propio level-accordion.tsx manual)",
    forcedStylesSummary: "level-accordion.tsx en Verified usa <details>/<button> manual con bordes semánticos en lugar de Accordion.",
  },
  {
    name: "Separator",
    source: "components/ui/separator.tsx",
    category: "Superficies y Contenedores",
    filesCount: 1,
    status: "canonical",
    usedIn: ["BasicsPageClient"],
    variantsUsed: "Horizontal",
    forcedStylesSummary: "El resto del sitio usa border-t / border-b o divide-y directamente.",
  },

  // Badges y Estados
  {
    name: "Badge",
    source: "components/ui/badge.tsx",
    category: "Badges y Estados",
    filesCount: 23,
    instancesCount: 51,
    overridesCount: 41,
    status: "forced-override",
    usedIn: ["Tools", "Catalog", "MarkerView", "Datasets", "Basics", "Search", "Verified Report", "Tutorials", "Admin"],
    variantsUsed: "outline (24), secondary (18), default (7), destructive (2)",
    forcedStylesSummary:
      "80% fuerza clases: rounded-sm (Tools), font-normal (casi todos), bg-muted text-muted-foreground (MarkerView/Verified para tapar el teal de secondary), bg-primary/10 text-primary (Search), bg-green-50 (Catalog).",
  },
  {
    name: "VerificationStatusTags & TONE badges",
    source: "components/verified/status-tags.tsx, lib/verified/badge.ts",
    category: "Badges y Estados",
    filesCount: 8,
    status: "strhub-pattern",
    usedIn: ["Verified List", "Verified Start", "Verified Check", "Verified Cover", "Verified Trial"],
    variantsUsed: "Pills suaves bg-success/10 text-success, bg-warning/10 text-warning, bg-destructive/10 text-destructive, bg-muted text-muted-foreground",
    forcedStylesSummary:
      "Unificados sobre los tokens semánticos suaves de globals.css (Light /10, Dark /20) y sincronizados con los reportes PDF.",
  },

  // Formularios y Filtros
  {
    name: "Input & Label",
    source: "components/ui/input.tsx, label.tsx",
    category: "Formularios y Filtros",
    filesCount: 14,
    instancesCount: 18,
    overridesCount: 3,
    status: "canonical",
    usedIn: ["GlobalHeader", "Home", "Catalog", "Datasets", "FASTA", "Verified List/Start/Check/Manual", "Search", "Admin"],
    variantsUsed: "h-9 estándar, pl-9 con ícono Search, y barra compuesta h-12 text-lg en Home",
    forcedStylesSummary: "Muy consistente; solo Home desarma el borde para integrarlo dentro del <form> h-12.",
  },
  {
    name: "Select",
    source: "components/ui/select.tsx",
    category: "Formularios y Filtros",
    filesCount: 7,
    instancesCount: 17,
    overridesCount: 9,
    status: "canonical",
    usedIn: ["Catalog", "Datasets Download", "FASTA Generator", "Motif Explorer", "IGV Viewer", "Admin"],
    variantsUsed: "SelectTrigger (h-9 text-sm estándar en toda la web)",
    forcedStylesSummary:
      "Corregidos los h-11 text-base forzados en FASTA y Motif Explorer; ahora solo varían anchos (w-32/w-48) y text-xs en filtros móviles de Catalog. terminal.tsx usa <select> nativo en barra oscura.",
  },
  {
    name: "Textarea, Checkbox, Switch, Slider",
    source: "components/ui/textarea.tsx, checkbox.tsx, switch.tsx, slider.tsx",
    category: "Formularios y Filtros",
    filesCount: 11,
    status: "canonical",
    usedIn: ["FASTA", "About", "Catalog (Checkbox)", "Mix Profiles (Switch & Slider)", "Verified Check/Dialog", "Tutorials StuckHere"],
    variantsUsed: "Estándar Shadcn sin overrides agresivos",
    forcedStylesSummary: "Uso limpio y consistente.",
  },
  {
    name: "Command (Combobox / Buscador filtrable)",
    source: "components/ui/command.tsx",
    category: "Formularios y Filtros",
    filesCount: 3,
    status: "canonical",
    usedIn: ["Tools", "Datasets DownloadPanel", "MixProfilesDemo"],
    variantsUsed: "Dentro de Popover como selector con búsqueda",
    forcedStylesSummary: "En Light mode el ítem seleccionado pinta bg-accent (teal oscuro con texto blanco).",
  },

  // Overlays y Feedback
  {
    name: "Tooltip vs InfoTip vs InfoTooltip",
    source: "ui/tooltip.tsx (12), components/InfoTip.tsx (4), ui/info-tooltip.tsx (1)",
    category: "Overlays y Feedback",
    filesCount: 16,
    status: "forced-override",
    usedIn: ["MarkerView", "Motif Explorer", "Tools", "About", "CommandBlock"],
    variantsUsed: "3 implementaciones superpuestas para íconos (i) de ayuda",
    forcedStylesSummary:
      "InfoTip lee del glosario y usa Tooltip; InfoTooltip cambia automáticamente a Popover en móvil; páginas como MarkerView y About arman Tooltip manual con max-w-xs/sm.",
  },
  {
    name: "Dialog, Sheet & Popover",
    source: "components/ui/dialog.tsx, sheet.tsx, popover.tsx",
    category: "Overlays y Feedback",
    filesCount: 11,
    status: "canonical",
    usedIn: ["GlobalHeader (Popover search)", "Catalog (Sheet filtros móvil)", "DownloadPanel (Dialog)", "Verified IssueDraftDialog", "Admin"],
    variantsUsed: "max-w-2xl / max-w-3xl / max-w-4xl en DialogContent",
    forcedStylesSummary: "Consistentes; solo varían los anchos máximos de Dialog según contenido.",
  },
  {
    name: "Alert vs Callouts manuales",
    source: "components/ui/alert.tsx vs boxes en Verified/Tutorials",
    category: "Overlays y Feedback",
    filesCount: 10,
    status: "manual-html",
    usedIn: ["FASTA Generator (único <Alert>)", "Verified (BoxedText, BoxedList, ConclusionBox, Findings, Banners)"],
    variantsUsed: "<Alert variant='destructive'> (1 uso) vs 6+ estilos de cajas de aviso a mano",
    forcedStylesSummary:
      "Alert casi no se usa porque solo tiene variantes default y destructive; Verified creó cajas teal, amber, red y muted con borde completo o border-l-4.",
  },

  // Código, Tablas y Dominio
  {
    name: "CodeBlock, CommandBlock, TerminalBlock & RecordedTerminal",
    source: "ui/code-block.tsx, ui/command-block.tsx, tutorials/TerminalBlock.tsx, verified/report/terminal.tsx",
    category: "Código, Tablas y Dominio",
    filesCount: 6,
    status: "manual-html",
    usedIn: ["Tools", "HipSTR Tutorial", "Verified Report"],
    variantsUsed: "4 componentes separados para mostrar comandos, código o salidas CLI",
    forcedStylesSummary:
      "CodeBlock y CommandBlock son claros (bg-background border); TerminalBlock usa hex bg-[#0b1419] border-zinc-800; RecordedTerminal usa bg-slate-950 border-slate-800.",
  },
  {
    name: "Table vs KvTable vs #cms-body table",
    source: "ui/table.tsx, verified/report/certificate.tsx, app/globals.css",
    category: "Código, Tablas y Dominio",
    filesCount: 8,
    status: "strhub-pattern",
    usedIn: ["Datasets DownloadPanel", "Admin", "Verified Reports (KvTable & tablas HTML)", "Basics Articles (#cms-body)"],
    variantsUsed: "3 estilos según propósito (datos tabulares, ficha clave-valor, artículo CMS)",
    forcedStylesSummary:
      "Corregido #cms-body table en app/globals.css con var(--border), var(--muted) y var(--background) para funcionar en Light y Dark mode.",
  },
  {
    name: "ToolCardCompact & BackToBasicsCard",
    source: "components/tools/ToolCardCompact.tsx, back-to-basics/BackToBasicsCard.tsx",
    category: "Código, Tablas y Dominio",
    filesCount: 4,
    status: "strhub-pattern",
    usedIn: ["Tools", "MarkerView (comparador)", "Basics"],
    variantsUsed: "ToolCardCompact: 'catalog' (sin borde, gradiente) y 'marker' (con borde compacto)",
    forcedStylesSummary: "Buen ejemplo de componente de dominio parametrizado por variante.",
  },

  // Shadcn instalados sin uso actual
  {
    name: "25 primitivas Shadcn instaladas sin uso (0 imports)",
    source: "components/ui/* (ver detalle abajo)",
    category: "Shadcn Instalado Sin Uso",
    filesCount: 0,
    status: "unused",
    usedIn: [],
    variantsUsed:
      "alert-dialog, aspect-ratio, avatar, breadcrumb, calendar, carousel, chart, context-menu, drawer, dropdown-menu, form, hover-card, input-otp, menubar, pagination, progress, radio-group, resizable, scroll-area, sidebar, skeleton, sonner, toggle, toggle-group, use-mobile",
    forcedStylesSummary:
      "Disponibles en el repo sin referencias actuales (<Skeleton> ya corregido a bg-muted).",
  },
];
