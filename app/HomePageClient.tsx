"use client";

import type React from "react";

import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Database,
  Eye,
  FileText,
  Grid3x3,
  Layers,
  Search,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/language-context";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatIsoDate } from "@/lib/dates";
import { latestUpdate, recentFeatureBadges, SITE_UPDATES } from "@/lib/updates";

type ExploreModule = {
  id: string;
  href: string;
  icon: LucideIcon;
  titleKey: string;
  descriptionKey: string;
};

const CORE_3X3_MODULES: ExploreModule[] = [
  {
    id: "catalog",
    href: "/catalog",
    icon: Database,
    titleKey: "home.explore.catalog.title",
    descriptionKey: "home.explore.catalog.description",
  },
  {
    id: "mixProfiles",
    href: "/mix-profiles",
    icon: Layers,
    titleKey: "home.explore.mixProfiles.title",
    descriptionKey: "home.explore.mixProfiles.description",
  },
  {
    id: "motifExplorer",
    href: "/tools/str-motif-explorer",
    icon: Grid3x3,
    titleKey: "home.explore.motifExplorer.title",
    descriptionKey: "home.explore.motifExplorer.description",
  },
  {
    id: "verified",
    href: "/verified",
    icon: ShieldCheck,
    titleKey: "home.explore.verified.title",
    descriptionKey: "home.explore.verified.description",
  },
  {
    id: "datasets",
    href: "/datasets",
    icon: BarChart3,
    titleKey: "home.explore.datasets.title",
    descriptionKey: "home.explore.datasets.description",
  },
  {
    id: "tools",
    href: "/tools",
    icon: Wrench,
    titleKey: "home.explore.tools.title",
    descriptionKey: "home.explore.tools.description",
  },
  {
    id: "basics",
    href: "/basics",
    icon: BookOpen,
    titleKey: "home.explore.basics.title",
    descriptionKey: "home.explore.basics.description",
  },
  {
    id: "igvViewer",
    href: "/tools/igv-viewer",
    icon: Eye,
    titleKey: "home.explore.igvViewer.title",
    descriptionKey: "home.explore.igvViewer.description",
  },
  {
    id: "fastaGenerator",
    href: "/tools/fasta-generator",
    icon: FileText,
    titleKey: "home.explore.fastaGenerator.title",
    descriptionKey: "home.explore.fastaGenerator.description",
  },
];

function UniformCard({
  item,
  t,
  badge,
}: {
  item: ExploreModule;
  t: (key: string) => string;
  badge: "new" | "updated" | undefined;
}) {
  return (
    <Link href={item.href} className="block h-full">
      <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 bg-gradient-to-br from-card to-card/50 h-full">
        <CardHeader className="h-full flex flex-col justify-start">
          <div className="flex w-full items-start justify-between mb-4">
            <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center shrink-0">
              <item.icon
                className="h-6 w-6 text-primary-foreground"
                aria-hidden
              />
            </div>
            <div className="flex items-center gap-2">
              {badge && (
                <Badge variant={badge === "new" ? "default" : "secondary"}>
                  {t(`updates.badge.${badge}`)}
                </Badge>
              )}
              <ArrowRight
              className="h-4 w-4 mt-1 text-muted-foreground/30 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
              aria-hidden
            />
            </div>
          </div>
          <CardTitle className="group-hover:text-primary transition-colors">
            {t(item.titleKey)}
          </CardTitle>
          <CardDescription className="leading-relaxed">
            {t(item.descriptionKey)}
          </CardDescription>
        </CardHeader>
      </Card>
    </Link>
  );
}

export default function HomePageClient() {
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();
  const { t, language } = useLanguage();

  // The newest update is stated under the search bar. While an update is
  // recent, the card that leads to where it is best seen carries a badge.
  // "Recent" depends on the visitor's date, so it is worked out after hydration.
  const update = latestUpdate(SITE_UPDATES);
  const [badges, setBadges] = useState<Record<string, "new" | "updated">>({});
  useEffect(() => {
    setBadges(recentFeatureBadges(SITE_UPDATES, new Date().toISOString().slice(0, 10)));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="flex flex-col bg-background">
      {/* Hero Section */}
      <section className="relative py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-accent/5 to-secondary/10" />
        <div className="container mx-auto text-center relative z-10">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-balance">
            {t("home.subtitle")}{" "}
            <span className="text-gradient">Short Tandem Repeats</span> (STRs)
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground/80 mb-2 max-w-3xl mx-auto">
            {t("home.tagline")}
          </p>
          <p className="text-base text-muted-foreground/60 mb-10 max-w-2xl mx-auto">
            {t("home.description")}
          </p>

          {/* Search Bar */}
          <div className="max-w-md mx-auto">
            <form
              onSubmit={handleSearch}
              className="flex h-12 w-full min-w-0 items-center gap-2 rounded-md border border-input bg-transparent px-3 shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 dark:bg-input/30"
            >
              <Search
                className="h-4 w-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <Input
                placeholder={t("home.searchPlaceholder")}
                className="h-full min-w-0 w-0 flex-1 basis-0 border-0 bg-transparent px-0 py-0 text-lg shadow-none focus-visible:ring-0 focus-visible:border-transparent md:text-lg truncate"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Button type="submit" className="h-10 shrink-0">
                {t("nav.search")}
              </Button>
            </form>
          </div>

          {update && (
            <p className="mx-auto mt-4 max-w-3xl text-balance text-sm text-muted-foreground">
              {t(`updates.entries.${update.id}.status`).replace(
                "{date}",
                formatIsoDate(update.date, language),
              )}{" "}
              <Link
                href={`/updates#${update.id}`}
                className="whitespace-nowrap font-medium text-primary underline-offset-2 hover:underline"
              >
                {t("updates.changes")}
              </Link>
            </p>
          )}
        </div>
      </section>

      {/* Explore STRhub: single uniform 3x3 grid */}
      <section className="py-16 px-4 bg-muted/30">
        <div className="container mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">
            {t("home.exploreSectionTitle")}
          </h2>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-fr">
            {CORE_3X3_MODULES.map((item) => (
              <UniformCard key={item.id} item={item} t={t} badge={badges[item.href]} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
