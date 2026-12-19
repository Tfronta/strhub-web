// Overview-tab content built from the server-computed MarkerSummary: a prose
// description of the locus, its FSSG sequence structure, a compact allele
// frequency table and links to related markers. All of it is static markup, so
// it is part of the server-rendered HTML that search engines index.

import Link from "next/link";
import { BarChart3, CircleDashed, Database, Link2, Waypoints } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { InfoTip } from "@/components/InfoTip";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { FssgComponentSummary, MarkerSummary } from "@/lib/marker-summary";
import { FSSG_SOURCE } from "@/lib/fssgSource";
import { fssgVariantsAnchor } from "@/lib/fssgMarkerPages";

type Translate = (key: string, params?: Record<string, string>) => string;

const POPSTR_URL = "http://spsmart.cesga.es/";

/** Fixed locale so server and client render the same digits (no hydration drift). */
const formatInt = (n: number) => n.toLocaleString("en-US");
const formatFreq = (f: number) => f.toFixed(3);
/** Four decimals, as the Motif Explorer shows FSSG frequencies; a nonzero value below that is not shown as 0. */
const formatVariantFreq = (f: number) =>
  f === 0 ? "0" : f < 0.00005 ? "<0.0001" : f.toFixed(4);

// gnomAD's own codes for the population groups the FSSG heads in full; the full
// heading stays as the column's title.
const GNOMAD_GROUP_CODES: Record<string, string> = {
  "African/African American": "AFR",
  "East Asian": "EAS",
  "European (non-Finnish)": "NFE",
  "Latino/Admixed American": "AMR",
  "South Asian": "SAS",
};

function populationName(pop: string, t: Translate): string {
  const key = `marker.populationLabels.${pop}`;
  const label = t(key);
  return label && label !== key ? label : pop;
}

function repeatTypeName(type: string | null, t: Translate): string | null {
  if (!type) return null;
  const key = `marker.repeatTypes.${type.toLowerCase()}`;
  const label = t(key);
  return label && label !== key ? label.toLowerCase() : type.toLowerCase();
}

/**
 * One sentence of locus identity. Every other fact (motif, allele range,
 * reference allele, coordinates, ISFG structure, frequencies) has a single home
 * in the cards and tabs below, so the intro can never contradict them. It used
 * to repeat them, and it put the strand on which STRidER says a locus was first
 * characterized next to coordinates and motifs that are all on the forward strand.
 */
export function describeMarker(summary: MarkerSummary, t: Translate): string {
  const s = (key: string, params?: Record<string, string>) =>
    t(`marker.summary.${key}`, params);
  const type = repeatTypeName(summary.repeatType, t);
  const cytoband = summary.cytogeneticLocation
    ? ` (${summary.cytogeneticLocation})`
    : "";
  const params = {
    name: summary.name,
    chromosome: summary.chromosome,
    cytoband,
    kind: s(`kind.${summary.kind}`),
  };
  return type ? s("introTyped", { ...params, type }) : s("introUntyped", params);
}

export function MarkerSummaryDescription({
  summary,
  t,
}: {
  summary: MarkerSummary;
  t: Translate;
}) {
  return (
    <p className="text-sm text-muted-foreground leading-relaxed">
      {describeMarker(summary, t)}
    </p>
  );
}

type Scoped = (key: string, params?: Record<string, string>) => string;

