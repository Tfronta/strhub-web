import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("/updates", {
  title: "Updates",
  description:
    "What changed on STRhub: new sections, and which versions of the STRidER Forensic STR Sequence Guide, STRbase and gnomAD the site uses and since when.",
});

export default function UpdatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
