// app/sections/mix-profiles/MixProfilesDemo.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTrackEvent } from "@/hooks/use-track-event";
import {
  DEFAULT_AT,
  DEFAULT_IT,
  demoCatalog,
  cePeaksToNGSRowsWithSeq,
  sampleOptions,
  LOCI_ORDER,
  LOCI_NOT_OFFERED,
  type LocusId,
  type SampleId,
  type ContributorInput,
  type Peak,
  getTrueGenotype,
} from "./data";
import { isNoCall } from "./data/ngs-haplotypes";

import { simulateCECore } from "./utils/mix-model";

import CEChart from "./charts/CEChart";
import NGSChart from "./charts/NGSChart";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ArrowRight, Check, ChevronsUpDown, Info } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/language-context";
import { renderBold } from "@/lib/i18n/renderBold";
import { Button } from "@/components/ui/button";

/* ------------------------ helpers ------------------------ */
function parseNum(x: string | number): number {
  if (typeof x === "number") return x;
  const m = String(x).match(/\d+(\.\d+)?/);
  return m ? Number(m[0]) : NaN;
}

/**
 * Compute CE-equivalent peak area for each peak.
 *
 * The value is CE-equivalent in magnitude only: we do not numerically integrate
 * the drawn trace. The visual trace uses a very narrow synthetic sigma (0.04
 * allele units) to keep microvariants visually distinct; trapezoidal integration
 * of that curve would yield areas ~100× smaller than real CE instruments.
 *
 * Real CE instruments report area ≈ height × peak-width-in-time, giving an
 * area/height ratio of roughly 3.5–5.0 for typical conditions (Butler, 2015).
 * We use a constant scale factor (CE_AREA_HEIGHT_RATIO = 4.25, within that
 * range) so the displayed area matches what a forensic analyst would expect
 * from a real electropherogram.
 *
 * Formula: area = peak.rfu * CE_AREA_HEIGHT_RATIO.
 */
const CE_AREA_HEIGHT_RATIO = 4.25; // typical real-instrument area/height ratio (Butler, 2015)

function computePeakAreas(
  peaks: Array<{ allele: number | string; rfu: number }>,
): Map<number, number> {
  const areas = new Map<number, number>();

  for (const peak of peaks) {
    const mu = parseNum(peak.allele);
    if (Number.isNaN(mu)) continue;
    areas.set(mu, peak.rfu * CE_AREA_HEIGHT_RATIO);
  }

  return areas;
}

// electroferograma (suma de gaussianas)
function makeCETrace(peaks: Peak[]) {
  if (!peaks.length) return [];
  // usar SOLO true / dropout para la curva
  const truePeaks = peaks.filter((p) => p.kind !== "stutter");

  if (!truePeaks.length) return [];

  const nums = truePeaks
    .map((p) => parseNum(String(p.allele)))
    .filter((n) => !Number.isNaN(n));
  const minA = Math.min(...nums) - 1;
  const maxA = Math.max(...nums) + 1;

  const step = 0.01;
  const sigma = 0.04; // narrower peaks so microvariants (e.g. 14 vs 14.2) stay distinct

  const out: { allele: number; rfu: number }[] = [];
  for (let x = minA; x <= maxA; x = +(x + step).toFixed(5)) {
    let y = 0;
    for (const p of truePeaks) {
      const mu = parseNum(String(p.allele));
      if (Number.isNaN(mu)) continue;
      const A = p.rfu;
      const g = Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2));
      y += A * g;
    }
    out.push({ allele: x, rfu: y });
  }
  return out;
}

function makeCETraceByKind(peaks: Peak[], kind: Peak["kind"]) {
  const subset = peaks.filter((p) => p.kind === kind);
  if (!subset.length) return [];
  const nums = subset
    .map((p) => parseNum(String(p.allele)))
    .filter((n) => !Number.isNaN(n));
  const minA = Math.min(...nums) - 1;
  const maxA = Math.max(...nums) + 1;
  const step = 0.01;
  const sigma = 0.04; // narrower peaks so microvariants (e.g. 14 vs 14.2) stay distinct

  const out: { allele: number; rfu: number }[] = [];
  for (let x = minA; x <= maxA; x = +(x + step).toFixed(5)) {
    let y = 0;
    for (const p of subset) {
      const mu = parseNum(String(p.allele));
      const A = p.rfu;
      const g = Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2));
      y += A * g;
    }
    out.push({ allele: x, rfu: y });
  }
  return out;
}

/* ------------------------ tipos locales ------------------------ */
type ContributorState = {
  label: "A" | "B" | "C";
  sampleId: SampleId | null;
  proportion: number;
};

export type MixturePresetKey = "stutterMinor" | "stutterAmbiguity" | "lowMinor" | "overlap" | "triallelic";

