"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Grid3x3, Settings } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/page-title";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLanguage } from "@/contexts/language-context";
import { translations } from "@/lib/translations";
import {
  FSSG_MARKERS,
  DISPLAY_MARKERS,
  FSSG_SOURCE,
  markerClass,
  referenceNameOf,
} from "./data/fssgData";
import { MotifStructure } from "./components/MotifStructure";
import { HARMONIZED_NOMENCLATURE } from "@/lib/nomenclatureHarmonization";
import { InfoTip } from "@/components/InfoTip";
import { useTrackEvent } from "@/hooks/use-track-event";
import variantCounts from "@/data/fssg_variant_counts.json";
import { fssgVariantsAnchor, markerIdOfFssgLocus } from "@/lib/fssgMarkerPages";

const VARIANT_COUNTS = variantCounts.counts as Record<string, number>;

// Read a nested string from the active locale, falling back to English.
function useStrings() {
  const { language } = useLanguage();
  const en = translations.en.motifExplorerPage as Record<string, unknown>;
  const loc = (
    translations[language] as { motifExplorerPage?: Record<string, unknown> }
  ).motifExplorerPage;
  return (path: string): string => {
    const get = (obj: Record<string, unknown> | undefined) =>
      path
        .split(".")
        .reduce<unknown>(
          (cur, key) =>
            cur && typeof cur === "object"
              ? (cur as Record<string, unknown>)[key]
              : undefined,
          obj,
        );
    return (get(loc) as string) ?? (get(en) as string) ?? path;
  };
}

const GROUP_LABEL: Record<string, string> = {
  autosomal: "Autosomal",
  x: "X-STR",
  y: "Y-STR",
};

