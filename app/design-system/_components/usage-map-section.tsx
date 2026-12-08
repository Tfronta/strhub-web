"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  COMPONENT_INVENTORY,
  type AuditStatus,
} from "../_data/inventory";
import { AuditPill, FileChip } from "./audit-pill";

const FILTERS: Array<{ id: "all" | AuditStatus; label: string }> = [
  { id: "all", label: "Todos" },
  { id: "forced-override", label: "Con overrides forzados" },
  { id: "manual-html", label: "Hechos a mano (sin Shadcn)" },
  { id: "strhub-pattern", label: "Patrón STRhub" },
  { id: "canonical", label: "Canónico Shadcn" },
  { id: "unused", label: "Instalados sin uso (25)" },
];

export function UsageMapSection() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | AuditStatus>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMPONENT_INVENTORY.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        item.name,
        item.source,
        item.category,
        item.variantsUsed,
        item.forcedStylesSummary,
        ...item.usedIn,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query, statusFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          Mapa Completo de Uso de Componentes, Variantes y Overrides
        </h2>
        <p className="text-sm text-muted-foreground">
          Inventario cruzado de los 53 archivos en{" "}
          <code className="font-mono">components/ui/</code>, componentes
          compartidos y patrones manuales por sección.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar por componente, ruta o clase (ej. rounded, Verified, Badge)..."
            className="pl-9 pr-8"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Limpiar búsqueda"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inventory table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-muted/60 text-muted-foreground">
            <tr>
              <th className="px-3.5 py-2.5 font-semibold">Componente / Categoría</th>
              <th className="px-3.5 py-2.5 font-semibold">Alcance</th>
              <th className="px-3.5 py-2.5 font-semibold">Dónde se usa</th>
              <th className="px-3.5 py-2.5 font-semibold">Variantes y Diagnóstico de Overrides</th>
              <th className="px-3.5 py-2.5 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((item) => (
              <tr key={item.name} className="align-top hover:bg-muted/30">
                <td className="px-3.5 py-3 min-w-[210px]">
                  <div className="font-semibold text-sm text-foreground">
                    {item.name}
                  </div>
                  <div className="text-[11px] text-muted-foreground mb-1">
                    {item.category}
                  </div>
                  <FileChip path={item.source} />
                </td>

                <td className="px-3.5 py-3 whitespace-nowrap tabular-nums">
                  <div className="font-medium text-foreground">
                    {item.filesCount} {item.filesCount === 1 ? "archivo" : "archivos"}
                  </div>
                  {typeof item.instancesCount === "number" && (
                    <div className="text-[11px] text-muted-foreground">
                      {item.instancesCount} instancias
                    </div>
                  )}
                  {typeof item.overridesCount === "number" && (
                    <div className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                      {item.overridesCount} con override (
                      {Math.round((item.overridesCount / (item.instancesCount || 1)) * 100)}
                      %)
                    </div>
                  )}
                </td>

                <td className="px-3.5 py-3 min-w-[180px]">
                  {item.usedIn.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {item.usedIn.map((place) => (
                        <Badge
                          key={place}
                          variant="outline"
                          className="text-[11px] font-normal px-1.5 py-0"
                        >
                          {place}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <span className="text-muted-foreground italic">
                      Sin referencias actuales
                    </span>
                  )}
                </td>

                <td className="px-3.5 py-3 min-w-[300px] space-y-1">
                  <div className="font-mono text-[11px] text-foreground">
                    {item.variantsUsed}
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {item.forcedStylesSummary}
                  </p>
                </td>

                <td className="px-3.5 py-3 whitespace-nowrap">
                  <AuditPill status={item.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
