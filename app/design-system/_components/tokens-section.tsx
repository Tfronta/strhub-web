"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { AlertTriangle } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { POPULATION_COLOR_VARIABLES } from "@/lib/populationColors";
import { TONE, VERDICT_TONE } from "@/lib/verified/badge";
import {
  CHART_TOKENS,
  CONTAINER_USAGE_MAP,
  CORE_SURFACE_TOKENS,
} from "../_data/inventory";
import { AuditPill, FileChip } from "./audit-pill";

export function TokensSection() {
  const { resolvedTheme } = useTheme();
  const [computedMap, setComputedMap] = useState<Record<string, string>>({});

  useEffect(() => {
    const map: Record<string, string> = {};
    const vars = [
      ...CORE_SURFACE_TOKENS.map((t) => t.cssVar),
      ...CHART_TOKENS.map((c) => c.cssVar),
      "--ring",
    ];
    for (const v of vars) {
      const probe = document.createElement("span");
      probe.style.position = "absolute";
      probe.style.visibility = "hidden";
      probe.style.backgroundColor = `var(${v})`;
      document.body.appendChild(probe);
      map[v] = getComputedStyle(probe).backgroundColor;
      probe.remove();
    }
    setComputedMap(map);
  }, [resolvedTheme]);

  return (
    <div className="space-y-12">
      {/* 1. Core CSS Variables from app/globals.css */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              1. Design Tokens activos en producción
            </h2>
            <p className="text-sm text-muted-foreground">
              Leídos en tiempo real desde <FileChip path="app/globals.css" />.
              Cambiá entre Light y Dark arriba para ver la dualidad actual
              (azul-cyan/teal en Light vs. monocromo blanco/gris en Dark).
            </p>
          </div>
          <span className="rounded-md border border-border bg-muted px-2.5 py-1 font-mono text-xs">
            --radius: 0.625rem (10px)
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {CORE_SURFACE_TOKENS.map((token) => (
            <div
              key={token.cssVar}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-3 space-y-2.5"
            >
              <div className="space-y-2">
                <div
                  className={`h-14 w-full rounded-lg border border-border flex items-end justify-between px-2.5 py-1.5 text-xs font-semibold ${token.tailwindClass}`}
                >
                  <span>{token.name}</span>
                  <span className="font-mono text-[10px] opacity-85">Aa</span>
                </div>
                <div>
                  <code className="font-mono text-xs font-semibold text-foreground">
                    {token.cssVar}
                  </code>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {token.role}
                  </p>
                </div>
              </div>

              <div className="space-y-1 border-t border-border pt-2 font-mono text-[10px] text-muted-foreground">
                <div className="flex justify-between gap-1">
                  <span>Light:</span>
                  <span className="text-foreground">{token.lightOklch}</span>
                </div>
                <div className="flex justify-between gap-1">
                  <span>Dark:</span>
                  <span className="text-foreground">{token.darkOklch}</span>
                </div>
                {computedMap[token.cssVar] && (
                  <div className="flex justify-between gap-1">
                    <span>Actual:</span>
                    <span className="truncate text-primary">
                      {computedMap[token.cssVar]}
                    </span>
                  </div>
                )}
                {token.auditNote && (
                  <p className="mt-1.5 rounded bg-amber-50/80 dark:bg-amber-950/40 p-1.5 font-sans text-[11px] leading-snug text-amber-950 dark:text-amber-200 border border-amber-500/30">
                    {token.auditNote}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Brand, Charts, Population & Hardcoded Section Palettes */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            2. Paletas de Dominio, Gráficos y Colores fuera de globals.css
          </h2>
          <p className="text-sm text-muted-foreground">
            Colores que conviven hoy en el sitio entre SVG de marca, series de
            gráficos, genética poblacional, categorías de marcadores y estados
            de Verified.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Brand + Charts */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                Isologo (#0099a3) y Series --chart-1..5
              </h3>
              <AuditPill status="strhub-pattern" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
              <div
                className="rounded-lg p-2.5 text-white flex flex-col justify-between h-16"
                style={{ backgroundColor: "#0099a3" }}
              >
                <span className="font-semibold">Isologo</span>
                <span className="font-mono text-[10px]">#0099a3</span>
              </div>
              {CHART_TOKENS.map((c) => (
                <div
                  key={c.cssVar}
                  className="rounded-lg p-2.5 text-white flex flex-col justify-between h-16 border border-black/10"
                  style={{ backgroundColor: `var(${c.cssVar})` }}
                >
                  <span className="font-semibold">{c.name}</span>
                  <span className="font-mono text-[10px]">{c.cssVar}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Nota: en <FileChip path="app/about/page.tsx" /> se usa{" "}
              <code className="font-mono">border-l-[#0099a3]</code> literal en
              vez de un token CSS.
            </p>
          </div>

          {/* Population Colors */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                Poblaciones (<FileChip path="lib/populationColors.ts" />)
              </h3>
              <AuditPill status="strhub-pattern" />
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 text-xs">
              {Object.entries(POPULATION_COLOR_VARIABLES).map(([code, hex]) => (
                <div
                  key={code}
                  className="rounded-lg border border-black/10 p-2 text-slate-900 flex flex-col justify-between h-14"
                  style={{ backgroundColor: hex }}
                >
                  <span className="font-bold">{code}</span>
                  <span className="font-mono text-[10px]">{hex}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Centralizados para Recharts en Datasets y Mix Profiles (NGS / CE).
            </p>
          </div>

          {/* Catalog Marker Categories */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                Categorías del Catálogo (<FileChip path="app/catalog/page.tsx" />)
              </h3>
              <AuditPill status="forced-override" />
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-2.5 text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100">
                <div className="font-semibold">CODIS / Y-STR</div>
                <div className="font-mono text-[10px] opacity-80">blue-50 / 950</div>
              </div>
              <div className="rounded-lg border border-green-200 bg-green-50 p-2.5 text-green-900 dark:border-green-800 dark:bg-green-950 dark:text-green-100">
                <div className="font-semibold">Autosomal</div>
                <div className="font-mono text-[10px] opacity-80">green-50 / 950</div>
              </div>
              <div className="rounded-lg border border-purple-200 bg-purple-50 p-2.5 text-purple-900 dark:border-purple-800 dark:bg-purple-950 dark:text-purple-100">
                <div className="font-semibold">X-STR</div>
                <div className="font-mono text-[10px] opacity-80">purple-50 / 950</div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              En el archivo huérfano <FileChip path="styles/globals.css" />{" "}
              existían variables <code className="font-mono">--tile-codis/auto/y/x</code>,
              pero en producción están escritas directo con Tailwind{" "}
              <code className="font-mono">blue/green/purple</code>.
            </p>
          </div>

          {/* Verified Semantic Status Tones */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                Tonos de Estado en Verified (<FileChip path="lib/verified/badge.ts" />)
              </h3>
              <AuditPill status="canonical" />
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {(Object.keys(TONE) as Array<keyof typeof TONE>).map((k) => (
                <span
                  key={k}
                  className={`inline-flex items-center rounded-md border px-2.5 py-1 font-semibold ${TONE[k]}`}
                >
                  TONE.{k}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {(Object.keys(VERDICT_TONE) as Array<keyof typeof VERDICT_TONE>).map(
                (k) => (
                  <span
                    key={k}
                    className={`inline-flex items-center rounded-md border px-2.5 py-1 font-medium ${VERDICT_TONE[k]}`}
                  >
                    VERDICT.{k}
                  </span>
                ),
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Unificados sobre los tokens suaves <code className="font-mono">success</code> (verde),{" "}
              <code className="font-mono">warning</code> (ámbar),{" "}
              <code className="font-mono">destructive</code> (rojo),{" "}
              <code className="font-mono">info</code> (azul) y{" "}
              <code className="font-mono">muted</code> en Web y en los reportes PDF (<code className="font-mono">generate_pdf.py</code> / <code className="font-mono">manual_record.py</code>).
            </p>
          </div>
        </div>
      </section>

      {/* 3. Typography & Real Heading Variations */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            3. Escala Tipográfica Real y Variaciones de Encabezados
          </h2>
          <p className="text-sm text-muted-foreground">
            Fuente base: <code className="font-mono">Inter (--font-sans)</code>{" "}
            y <code className="font-mono">ui-monospace (--font-mono)</code>.
            Abajo se muestran las jerarquías que coexisten hoy.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card divide-y divide-border">
          <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs text-muted-foreground">
                  Hero H1 · text-4xl md:text-5xl font-bold
                </span>
                <AuditPill status="strhub-pattern" />
              </div>
              <p className="text-4xl md:text-5xl font-bold text-balance">
                Central Hub for{" "}
                <span className="text-gradient">Short Tandem Repeats</span>
              </p>
            </div>
            <div className="max-w-xs text-xs text-muted-foreground flex items-start gap-1.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <span>
                <code className="font-mono">.text-gradient</code> se usa en 8
                archivos (Header, Footer, Home, Catalog, Search, Motif Explorer,
                Admin), pero su CSS quedó en{" "}
                <FileChip path="styles/globals.css" /> (no importado).
              </span>
            </div>
          </div>

          <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="font-mono text-xs text-muted-foreground">
                  &lt;PageTitle /&gt; · text-3xl font-bold tracking-tight + text-lg
                </span>
                <AuditPill status="strhub-pattern" />
              </div>
              <PageTitle
                title="STR Marker Catalog"
                description="Descripción estándar de página (12 rutas usan este componente)."
              />
            </div>
            <FileChip path="components/page-title.tsx" />
          </div>

          <div className="p-4 grid gap-4 md:grid-cols-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-muted-foreground">
                  H1 variante A (24px semibold)
                </span>
                <AuditPill status="forced-override" />
              </div>
              <p className="text-2xl font-semibold text-foreground">
                D3S1358 / How to read a report
              </p>
              <FileChip path="MarkerView.tsx & verified-how-to-read.tsx" />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-muted-foreground">
                  H1 variante B (Cover Certificado)
                </span>
                <AuditPill status="forced-override" />
              </div>
              <p className="text-3xl sm:text-4xl font-bold tracking-tight">
                HipSTR · Verified Report
              </p>
              <FileChip path="verified/report/cover.tsx" />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-muted-foreground">
                  H2 Certificado numerado
                </span>
                <AuditPill status="manual-html" />
              </div>
              <div className="flex items-baseline gap-3 border-b-2 border-teal-600/50 pb-1">
                <span className="font-mono text-base font-bold text-teal-700 dark:text-teal-400">
                  1
                </span>
                <span className="text-base font-bold uppercase tracking-wider">
                  Verification Ladder
                </span>
              </div>
              <FileChip path="verified/report/certificate.tsx" />
            </div>
          </div>
        </div>
      </section>

      {/* 4. Containers, Widths & Spacing Audit */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            4. Mapa de Contenedores, Anchos y Espaciados por Ruta
          </h2>
          <p className="text-sm text-muted-foreground">
            Comparativa visual de los 5 anchos de contenedor que coexisten hoy y
            auditoría de paddings / <code className="font-mono">&lt;main&gt;</code>{" "}
            anidados.
          </p>
        </div>

        {/* Visual width bars */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-2.5 text-xs">
          <div className="w-full rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 flex justify-between">
            <span className="font-semibold text-primary">
              container mx-auto px-4 (unificado en Header, Footer y vistas principales)
            </span>
            <span className="font-mono text-muted-foreground">
              Home, Catalog, Datasets, Tools, FASTA, IGV, Motif, Basics, Mix, About, Verified List
            </span>
          </div>
          <div className="max-w-4xl rounded-md border border-border bg-muted/60 px-3 py-1.5 flex justify-between">
            <span className="font-semibold">max-w-4xl (896px) px-4</span>
            <span className="font-mono text-muted-foreground">
              /verified/[slug], /verified/trial, /verified/requirements
            </span>
          </div>
          <div className="max-w-3xl rounded-md border border-border bg-muted/60 px-3 py-1.5 flex justify-between">
            <span className="font-semibold">max-w-3xl (768px) px-4</span>
            <span className="font-mono text-muted-foreground">
              /privacy, /verified/submit, /check, /how-to-read, /manual, editorial
            </span>
          </div>
        </div>

        {/* Route layout table */}
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/60 text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Ruta</th>
                <th className="px-3 py-2.5 font-semibold">Root Tag</th>
                <th className="px-3 py-2.5 font-semibold">Contenedor / Padding H</th>
                <th className="px-3 py-2.5 font-semibold">Padding V</th>
                <th className="px-3 py-2.5 font-semibold">Encabezado H1</th>
                <th className="px-3 py-2.5 font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {CONTAINER_USAGE_MAP.map((row) => (
                <tr key={row.route} className="align-top hover:bg-muted/30">
                  <td className="px-3 py-2.5 font-medium text-foreground">
                    <div>{row.route}</div>
                    <div className="mt-0.5">
                      <FileChip path={row.file} />
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono">
                    <span
                      className={
                        row.rootTag.includes("main")
                          ? "text-amber-700 dark:text-amber-300 font-semibold"
                          : "text-muted-foreground"
                      }
                    >
                      {row.rootTag}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px]">
                    {row.containerClasses}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px]">
                    {row.verticalPadding}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-mono text-[11px]">{row.headingPattern}</div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {row.note}
                    </p>
                  </td>
                  <td className="px-3 py-2.5">
                    <AuditPill status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
