import type { Metadata } from "next";
import type React from "react";

export const metadata: Metadata = {
  title: "Design System & UI Audit Playground",
  description:
    "Internal visual inventory of STRhub design tokens, Shadcn primitives, forced overrides, and domain patterns.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function DesignSystemLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
