import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("/updates", {
  title: "Updates",
  description:
    "Changes to the data behind STRhub: which versions of the STRidER Forensic STR Sequence Guide, STRbase and gnomAD the site uses and since when.",
});

export default function UpdatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
