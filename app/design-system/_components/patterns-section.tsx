"use client";

import { useMemo } from "react";
import { AlertCircle, Check, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CodeBlock } from "@/components/ui/code-block";
import { CommandBlock } from "@/components/ui/command-block";
import { NomenclatureNote } from "@/components/NomenclatureNote";
import { ToolCardCompact } from "@/components/tools/ToolCardCompact";
import { TerminalBlock } from "@/components/tutorials/TerminalBlock";
import {
  BoxedList,
  BoxedText,
  ConclusionBox,
  Section,
} from "@/components/verified/report/certificate";
import { VerificationStatusTags } from "@/components/verified/status-tags";
import { useLanguage } from "@/contexts/language-context";
import { buildToolCards } from "@/lib/tools";
import { SpecimenBox } from "./audit-pill";

export function PatternsSection() {
  const { t } = useLanguage();
  const sampleTool = useMemo(() => buildToolCards(t)[0], [t]);

  return (
    <div className="space-y-12">
      {/* 1. FOUR CODE & TERMINAL PATTERNS */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            1. Los 4 Componentes de Código y Terminal que coexisten hoy
          </h2>
          <p className="text-sm text-muted-foreground">
            Dos usan superficie clara (<code className="font-mono">bg-background border</code>)
            y dos usan superficies oscuras distintas (<code className="font-mono">#0b1419</code>{" "}
            en Tutorials vs. <code className="font-mono">slate-950</code> en
            Verified).
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <SpecimenBox
            title="1. <CodeBlock> (superficie adaptativa bg-background)"
            status="canonical"
            where="components/ui/code-block.tsx -> app/tools/page.tsx"
            codeHint="<pre className='bg-background border rounded-md p-3 text-xs font-mono'>"
          >
            <CodeBlock
              label="Ejemplo de configuración / comando"
              code={`HipSTR --bams sample.bam \\\n  --fasta hg38.fa \\\n  --regions str_regions.bed \\\n  --str-vcf output.vcf.gz`}
            />
          </SpecimenBox>

          <SpecimenBox
            title="2. <CommandBlock> (con i18n + InfoTooltip integrado)"
            status="strhub-pattern"
            where="components/ui/command-block.tsx -> app/tools/page.tsx"
            codeHint="<CommandBlock titleKey='...' command='...' infoKey='...' />"
          >
            <CommandBlock
              titleKey="tools.codeLabels.bwaAlignment"
              command={t("tools.commands.card2.commands.bwa")}
              infoKey="tools.commands.card2.info.bwa"
            />
          </SpecimenBox>

          <SpecimenBox
            title="3. <TerminalBlock> (Tutorials: command oscuro vs output claro)"
            status="manual-html"
            where="components/tutorials/TerminalBlock.tsx -> /tools/hipstr/tutorial"
            codeHint="command: border-zinc-800 bg-[#0b1419] text-zinc-100 | output: bg-muted/50"
          >
            <div className="space-y-2.5">
              <TerminalBlock
                variant="command"
                code="samtools index -@ 4 HG002.aligned.bam"
              />
              <TerminalBlock
                variant="output"
                code="[main] Indexed 1,420,912 alignments in 0.8s (exit 0)"
              />
            </div>
          </SpecimenBox>

          <SpecimenBox
            title="4. Shell de <RecordedTerminal> (Verified Reports)"
            status="manual-html"
            where="components/verified/report/terminal.tsx"
            codeHint="border-slate-800 bg-slate-950 text-slate-100 + footer bg-slate-900/70"
            note="Misma intención de terminal oscura que Tutorial, pero con paleta slate-* en lugar de zinc/#0b1419."
          >
            <figure className="overflow-hidden rounded-lg border border-slate-800 bg-slate-950 text-slate-100">
              <figcaption className="flex items-center justify-between gap-2 border-b border-slate-800 px-3 py-2 text-xs">
                <span className="font-semibold">Recorded execution</span>
                <span className="text-slate-300">run.log</span>
              </figcaption>
              <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">
                <code>{`$ hipstr --bams /data/in/sample.bam --str-vcf out.vcf.gz\nHipSTR Execution Summary: Genotyped 27 loci (0 failed)`}</code>
              </pre>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-green-400" />
                  <span className="font-medium text-slate-200">Output verified:</span>
                  <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-100">
                    out.vcf.gz
                  </code>
                </span>
                <span className="tabular-nums text-slate-400">· 27 STR loci</span>
              </div>
            </figure>
          </SpecimenBox>
        </div>
      </section>

      {/* 2. ALERTS, CALLOUTS & VERIFIED CERTIFICATE BLOCKS */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            2. Alertas, Avisos y Vocabulario de Certificado (Verified)
          </h2>
          <p className="text-sm text-muted-foreground">
            <code className="font-mono">&lt;Alert&gt;</code> de Shadcn solo se
            usa 1 vez en toda la app; en paralelo existen estos bloques de aviso
            y de reporte técnico.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <SpecimenBox
            title="Shadcn <Alert> semántico (success / warning / info / destructive)"
            status="canonical"
            where="ui/alert.tsx, NomenclatureNote.tsx, verified-start.tsx, findings.tsx"
          >
            <div className="space-y-2.5">
              <Alert variant="success">
                <CheckCircle2 className="h-4 w-4" />
                <AlertTitle>Success Alert</AlertTitle>
                <AlertDescription>
                  Variante <code className="font-mono">success</code> con el nuevo token verde.
                </AlertDescription>
              </Alert>

              <Alert variant="warning">
                <TriangleAlert className="h-4 w-4" />
                <AlertTitle>Warning Alert</AlertTitle>
                <AlertDescription>
                  Variante <code className="font-mono">warning</code> con <code className="font-mono">bg-warning/10 text-warning</code>.
                </AlertDescription>
              </Alert>

              <Alert variant="info">
                <Info className="h-4 w-4" />
                <AlertTitle>Info Alert</AlertTitle>
                <AlertDescription>
                  Variante <code className="font-mono">info</code> con <code className="font-mono">bg-info/10 text-info</code>.
                </AlertDescription>
              </Alert>

              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Destructive Alert</AlertTitle>
                <AlertDescription>
                  Usado en <code className="font-mono">app/tools/fasta-generator/page.tsx</code>.
                </AlertDescription>
              </Alert>

              <div className="rounded-lg border border-border bg-muted/35 p-3 text-xs">
                <div className="flex items-start gap-2">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" />
                  <div className="space-y-1.5">
                    <p className="font-semibold text-foreground">
                      Banner informativo en Verified Start (bg-muted/35 + text-info)
                    </p>
                    <VerificationStatusTags
                      autoRow={{ level: "content", verdict: "runs", instrument: "documented" }}
                      autoNote="a66d839 · 2026-12-01"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-warning/35 bg-warning/5 dark:bg-warning/10 p-3.5 text-xs">
                <p className="font-semibold text-warning">
                  Caja de hallazgos / advertencia (findings.tsx)
                </p>
                <p className="mt-1 text-muted-foreground">
                  Unificada con <code className="font-mono">border-warning/35 bg-warning/5 dark:bg-warning/10</code>.
                </p>
              </div>

              <NomenclatureNote
                className="text-xs text-muted-foreground border-t border-border pt-2"
                text="Nota académica reutilizable: designación armonizada según {citation}."
              />
            </div>
          </SpecimenBox>

          <SpecimenBox
            title="Primitivas del Certificado / PDF en Verified"
            status="manual-html"
            where="components/verified/report/certificate.tsx"
            codeHint="<Section>, <BoxedText tone='teal | grey'>, <BoxedList>, <ConclusionBox>"
            note="Componentes limpios y bien estructurados que replican el PDF; candidatos ideales a quedar documentados como sub-sistema de Reportes."
          >
            <div className="[&>section.mt-10]:mt-0 space-y-3">
              <Section n="1" title="Scope & Conclusions">
                <BoxedText tone="teal">
                  <p className="text-sm">
                    <strong>BoxedText (tone=&quot;teal&quot;):</strong>{" "}
                    <code className="font-mono text-xs">border-l-4 border-teal-600 bg-teal-50/60</code>.
                  </p>
                </BoxedText>
                <BoxedList
                  tone="grey"
                  lead="BoxedList (tone='grey'):"
                  items={[
                    "Ejecutado en contenedor aislado sin red",
                    "Entradas trazadas desde datasets/index.json",
                  ]}
                />
                <ConclusionBox
                  items={[
                    {
                      title: "ConclusionBox",
                      body: "Renderiza `<Diamond />` de Lucide + código inline con `InlineCodeText`.",
                    },
                  ]}
                />
              </Section>
            </div>
          </SpecimenBox>
        </div>
      </section>

      {/* 3. DOMAIN CARDS COMPARISON */}
      {sampleTool && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              3. Componente de Dominio con Variantes Reales: &lt;ToolCardCompact&gt;
            </h2>
            <p className="text-sm text-muted-foreground">
              Ejemplo existente en <code className="font-mono">components/tools/ToolCardCompact.tsx</code>{" "}
              de cómo un mismo componente resuelve dos densidades sin duplicar
              lógica (<code className="font-mono">variant=&quot;catalog&quot;</code>{" "}
              en /tools vs. <code className="font-mono">variant=&quot;marker&quot;</code>{" "}
              en /marker/[id]).
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2 items-start">
            <div className="space-y-2">
              <p className="font-mono text-xs text-muted-foreground">
                variant=&quot;catalog&quot; (border-0 + gradiente, usado en /tools)
              </p>
              <ToolCardCompact
                card={sampleTool}
                variant="catalog"
                badgeLabel="Supported"
              />
            </div>

            <div className="space-y-2">
              <p className="font-mono text-xs text-muted-foreground">
                variant=&quot;marker&quot; (con border + padding compacto, usado en /marker/[id])
              </p>
              <ToolCardCompact
                card={sampleTool}
                variant="marker"
                badgeLabel="Supported"
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
