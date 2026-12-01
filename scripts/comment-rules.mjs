// Rules for the comment check: what a line added to the repository must not
// carry, because the repository is public. Pure functions, no I/O.

/** Files whose comments are read (by comment syntax). */
const SLASH_COMMENTS = /\.(ts|tsx|js|jsx|mjs|cjs|css)$/;
const HASH_COMMENTS = /\.(ya?ml|sh|py)$/;
/** Text files where a local path or a tool tag is looked for on any line. */
const TEXT_FILE = /\.(ts|tsx|js|jsx|mjs|cjs|css|ya?ml|sh|py|json|md|txt|html)$/;
/** Never checked: generated files, and this check's own rules and tests. */
const SKIPPED = /(^|\/)(pnpm-lock\.yaml|package-lock\.json|scripts\/comment-rules\.(mjs|test\.ts))$|^public\//;

export const ALLOW_MARK = "comment-check: ok";

const COMMENT_RULES = [
  {
    id: "note-to-someone",
    why: "reads as a note addressed to a person, not as a description of the code",
    re: /\b(tus|tu (código|codigo|archivo|proyecto|app|repo)|te (dejo|recomiendo|sugiero)|mantengo|pediste|si (luego )?(quieres|querés|prefieres|preferís)|(podés|puedes) (cambiar|ajustar|usar|reemplazar)|haces|hacés|your (original|code|project|app|file|repo)|as (you )?requested|you asked|per your|feel free|I (kept|left|added|changed|fixed|removed|updated)|I'(ve|m))\b/i,
  },
  {
    id: "edit-marker",
    why: "carries an edit marker or an emoji; say what the code does instead",
    re: /(\b(NUEVO|NUEVA|NEW|FIXED|FIX|CAMBIO|ADDED|UPDATED|Corregido|Arreglado)\s*:|\bOJO\b|===\s*(NUEVO|NEW)\b|[\u{1F300}-\u{1FAFF}\u{2705}\u{274C}\u{26A0}\u{2757}\u{2728}\u{2B50}])/u,
  },
  {
    id: "tool-trace",
    why: "names an authoring tool",
    re: /\b(chatgpt|copilot|claude|gemini)\b/i,
  },
];

const LINE_RULES = [
  { id: "tool-trace", why: "carries a tool tag", re: /\[v0\]|\bv0\.dev\b/ },
  {
    id: "local-path",
    why: "contains a path from someone's computer",
    re: /\/Users\/[A-Za-z0-9._-]+\/|[A-Za-z]:\\\\?Users\\\\?[A-Za-z0-9._-]+/,
  },
];

export function isChecked(file) {
  return TEXT_FILE.test(file) && !SKIPPED.test(file);
}

/** The comment part of a source line, or "" when it has none. */
export function commentOf(file, line) {
  const text = line.trim();
  if (SLASH_COMMENTS.test(file)) {
    if (/^(\/\/|\/\*|\*|\{\/\*)/.test(text)) return text;
    const trailing = text.match(/(?:^|[^:"'`\\\w])\/\/(.*)$/);
    if (trailing) return trailing[1];
    const inline = text.match(/\/\*(.*?)\*\//);
    return inline ? inline[1] : "";
  }
  if (HASH_COMMENTS.test(file)) {
    if (text.startsWith("#")) return text;
    const trailing = text.match(/\s#\s(.*)$/);
    return trailing ? trailing[1] : "";
  }
  return "";
}

/** Every rule a line breaks. `line` is the text of the line as added. */
export function findIssues(file, line) {
  if (!isChecked(file) || line.includes(ALLOW_MARK)) return [];
  const issues = [];
  for (const rule of LINE_RULES) {
    if (rule.re.test(line)) issues.push({ id: rule.id, why: rule.why });
  }
  const comment = commentOf(file, line);
  if (comment) {
    for (const rule of COMMENT_RULES) {
      if (rule.re.test(comment) && !issues.some((i) => i.id === rule.id)) {
        issues.push({ id: rule.id, why: rule.why });
      }
    }
  }
  return issues;
}
