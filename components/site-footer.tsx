"use client";

import Link from "next/link";
import { ExternalLink, Github } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { ConsentPreferencesButton } from "@/components/consent-banner";

const STRHUB_PAPER_DOI_URL = "https://doi.org/10.1007/s00414-026-04056-w";

export function SiteFooter() {
  const { t } = useLanguage();

  return (
    <footer className="border-t py-10 px-4 bg-card/50">
      <div className="container mx-auto max-w-4xl flex flex-col items-center gap-4 text-center">
        <Link
          href="/"
          className="flex items-center justify-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
        >
          <img
            src="/strhub-isologo.svg"
            alt=""
            className="h-9 w-auto shrink-0 translate-y-px"
            aria-hidden={true}
          />
          <span className="text-xl font-bold text-gradient">
            {t("home.title")}
          </span>
        </Link>

        <p className="text-sm text-muted-foreground max-w-xl">
          {t("home.footer.mission")}
        </p>

        {/* Clear, non-promotional academic citation line */}
        <p className="text-sm sm:text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {t("home.footer.citeLabel")}
          </span>{" "}
          <a
            href={STRHUB_PAPER_DOI_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            <span>{t("home.footer.citeJournal")}</span>
            <span className="text-muted-foreground">·</span>
            <span>DOI: 10.1007/s00414-026-04056-w</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
          </a>
        </p>

        {/* Non-redundant secondary links (nothing duplicated from the sticky top header) */}
        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-sm sm:text-sm text-muted-foreground"
        >
          <Link
            href="/projects"
            className="transition-colors hover:text-foreground"
          >
            {t("home.footer.referenceProjects")}
          </Link>
          <Link
            href="/about#contact"
            className="transition-colors hover:text-foreground"
          >
            {t("home.footer.contactCollaborate")}
          </Link>
          <a
            href="https://github.com/Tfronta/strhub-web/discussions"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-primary transition-colors hover:underline"
          >
            <Github className="h-3.5 w-3.5" aria-hidden />
            {t("home.footer.joinDiscussion")}
          </a>
          <Link
            href="/updates"
            className="transition-colors hover:text-foreground"
          >
            {t("updates.footerLink")}
          </Link>
          <Link
            href="/privacy"
            className="transition-colors hover:text-foreground"
          >
            {t("privacy.title")}
          </Link>
          <ConsentPreferencesButton className="transition-colors hover:text-foreground" />
        </nav>
      </div>
    </footer>
  );
}
