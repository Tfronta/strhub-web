"use client";

import { useState } from "react";
import {
  BookOpen,
  Check,
  ChevronsUpDown,
  Database,
  ExternalLink,
  Info,
  Lightbulb,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { InfoTip } from "@/components/InfoTip";
import { KvTable } from "@/components/verified/report/certificate";
import { VerificationStatusTags } from "@/components/verified/status-tags";
import { SpecimenBox } from "./audit-pill";

export function PrimitivesSection() {
  const [sliderVal, setSliderVal] = useState([35]);
  const [switchOn, setSwitchOn] = useState(true);
  const [checked, setChecked] = useState(true);
  const [comboOpen, setComboOpen] = useState(false);
  const [comboValue, setComboValue] = useState("D3S1358");
  const [verifiedChip, setVerifiedChip] = useState("all");

  return (
    <div className="space-y-12">
      {/* 1. BUTTONS */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            1. Botones — Variantes Shadcn vs. Overrides Forzados (72 de 140 instancias)
          </h2>
          <p className="text-sm text-muted-foreground">
            Pasá el mouse sobre <code className="font-mono">outline</code> y{" "}
            <code className="font-mono">ghost</code> en modo Light para ver el
            hover teal de <code className="font-mono">--accent</code> que
            motivó los botones manuales con <code className="font-mono">hover:bg-muted</code>.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <SpecimenBox
            title="Variantes y tamaños nativos de <Button>"
            status="canonical"
            where="components/ui/button.tsx (39 archivos)"
            codeHint='variant="default | secondary | outline | ghost | destructive | link" · size="sm | default | lg | icon"'
            note="En el sitio: outline (76), default (44), ghost (19), secondary (1), size='lg' (0)."
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="default">Default</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline (hover)</Button>
                <Button variant="ghost">Ghost (hover)</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="link">Link</Button>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <Button size="sm" variant="outline">
                  size=&quot;sm&quot; (h-8)
                </Button>
                <Button size="default" variant="outline">
                  size=&quot;default&quot; (h-9)
                </Button>
                <Button size="lg" variant="outline">
                  size=&quot;lg&quot; (h-10 · 0 usos)
                </Button>
                <Button size="icon" variant="ghost" aria-label="Search icon">
                  <Search className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </SpecimenBox>

          <SpecimenBox
            title="Tamaños, radios y botones hechos a mano en páginas"
            status="forced-override"
            where="tools/page.tsx, fasta-generator, verified-list.tsx, mix-profiles"
            codeHint='h-7 rounded-full text-xs | h-8 rounded-sm | h-11 text-base | <Link className="border hover:bg-muted">'
            note="Cinco radios y alturas distintas para acciones equivalentes."
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  className="h-7 text-xs rounded-full px-2.5"
                >
                  Tools pill (h-7 rounded-full)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs font-normal rounded-sm px-3"
                >
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Tools CTA (rounded-sm)
                </Button>
                <Button className="h-11 text-base font-semibold tracking-tight">
                  FASTA CTA (h-11 text-base)
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <span className="cursor-pointer inline-flex items-center gap-1.5 rounded-md border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">
                  Verified &lt;Link&gt; manual (hover:bg-muted)
                </span>
                <span className="cursor-pointer inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium hover:bg-accent transition-colors">
                  Mix Profiles manual (rounded-xl)
                </span>
              </div>
            </div>
          </SpecimenBox>
        </div>
      </section>

      {/* 2. BADGES & STATUS TAGS */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            2. Badges y Etiquetas de Estado (41 de 51 &lt;Badge&gt; con overrides + sistema Verified)
          </h2>
          <p className="text-sm text-muted-foreground">
            Comparación entre las 4 variantes base de Shadcn, las modificaciones
            locales por página y las pastillas de dos líneas de Verified.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <SpecimenBox
            title="<Badge> de Shadcn + variantes semánticas nuevas"
            status="canonical"
            where="components/ui/badge.tsx (23 archivos)"
            codeHint='variant="default | secondary | outline | success | warning | info | destructive"'
            note="Los 4 estados semánticos comparten la fórmula bg-<token>/10 text-<token> dark:bg-<token>/20."
          >
            <div className="flex flex-wrap gap-2">
              <Badge variant="default">Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="outline">Outline</Badge>
              <Badge variant="success">Success</Badge>
              <Badge variant="warning">Warning</Badge>
              <Badge variant="info">Info</Badge>
              <Badge variant="destructive">Destructive</Badge>
            </div>
          </SpecimenBox>

          <SpecimenBox
            title="Overrides frecuentes sobre <Badge>"
            status="forced-override"
            where="tools/page.tsx, search/page.tsx, MarkerView.tsx, catalog/page.tsx"
            codeHint='rounded-sm font-normal | bg-muted text-muted-foreground | bg-primary/10 text-primary'
            note="Varios archivos pisan variant='secondary' con bg-muted para obtener un chip gris neutro en Light mode."
          >
            <div className="flex flex-wrap gap-2">
              <Badge
                variant="secondary"
                className="text-xs font-normal px-2 py-0.5 rounded-sm"
              >
                Tools (rounded-sm)
              </Badge>
              <Badge
                variant="secondary"
                className="text-xs font-normal px-2 py-0.5 bg-muted text-muted-foreground border-0"
              >
                Marker/Verified (bg-muted)
              </Badge>
              <Badge
                variant="secondary"
                className="bg-primary/10 text-primary border-primary/20"
              >
                Search (primary/10)
              </Badge>
              <Badge
                variant="outline"
                className="font-mono text-xs font-normal px-2 py-0.5 border-muted-foreground/20"
              >
                [TCTA]8 (font-mono)
              </Badge>
              <Badge variant="success">
                NIST (migrado a success)
              </Badge>
            </div>
          </SpecimenBox>

          <SpecimenBox
            title="VerificationStatusTags (estados de Verified)"
            status="strhub-pattern"
            where="components/verified/status-tags.tsx"
            codeHint='<VerificationStatusTags autoRow={...} manualRow={...} />'
            note="Unificadas sobre los tokens suaves success, warning, destructive y muted con números tabulares."
          >
            <div className="space-y-2.5">
              <VerificationStatusTags
                autoRow={{ level: "content", verdict: "runs", instrument: "documented" }}
              />
              <VerificationStatusTags
                autoRow={{
                  level: "io",
                  verdict: "runs",
                  errors_reported: true,
                  instrument: "documented",
                }}
              />
              <VerificationStatusTags
                autoRow={{ level: "installs", verdict: "fails", instrument: "documented" }}
                manualRow={{ level: "io", verdict: "runs", instrument: "curated" }}
              />
            </div>
          </SpecimenBox>
        </div>
      </section>

      {/* 3. CARDS & SURFACES */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            3. Tarjetas y Superficies — Los 6 estilos que conviven hoy
          </h2>
          <p className="text-sm text-muted-foreground">
            80% de las instancias de <code className="font-mono">&lt;Card&gt;</code>{" "}
            modifican borde o fondo, mientras Verified construye tarjetas con{" "}
            <code className="font-mono">&lt;div&gt;</code> manuales.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* Style 1 */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-[11px] text-muted-foreground">
                  1. &lt;Card&gt; base sin overrides
                </span>
              </div>
              <CardTitle>Card Base Shadcn</CardTitle>
              <CardDescription>
                Borde visible + sombra profunda en Dark (0_20px_40px). Usada en
                formularios como FASTA, IGV y Verified Start.
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Style 2 */}
          <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-card to-card/50">
            <CardHeader>
              <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-3">
                <BookOpen className="h-6 w-6 text-primary-foreground" />
              </div>
              <CardTitle>2. Patrón Explorar (Home / Basics)</CardTitle>
              <CardDescription>
                <code className="font-mono text-xs">
                  border-0 bg-gradient-to-br from-card to-card/50
                </code>{" "}
                + ícono cuadrado <code className="font-mono text-xs">bg-primary</code>.
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Style 3 */}
          <Card className="border-0 bg-gradient-to-br from-card to-card/50 transition-all duration-300 hover:shadow-lg hover:from-primary/5 hover:to-accent/5">
            <CardHeader>
              <div className="w-10 h-10 bg-primary/10 text-primary rounded-lg flex items-center justify-center mb-3">
                <Database className="h-5 w-5" />
              </div>
              <CardTitle>3. Tools Built-in (hover tint)</CardTitle>
              <CardDescription>
                Variación en <code className="font-mono text-xs">app/tools/page.tsx</code>:{" "}
                <code className="font-mono text-xs">
                  hover:from-primary/5 hover:to-accent/5
                </code>{" "}
                + ícono <code className="font-mono text-xs">bg-primary/10</code>.
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Style 4 */}
          <Card className="border-0 border-l-4 border-solid border-l-[#0099a3] bg-gradient-to-br from-card to-card/50 py-0">
            <CardContent className="flex items-start gap-3 px-5 py-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary">
                <Lightbulb className="h-5 w-5 text-primary-foreground" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                  4. About Lead Card
                </p>
                <p className="text-base font-bold text-foreground">
                  Borde izquierdo #0099a3
                </p>
                <p className="text-xs text-muted-foreground">
                  Usa <code className="font-mono">border-l-[#0099a3] py-0</code>{" "}
                  en <code className="font-mono">app/about/page.tsx</code>.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Style 5 */}
          <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-blue-900 dark:text-blue-100">
                5. Tile de Categoría (Catalog)
              </CardTitle>
              <CardDescription className="text-blue-800/80 dark:text-blue-200/80">
                Fondos <code className="font-mono text-xs">blue/green/purple-50</code>{" "}
                y <code className="font-mono text-xs">950</code> en Dark para
                filtrar marcadores.
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Style 6 */}
          <div className="rounded-lg border border-teal-600/30 bg-teal-50/20 p-4 dark:border-teal-600/35 dark:bg-teal-950/20 flex flex-col justify-between space-y-2">
            <div>
              <p className="text-sm font-semibold text-foreground">
                6. &lt;div&gt; Semántico Manual (Verified)
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                <code className="font-mono">rounded-lg border p-3/p-4</code> sin{" "}
                <code className="font-mono">&lt;Card&gt;</code>, teñido según
                estado (<code className="font-mono">teal/amber/red/muted</code>).
              </p>
            </div>
            <VerificationStatusTags
              autoRow={{ level: "io", verdict: "runs", instrument: "documented" }}
            />
          </div>
        </div>
      </section>

      {/* 4. FORM CONTROLS & SIZING */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            4. Controles de Formulario y Diferencias de Altura
          </h2>
          <p className="text-sm text-muted-foreground">
            Inputs, Selects, Combobox (<code className="font-mono">Command</code>
            ), Switch, Checkbox, Slider y Textarea.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <SpecimenBox
            title="Escalas de Input y Select (h-9 vs h-10 vs h-11 vs h-12)"
            status="forced-override"
            where="ui/input.tsx, ui/select.tsx, HomePageClient, fasta-generator"
            codeHint='Default h-9 text-sm | Header search h-10 | FASTA/Motif Select h-11 text-base | Home search h-12 text-lg'
          >
            <div className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs">Input estándar (h-9)</Label>
                  <Input placeholder="Buscar marcador (ej. D3S1358)..." />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Select estándar (h-9 text-sm)</Label>
                  <Select defaultValue="tetranucleotide">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tetranucleotide">Tetranucleotide</SelectItem>
                      <SelectItem value="complex">Complex</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">
                  Select forzado en FASTA / Motif Explorer (h-11 text-base)
                </Label>
                <Select defaultValue="hg38">
                  <SelectTrigger className="h-11 text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hg38">GRCh38 / hg38</SelectItem>
                    <SelectItem value="hs1">T2T-CHM13v2.0 / hs1</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">
                  Barra de búsqueda compuesta del Hero (h-12 + text-lg)
                </Label>
                <div className="flex h-12 w-full items-center gap-2 rounded-md border border-input bg-transparent px-3 shadow-xs dark:bg-input/30">
                  <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <Input
                    placeholder="D3S1358, HipSTR, allele frequencies..."
                    className="h-full min-w-0 flex-1 border-0 bg-transparent px-0 py-0 text-lg shadow-none focus-visible:ring-0"
                  />
                  <Button type="button" className="h-10 shrink-0">
                    Buscar
                  </Button>
                </div>
              </div>
            </div>
          </SpecimenBox>

          <SpecimenBox
            title="Combobox (Command), Textarea, Checkbox, Switch y Slider"
            status="canonical"
            where="DownloadPanel, MixProfilesDemo, Catalog, About"
            codeHint="<Popover><Command /> | <Checkbox /> | <Switch /> | <Slider />"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <Popover open={comboOpen} onOpenChange={setComboOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={comboOpen}
                      className="w-52 justify-between"
                    >
                      {comboValue}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-52 p-0">
                    <Command>
                      <CommandInput placeholder="Filtrar locus..." />
                      <CommandList>
                        <CommandEmpty>Sin resultados.</CommandEmpty>
                        <CommandGroup>
                          {["D3S1358", "FGA", "vWA", "TH01"].map((locus) => (
                            <CommandItem
                              key={locus}
                              value={locus}
                              onSelect={(val) => {
                                setComboValue(val.toUpperCase());
                                setComboOpen(false);
                              }}
                            >
                              <Check
                                className={`mr-2 h-4 w-4 ${
                                  comboValue === locus ? "opacity-100" : "opacity-0"
                                }`}
                              />
                              {locus}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="nist-demo"
                    checked={checked}
                    onCheckedChange={(v) => setChecked(Boolean(v))}
                  />
                  <Label htmlFor="nist-demo" className="text-xs">
                    NIST Verified only
                  </Label>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    id="stutter-demo"
                    checked={switchOn}
                    onCheckedChange={setSwitchOn}
                  />
                  <Label htmlFor="stutter-demo" className="text-xs">
                    Simular stutter
                  </Label>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <Label className="text-xs">Proporción mezcla (Mix Profiles)</Label>
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {sliderVal[0]}% : {100 - sliderVal[0]}%
                  </span>
                </div>
                <Slider
                  value={sliderVal}
                  onValueChange={setSliderVal}
                  max={100}
                  step={5}
                />
              </div>

              <Textarea
                rows={2}
                placeholder="Textarea estándar (About, FASTA Generator, Verified Check)..."
              />
            </div>
          </SpecimenBox>
        </div>
      </section>

      {/* 5. TABS, TOOLTIPS, OVERLAYS & SKELETON */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            5. Navegación Interna, 3 Tipos de Tooltip, Overlays y Tablas
          </h2>
          <p className="text-sm text-muted-foreground">
            Comparación de Tabs vs. chips manuales, las 3 implementaciones de
            tooltips <code className="font-mono">(i)</code> y los 3 estilos de
            tablas del sitio.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Tabs comparison */}
          <SpecimenBox
            title="3 variantes de Tabs en el sitio"
            status="forced-override"
            where="ui/tabs.tsx, datasets/page.tsx, verified-list.tsx"
            codeHint="Shadcn default vs. bg-muted/50 p-0 border-0 vs. chips rounded-full manuales"
          >
            <div className="space-y-4">
              <div>
                <p className="mb-1.5 text-xs text-muted-foreground">
                  A. &lt;Tabs&gt; nativo (MarkdownEditor) vs. override Datasets/MarkerView:
                </p>
                <div className="flex flex-wrap gap-3 items-center">
                  <Tabs defaultValue="a">
                    <TabsList>
                      <TabsTrigger value="a">Nativo A</TabsTrigger>
                      <TabsTrigger value="b">Nativo B</TabsTrigger>
                    </TabsList>
                  </Tabs>

                  <Tabs defaultValue="explore">
                    <TabsList className="h-10 bg-muted/50 p-0 rounded-md border-0">
                      <TabsTrigger value="explore">Explore (override)</TabsTrigger>
                      <TabsTrigger value="download">Download</TabsTrigger>
                    </TabsList>
                    <TabsContent value="explore" className="hidden" />
                  </Tabs>
                </div>
              </div>

              <div className="border-t border-border pt-3">
                <p className="mb-1.5 text-xs text-muted-foreground">
                  B. Filtro role=&quot;tablist&quot; hecho a mano en Verified List:
                </p>
                <div className="flex flex-wrap gap-2" role="tablist">
                  {[
                    { id: "all", label: "Todos", count: 18 },
                    { id: "runs", label: "Corren", count: 9 },
                    { id: "manual", label: "Revisión manual", count: 4 },
                  ].map((c) => {
                    const active = verifiedChip === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setVerifiedChip(c.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        <span>{c.label}</span>
                        <span
                          className={`rounded-full px-1.5 text-[10px] tabular-nums ${
                            active
                              ? "bg-primary-foreground/20 text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {c.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </SpecimenBox>

          {/* Tooltips, Dialog, Sheet, Accordion, Skeleton */}
          <SpecimenBox
            title="3 Tooltips superpuestos + Dialog / Sheet / Accordion / Skeleton"
            status="forced-override"
            where="ui/tooltip.tsx, InfoTip.tsx, ui/info-tooltip.tsx, ui/skeleton.tsx"
            codeHint="<Tooltip> manual vs <InfoTip term='...' /> vs <InfoTooltip content='...' />"
            note="<Skeleton> ya corregido a bg-muted (antes pulsaba en teal oscuro con bg-accent)."
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1">
                  1. Tooltip crudo:
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Info className="h-3.5 w-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-xs">
                      Tooltip armado manualmente en 12 archivos.
                    </TooltipContent>
                  </Tooltip>
                </span>

                <span className="inline-flex items-center gap-1">
                  2. InfoTip (glosario):
                  <InfoTip term="ceAllele" />
                </span>

                <span className="inline-flex items-center gap-1">
                  3. InfoTooltip (mobile Popover):
                  <InfoTooltip content="Cambia a Popover táctil automáticamente en pantallas móviles." />
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      Abrir Dialog
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Ejemplo de Dialog (Shadcn)</DialogTitle>
                      <DialogDescription>
                        Usado en DownloadPanel (max-w-2xl), Verified IssueDraft
                        (max-w-3xl) y Admin (max-w-4xl).
                      </DialogDescription>
                    </DialogHeader>
                  </DialogContent>
                </Dialog>

                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm">
                      <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5" />
                      Abrir Sheet (Catalog móvil)
                    </Button>
                  </SheetTrigger>
                  <SheetContent>
                    <SheetHeader>
                      <SheetTitle>Filtros móviles</SheetTitle>
                      <SheetDescription>
                        Usado en app/catalog/page.tsx para filtros en pantallas
                        chicas.
                      </SheetDescription>
                    </SheetHeader>
                  </SheetContent>
                </Sheet>

                <Collapsible>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm">
                      Collapsible (IGV)
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-2 text-xs text-muted-foreground">
                    Contenido colapsable usado en IGV Viewer.
                  </CollapsibleContent>
                </Collapsible>
              </div>

              <Accordion type="single" collapsible className="border-t border-border">
                <AccordionItem value="item-1" className="border-b-0">
                  <AccordionTrigger className="py-2 text-xs">
                    Accordion Shadcn (usado en MarkerView) + vista de &lt;Skeleton&gt;
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground space-y-2">
                    <p>
                      Abajo un <code className="font-mono">&lt;Skeleton /&gt;</code>{" "}
                      real de <code className="font-mono">components/ui/skeleton.tsx</code>:
                    </p>
                    <Skeleton className="h-4 w-48" />
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </SpecimenBox>
        </div>

        {/* 3 Table styles */}
        <div className="grid gap-4 lg:grid-cols-3">
          <SpecimenBox
            title="Tabla A: Shadcn <Table>"
            status="canonical"
            where="app/datasets/DownloadPanel.tsx, admin"
            codeHint="<Table><TableHeader>..."
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Locus</TableHead>
                  <TableHead>Chr</TableHead>
                  <TableHead className="text-right">N</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">D3S1358</TableCell>
                  <TableCell>chr3</TableCell>
                  <TableCell className="text-right tabular-nums">2,504</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">FGA</TableCell>
                  <TableCell>chr4</TableCell>
                  <TableCell className="text-right tabular-nums">2,504</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </SpecimenBox>

          <SpecimenBox
            title="Tabla B: Verified <KvTable>"
            status="manual-html"
            where="components/verified/report/certificate.tsx"
            codeHint="<dl className='divide-y rounded-md border'> odd:bg-muted/30"
          >
            <KvTable
              labelWidth="6.5rem"
              rows={[
                { label: "Commit", value: <code className="font-mono text-xs">a66d839</code> },
                { label: "Panel", value: "Forensic Autosomal STRs" },
              ]}
            />
          </SpecimenBox>

          <SpecimenBox
            title="Tabla C: #cms-body table (Basics)"
            status="strhub-pattern"
            where="app/globals.css líneas 170–189"
            codeHint="border: var(--border); background: var(--muted) / var(--background)"
            note="Corregida: ahora usa variables CSS y funciona en Light y Dark mode."
          >
            <div id="cms-body">
              <table className="text-xs">
                <thead>
                  <tr>
                    <th>Alelo</th>
                    <th>Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>15</td>
                    <td>[TCTA]1 [TCTG]2 [TCTA]12</td>
                  </tr>
                  <tr>
                    <td>16</td>
                    <td>[TCTA]1 [TCTG]2 [TCTA]13</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </SpecimenBox>
        </div>
      </section>
    </div>
  );
}