export default function MotifExplorerPage() {
  const t = useStrings();
  const [selectedMarkerId, setSelectedMarkerId] = useState<string>("CSF1PO");
  // A ?marker= value that is not in the list: say so instead of silently
  // showing the default marker.
  const [unknownMarker, setUnknownMarker] = useState<string | null>(null);
  const track = useTrackEvent();
  const selectMarker = (id: string, source: "selector" | "link") => {
    setSelectedMarkerId(id);
    setUnknownMarker(null);
    track("motif_explorer_marker_select", {
      marker: id,
      marker_class: markerClass(id),
      source,
    });
  };

  // Marker pages link here with ?marker=<name>. Read it after mount rather
  // than with useSearchParams, which would turn this statically rendered page
  // into a client-only one.
  const arrivalRead = useRef(false);
  useEffect(() => {
    // Once, even when development mounts the page twice.
    if (arrivalRead.current) return;
    arrivalRead.current = true;
    const requested = new URLSearchParams(window.location.search).get("marker");
    if (!requested) return;
    const strip = (name: string) => name.toLowerCase().replace(/[\s_-]/g, "");
    const match = DISPLAY_MARKERS.find((m) => strip(m) === strip(requested));
    if (match) selectMarker(match, "link");
    else setUnknownMarker(requested.slice(0, 40));
    // Only on arrival: later choices come from the selector.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const marker = FSSG_MARKERS[selectedMarkerId];

  // D6S474 and DYS612 carry the same cited designation note as their marker page.
  const { t: translate } = useLanguage();
  const noteId = selectedMarkerId.toLowerCase().replace(/[\s_-]/g, "");
  const nomenclatureNote = HARMONIZED_NOMENCLATURE.has(noteId)
    ? translate(`marker.nomenclatureNotes.${noteId}`)
    : undefined;

  // Group markers for the selector.
  const grouped = useMemo(() => {
    const groups: Record<string, string[]> = { autosomal: [], x: [], y: [] };
    DISPLAY_MARKERS.forEach((m) => groups[markerClass(m)].push(m));
    return groups;
  }, []);

  const structureStrings = {
    ceLabel: t("marker.ce"),
    minimumRangeLabel: t("marker.minimumRange"),
    canonicalTitle: t("canonical.title"),
    canonicalAltForms: t("canonical.altForms"),
    canonicalTemplateNote: t("canonical.templateNote"),
    canonicalSubtitle: t("canonical.subtitle"),
    referenceBadge: t("canonical.referenceBadge"),
    variantSubst: t("canonical.variantSubst"),
    variantDel: t("canonical.variantDel"),
    variantBefore: t("canonical.variantBefore"),
    variantAfter: t("canonical.variantAfter"),
    variantIupac: t("canonical.variantIupac"),
    variantFrequency: t("canonical.variantFrequency"),
    referenceNameLabel: t("canonical.referenceNameLabel"),
    referenceNameSource: t("canonical.referenceNameSource"),
    referenceFitsForm: t("canonical.referenceFitsForm"),
    referenceFitsOnlyForm: t("canonical.referenceFitsOnlyForm"),
    historicalTitle: t("historical.title"),
    historicalNone: t("historical.none"),
    historicalNote: t("historical.note"),
    sequenceTitle: t("sequence.title"),
    flankMotifLabel: t("sequence.flankMotifLabel"),
    updateNote: t("sequence.updateNote"),
    variableBlockTooltip: t("sequence.variableBlockTooltip"),
    fixedBlockTooltip: t("sequence.fixedBlockTooltip"),
    flank5Tooltip: t("sequence.flank5Tooltip"),
    flank3Tooltip: t("sequence.flank3Tooltip"),
    strnamingNote: t("sequence.strnamingNote"),
    gridAgrees: t("sequence.gridAgrees"),
    gridDiffers: t("sequence.gridDiffers"),
    noFlank5: t("sequence.noFlank5"),
    noFlank3: t("sequence.noFlank3"),
    hoverHint: t("sequence.hoverHint"),
    detailsSummary: t("sequence.detailsSummary"),
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/40">
      <div className="container mx-auto px-4 py-8 space-y-6">
        <div className="mb-6">
          <PageTitle title={t("title")} description={t("subtitle")} />
        </div>

        <div>
          <div className="grid gap-6 lg:grid-cols-[30%_70%]">
            {/* Configuration */}
            <Card className="border-0 bg-card/70 shadow-lg backdrop-blur-sm">
              <CardHeader className="space-y-1.5 pb-4">
                <CardTitle className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
                  <Settings className="h-5 w-5" />
                  {t("configuration.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6 pt-0">
                <div className="space-y-2">
                  <Label>
                    {t("configuration.markerLabel")}
                  </Label>
                  <Select
                    value={selectedMarkerId}
                    onValueChange={(id) => selectMarker(id, "selector")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(["autosomal", "x", "y"] as const).map((g) =>
                        grouped[g].length ? (
                          <div key={g}>
                            <div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              {GROUP_LABEL[g]}
                            </div>
                            {grouped[g].map((m) => (
                              <SelectItem
                                key={m}
                                value={m}
                              >
                                {m}
                              </SelectItem>
                            ))}
                          </div>
                        ) : null,
                      )}
                    </SelectContent>
                  </Select>
                  {unknownMarker ? (
                    <p role="status" className="text-sm text-muted-foreground">
                      {t("configuration.unknownMarker").replace("{marker}", unknownMarker)}
                    </p>
                  ) : null}
                </div>

                <div className="border-t pt-4">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {t("help.general")}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {t("scientificNote")}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2 text-sm text-muted-foreground">
                    <span className="italic">
                      {t("sourceLabel")}:{" "}
                      {t("sourceValue")
                        .replace("{version}", FSSG_SOURCE.version)
                        .replace("{publisher}", FSSG_SOURCE.publisher)
                        .replace("{file}", FSSG_SOURCE.file)}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                    >
                      <a
                        href={FSSG_SOURCE.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t("sourceButtonLabel")}
                      </a>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Visualization */}
            <Card className="border-0 bg-card/70 shadow-lg backdrop-blur-sm">
              <CardHeader className="space-y-1.5 pb-2">
                <CardTitle className="text-2xl font-semibold tracking-tight">
                  {t("visualizationTitle").replace(
                    "{marker}",
                    selectedMarkerId,
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-8 pt-2">
                {marker ? (
                  <>
                    <MotifStructure
                      marker={marker}
                      strings={structureStrings}
                      nomenclatureNote={nomenclatureNote}
                      referenceName={referenceNameOf(selectedMarkerId)}
                    />
                    {VARIANT_COUNTS[selectedMarkerId] && markerIdOfFssgLocus(selectedMarkerId) ? (
                      <div className="space-y-2 border-t pt-4">
                        <h3 className="text-base font-semibold text-foreground">
                          {t("variants.title")}
                        </h3>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {t("variants.description")
                            .replace("{count}", String(VARIANT_COUNTS[selectedMarkerId]))
                            .replace("{marker}", selectedMarkerId)
                            .replace("{gnomad}", variantCounts.gnomad)}
                        </p>
                        <Button variant="outline" size="sm" asChild>
                          <Link
                            href={`/marker/${markerIdOfFssgLocus(selectedMarkerId)}#${fssgVariantsAnchor(selectedMarkerId)}`}
                          >
                            {t("variants.button").replace("{marker}", selectedMarkerId)}
                          </Link>
                        </Button>
                      </div>
                    ) : null}
                    <div className="flex items-start gap-1.5 border-t pt-4 text-sm leading-relaxed text-muted-foreground">
                      <span>{t("kits.note")}</span>
                      <InfoTip term="kitRange" />
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-center text-base text-muted-foreground">
                    <Grid3x3 className="mx-auto mb-4 h-12 w-12 opacity-50" />
                    <p>{t("configuration.emptyState")}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
