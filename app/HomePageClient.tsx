"use client";

import type React from "react";

import {
  Search,
  Database,
  BarChart3,
  FileText,
  Eye,
  Globe2,
  BookOpen,
  Users,
  Wrench,
  Heart,
  Layers,
  Beaker,
  Grid3x3,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/contexts/language-context";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePageClient() {
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();
  const { t } = useLanguage();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="min-h-screen bg-background">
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
        </div>
      </section>

      {/* Explore STRhub Section */}
      <section className="py-16 px-4 bg-muted/30">
        <div className="container mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">
            {t("home.exploreSectionTitle")}
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* 1. Foundations */}
            <Link href="/basics">
              <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 bg-gradient-to-br from-card to-card/50 h-full">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                    <BookOpen className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <CardTitle>{t("home.explore.basics.title")}</CardTitle>
                  <CardDescription>
                    {t("home.explore.basics.description")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>

            {/* 2. Catalog */}
            <Link href="/catalog">
              <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 bg-gradient-to-br from-card to-card/50 h-full">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                    <Database className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <CardTitle>{t("home.explore.catalog.title")}</CardTitle>
                  <CardDescription>
                    {t("home.explore.catalog.description")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>

            {/* 3. Mix Profiles - NEW */}
            <Link href="/mix-profiles">
              <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 bg-gradient-to-br from-card to-card/50 h-full">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                    <Layers className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <CardTitle>{t("home.explore.mixProfiles.title")}</CardTitle>
                  <CardDescription>
                    {t("home.explore.mixProfiles.description")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>

            {/* 4. Tools & Pipelines */}
            <Link href="/tools">
              <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 bg-gradient-to-br from-card to-card/50 h-full">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                    <Wrench className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <CardTitle>{t("home.explore.tools.title")}</CardTitle>
                  <CardDescription>
                    {t("home.explore.tools.description")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>

            {/* 5. STRhub Verified */}
            <Link href="/verified">
              <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 bg-gradient-to-br from-card to-card/50 h-full">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                    <ShieldCheck className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <CardTitle>{t("home.explore.verified.title")}</CardTitle>
                  <CardDescription>
                    {t("home.explore.verified.description")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>

            {/* 5. FASTA Generator */}
            <Link href="/tools/fasta-generator">
              <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 bg-gradient-to-br from-card to-card/50 h-full">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                    <FileText className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <CardTitle>
                    {t("home.explore.fastaGenerator.title")}
                  </CardTitle>
                  <CardDescription>
                    {t("home.explore.fastaGenerator.description")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>

            {/* 6. IGV Viewer */}
            <Link href="/tools/igv-viewer">
              <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 bg-gradient-to-br from-card to-card/50 h-full">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                    <Eye className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <CardTitle>{t("home.explore.igvViewer.title")}</CardTitle>
                  <CardDescription>
                    {t("home.explore.igvViewer.description")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>

            {/* 7. Projects */}
            <Link href="/projects">
              <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 bg-gradient-to-br from-card to-card/50 h-full">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                    <Globe2 className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <CardTitle>{t("home.explore.projects.title")}</CardTitle>
                  <CardDescription>
                    {t("home.explore.projects.description")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>

            {/* 8. STR Motif Explorer */}
            <Link href="/tools/str-motif-explorer">
              <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 bg-gradient-to-br from-card to-card/50 h-full">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                    <Grid3x3 className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <CardTitle>{t("home.explore.motifExplorer.title")}</CardTitle>
                  <CardDescription>
                    {t("home.explore.motifExplorer.description")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>

            {/* 9. About */}
            <Link href="/about">
              <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 bg-gradient-to-br from-card to-card/50 h-full">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                    <Heart className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <CardTitle>{t("home.explore.about.title")}</CardTitle>
                  <CardDescription>
                    {t("home.explore.about.description")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          </div>
        </div>
      </section>

      {/* Platform Features */}
      <section className="py-16 px-4">
        <div className="container mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">
            {t("home.featuresSectionTitle")}
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* 1. Integrated STR Database */}
            <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-card to-card/50 h-full">
              <CardHeader>
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                  <Database className="h-6 w-6 text-primary-foreground" />
                </div>
                <CardTitle>
                  {t("home.features.integratedDatabase.title")}
                </CardTitle>
                <CardDescription>
                  {t("home.features.integratedDatabase.description")}
                </CardDescription>
              </CardHeader>
            </Card>

            {/* 2. Visualization Suite */}
            <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-card to-card/50 h-full">
              <CardHeader>
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                  <BarChart3 className="h-6 w-6 text-primary-foreground" />
                </div>
                <CardTitle>
                  {t("home.features.visualizationSuite.title")}
                </CardTitle>
                <CardDescription>
                  {t("home.features.visualizationSuite.description")}
                </CardDescription>
              </CardHeader>
            </Card>

            {/* 3. Mixture Simulation Engine */}
            <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-card to-card/50 h-full">
              <CardHeader>
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                  <Beaker className="h-6 w-6 text-primary-foreground" />
                </div>
                <CardTitle>
                  {t("home.features.mixtureSimulation.title")}
                </CardTitle>
                <CardDescription>
                  {t("home.features.mixtureSimulation.description")}
                </CardDescription>
              </CardHeader>
            </Card>

            {/* 4. FASTA & Metadata Generator */}
            <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-card to-card/50 h-full">
              <CardHeader>
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                  <FileText className="h-6 w-6 text-primary-foreground" />
                </div>
                <CardTitle>{t("home.features.fastaMetadata.title")}</CardTitle>
                <CardDescription>
                  {t("home.features.fastaMetadata.description")}
                </CardDescription>
              </CardHeader>
            </Card>

            {/* 5. Educational Resources */}
            <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-card to-card/50 h-full">
              <CardHeader>
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                  <BookOpen className="h-6 w-6 text-primary-foreground" />
                </div>
                <CardTitle>
                  {t("home.features.educationalResources.title")}
                </CardTitle>
                <CardDescription>
                  {t("home.features.educationalResources.description")}
                </CardDescription>
              </CardHeader>
            </Card>

            {/* 6. Community & Collaboration */}
            <Link href="/about#get-involved">
              <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 bg-gradient-to-br from-card to-card/50 h-full">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                    <Users className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <CardTitle>
                    {t("home.features.communityCollaboration.title")}
                  </CardTitle>
                  <CardDescription>
                    {t("home.features.communityCollaboration.description")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
