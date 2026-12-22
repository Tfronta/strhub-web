import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo";
import { markerData } from "@/lib/markerData";
import { buildMarkerSummary, markerHasContent } from "@/lib/marker-summary";
import { countNoun } from "@/lib/plural";
import { markerMotif } from "@/lib/markerMotif";

type Props = {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
};

function getMarker(id: string) {
  const key = id.toLowerCase() as keyof typeof markerData;
  return markerData[key];
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const marker = getMarker(params.id);
  // Internal links and the sitemap use the lowercase key; make it the canonical
  // form so /marker/CSF1PO and /marker/csf1po are not indexed as two pages.
  const canonicalPath = `/marker/${params.id.toLowerCase()}`;
  if (!marker) {
    return pageMetadata(canonicalPath, {
      title: "Marker not found",
      description: "This STR marker is not in the STRhub catalog.",
      index: false,
    });
  }

  const summary = buildMarkerSummary(params.id);
  const name = marker.name || params.id.toUpperCase();
  const parts: string[] = [];
  if (marker.chromosome) parts.push(`chromosome ${marker.chromosome}`);
  if (marker.cytogeneticLocation) parts.push(marker.cytogeneticLocation);
  const where = parts.length ? ` (${parts.join(", ")})` : "";
  const kind = [marker.type, marker.category].filter(Boolean).join(", ");
  const shown = markerMotif(params.id, marker.motif);
  const motif = !shown
    ? ""
    : shown.kind === "fssgTemplate"
      ? ` STRNaming template (FSSG) ${shown.value}.`
      : ` STRbase motif (historical notation) ${shown.value}.`;
  // Say what the page actually has, so the snippet is specific to this locus.
  const contents: string[] = [];
  if (summary?.ce)
    contents.push(
      `allele frequencies for ${countNoun(summary.ce.populations.length, "population", "populations")}`
    );
  if (summary?.grch38) contents.push("GRCh38 coordinates");
  const fssgComponents = summary?.fssg?.components ?? [];
  if (fssgComponents.some((c) => c.canonicalBracketing.length))
    contents.push("ISFG sequence structure");
  // A kit that covers both copies of a multi-copy locus counts once.
  const kitCount = new Set(fssgComponents.flatMap((c) => c.kits.map((k) => k.name))).size;
  if (kitCount) contents.push(countNoun(kitCount, "MPS kit", "MPS kits"));
  if (summary?.variants)
    contents.push(
      countNoun(
        summary.variants.count,
        "STRbase sequence variant",
        "STRbase sequence variants"
      )
    );
  const summaryLine = contents.length
    ? ` ${contents.join(", ").replace(/^./, (c) => c.toUpperCase())}.`
    : " GRCh38 coordinates, population allele frequencies, variant alleles and analysis tools.";

  // A marker page with no coordinates, sequences, frequencies or FSSG record
  // is a near-empty page; keep it out of the index (links are still followed)
  // until the record is filled in. The sitemap applies the same rule.
  return pageMetadata(canonicalPath, {
    index: markerHasContent(params.id),
    title: `${name} STR marker`,
    description: `${name}${where}: ${kind || "STR"} marker.${motif}${summaryLine}`,
    openGraph: {
      title: `${name} STR marker | STRhub`,
      description: `${name}${where}: ${kind || "STR"} marker.${motif}`,
    },
  });
}

export default async function MarkerLayout(props: Props) {
  const params = await props.params;

  const {
    children
  } = props;

  if (!getMarker(params.id)) {
    notFound();
  }
  // The marker page reads query params on the client; keep it inside a
  // Suspense boundary so the rest of the shell can stream.
  return <Suspense fallback={null}>{children}</Suspense>;
}
