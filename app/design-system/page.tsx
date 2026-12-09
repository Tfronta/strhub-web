"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { Eye, Layers, Moon, Palette, Sun, TableProperties } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/page-title";
import { AuditPill } from "./_components/audit-pill";
import { PatternsSection } from "./_components/patterns-section";
import { PrimitivesSection } from "./_components/primitives-section";
import { TokensSection } from "./_components/tokens-section";
import { UsageMapSection } from "./_components/usage-map-section";

type TabKey = "all" | "tokens" | "primitives" | "patterns" | "map";

const NAV_TABS: Array<{ id: TabKey; label: string; icon: typeof Palette }> = [
  { id: "all", label: "Ver todo corrido", icon: Eye },
  { id: "tokens", label: "1. Tokens, Tipografía y Contenedores", icon: Palette },
  { id: "primitives", label: "2. Componentes y Overrides", icon: Layers },
  { id: "patterns", label: "3. Patrones y Verified", icon: Layers },
  { id: "map", label: "4. Mapa de Uso (53 UI + Dominio)", icon: TableProperties },
];

export default function DesignSystemPlaygroundPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background">
      {/* Top header & KPI summary */}
      <div className="border-b border-border bg-muted/25">
        <div className="container mx-auto px-4 py-8 space-y-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-primary" />
                Ruta interna <code className="font-mono">noindex</code> · Fotografía real de{" "}
                <code className="font-mono">main</code> sin modificar producción
              </div>
              <PageTitle
                title="STRhub Design System & UI Audit Playground"
                description="Relevamiento vivo de todos los tokens, componentes Shadcn, variantes forzadas, espaciados y patrones manuales que existen hoy en strhub-web."
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setTheme(resolvedTheme === "dark" ? "light" : "dark")
                }
                className="gap-1.5"
              >
                {resolvedTheme === "dark" ? (
                  <>
                    <Sun className="h-4 w-4" />
                    Cambiar a Light Mode
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4" />
                    Cambiar a Dark Mode
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Audit KPI Summary Tiles */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
            <div className="rounded-xl border border-border bg-card p-3.5">
              <div className="text-muted-foreground">Primitivas en components/ui</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                26 <span className="text-sm font-normal text-muted-foreground">/ 53 usadas</span>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                25 componentes Shadcn instalados con 0 imports
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-3.5">
              <div className="text-muted-foreground">&lt;Button&gt; con override</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                72 <span className="text-sm font-normal text-muted-foreground">/ 140 (51%)</span>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                h-7 rounded-full, h-8 rounded-sm, h-11 text-base + links manuales
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-3.5">
              <div className="text-muted-foreground">&lt;Card&gt; con override</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                69 <span className="text-sm font-normal text-muted-foreground">/ 86 (80%)</span>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                6 estilos conviviendo (gradiente border-0, sombra dark, divs Verified)
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-3.5">
              <div className="text-muted-foreground">&lt;Badge&gt; con override</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                41 <span className="text-sm font-normal text-muted-foreground">/ 51 (80%)</span>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                rounded-sm, bg-muted pisando secondary + StatusTags paralelo
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-3.5">
              <div className="text-muted-foreground">Colores Tailwind manuales</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                646 <span className="text-sm font-normal text-muted-foreground">en Verified</span>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                vs. 0 en Basics, Datasets, Mix Profiles y components/tools
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-muted-foreground mr-1">
              Leyenda de diagnóstico:
            </span>
            <AuditPill status="canonical" />
            <AuditPill status="strhub-pattern" />
            <AuditPill status="forced-override" />
            <AuditPill status="manual-html" />
            <AuditPill status="unused" />
          </div>
        </div>
      </div>

      {/* Sticky Section Switcher */}
      <div className="sticky top-[73px] z-40 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-2.5 flex items-center gap-1.5 overflow-x-auto">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-10 space-y-16">
        {(activeTab === "all" || activeTab === "tokens") && <TokensSection />}
        {(activeTab === "all" || activeTab === "primitives") && (
          <PrimitivesSection />
        )}
        {(activeTab === "all" || activeTab === "patterns") && (
          <PatternsSection />
        )}
        {(activeTab === "all" || activeTab === "map") && <UsageMapSection />}
      </div>
    </div>
  );
}