type MixturePresetConfig = {
  locus: string;
  contributorA: string | null;
  contributorB: string | null;
  contributorC: string | null;
  mixture: { A: number; B: number; C: number };
  AT: number;
  ST: number;
  degradationK: number;
  noiseBase: number;
  stutterLevel: number;
};

const MIXTURE_PRESETS: Record<MixturePresetKey, MixturePresetConfig> = {
  stutterMinor: {
    locus: "D7S820",
    contributorA: "HG00145",
    contributorB: "HG02944",
    contributorC: null,
    mixture: { A: 90, B: 10, C: 0 },
    AT: 80,
    ST: 170,
    degradationK: 0.021,
    noiseBase: 25,
    stutterLevel: 1.9,
  },
  stutterAmbiguity: {
    locus: "D13S317",
    contributorA: "HG00097",   // D13S317 [11, 14]
    contributorB: "HG00145",   // D13S317 [10, 13] — both alleles at −1 stutter positions
    contributorC: null,
    mixture: { A: 90, B: 10, C: 0 },
    AT: 30,
    ST: 120,
    degradationK: 0.005,
    noiseBase: 15,
    stutterLevel: 1.8,
  },
  lowMinor: {
    locus: "CSF1PO",
    contributorA: "HG02944",
    contributorB: "HG00372",
    contributorC: null,
    mixture: { A: 80, B: 20, C: 0 },
    AT: 80,
    ST: 170,
    degradationK: 0.015,
    noiseBase: 25,
    stutterLevel: 2.0,
  },
  overlap: {
    locus: "D10S1248",
    contributorA: "HG00145",
    contributorB: "HG02944",
    contributorC: null,
    mixture: { A: 50, B: 50, C: 0 },
    AT: 80,
    ST: 160,
    degradationK: 0.01,
    noiseBase: 25,
    stutterLevel: 1.2,
  },
  triallelic: {
    locus: "TPOX",
    contributorA: "SYN_TRI01",   // TPOX [8, 9, 11] — triallelic, single-source
    contributorB: null,
    contributorC: null,
    mixture: { A: 100, B: 0, C: 0 },
    AT: 50,
    ST: 150,
    degradationK: 0.005,
    noiseBase: 15,
    stutterLevel: 1.0,
  },
};

