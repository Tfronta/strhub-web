"use client";

/**
 * The certificate's visual vocabulary, on the page: what makes the PDF easy
 * to read — numbered sections with a rule, key-value tables, boxed lists, a
 * cover with the commit in full, a conclusion in its own box. Small,
 * unopinionated pieces the report body composes in the PDF's order.
 *
 * `useHeaded` lets an older sub-component, which draws its own heading, drop
 * it when a numbered section already names it.
 */
import { createContext, useContext, type ReactNode } from "react";
import { Diamond } from "lucide-react";
import { InlineCodeText } from "./inline-code";

const Headed = createContext(false);

export function HeadedProvider({ children }: { children: ReactNode }) {
  return <Headed.Provider value={true}>{children}</Headed.Provider>;
}

/** True inside a numbered section: the heading is already drawn. */
export function useHeaded(): boolean {
  return useContext(Headed);
}

/** A running number for the sections actually rendered, in source order. */
export function sectionCounter() {
  let n = 0;
  return () => String(++n);
}

export function Section({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <Headed.Provider value={true}>
      <section className="mt-10">
        <div className="flex items-baseline gap-3 border-b-2 border-primary/35 pb-2">
          <span className="font-mono text-base font-bold text-primary">{n}</span>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground">{title}</h2>
        </div>
        <div className="[&>h2.mt-10]:mt-4 [&>:first-child]:mt-4">{children}</div>
      </section>
    </Headed.Provider>
  );
}

export interface KvRow {
  label: string;
  value: ReactNode;
}

/** Two columns, a rule between rows, the label in small capitals. */
export function KvTable({ rows, labelWidth = "12.5rem" }: { rows: KvRow[]; labelWidth?: string }) {
  return (
    <dl className="mt-4 divide-y rounded-lg border border-border text-base">
      {rows.map((r, i) => (
        <div
          key={`${r.label}-${i}`}
          className="grid items-baseline gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[var(--kv)_1fr] odd:bg-muted/30"
          style={{ "--kv": labelWidth } as React.CSSProperties}
        >
          <dt className="text-sm font-semibold text-muted-foreground">{r.label}</dt>
          <dd className="min-w-0 break-words text-sm sm:text-base leading-relaxed text-foreground">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A grey box with an optional lead, a dashed list, and an optional closing note. */
export function BoxedList({
  lead,
  items,
  footer,
  tone = "grey",
}: {
  lead?: string;
  items: string[];
  footer?: ReactNode;
  tone?: "grey" | "teal";
}) {
  return (
    <div className={tone === "teal"
      ? "mt-4 rounded-lg border border-primary/30 bg-primary/5 p-4 sm:p-5 text-base leading-relaxed dark:border-border dark:bg-muted/35"
      : "mt-4 rounded-lg border border-border bg-muted/40 p-4 sm:p-5 text-base leading-relaxed"}>
      {lead && <p>{lead}</p>}
      <ul className={lead ? "mt-2.5 space-y-1.5" : "space-y-1.5"}>
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-muted-foreground">
            <span aria-hidden="true">&ndash;</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
      {footer && <p className="mt-3 text-muted-foreground">{footer}</p>}
    </div>
  );
}

/** A box with one paragraph, or several. */
export function BoxedText({ children, tone = "grey" }: { children: ReactNode; tone?: "grey" | "teal" }) {
  return (
    <div className={tone === "teal"
      ? "mt-4 space-y-3 rounded-lg border-l-4 border-primary bg-primary/5 p-4 sm:p-5 text-base leading-relaxed dark:bg-muted/35"
      : "mt-4 space-y-3 rounded-lg border border-border bg-muted/40 p-4 sm:p-5 text-base leading-relaxed"}>
      {children}
    </div>
  );
}

/** What the run established, item by item, in the certificate's box. */
export function ConclusionBox({ items }: { items: { title: string; body: string }[] }) {
  if (!items.length) return null;
  return (
    <div className="mt-4 space-y-4 rounded-lg border border-primary/30 bg-primary/5 p-5 text-base leading-relaxed dark:border-border dark:bg-muted/35">
      {items.map((c) => (
        <div key={c.title}>
          <p className="flex items-center gap-2 font-semibold">
            <Diamond
              className="h-3 w-3 shrink-0 fill-current text-primary"
              aria-hidden
            />
            <span>{c.title}</span>
          </p>
          <p className="mt-1 pl-5 text-muted-foreground"><InlineCodeText text={c.body} /></p>
        </div>
      ))}
    </div>
  );
}