/** The fields of one FSSG row. */
function FssgComponentFields({
  component,
  variantSource,
  s,
}: {
  component: FssgComponentSummary;
  variantSource: { gnomad: string; populations: string[] };
  s: Scoped;
}) {
  const pointers = component.crossReference;
  const hasNotes = component.variants.some((v) => v.note);
  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
      {component.canonicalBracketing.length > 0 && (
        <div className="space-y-1 sm:col-span-2">
          <Label className="text-sm font-semibold text-foreground">
            {s("canonicalLabel")}
          </Label>
          <div className="flex flex-wrap gap-1">
            {component.canonicalBracketing.map((form) => (
              <Badge
                key={form}
                variant="outline"
                className="font-mono text-sm font-normal px-2 py-0.5 border-muted-foreground/20"
              >
                {form}
              </Badge>
            ))}
          </div>
        </div>
      )}
      {component.referenceName && (
        <div className="space-y-1 sm:col-span-2">
          <div className="flex items-center gap-1">
            <Label className="text-sm font-semibold text-foreground">
              {s("referenceNameLabel")}
            </Label>
            <InfoTip term="strnamingName" />
          </div>
          <p className="overflow-x-auto whitespace-nowrap font-mono text-sm font-semibold text-foreground">
            {component.referenceName}
          </p>
        </div>
      )}
      {/* Rows whose sequence the FSSG gives by pointer get no generated name;
          their CE equivalent is the FSSG's own value. */}
      {!component.referenceName && component.ce && (
        <div className="space-y-1">
          <Label className="text-sm font-semibold text-foreground">
            {s("ceEquivalentLabel")}
          </Label>
          <p className="text-sm font-mono text-foreground">{component.ce}</p>
        </div>
      )}
      {pointers && (
        <div className="space-y-1 sm:col-span-2">
          <Label className="text-sm font-semibold text-foreground">
            {s("crossReferenceLabel")}
          </Label>
          <p className="text-sm text-foreground">
            {[pointers.formatting, pointers.sequence]
              .filter(Boolean)
              .map((pointer) => `“${pointer}”`)
              .join(" · ")}
          </p>
          <p className="text-sm text-muted-foreground">{s("crossReferenceNote")}</p>
        </div>
      )}
      {component.historicalBracketing && (
        <div className="space-y-1">
          <Label className="text-sm font-semibold text-foreground">
            {s("historicalLabel")}
          </Label>
          <p className="text-sm font-mono text-foreground">
            {component.historicalBracketing}
          </p>
        </div>
      )}
      {component.minimumRange && (
        <div className="space-y-1">
          <Label className="text-sm font-semibold text-foreground">
            {s("minimumRangeLabel")}
          </Label>
          <p className="text-sm text-foreground">
            {component.minimumRange.chrom}:{formatInt(component.minimumRange.start)}-
            {formatInt(component.minimumRange.end)}{" "}
            <span className="text-muted-foreground">
              ({s("basePairs", { n: formatInt(component.minimumRange.lengthBp) })})
            </span>
          </p>
        </div>
      )}
      {component.kits.length > 0 && (
        <div className="space-y-1 sm:col-span-2">
          <Label className="text-sm font-semibold text-foreground">
            {s("kitsLabel")}
          </Label>
          <TooltipProvider delayDuration={100}>
            <ul className="flex flex-wrap gap-1">
              {component.kits.map((kit) => {
                const partial = kit.coversMinimum === false;
                return (
                  <li key={kit.fssgColumn}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge
                          variant="secondary"
                          className={
                            partial
                              ? "cursor-help gap-1 text-sm font-normal px-2 py-0.5 bg-amber-50 text-amber-900 border border-amber-300 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-800"
                              : "cursor-help text-sm font-normal px-2 py-0.5 bg-muted text-foreground border-0"
                          }
                        >
                          {partial && <CircleDashed className="h-3 w-3 shrink-0" aria-hidden />}
                          {/* STRidER's own qualifier, verbatim, e.g. "(Included in range of DYS460)". */}
                          {kit.note ? `${kit.name} (${kit.note})` : kit.name}
                          {partial && <span className="sr-only">{` (${s("kitPartialMinimum")})`}</span>}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="text-sm max-w-sm">
                        <p>
                          {s("kitRange", {
                            chrom: kit.chrom,
                            start: formatInt(kit.start),
                            end: formatInt(kit.end),
                            length: formatInt(kit.length),
                          })}
                        </p>
                        {component.minimumRange && (
                          <p>
                            {s("kitMinimumRange", {
                              chrom: component.minimumRange.chrom,
                              start: formatInt(component.minimumRange.start),
                              end: formatInt(component.minimumRange.end),
                              length: formatInt(component.minimumRange.lengthBp),
                            })}
                          </p>
                        )}
                        {kit.coversMinimum != null && (
                          <p className="mt-1 font-semibold">
                            {s(kit.coversMinimum ? "kitCoversMinimum" : "kitPartialMinimum")}
                          </p>
                        )}
                        {kit.reversedInSource && (
                          <p className="mt-1">
                            {s("kitReversed", {
                              from: formatInt(kit.end),
                              to: formatInt(kit.start),
                            })}
                          </p>
                        )}
                        <p className="mt-1">{s("kitColumn", { column: kit.fssgHeader })}</p>
                        {kit.name !== kit.fssgColumn && <p>{s("kitRestricted")}</p>}
                      </TooltipContent>
                    </Tooltip>
                  </li>
                );
              })}
            </ul>
          </TooltipProvider>
          {component.minimumRange && component.kits.some((kit) => kit.coversMinimum === false) && (
            <p className="flex items-start gap-1.5 pt-1 text-sm text-muted-foreground leading-relaxed">
              <CircleDashed className="mt-0.5 h-3 w-3 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden />
              <span>
                {s("kitPartialLegend", {
                  range: `${component.minimumRange.chrom}:${formatInt(component.minimumRange.start)}-${formatInt(component.minimumRange.end)}`,
                })}
              </span>
            </p>
          )}
        </div>
      )}
      {component.notes && (
        <div className="space-y-1 sm:col-span-2">
          <Label className="text-sm font-semibold text-foreground">
            {s("fssgNotesLabel")}
          </Label>
          <p className="text-sm text-foreground" lang="en">
            {component.notes}
          </p>
        </div>
      )}
      {component.variants.length > 0 && (
        <div id={fssgVariantsAnchor(component.locus)} className="scroll-mt-28 space-y-1 sm:col-span-2">
          <Label className="text-sm font-semibold text-foreground">
            {s("variantsLabel", { gnomad: variantSource.gnomad })}
          </Label>
          <p className="text-sm text-muted-foreground leading-relaxed">{s("variantsIntro")}</p>
          <div className="border border-border rounded-md overflow-hidden">
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  {s("variantsLabel", { gnomad: variantSource.gnomad })}
                </caption>
                <thead className="sticky top-0 z-10 bg-background border-b border-border">
                  <tr>
                    {(["variantColId", "variantColPosition", "variantColChange", "variantColRegion"] as const).map(
                      (key) => (
                        <th key={key} scope="col" className="text-left px-3 py-2 font-semibold text-muted-foreground whitespace-nowrap">
                          {s(key)}
                        </th>
                      )
                    )}
                    {variantSource.populations.map((pop) => (
                      <th key={pop} scope="col" className="w-24 text-right px-3 py-2 font-semibold text-muted-foreground">
                        <abbr className="no-underline" title={pop}>
                          {GNOMAD_GROUP_CODES[pop] ?? pop}
                        </abbr>
                      </th>
                    ))}
                    {hasNotes && (
                      <th scope="col" className="text-left px-3 py-2 font-semibold text-muted-foreground">
                        {s("variantColNote")}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {component.variants.map((v, index) => (
                    <tr
                      key={`${v.start}-${v.end}-${v.ref}-${v.alt}`}
                      className={index % 2 === 0 ? "bg-background" : "bg-muted/10"}
                    >
                      <th scope="row" className="text-left px-3 py-1.5 font-normal tabular-nums text-foreground whitespace-nowrap">
                        {v.rs ?? <span className="font-sans text-muted-foreground">{s("variantNoRs")}</span>}
                      </th>
                      <td className="px-3 py-1.5 tabular-nums text-foreground whitespace-nowrap">
                        {v.chrom}:{formatInt(v.start)}
                        {v.end !== v.start ? `-${formatInt(v.end)}` : ""}
                      </td>
                      <td className="px-3 py-1.5 font-mono text-foreground break-all">
                        {v.ref ?? "-"}&gt;{v.alt ?? "-"}
                      </td>
                      <td className="px-3 py-1.5 text-foreground whitespace-nowrap">
                        {v.region ? s(`variantRegion.${v.region}`) : ""}
                      </td>
                      {variantSource.populations.map((pop, i) => (
                        <td key={pop} className="text-right px-3 py-1.5 tabular-nums text-foreground whitespace-nowrap">
                          {v.frequencies ? (
                            <>
                              {formatVariantFreq(v.frequencies[i])}
                              {v.frequencyOf === "minor" && <sup>†</sup>}
                            </>
                          ) : (
                            <span className="text-muted-foreground" title={s("variantNoFrequency")}>
                              –
                            </span>
                          )}
                        </td>
                      ))}
                      {hasNotes && (
                        <td className="min-w-[18rem] px-3 py-1.5 text-foreground" lang="en">
                          {v.note}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {component.variants.some((v) => v.frequencyOf === "minor") && (
            <p className="text-sm text-muted-foreground">† {s("variantMinorOnly")}</p>
          )}
          {component.variants.some((v) => !v.frequencies) && (
            <p className="text-sm text-muted-foreground">– {s("variantNoFrequency")}</p>
          )}
        </div>
      )}
    </div>
  );
}

function StructureCard({ summary, t }: { summary: MarkerSummary; t: Translate }) {
  const components = summary.fssg?.components ?? [];
  if (!summary.fssg || components.length === 0) return null;
  const variantSource = summary.fssg.variantSource;
  const s: Scoped = (key, params) => t(`marker.summary.${key}`, params);
  // "{strider}" stays in the string so the publisher can be rendered as a link.
  const [sourceBefore, sourceAfter = ""] = s("structureSource", {
    version: FSSG_SOURCE.version,
    file: FSSG_SOURCE.file,
  }).split("{strider}");
  const multiCopy = components.length > 1;
  return (
    <Card className="border rounded-md shadow-none bg-card">
      <CardHeader className="pb-3 px-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Waypoints className="h-4 w-4 text-muted-foreground" />
          {s("structureTitle")}
        </CardTitle>
        <CardDescription className="text-sm font-normal mt-1">
          {sourceBefore}
          <a
            href={FSSG_SOURCE.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            {FSSG_SOURCE.publisher}
          </a>
          {sourceAfter}
        </CardDescription>
        {multiCopy && (
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            {s("multiCopyIntro", { copies: components.map((c) => c.locus).join(", ") })}
          </p>
        )}
      </CardHeader>
      <CardContent className="px-4 space-y-4">
        {components.map((component, i) =>
          multiCopy ? (
            <section
              key={component.locus}
              aria-label={component.locus}
              className={i > 0 ? "border-t pt-4 space-y-3" : "space-y-3"}
            >
              <h3 className="text-sm font-semibold text-foreground">{component.locus}</h3>
              <FssgComponentFields component={component} variantSource={variantSource} s={s} />
            </section>
          ) : (
            <FssgComponentFields
              key={component.locus}
              component={component}
              variantSource={variantSource}
              s={s}
            />
          )
        )}
      </CardContent>
    </Card>
  );
}

function FrequenciesCard({
  summary,
  t,
  onOpenFrequencies,
}: {
  summary: MarkerSummary;
  t: Translate;
  onOpenFrequencies: () => void;
}) {
  const ce = summary.ce;
  if (!ce) return null;
  const s = (key: string, params?: Record<string, string>) =>
    t(`marker.summary.${key}`, params);
  return (
    <Card className="border rounded-md shadow-none bg-card">
      <CardHeader className="pb-3 px-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
          <BarChart3 className="h-4 w-4 text-muted-foreground" />
          {s("frequenciesTitle")}
        </CardTitle>
        <CardDescription className="text-sm font-normal mt-1">
          {s("frequenciesIntro")}{" "}
          <a
            href={POPSTR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            pop.STR / SP-SMART
          </a>
          .
        </CardDescription>
      </CardHeader>
      <CardContent className="px-4 space-y-4">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
          {ce.populations.map((p) => (
            <div key={p.pop} className="space-y-0.5">
              <dt className="text-sm font-semibold text-foreground">
                {populationName(p.pop, t)}
              </dt>
              <dd className="text-sm text-foreground">
                {s("modalAlleleShort", { allele: p.modalAllele })}{" "}
                <span className="text-muted-foreground">
                  ({formatFreq(p.modalFrequency)}
                  {p.sampleSize != null
                    ? `, ${s("sampleSize", { n: formatInt(p.sampleSize) })}`
                    : ""}
                  )
                </span>
              </dd>
            </div>
          ))}
        </dl>

        <div className="border border-border rounded-md overflow-hidden">
          <div className="max-h-80 overflow-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">{s("frequenciesTableCaption")}</caption>
              <thead className="sticky top-0 z-10 bg-background border-b border-border">
                <tr>
                  <th scope="col" className="text-left px-3 py-2 font-semibold text-muted-foreground">
                    {t("common.allele")}
                  </th>
                  {ce.table.pops.map((pop) => (
                    <th
                      key={pop}
                      scope="col"
                      className="text-right px-3 py-2 font-semibold text-muted-foreground"
                      title={populationName(pop, t)}
                    >
                      <abbr className="no-underline" title={populationName(pop, t)}>
                        {pop}
                      </abbr>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ce.table.rows.map((row, index) => (
                  <tr
                    key={row.allele}
                    className={index % 2 === 0 ? "bg-background" : "bg-muted/10"}
                  >
                    <th scope="row" className="text-left px-3 py-1.5 font-normal tabular-nums text-foreground">
                      {row.allele}
                    </th>
                    {ce.table.pops.map((pop) => {
                      const value = row.byPop[pop];
                      return (
                        <td key={pop} className="text-right px-3 py-1.5 tabular-nums text-foreground">
                          {value != null ? formatFreq(value) : <span className="text-muted-foreground">0</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{s("frequenciesTableCaption")}</p>

        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 px-3 text-sm font-semibold"
          onClick={onOpenFrequencies}
        >
          {s("openFrequencies")}
        </Button>
      </CardContent>
    </Card>
  );
}

function VariantsNote({
  summary,
  t,
  onOpenVariants,
}: {
  summary: MarkerSummary;
  t: Translate;
  onOpenVariants: () => void;
}) {
  if (!summary.variants) return null;
  const s = (key: string, params?: Record<string, string>) =>
    t(`marker.summary.${key}`, params);
  return (
    <Card className="border rounded-md shadow-none bg-card">
      <CardHeader className="pb-3 px-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Database className="h-4 w-4 text-muted-foreground" />
          {t("marker.variantAlleles")}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 space-y-3">
        <p className="text-sm text-muted-foreground">
          {s("variants", {
            variants: s("variantCount", { count: String(summary.variants.count) }),
            designations: s("designationCount", {
              count: String(summary.variants.alleles.length),
            }),
          })}
        </p>
        <div className="flex flex-wrap gap-1">
          {summary.variants.alleles.map((allele) => (
            <Badge
              key={allele}
              variant="outline"
              className="font-mono text-xs font-normal px-2 py-0.5 border-muted-foreground/20"
            >
              {allele}
            </Badge>
          ))}
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 px-3 text-sm font-semibold"
          onClick={onOpenVariants}
        >
          {s("openVariants")}
        </Button>
      </CardContent>
    </Card>
  );
}

function RelatedCard({ summary, t }: { summary: MarkerSummary; t: Translate }) {
  const { sameChromosome, sameKind } = summary.related;
  if (sameChromosome.length === 0 && sameKind.length === 0) return null;
  const s = (key: string, params?: Record<string, string>) =>
    t(`marker.summary.${key}`, params);
  const groups = [
    {
      key: "chromosome",
      title: s("relatedSameChromosome", { chromosome: summary.chromosome }),
      items: sameChromosome,
    },
    { key: "kind", title: s(`relatedKind.${summary.kind}`), items: sameKind },
  ].filter((g) => g.items.length > 0);
  return (
    <Card className="border rounded-md shadow-none bg-card">
      <CardHeader className="pb-3 px-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Link2 className="h-4 w-4 text-muted-foreground" />
          {s("relatedTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 space-y-4">
        {groups.map((group) => (
          <div key={group.key} className="space-y-1.5">
            <p className="text-sm font-normal text-muted-foreground">{group.title}</p>
            <ul className="flex flex-wrap gap-1.5">
              {group.items.map((m) => (
                <li key={m.id}>
                  <Link
                    href={`/marker/${m.id}`}
                    className="inline-flex items-center rounded-md border border-border px-2 py-0.5 text-sm text-foreground hover:bg-muted transition-colors"
                  >
                    {m.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="text-sm text-muted-foreground">
          <Link href="/catalog" className="text-primary hover:underline">
            {s("relatedCatalog")}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export function MarkerSummarySections({
  summary,
  t,
  onOpenFrequencies,
  onOpenVariants,
}: {
  summary: MarkerSummary;
  t: Translate;
  onOpenFrequencies: () => void;
  onOpenVariants: () => void;
}) {
  return (
    <>
      <StructureCard summary={summary} t={t} />
      <FrequenciesCard summary={summary} t={t} onOpenFrequencies={onOpenFrequencies} />
      <VariantsNote summary={summary} t={t} onOpenVariants={onOpenVariants} />
      <RelatedCard summary={summary} t={t} />
    </>
  );
}