type MixProfilesDemoProps = {
  onPresetSelect?: (preset: MixturePresetKey) => void;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function normalizeContributors(
  list: ContributorState[],
  lockedLabel?: ContributorState["label"]
): ContributorState[] {
  const updated = list.map((c) => ({
    ...c,
    proportion: Number.isFinite(c.proportion) ? clamp(c.proportion, 0, 100) : 0,
  }));

  const active = updated.filter((c) => c.sampleId);
  if (active.length === 0)
    return updated.map((c, idx) => ({
      ...c,
      proportion: idx === 0 ? 100 : 0,
    }));

  if (active.length === 1)
    return updated.map((c) => ({
      ...c,
      proportion: c.label === active[0].label ? 100 : 0,
    }));

  const anchor = active.find((c) => c.label === lockedLabel) ?? active[0];
  const desired = 100;
  const anchorValue = clamp(
    updated.find((c) => c.label === anchor.label)?.proportion ??
      desired / active.length,
    0,
    desired
  );

  const otherLabels = active
    .filter((c) => c.label !== anchor.label)
    .map((c) => c.label);

  const remainingCapacity = Math.max(desired - anchorValue, 0);
  const otherSum = otherLabels.reduce((sum, label) => {
    const entry = updated.find((c) => c.label === label);
    return sum + (entry ? Math.max(entry.proportion, 0) : 0);
  }, 0);

  const next = updated.map((c) => {
    if (!c.sampleId) return { ...c, proportion: 0 };
    if (c.label === anchor.label)
      return { ...c, proportion: Number(anchorValue.toFixed(1)) };

    if (remainingCapacity <= 0) return { ...c, proportion: 0 };

    if (otherSum <= 0) {
      const share = remainingCapacity / otherLabels.length;
      return { ...c, proportion: Number(share.toFixed(1)) };
    }

    const entry = updated.find((item) => item.label === c.label);
    const ratio = entry ? Math.max(entry.proportion, 0) / otherSum : 0;
    const value = remainingCapacity * ratio;
    return { ...c, proportion: Number(value.toFixed(1)) };
  });

  const sumActive = next
    .filter((c) => c.sampleId)
    .reduce((total, c) => total + c.proportion, 0);
  const diff = desired - sumActive;
  if (Math.abs(diff) > 0.09) {
    return next.map((c) =>
      c.label === anchor.label
        ? {
            ...c,
            proportion: Number(
              clamp(c.proportion + diff, 0, desired).toFixed(1)
            ),
          }
        : c
    );
  }

  return next;
}

/* ------------------------ componente ------------------------ */
export default function MixProfilesDemo({
  onPresetSelect,
}: MixProfilesDemoProps = {}) {
  const { t } = useLanguage();

  // Controles de simulación - defaults para mostrar picos coherentes
  const [AT, setAT] = useState<number>(80); // 80 RFU
  const [IT, setIT] = useState<number>(170); // 170 RFU
  const [kDeg, setKDeg] = useState<number>(0.015); // Degradation k
  const [noise, setNoise] = useState<number>(25); // Noise/Base = 25 RFU
  const [stutterScale, setStutterScale] = useState<number>(1.0); // Stutter level × = 1.0
  const [useFixedScale, setUseFixedScale] = useState<boolean>(false); // Auto-scale Y axis by default

  const markerKeys = useMemo(
    () =>
      (LOCI_ORDER.length ? LOCI_ORDER : Object.keys(demoCatalog)) as LocusId[],
    []
  );

  const [selectedMarker, setSelectedMarker] = useState<LocusId>("vWA");
  const [locusOpen, setLocusOpen] = useState(false);
  const [showTrueGenotypes, setShowTrueGenotypes] = useState<boolean>(true);
  const [contributors, setContributors] = useState<ContributorState[]>([
    { label: "A", sampleId: "HG01063" as SampleId, proportion: 70 },
    { label: "B", sampleId: "HG00097" as SampleId, proportion: 30 },
    { label: "C", sampleId: null, proportion: 0 },
  ]);
  const [comboOpen, setComboOpen] = useState<Record<string, boolean>>({
    A: false,
    B: false,
    C: false,
  });

  useEffect(() => setContributors((prev) => normalizeContributors(prev)), []);

  const applyPreset = (presetKey: MixturePresetKey) => {
    const preset = MIXTURE_PRESETS[presetKey];
    if (!preset) return;

    setSelectedMarker(preset.locus as LocusId);

    const toSampleId = (value: string | null): SampleId | null =>
      value ? (value as SampleId) : null;

    setContributors((prev) =>
      normalizeContributors(
        prev.map((contributor) => {
          if (contributor.label === "A") {
            const sampleId = toSampleId(preset.contributorA);
            return {
              ...contributor,
              sampleId,
              proportion: sampleId ? preset.mixture.A : 0,
            };
          }
          if (contributor.label === "B") {
            const sampleId = toSampleId(preset.contributorB);
            return {
              ...contributor,
              sampleId,
              proportion: sampleId ? preset.mixture.B : 0,
            };
          }
          if (contributor.label === "C") {
            const sampleId = toSampleId(preset.contributorC);
            return {
              ...contributor,
              sampleId,
              proportion: sampleId ? preset.mixture.C : 0,
            };
          }
          return contributor;
        })
      )
    );

    setAT(preset.AT);
    setIT(preset.ST);
    setKDeg(preset.degradationK);
    setNoise(preset.noiseBase);
    setStutterScale(preset.stutterLevel);
    setUseFixedScale(false);
  };

  const handleSampleChange = (
    label: "A" | "B" | "C",
    value: SampleId | null
  ) => {
    setContributors((prev) =>
      normalizeContributors(
        prev.map((c) =>
          c.label === label
            ? { ...c, sampleId: value, proportion: value ? c.proportion : 0 }
            : c
        ),
        label
      )
    );
  };

  const handleProportionChange = (label: "A" | "B" | "C", value: number) => {
    const sanitized = Number.isFinite(value) ? value : 0;
    setContributors((prev) =>
      normalizeContributors(
        prev.map((c) =>
          c.label === label ? { ...c, proportion: clamp(sanitized, 0, 100) } : c
        ),
        label
      )
    );
  };

  const activeContributors: ContributorInput[] = useMemo(() => {
    const active = contributors.filter((c) => c.sampleId && c.proportion > 0);
    const total = active.reduce((s, c) => s + c.proportion, 0);
    if (!active.length) return [];
    const safeTotal = total || 100;
    return active.map((c) => ({
      sampleId: c.sampleId as SampleId,
      label: c.label,
      proportion: c.proportion / safeTotal,
    }));
  }, [contributors]);

  // GA4: one `mixture_simulator_run` per settled configuration. The plots
  // re-run on every change, so wait until the reader stops moving a slider;
  // the configuration the page opens with is not a run.
  const track = useTrackEvent();
  const lastPresetRef = useRef<MixturePresetKey | null>(null);
  const sentRunRef = useRef<string | null>(null);
  const runSignature = JSON.stringify([
    selectedMarker,
    contributors.map((c) => [c.sampleId, c.proportion]),
    AT,
    IT,
    kDeg,
    noise,
    stutterScale,
  ]);
  useEffect(() => {
    if (sentRunRef.current === null) {
      sentRunRef.current = runSignature;
      return;
    }
    if (runSignature === sentRunRef.current) return;
    const timer = setTimeout(() => {
      sentRunRef.current = runSignature;
      track("mixture_simulator_run", {
        locus: selectedMarker,
        contributors: activeContributors.length,
        preset: lastPresetRef.current,
      });
      lastPresetRef.current = null;
    }, 1500);
    return () => clearTimeout(timer);
    // The signature already covers every input the event reports.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runSignature]);

  // CE
  const ce = useMemo(() => {
    if (!activeContributors.length)
      return {
        locusId: selectedMarker,
        peaks: [],
        allTruePeaks: [],
        notes: [],
        baselineRFU: 0,
        baselineNoiseTrace: [],
        stutterPeaks: [],
        noisePeaks: [],
      };
    return simulateCECore({
      locusId: selectedMarker,
      contributors: activeContributors,
      dnaInputNg: 0.1,
      params: {
        kappaRFU: 8000,
        hetCV: 0.15,
        sigmaLN: 0.25,
        locusEff: 0.95,
        degrK: Math.min(0.03, Math.max(0, kDeg)),
        ampliconSize: 150,
        baselineMu: Math.max(0, noise),
        baselineSd: Math.max(2, Math.round(Math.max(0, noise) * 0.45)),
        stutter: { minus1: 0.06, minus2: 0.01, plus1: 0.005, sd: 0.02 },
        stutterScale: Math.min(2, Math.max(0.5, stutterScale)),
      },
    });
  }, [activeContributors, selectedMarker, kDeg, noise, stutterScale]);

  // curvas y marcadores
  // Signal trace: ALL true peaks (not gated by AT) - baseline is visual only, NOT added to signal
  const ceTrueSeries = makeCETraceByKind(ce.allTruePeaks || [], "true");

  // Stutter trace: ALL stutter peaks (not gated by AT) - baseline is visual only, NOT added to signal
  const ceStutterSeries = makeCETraceByKind(ce.stutterPeaks || [], "stutter");

  // Peak areas — CE-equivalent (height × realistic peak-width ratio)
  const truePeakAreas = useMemo(
    () => computePeakAreas(ce.allTruePeaks || []),
    [ce.allTruePeaks]
  );
  const stutterPeakAreas = useMemo(
    () => computePeakAreas(ce.stutterPeaks || []),
    [ce.stutterPeaks]
  );

  // Markers: correctamente categorizados según los umbrales
  // RFU < AT: sin marcador
  // AT ≤ RFU < ST: rojo (Drop-out risk)
  // RFU ≥ ST: verde (Called)
  // Stutter ≥ AT: triángulo naranja
  const ceMarkers = (() => {
    const m: Array<{
      allele: number;
      rfu: number;
      kind: "dropout" | "stutter" | "true";
    }> = [];

    for (const p of ce.allTruePeaks || []) {
      const allele = parseNum(String(p.allele));
      if (Number.isNaN(allele)) continue;

      if (p.kind === "true") {
        // A peak under AT is never reported, whatever ST is set to.
        if (p.rfu >= AT && p.rfu >= IT) {
          m.push({ allele, rfu: p.rfu, kind: "true" });
        } else if (p.rfu >= AT) {
          m.push({ allele, rfu: p.rfu, kind: "dropout" });
        }
      }
    }

    for (const p of ce.stutterPeaks || []) {
      const allele = parseNum(String(p.allele));
      if (Number.isNaN(allele)) continue;
      if (p.rfu >= AT) {
        m.push({ allele, rfu: p.rfu, kind: "stutter" });
      }
    }

    return m.sort((a, b) => a.allele - b.allele);
  })();

  // NGS derivado de CE (usar picos RAW, no gated por AT/ST)
  const ceRawPeaks = useMemo(
    () => [...(ce.allTruePeaks || []), ...(ce.stutterPeaks || [])],
    [ce.allTruePeaks, ce.stutterPeaks]
  );

  const ngsRows = useMemo(
    () =>
      cePeaksToNGSRowsWithSeq(selectedMarker, ceRawPeaks, activeContributors),
    // Rows follow the active contributors. Their PDP is each sample's own
    // single-source HipSTR value and does not scale with the mixture; only rows
    // without HipSTR data (simulated read support) follow the CE peak heights.
    // Neither depends on AT/ST (CE interpretation).
    [selectedMarker, ceRawPeaks, activeContributors]
  );

  const ngsBars = useMemo(() => {
    const grouped = new Map<number, { allele: number; coverage: number }>();
    for (const r of ngsRows) {
      const alleleNum = parseNum(r.allele);
      if (!Number.isNaN(alleleNum)) {
        grouped.set(alleleNum, {
          allele: alleleNum,
          coverage: (grouped.get(alleleNum)?.coverage ?? 0) + r.coverage,
        });
      }
    }
    return Array.from(grouped.values()).sort((a, b) => a.allele - b.allele);
  }, [ngsRows]);

  const mixSummary = useMemo(
    () =>
      contributors
        .map((c) =>
          !c.sampleId
            ? `${c.label}: —`
            : `${c.label}: ${c.proportion.toFixed(1)}%`
        )
        .join(" • "),
    [contributors]
  );

  // True genotypes lookup (memoized for reactivity)
  const trueGenotypes = useMemo(() => {
    return contributors.map((contributor) => {
      const genotype = getTrueGenotype(contributor.sampleId, selectedMarker);
      return {
        label: contributor.label,
        sampleId: contributor.sampleId,
        genotype,
        noCall: isNoCall(contributor.sampleId, selectedMarker),
      };
    });
  }, [contributors, selectedMarker]);

  /* ------------------------ render ------------------------ */
  const handlePresetSelect = (preset: MixturePresetKey) => {
    lastPresetRef.current = preset;
    applyPreset(preset);
    onPresetSelect?.(preset);
  };

  const stutterMinorTooltip = t("mixtures.tooltips.stutterMinor");
  const stutterAmbiguityTooltip = t("mixtures.tooltips.stutterAmbiguity");
  const lowMinorTooltip = t("mixtures.tooltips.lowMinor");
  const overlapTooltip = t("mixtures.tooltips.overlap");
  const triallelicTooltip = t("mixtures.tooltips.triallelic");

  return (
    <div className="space-y-4">
      {/* PANEL SUPERIOR: Locus + Contribuidores + Controles */}
      <div className="rounded-xl border p-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
          {/* Locus */}
          <div className="lg:col-span-1">
            <label className="text-sm font-medium">
              {t("mixProfiles.controls.locus")}
            </label>
            <div className="mt-2">
              <Popover open={locusOpen} onOpenChange={setLocusOpen}>
                <PopoverTrigger className="w-full justify-between border rounded-md p-2 flex flex-row items-center">
                  {selectedMarker}
                  <ChevronsUpDown className="ml-2 size-4 opacity-50" />
                </PopoverTrigger>
                <PopoverContent className="w-[220px] p-0">
                  <Command>
                    <CommandInput placeholder="Search locus..." />
                    <CommandList>
                      <CommandEmpty>No locus found.</CommandEmpty>
                      <CommandGroup>
                        {markerKeys.map((marker) => (
                          <CommandItem
                            key={marker}
                            value={marker}
                            onSelect={(value) => {
                              setSelectedMarker(value as LocusId);
                              setLocusOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 size-4",
                                marker === selectedMarker
                                  ? "opacity-100"
                                  : "opacity-0"
                              )}
                            />
                            {marker}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            {/* A locus left out is named, with the reason, instead of just missing. */}
            {LOCI_NOT_OFFERED.map(({ locus, missingIn }) => (
              <p key={locus} className="mt-2 text-xs text-muted-foreground">
                {t("mixProfiles.controls.locusNotOffered")
                  .replace("{locus}", locus)
                  .replace("{samples}", missingIn.join(", "))}
              </p>
            ))}
            {/* Show true genotypes toggle */}
            <div className="mt-4 flex items-center gap-2">
              <Switch
                id="show-true-genotypes"
                checked={showTrueGenotypes}
                onCheckedChange={setShowTrueGenotypes}
              />
              <label
                htmlFor="show-true-genotypes"
                className="text-sm font-medium cursor-pointer"
              >
                {t("mixProfiles.trueGenotypes.toggleLabel")}
              </label>
            </div>
            {/* True Genotypes Panel */}
            {showTrueGenotypes && (
              <div className="mt-4">
                <Card className="rounded-lg border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">
                      {t("mixProfiles.trueGenotypes.title", {
                        locus: selectedMarker,
                      })}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2">
                      {trueGenotypes.map((item) => {
                        const { label, sampleId, genotype, noCall } = item;
                        return (
                          <div
                            key={label}
                            className="flex items-center justify-between border-b pb-2 last:border-b-0 last:pb-0"
                          >
                            <div className="flex flex-col gap-1">
                              <span className="text-xs font-medium">
                                {t("mixProfiles.controls.contributor", {
                                  label,
                                })}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {sampleId ??
                                  t("mixProfiles.trueGenotypes.notSelected")}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {!sampleId ? (
                                <span className="text-xs text-muted-foreground">
                                  {t("mixProfiles.trueGenotypes.none")}
                                </span>
                              ) : genotype ? (
                                <span className="text-xs font-mono">
                                  {genotype.allele1}, {genotype.allele2}
                                  {genotype.allele3 != null && `, ${genotype.allele3}`}
                                </span>
                              ) : noCall ? (
                                // Visible reason, so a no-call never reads as missing data.
                                <div className="max-w-[15rem] text-right">
                                  <span className="text-xs font-medium text-muted-foreground">
                                    {t("mixProfiles.trueGenotypes.noCall")}
                                  </span>
                                  <p className="text-[11px] leading-snug text-muted-foreground">
                                    {t("mixProfiles.trueGenotypes.noCallReason")}
                                  </p>
                                </div>
                              ) : (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span className="text-xs text-muted-foreground cursor-help underline decoration-dotted">
                                      {t("mixProfiles.trueGenotypes.na")}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>
                                      {t("mixProfiles.trueGenotypes.naHelp")}
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>

          {/* Contribuidores + controles */}
          <div className="lg:col-span-3 space-y-4">
            {/* Contribuidores */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {contributors.map((contributor) => (
                <div key={contributor.label} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">
                      {t("mixProfiles.controls.contributor", {
                        label: contributor.label,
                      })}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {contributor.sampleId ??
                        t("mixProfiles.trueGenotypes.noSample")}
                    </span>
                  </div>

                  <div className="mt-2">
                    <Popover
                      open={!!comboOpen[contributor.label]}
                      onOpenChange={(open) =>
                        setComboOpen((prev) => ({
                          ...prev,
                          [contributor.label]: open,
                        }))
                      }
                    >
                      <PopoverTrigger className="w-full justify-between border rounded-md p-2 flex flex-row items-center">
                        {contributor.sampleId ??
                          t("mixProfiles.trueGenotypes.noSample")}
                        <ChevronsUpDown className="ml-2 size-4 opacity-50" />
                      </PopoverTrigger>
                      <PopoverContent className="w-[220px] p-0">
                        <Command>
                          <CommandInput
                            placeholder={t(
                              "mixProfiles.controls.searchSample",
                              { label: contributor.label }
                            )}
                          />
                          <CommandList>
                            <CommandEmpty>
                              {t("mixProfiles.controls.noSampleFound")}
                            </CommandEmpty>
                            <CommandGroup>
                              <CommandItem
                                value="none"
                                onSelect={() => {
                                  handleSampleChange(contributor.label, null);
                                  setComboOpen((prev) => ({
                                    ...prev,
                                    [contributor.label]: false,
                                  }));
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 size-4",
                                    contributor.sampleId === null
                                      ? "opacity-100"
                                      : "opacity-0"
                                  )}
                                />
                                {t("mixProfiles.trueGenotypes.noSample")}
                              </CommandItem>
                              {sampleOptions.map((option) => (
                                <CommandItem
                                  key={option}
                                  value={option}
                                  onSelect={(value) => {
                                    handleSampleChange(
                                      contributor.label,
                                      value as SampleId
                                    );
                                    setComboOpen((prev) => ({
                                      ...prev,
                                      [contributor.label]: false,
                                    }));
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 size-4",
                                      contributor.sampleId === option
                                        ? "opacity-100"
                                        : "opacity-0"
                                    )}
                                  />
                                  {option}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="mt-4 space-y-2">
                    <Slider
                      value={[contributor.proportion]}
                      min={0}
                      max={100}
                      step={0.5}
                      onValueChange={(values) =>
                        handleProportionChange(
                          contributor.label,
                          values[0] ?? 0
                        )
                      }
                      disabled={!contributor.sampleId}
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        aria-label={`${t("mixProfiles.contributor", { label: contributor.label })} %`}
                        className="flex-1 rounded-md border px-2 py-1 text-sm focus:outline-hidden focus:ring-2 focus:ring-ring"
                        value={contributor.proportion}
                        onChange={(event) =>
                          handleProportionChange(
                            contributor.label,
                            Number(event.target.value)
                          )
                        }
                        disabled={!contributor.sampleId}
                      />
                      <span className="text-xs text-muted-foreground">%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Controles de simulación forense */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-5">
              <div className="rounded-lg border p-3">
                <div className="flex items-center gap-1">
                  <div className="text-sm font-medium">
                    {t("mixProfiles.parameters.at")}
                  </div>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs whitespace-pre-line">
                      <p>{t("mixProfiles.parameters.atTooltip")}</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <input
                  type="number"
                  min={0}
                  step={5}
                  className="mt-2 w-full rounded-md border px-2 py-1 text-sm"
                  aria-label={t("mixProfiles.parameters.at")}
                  value={AT}
                  onChange={(e) => setAT(Number(e.target.value))}
                />
              </div>
              <div className="rounded-lg border p-3">
                <div className="flex items-center gap-1">
                  <div className="text-sm font-medium">
                    {t("mixProfiles.parameters.st")}
                  </div>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs whitespace-pre-line">
                      <p>{t("mixProfiles.parameters.stTooltip")}</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <input
                  type="number"
                  min={0}
                  step={10}
                  className="mt-2 w-full rounded-md border px-2 py-1 text-sm"
                  aria-label={t("mixProfiles.parameters.st")}
                  value={IT}
                  onChange={(e) => setIT(Number(e.target.value))}
                />
              </div>
              <div className="rounded-lg border p-3">
                <div className="flex items-center gap-1">
                  <div className="text-sm font-medium">
                    {t("mixProfiles.parameters.degradationK")}
                  </div>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs whitespace-pre-line">
                      <p>{t("mixProfiles.parameters.degradationKTooltip")}</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <input
                  type="number"
                  min={0}
                  max={0.03}
                  step={0.001}
                  className="mt-2 w-full rounded-md border px-2 py-1 text-sm"
                  aria-label={t("mixProfiles.parameters.degradationK")}
                  value={kDeg}
                  onChange={(e) => setKDeg(Number(e.target.value))}
                />
              </div>
              <div className="rounded-lg border p-3">
                <div className="flex items-center gap-1">
                  <div className="text-sm font-medium">
                    {t("mixProfiles.parameters.noiseBase")}
                  </div>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs whitespace-pre-line">
                      <p>{t("mixProfiles.parameters.noiseBaseTooltip")}</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <input
                  type="number"
                  min={0}
                  step={1}
                  className="mt-2 w-full rounded-md border px-2 py-1 text-sm"
                  aria-label={t("mixProfiles.parameters.noiseBase")}
                  value={noise}
                  onChange={(e) => setNoise(Number(e.target.value))}
                />
              </div>
              <div className="rounded-lg border p-3">
                <div className="flex items-center gap-1">
                  <div className="text-sm font-medium">
                    {t("mixProfiles.parameters.stutterLevel")}
                  </div>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs whitespace-pre-line">
                      <p>{t("mixProfiles.parameters.stutterLevelTooltip")}</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <input
                  type="number"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  className="mt-2 w-full rounded-md border px-2 py-1 text-sm"
                  aria-label={t("mixProfiles.parameters.stutterLevel")}
                  value={stutterScale}
                  onChange={(e) => setStutterScale(Number(e.target.value))}
                />
              </div>
            </div>
            {(AT > IT || AT < 0 || kDeg < 0 || kDeg > 0.03 || noise < 0 ||
              stutterScale < 0.5 || stutterScale > 2) && (
              <p role="alert" className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                {t("mixProfiles.parameters.inputWarning")}
              </p>
            )}

            {/* Y-axis scale toggle + presets */}
            <div className="mt-4 grid w-full grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="flex h-14 flex-shrink-0 items-center gap-2 rounded-lg border p-3">
                <Switch
                  id="y-axis-scale"
                  checked={useFixedScale}
                  onCheckedChange={setUseFixedScale}
                />
                <Tooltip>
                  <TooltipTrigger asChild>
                    <label
                      htmlFor="y-axis-scale"
                      className="cursor-pointer text-sm font-medium"
                    >
                      {useFixedScale
                        ? t("mixProfiles.parameters.fixedScale")
                        : t("mixProfiles.parameters.autoScale")}
                    </label>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs whitespace-pre-line">
                    <p>{t("mixProfiles.parameters.autoScaleTooltip")}</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handlePresetSelect("stutterMinor")}
                    className="h-14 w-full justify-center whitespace-normal text-center text-sm"
                  >
                    {t("mixtures.presets.stutterMinor")}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" align="center">
                  {stutterMinorTooltip}
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handlePresetSelect("stutterAmbiguity")}
                    className="h-14 w-full justify-center whitespace-normal text-center text-sm"
                  >
                    {t("mixtures.presets.stutterAmbiguity")}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" align="center">
                  {stutterAmbiguityTooltip}
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handlePresetSelect("lowMinor")}
                    className="h-14 w-full justify-center whitespace-normal text-center text-sm"
                  >
                    {t("mixtures.presets.dropout")}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" align="center">
                  {lowMinorTooltip}
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handlePresetSelect("overlap")}
                    className="h-14 w-full justify-center whitespace-normal text-center text-sm"
                  >
                    {t("mixtures.presets.overlap")}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" align="center">
                  {overlapTooltip}
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handlePresetSelect("triallelic")}
                    className="h-14 w-full justify-center whitespace-normal text-center text-sm"
                  >
                    {t("mixtures.presets.triallelic")}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" align="center">
                  {triallelicTooltip}
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>
      </div>

      {/* Selected samples without a call at this locus add no alleles; say why
          here too, so it reads as a genotyping decision even with the true
          genotypes panel hidden. */}
      {trueGenotypes.some((item) => item.noCall && item.sampleId) && (
        <div className="flex items-start gap-2 rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <div className="space-y-0.5">
            {trueGenotypes
              .filter((item) => item.noCall && item.sampleId)
              .map((item) => (
                <p key={item.label}>
                  {t("mixProfiles.trueGenotypes.noCallNotice", {
                    sample: item.sampleId as string,
                    locus: selectedMarker,
                  })}
                </p>
              ))}
          </div>
        </div>
      )}

      {/* CE */}
      <div className="rounded-xl border p-4">
        <h3 className="text-base font-semibold">
          {t("mixProfiles.charts.ceTitle")}
        </h3>
        <CEChart
          dataTrue={ceTrueSeries}
          dataStutter={ceStutterSeries}
          markers={ceMarkers}
          analyticalThreshold={AT}
          interpretationThreshold={IT}
          showMarkers={showTrueGenotypes}
          baselineRFU={ce.baselineRFU || 0}
          baselineNoiseTrace={ce.baselineNoiseTrace || []}
          noisePeaks={ce.noisePeaks || []}
          allTruePeaks={ce.allTruePeaks || []}
          stutterPeaks={ce.stutterPeaks || []}
          useFixedScale={useFixedScale}
          truePeakAreas={truePeakAreas}
          stutterPeakAreas={stutterPeakAreas}
        />
      </div>

      {/* NGS */}
      <div className="rounded-xl border p-4">
        <div className="flex items-start justify-between gap-4 pb-2">
          <div className="min-w-0">
            <h3 className="text-base font-semibold">
              {t("mixProfiles.charts.ngsTitle")}
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed pt-0.5 max-w-none">
              {/* Link the word "STRNaming" (same in en/es/pt) straight to the tool. */}
              {(() => {
                const text = t("mixProfiles.ngs.disclaimer");
                const [before, after] = text.split("STRNaming");
                if (after === undefined) return renderBold(text);
                return (
                  <>
                    {renderBold(before)}
                    <a
                      href="https://fdstools.nl/strnaming/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline underline-offset-2 hover:text-primary/80"
                    >
                      STRNaming
                    </a>
                    {renderBold(after)}
                  </>
                );
              })()}{" "}
              <a
                href="https://www.fsigenetics.com/article/S1872-4973(23)00121-7/fulltext"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-2 hover:text-primary/80"
              >
                {t("mixProfiles.ngs.isfgLinkText")}
              </a>
              .
            </p>
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="shrink-0 text-muted-foreground hover:text-foreground h-8 gap-1.5 px-2"
                aria-label={t("mixProfiles.ngs.igvGuideTitle")}
              >
                <Info className="h-3.5 w-3.5" />
                <span className="text-xs font-medium">IGV</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80">
              <p className="font-semibold text-sm mb-1.5">
                {t("mixProfiles.ngs.igvGuideTitle")}
              </p>
              <p className="text-xs text-muted-foreground mb-3">
                {t("mixProfiles.ngs.igvGuideBody")}
              </p>
              <ol className="text-xs text-muted-foreground list-decimal list-inside space-y-0.5 mb-3">
                <li>{t("mixProfiles.ngs.igvGuideStep1")}</li>
                <li>{t("mixProfiles.ngs.igvGuideStep2")}</li>
                <li>{t("mixProfiles.ngs.igvGuideStep3")}</li>
              </ol>
              <p className="text-xs text-muted-foreground italic mb-3">
                {t("mixProfiles.ngs.igvGuideNote")}
              </p>
              <Link
                href={`/tools/igv-viewer?marker=${encodeURIComponent(
                  String(selectedMarker).toLowerCase()
                )}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <span>{t("mixProfiles.ngs.igvGuideCta")}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </PopoverContent>
          </Popover>
        </div>
        {/* The table lists alleles, not samples: say which sample is missing. */}
        {trueGenotypes
          .filter((item) => item.noCall && item.sampleId)
          .map((item) => (
            <p
              key={item.label}
              className="mb-2 flex items-start gap-1.5 text-xs text-muted-foreground"
            >
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              {t("mixProfiles.trueGenotypes.noCallNgs", {
                sample: item.sampleId as string,
                locus: selectedMarker,
              })}
            </p>
          ))}
        <NGSChart
          bars={ngsBars}
          rows={ngsRows}
          locusId={selectedMarker}
          analyticalThreshold={AT}
          interpretationThreshold={IT}
        />
      </div>
    </div>
  );
}
