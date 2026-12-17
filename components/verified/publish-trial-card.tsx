"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Globe, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";
import type { PublishEligibilityResult } from "@/lib/verified/publish-eligibility";

export function PublishTrialCard({
  trialId,
  eligibility,
  existingPublishedHref,
}: {
  trialId: string;
  eligibility: PublishEligibilityResult | null | undefined;
  existingPublishedHref?: string | null;
}) {
  const { t } = useLanguage();
  const [phase, setPhase] = useState<
    "prompt" | "dismissed" | "publishing" | "published" | "error"
  >(existingPublishedHref || eligibility?.alreadyPublished ? "published" : "prompt");
  const [publishedUrl, setPublishedUrl] = useState<string>(
    existingPublishedHref || eligibility?.url || "/verified",
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (existingPublishedHref) {
      setPublishedUrl(existingPublishedHref);
      setPhase("published");
    } else if (eligibility?.alreadyPublished) {
      setPublishedUrl(eligibility.url);
      setPhase("published");
    }
  }, [existingPublishedHref, eligibility]);

  useEffect(() => {
    if (phase !== "publishing") return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const started = Date.now();

    async function pollPublish() {
      try {
        const res = await fetch(
          `/api/verify/trial/publish?id=${encodeURIComponent(trialId)}`,
        );
        const data = await res.json();
        if (stopped) return;
        if (res.ok && data.ok) {
          if (data.url) setPublishedUrl(String(data.url));
          if (data.state === "published") {
            setPhase("published");
            return;
          }
          if (data.state === "failed") {
            setErrorMsg(t("verified.trial.publishCard.errorGeneric"));
            setPhase("error");
            return;
          }
        }
      } catch {
        // transient; keep polling
      }
      if (!stopped && Date.now() - started < 3 * 60 * 1000) {
        timer = setTimeout(pollPublish, 3500);
      } else if (!stopped) {
        setErrorMsg(t("verified.trial.publishCard.errorGeneric"));
        setPhase("error");
      }
    }

    timer = setTimeout(pollPublish, 3500);
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [phase, trialId, t]);

  if (phase === "published") {
    return (
      <section className="my-6 rounded-xl border border-success/35 bg-success/5 p-5 dark:bg-success/10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-success"
              aria-hidden
            />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">
                {t("verified.trial.publishCard.publishedTitle")}
              </h3>
              <p className="text-sm text-muted-foreground">
                {t("verified.trial.publishCard.publishedBody")}
              </p>
            </div>
          </div>
          <Button asChild size="sm" className="shrink-0">
            <Link href={publishedUrl}>
              {t("verified.trial.publishCard.openPublishedCta")}
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden />
            </Link>
          </Button>
        </div>
      </section>
    );
  }

  // Only show the opt-in publish card when eligible (bioinformatics domain + valid card owner)
  if (!eligibility?.eligible) {
    return null;
  }

  async function handlePublish() {
    setErrorMsg(null);
    setPhase("publishing");
    try {
      const res = await fetch("/api/verify/trial/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: trialId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(t("verified.trial.publishCard.errorGeneric"));
        setPhase("error");
        return;
      }
      if (data.url) setPublishedUrl(String(data.url));
      if (data.state === "published") {
        setPhase("published");
      }
    } catch {
      setErrorMsg(t("verified.trial.publishCard.errorGeneric"));
      setPhase("error");
    }
  }

  if (phase === "dismissed") {
    return (
      <div className="my-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/25 px-4 py-2.5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {t("verified.trial.publishCard.keptPrivateNote")}
        </span>
        <button
          type="button"
          onClick={() => setPhase("prompt")}
          className="font-medium text-primary hover:underline"
        >
          {t("verified.trial.publishCard.publishLaterLink")}
        </button>
      </div>
    );
  }

  return (
    <section className="my-6 rounded-xl border border-primary/30 bg-primary/5 p-5 sm:p-6 dark:bg-primary/10">
      <div className="flex items-start gap-3">
        <Globe className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
              {t("verified.trial.publishCard.eyebrow")}
            </p>
            <h3 className="mt-1 text-base font-semibold text-foreground sm:text-lg">
              {t("verified.trial.publishCard.title")}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {t("verified.trial.publishCard.body")}
            </p>
          </div>

          {phase === "error" && errorMsg && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {errorMsg}
            </p>
          )}

          {phase === "publishing" ? (
            <div
              className="inline-flex items-center gap-2 text-sm font-medium text-primary"
              aria-live="polite"
            >
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              <span>{t("verified.trial.publishCard.publishing")}</span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              <Button type="button" size="sm" onClick={handlePublish}>
                {t("verified.trial.publishCard.publishCta")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPhase("dismissed")}
              >
                {t("verified.trial.publishCard.keepPrivateCta")}
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
