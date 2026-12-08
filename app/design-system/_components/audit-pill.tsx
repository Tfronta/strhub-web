import type React from "react";
import { cn } from "@/lib/utils";
import type { AuditStatus } from "../_data/inventory";

const STATUS_META: Record<
  AuditStatus,
  { label: string; classes: string }
> = {
  canonical: {
    label: "Canónico Shadcn",
    classes:
      "border-border bg-muted text-foreground",
  },
  "strhub-pattern": {
    label: "Patrón STRhub (main)",
    classes:
      "border-primary/35 bg-primary/10 text-primary",
  },
  "forced-override": {
    label: "Override forzado",
    classes:
      "border-amber-600/40 bg-amber-50/90 text-amber-950 dark:border-amber-500/45 dark:bg-amber-950/50 dark:text-amber-200",
  },
  "manual-html": {
    label: "A mano (sin Shadcn)",
    classes:
      "border-red-600/35 bg-red-50/90 text-red-900 dark:border-red-500/40 dark:bg-red-950/50 dark:text-red-200",
  },
  unused: {
    label: "Instalado sin uso",
    classes:
      "border-border bg-muted/50 text-muted-foreground",
  },
};

export function AuditPill({
  status,
  className,
}: {
  status: AuditStatus;
  className?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium leading-tight shrink-0",
        meta.classes,
        className,
      )}
    >
      {meta.label}
    </span>
  );
}

export function FileChip({ path }: { path: string }) {
  return (
    <code className="inline-block rounded border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
      {path}
    </code>
  );
}

export function SpecimenBox({
  title,
  status,
  where,
  codeHint,
  note,
  children,
  className,
}: {
  title: string;
  status: AuditStatus;
  where?: string;
  codeHint?: string;
  note?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between rounded-xl border border-border bg-card p-4 space-y-3",
        className,
      )}
    >
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
          <AuditPill status={status} />
        </div>
        {where && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-muted-foreground">Usado en:</span>
            <FileChip path={where} />
          </div>
        )}
        {note && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {note}
          </p>
        )}
      </div>

      <div className="rounded-lg border border-dashed border-border bg-background p-4">
        {children}
      </div>

      {codeHint && (
        <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
          <code>{codeHint}</code>
        </pre>
      )}
    </div>
  );
}
