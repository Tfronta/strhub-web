"use client";

import { useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { BookOpen, ChevronRight, ExternalLink, Eye, Info } from "lucide-react";
import { IGV_MARKERS } from "./markers";
import { useLanguage } from "@/contexts/language-context";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

// ── IGV sample-data URL configuration ─────────────────────────────────
//
// BAM/BAI files are hosted on GitHub Releases (tag 0.1).
// The browser cannot fetch them directly because GitHub does not send
// the Access-Control-Allow-Origin header (CORS).
//
// To work around this, every request is routed through /api/igv-proxy,
// a same-origin streaming proxy that:
//   - Forwards the Range header from the browser to GitHub
//   - Returns the upstream 206 Partial Content status and Content-Range
//   - Streams the response body (no full-file buffering)
//
// This allows IGV.js to perform efficient byte-range reads of BAM/BAI
// files without downloading them in their entirety.
// ──────────────────────────────────────────────────────────────────────

const IGV_RELEASES_BASE =
  "https://github.com/Tfronta/strhub-demo-data/releases/download/0.1";

/** Build the proxied BAM URL for a given sample ID. */
function getBamUrl(sampleId: string): string {
  const remote = `${IGV_RELEASES_BASE}/${sampleId}_primary.bam`;
  return `/api/igv-proxy?url=${encodeURIComponent(remote)}`;
}

/** Build the proxied BAI (index) URL for a given sample ID. */
function getBaiUrl(sampleId: string): string {
  const remote = `${IGV_RELEASES_BASE}/${sampleId}_primary.bam.bai`;
  return `/api/igv-proxy?url=${encodeURIComponent(remote)}`;
}
// ──────────────────────────────────────────────────────────────────────

export default function IgvViewerPage() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const [igvLoaded, setIgvLoaded] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const igvContainerRef = useRef<HTMLDivElement | null>(null);

  const markers = IGV_MARKERS;

  const markerParam = searchParams?.get("marker")?.toLowerCase() ?? "";
  const validMarkerId =
    markerParam && markers.some((m) => m.id === markerParam) ? markerParam : "";
  const [selectedMarker, setSelectedMarker] = useState(validMarkerId);
  const selectedBuild = "hg38";
  const [selectedSample, setSelectedSample] = useState<string>("HG00097");

  const SAMPLES: Record<string, { label: string; bam: string; bai: string }> = {
    HG00097: {
      label: "HG00097 (1000G)",
      bam: getBamUrl("HG00097"),
      bai: getBaiUrl("HG00097"),
    },
    HG00145: {
      label: "HG00145 (1000G)",
      bam: getBamUrl("HG00145"),
      bai: getBaiUrl("HG00145"),
    },
    HG00263: {
      label: "HG00263 (1000G)",
      bam: getBamUrl("HG00263"),
      bai: getBaiUrl("HG00263"),
    },
    HG00372: {
      label: "HG00372 (1000G)",
      bam: getBamUrl("HG00372"),
      bai: getBaiUrl("HG00372"),
    },
    HG01063: {
      label: "HG01063 (1000G)",
      bam: getBamUrl("HG01063"),
      bai: getBaiUrl("HG01063"),
    },
  };

  const launchIGV = async () => {
    if (!selectedMarker || !igvContainerRef.current) return;
    const marker = markers.find((m) => m.id === selectedMarker);
    if (!marker) return;
    const [start, end] = marker.position.split("-");
    const locus = `chr${marker.chromosome}:${start}-${end}`;

    const buildTrackOptions = (
      bamUrl: string,
      baiUrl: string,
      label: string,
    ): any => ({
      genome: selectedBuild,
      locus,
      showNavigation: true,
      showRuler: true,
      // igv.js sends any name typed in its search box that it cannot resolve
      // locally to igv.org/genomes/locus.php. Coordinates still work offline.
      search: false,
      tracks: [
        {
          name: `${label} — STRhub demo`,
          type: "alignment",
          format: "bam",
          url: bamUrl,
          indexURL: baiUrl,
          height: 720,
          displayMode: "EXPANDED",
          showAllBases: true,
          samplingDepth: 0,
          samplingWindowSize: 0,
          visibilityWindow: 100000,
        },
      ],
    });

    try {
      const mod: any = await import("igv/dist/igv.esm.js");
      const igv = (mod?.default ?? mod) as any;
      try {
        igv.removeAllBrowsers?.();
      } catch {}

      const sample = SAMPLES[selectedSample];
      const options = buildTrackOptions(sample.bam, sample.bai, sample.label);

      await igv.createBrowser(igvContainerRef.current, options);
      setIgvLoaded(true);
    } catch (e) {
      console.error("[IGV] error", e);
      alert(t("tools.igvViewer.igvErrorAlert"));
    }
  };

  // Two different actions: "Load reads" draws the selected 1000 Genomes
  // sample's alignments in the embedded viewer; UCSC opens the GRCh38
  // reference region (no sample reads) in a new tab, so it is a real link.
  const selected = markers.find((m) => m.id === selectedMarker) ?? null;
  const ucscUrl = selected
    ? `https://genome.ucsc.edu/cgi-bin/hgTracks?db=hg38&position=chr${selected.chromosome}:${selected.position}`
    : null;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 md:px-0 py-8 space-y-6">
        <div>
          <div className="mb-6">
            <h1 className="text-3xl font-bold mb-2 tracking-tight">
              {t("tools.igvViewer.pageTitle")}
            </h1>
            <p className="text-lg text-muted-foreground text-pretty">
              {t("tools.igvViewer.pageSubtitle")}
            </p>
          </div>

          {/* Controls bar */}
          <Card className="mb-6">
            <CardContent className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                {/* Marker */}
                <div className="space-y-1">
                  <Label htmlFor="igv-marker">{t("tools.igvViewer.strMarker")}</Label>
                  <Select
                    value={selectedMarker}
                    onValueChange={setSelectedMarker}
                  >
                    <SelectTrigger id="igv-marker">
                      <SelectValue placeholder={t("tools.igvViewer.selectMarker")} />
                    </SelectTrigger>
                    <SelectContent className="max-h-80">
                      {markers.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name} (Chr {m.chromosome})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Sample */}
                <div className="space-y-1">
                  <Label htmlFor="igv-sample">{t("tools.igvViewer.sample")}</Label>
                  <Select
                    value={selectedSample}
                    onValueChange={setSelectedSample}
                  >
                    <SelectTrigger id="igv-sample">
                      <SelectValue placeholder={t("tools.igvViewer.selectSample")} />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(SAMPLES).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Actions */}
                <div className="flex md:block gap-2">
                  <Button
                    onClick={launchIGV}
                    className="w-full"
                    disabled={!selected}
                    aria-label={
                      selected
                        ? t("tools.igvViewer.launchIgvAria", {
                            sample: selectedSample,
                            marker: selected.name,
                          })
                        : undefined
                    }
                  >
                    <svg
                      className="h-4 w-4 mr-2"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    {t("tools.igvViewer.launchIgv")}
                  </Button>
                  {selected && ucscUrl ? (
                    <Button asChild variant="outline" className="w-full">
                      <a
                        href={ucscUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t("tools.igvViewer.openUcscAria", {
                          marker: selected.name,
                        })}
                      >
                        {t("tools.igvViewer.openUcsc")}
                        <ExternalLink aria-hidden="true" className="h-4 w-4 ml-2" />
                      </a>
                    </Button>
                  ) : (
                    <Button variant="outline" className="w-full" disabled>
                      {t("tools.igvViewer.openUcsc")}
                      <ExternalLink aria-hidden="true" className="h-4 w-4 ml-2" />
                    </Button>
                  )}
                </div>
              </div>

              {/* How to read IGV — single collapsible with two panels */}
              <Collapsible
                open={helpOpen}
                onOpenChange={setHelpOpen}
                className="mt-4 border-t pt-3"
              >
                <CollapsibleTrigger
                  aria-expanded={helpOpen}
                  // Both visible texts, separated: the old name ran them together
                  // ("…IGV viewShow guide").
                  aria-label={`${t("tools.igvHelp.sectionTitle")}. ${
                    helpOpen ? t("tools.igvHelp.hide") : t("tools.igvHelp.show")
                  }`}
                  className="group flex w-full items-center justify-between gap-3 rounded-md border border-dashed border-primary/40 bg-primary/5 px-3 py-2.5 text-left transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="flex items-center gap-2">
                    {/* Disclosure chevron on the left: rotates to point down when open. */}
                    <ChevronRight
                      aria-hidden
                      className={`h-4 w-4 shrink-0 text-primary transition-transform duration-200 ${
                        helpOpen ? "rotate-90" : ""
                      }`}
                    />
                    <BookOpen aria-hidden className="h-4 w-4 shrink-0 text-primary" />
                    <span className="text-sm font-semibold">
                      {t("tools.igvHelp.sectionTitle")}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-primary underline-offset-4 group-hover:underline">
                    {helpOpen ? t("tools.igvHelp.hide") : t("tools.igvHelp.show")}
                  </span>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3">
                    {/* Left — How to read */}
                    <div className="border rounded-md p-3 space-y-3 text-sm text-muted-foreground">
                      <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                        <Info className="h-3.5 w-3.5 shrink-0" />
                        {t("tools.igvHelp.howToRead")}
                      </h4>
                      <ul className="list-disc pl-5 space-y-1">
                        <li>{t("tools.igvHelp.readAligned")}</li>
                        <li>{t("tools.igvHelp.stackedReads")}</li>
                        <li>{t("tools.igvHelp.coloredBases")}</li>
                        <li>{t("tools.igvHelp.zoomIn")}</li>
                      </ul>

                      <div>
                        <h4 className="text-sm font-semibold text-foreground mb-1">
                          {t("tools.igvHelp.commonPatterns")}
                        </h4>
                        <ul className="list-disc pl-5 space-y-1">
                          <li>{t("tools.igvHelp.insertion")}</li>
                          <li>{t("tools.igvHelp.deletion")}</li>
                          <li>{t("tools.igvHelp.clickRead")}</li>
                        </ul>
                      </div>
                    </div>

                    {/* Right — CE vs IGV */}
                    <div className="border rounded-md p-3 space-y-3 text-sm text-muted-foreground">
                      <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                        <Eye className="h-3.5 w-3.5 shrink-0" />
                        {t("tools.igvHelp.ceVsIgvTitle")}
                      </h4>

                      <div>
                        <h4 className="text-sm font-semibold text-foreground mb-1">
                          {t("tools.igvHelp.ceTitle")}
                        </h4>
                        <ul className="list-disc pl-5 space-y-1">
                          <li>{t("tools.igvHelp.cePeaks")}</li>
                          <li>{t("tools.igvHelp.ceNoReads")}</li>
                        </ul>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-foreground mb-1">
                          {t("tools.igvHelp.igvTitle")}
                        </h4>
                        <ul className="list-disc pl-5 space-y-1">
                          <li>{t("tools.igvHelp.igvSingleRead")}</li>
                          <li>{t("tools.igvHelp.igvInferred")}</li>
                          <li>{t("tools.igvHelp.igvIndels")}</li>
                        </ul>
                      </div>

                      <p className="text-sm font-medium text-foreground">
                        {t("tools.igvHelp.keySentence")}
                      </p>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </CardContent>
          </Card>

          {/* Viewer */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{t("tools.igvViewer.viewerTitle")}</CardTitle>
                {/* Viewer state, announced to assistive tech when it changes. */}
                <span
                  role="status"
                  aria-live="polite"
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    igvLoaded
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                      : "border-border bg-muted text-muted-foreground"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`h-1.5 w-1.5 rounded-full ${
                      igvLoaded ? "bg-emerald-500" : "bg-muted-foreground/60"
                    }`}
                  />
                  {t("tools.igvViewer.igvStatusLabel")}{" "}
                  {igvLoaded
                    ? t("tools.igvViewer.igvStatusReady")
                    : t("tools.igvViewer.igvStatusIdle")}
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="border rounded-xl overflow-visible">
                <div
                  ref={igvContainerRef}
                  className="w-full h-[820px] md:h-[950px]"
                />
              </div>
              <div className="px-6 pt-3 text-xs md:text-sm text-muted-foreground border-t bg-muted/30">
                <p className="font-semibold text-foreground mb-1">
                  {t("tools.igvViewer.dataIntegration")}
                </p>
                <p>
                  {t("tools.igvViewer.dataIntegrationPre")}{" "}
                  <strong>IGV</strong>{" "}
                  <a
                    href="https://github.com/igvteam/igv.js"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-primary"
                  >
                    (github.com/igvteam/igv.js)
                  </a>{" "}
                  {t("tools.igvViewer.dataIntegrationMid")}{" "}
                  <strong>{t("tools.igvViewer.genomesLabel")}</strong>{" "}
                  <a
                    href="https://www.internationalgenome.org/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-primary"
                  >
                    (internationalgenome.org)
                  </a>
                  . {t("tools.igvViewer.dataIntegrationPost")}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
