// Unified search index for STRhub
// Combines markers, tools, blog posts, and static pages

import { markers } from "@/lib/catalogMarkers";
import { backToBasicsArticles } from "@/lib/content/backToBasics";
import { getToolsData } from "@/lib/toolsData";
import { translations, type Language } from "@/lib/translations";
import { getNestedTranslation } from "@/lib/translations";

export type SearchIndexItem = {
  type: "marker" | "marker-section" | "tool" | "blog" | "page";
  id: string;
  title: string;
  description: string;
  tags?: string[];
  href: string;
  // For markers: exact name match priority
  exactMatch?: boolean;
  // For marker sections: parent marker ID
  markerId?: string;
};

export function buildSearchIndex(t: (key: string) => string, language: Language = "en"): SearchIndexItem[] {
  const index: SearchIndexItem[] = [];
  const langTranslations = translations[language];

  // 1. Add markers and their sections
  markers.forEach((marker) => {
    // Add main marker entry
    index.push({
      type: "marker",
      id: marker.id,
      title: marker.name,
      description: `${marker.fullName} - ${marker.type} STR on chromosome ${marker.chromosome}`,
      tags: [
        marker.name,
        marker.fullName,
        marker.motif,
        marker.chromosome,
        marker.category,
        marker.type,
      ],
      href: `/marker/${marker.id}`,
      exactMatch: false, // Will be set during search
    });

    // Add marker section entries
    const sections = [
      {
        tab: "overview",
        title: t("marker.tabs.overview"),
        description: t("marker.sections.overview.description"),
        tagsKey: "marker.sections.overview.tags",
      },
      {
        tab: "frequencies",
        title: t("marker.tabs.frequencies"),
        description: t("marker.sections.frequencies.description"),
        tagsKey: "marker.sections.frequencies.tags",
      },
      {
        tab: "variants",
        title: t("marker.variantAlleles"),
        description: t("marker.sections.variants.description"),
        tagsKey: "marker.sections.variants.tags",
      },
      {
        tab: "tools",
        title: t("marker.tabs.tools"),
        description: t("marker.sections.tools.description"),
        tagsKey: "marker.sections.tools.tags",
      },
    ];

    sections.forEach((section) => {
      // Get tags from translations - they're stored as arrays
      const tagsArray = getNestedTranslation(langTranslations, section.tagsKey);
      const tags = Array.isArray(tagsArray) ? tagsArray : [];

      index.push({
        type: "marker-section",
        id: `${marker.id}-${section.tab}`,
        title: `${marker.name} – ${section.title}`,
        description: section.description,
        tags: [
          ...tags,
          marker.name,
          marker.fullName,
          section.title.toLowerCase(),
        ],
        href: `/marker/${marker.id}?tab=${section.tab}`,
        markerId: marker.id,
      });
    });
  });

  // 2. Add tools
  const tools = getToolsData(t);
  tools.forEach((tool) => {
    const tags: string[] = [];
    if (tool.tags) tags.push(...tool.tags);
    if (tool.category) tags.push(tool.category);
    if (tool.language) tags.push(tool.language);
    if (tool.features) tags.push(...tool.features);

    index.push({
      type: "tool",
      id: tool.id || tool.name.toLowerCase().replace(/\s+/g, "-"),
      title: tool.name,
      description: tool.description,
      tags,
      href: "/tools",
    });
  });

  // 3. Add Back to Basics articles (blog)
  backToBasicsArticles.forEach((post) => {
    const slug = post.fields.slug || post.sys.id;
    index.push({
      type: "blog",
      id: post.sys.id,
      title: post.fields.title,
      description: post.fields.summary,
      tags: post.fields.keywords || [],
      href: `/basics/${language}/${slug}`,
    });
  });

  // 4. Add static pages
  const staticPages: Array<{
    id: string;
    title: string;
    description: string;
    tags: string[];
    href: string;
  }> = [
    {
      id: "basics",
      title: t("nav.basics"),
      description: t("home.explore.basics.description"),
      tags: ["basics", "tutorial", "education", "learning", "cram", "bam", "sam"],
      href: "/basics",
    },
    {
      id: "catalog",
      title: t("nav.catalog"),
      description: t("home.explore.catalog.description"),
      tags: ["catalog", "markers", "database", "codis", "str"],
      href: "/catalog",
    },
    {
      id: "datasets",
      title: t("nav.datasets"),
      description: t("datasets.description"),
      tags: ["datasets", "data", "download", "frequencies", "allele", "genotype", "str"],
      href: "/datasets",
    },
    {
      id: "tools",
      title: t("nav.tools"),
      description: t("home.explore.tools.description"),
      tags: ["tools", "pipelines", "hipstr", "longtr", "strspy", "gangstr", "analysis"],
      href: "/tools",
    },
    {
      id: "verified",
      title: t("home.explore.verified.title"),
      description: t("home.explore.verified.description"),
      tags: ["verified", "reproducibility", "audit", "docker", "validation", "ngs", "str"],
      href: "/verified",
    },
    {
      id: "mix-profiles",
      title: t("nav.mixProfiles"),
      description: t("home.explore.mixProfiles.description"),
      tags: ["mixture", "profiles", "simulation", "ce", "ngs", "frequencies"],
      href: "/mix-profiles",
    },
    {
      id: "community",
      title: t("communityHub.getInvolved"),
      description: t("home.explore.communityHub.description"),
      tags: ["community", "discussion", "contribute", "feedback", "github"],
      href: "/about#get-involved",
    },
    {
      id: "projects",
      title: t("nav.projects"),
      description: t("home.explore.projects.description"),
      tags: ["projects", "resources", "research", "genomics", "1000 genomes"],
      href: "/projects",
    },
    {
      id: "about",
      title: t("nav.about"),
      description: t("home.explore.about.description"),
      tags: ["about", "mission", "team", "contact"],
      href: "/about",
    },
    {
      id: "fasta-generator",
      title: t("home.explore.fastaGenerator.title"),
      description: t("home.explore.fastaGenerator.description"),
      tags: ["fasta", "generator", "sequences", "export"],
      href: "/tools/fasta-generator",
    },
    {
      id: "igv-viewer",
      title: t("home.explore.igvViewer.title"),
      description: t("home.explore.igvViewer.description"),
      tags: ["igv", "viewer", "visualization", "genomics"],
      href: "/tools/igv-viewer",
    },
    {
      id: "str-motif-explorer",
      title: t("home.explore.motifExplorer.title"),
      description: t("home.explore.motifExplorer.description"),
      tags: ["motif", "explorer", "str", "repeats"],
      href: "/tools/str-motif-explorer",
    },
    {
      id: "hipstr-tutorial",
      title: `${t("tools.hipstr.title")}: ${t("tools.common.tutorial")}`,
      description: t("tools.tutorials.description"),
      tags: ["hipstr", "tutorial", "genotyping", "vcf", "terminal"],
      href: "/tools/hipstr/tutorial",
    },
  ];

  staticPages.forEach((page) => {
    index.push({
      type: "page",
      id: page.id,
      title: page.title,
      description: page.description,
      tags: page.tags,
      href: page.href,
    });
  });

  return index;
}

