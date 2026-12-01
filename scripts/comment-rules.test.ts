import { describe, expect, it } from "vitest";
import { commentOf, findIssues } from "./comment-rules.mjs";

const ids = (file: string, line: string) => findIssues(file, line).map((i) => i.id);

describe("comment check rules", () => {
  it.each([
    ["a.ts", "  // Los que no aparecen, mantengo tus originales o default", "note-to-someone"],
    ["a.ts", '// 1 alelo por bloque; si luego quieres 1 archivo por alelo, haces split', "note-to-someone"],
    ["a.tsx", "{/* I kept your original layout here */}", "note-to-someone"],
    ["a.ts", "  // ✅ Seed determinista SIN AT/ST", "edit-marker"],
    ["a.ts", "// === NUEVO: helpers para mapear el id ===", "edit-marker"],
    ["a.ts", "  // OJO: no incluir AT/ST aquí.", "edit-marker"],
    ["a.ts", "const x = 1; // Corregido: regex correcta", "edit-marker"],
    ["a.ts", '  console.error("[v0] Failed to load", err)', "tool-trace"],
    ["a.ts", "// written with ChatGPT", "tool-trace"],
    ["a.js", 'const csvDir = "/Users/someone/Desktop";', "local-path"],
    ["docs/a.md", "Run it from /Users/someone/project/ first.", "local-path"],
    ["a.yml", "  # te dejo esto por si acaso", "note-to-someone"],
  ])("flags %s: %s", (file, line, id) => {
    expect(ids(file, line)).toContain(id);
  });

  it.each([
    ["a.ts", "// Tasas de stutter en CE por locus (posiciones -1 y +1) que usa el modelo."],
    ["a.ts", "const status = fetchStatus(); // estado de la corrida"],
    ["a.ts", 'const url = "https://example.org/a//b";'],
    ["a.ts", 'const label = "tus datos"; // etiqueta del formulario'],
    ["a.ts", "// TODO: move these strings into the translation files"],
    ["a.ts", "// The new ISFG range replaces the old window"],
    ["a.tsx", "<p>Podés cambiar el idioma desde el menú</p>"],
    ["a.md", "You can change your project settings here."],
    ["pnpm-lock.yaml", "  /Users/someone/x:"],
    ["a.ts", '// mantengo tus originales  comment-check: ok'],
  ])("leaves alone %s: %s", (file, line) => {
    expect(ids(file, line)).toEqual([]);
  });

  it("reads only the comment part of a code line", () => {
    expect(commentOf("a.ts", 'const a = "tus"; // nota')).toBe(" nota");
    expect(commentOf("a.ts", 'fetch("https://x.org/y")')).toBe("");
    expect(commentOf("a.yml", "key: value # una nota")).toBe("una nota");
  });
});
