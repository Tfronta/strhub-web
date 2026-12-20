import React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** The `[label](href)` links of a translated string, in order. */
export function linksIn(text: string): Array<{ label: string; href: string }> {
  return [...text.matchAll(LINK)].map((m) => ({ label: m[1], href: m[2] }));
}

/**
 * Renders a translated string, turning `[label](href)` spans into links: a
 * site link when href starts with "/", otherwise an external link that opens
 * in a new tab. Everything else is kept as plain text.
 *
 * Keeps the link inside the i18n string, on the words each language uses for
 * it, instead of splitting sentences in the component.
 */
export function renderLinks(text: string): React.ReactNode {
  const className = "font-medium text-primary underline-offset-2 hover:underline";
  const nodes: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, label, href] = match;
    const at = match.index ?? 0;
    if (at > last) nodes.push(text.slice(last, at));
    nodes.push(
      href.startsWith("/") ? (
        <Link key={at} href={href} className={className}>
          {label}
        </Link>
      ) : (
        <a key={at} href={href} target="_blank" rel="noopener noreferrer" className={className}>
          {label}
          <ExternalLink className="ml-0.5 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
        </a>
      ),
    );
    last = at + whole.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}
