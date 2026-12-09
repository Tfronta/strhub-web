// Comment check. The repository is public, so a line added to it should not
// carry a note addressed to someone, an edit marker, a tool tag or a path from
// a personal computer. Only added lines are read: what is already there is
// not this check's business.
//
//   node scripts/check-comments.mjs                 changes not yet on origin/main
//   node scripts/check-comments.mjs <base> <head>   the commits between two refs
//   node scripts/check-comments.mjs --all           every tracked file, whole
//
// A line that is right as it stands can carry "comment-check: ok".
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { findIssues, isChecked } from "./comment-rules.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });

function isCommit(ref) {
  try {
    execFileSync("git", ["cat-file", "-e", `${ref}^{commit}`], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/** [{ file, line, text }] for every line a diff adds. */
function addedLines(diff) {
  const out = [];
  let file = null;
  let line = 0;
  for (const row of diff.split("\n")) {
    if (row.startsWith("+++ ")) {
      file = row.startsWith("+++ b/") ? row.slice(6) : null;
    } else if (row.startsWith("@@")) {
      const m = row.match(/\+(\d+)/);
      line = m ? Number(m[1]) : 0;
    } else if (row.startsWith("+") && !row.startsWith("+++")) {
      if (file) out.push({ file, line, text: row.slice(1) });
      line++;
    }
  }
  return out;
}

function everyLine() {
  const out = [];
  for (const file of git("ls-files").split("\n").filter(Boolean)) {
    if (!isChecked(file)) continue;
    let text;
    try {
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    text.split("\n").forEach((row, i) => out.push({ file, line: i + 1, text: row }));
  }
  return out;
}

const args = process.argv.slice(2);
let lines;
if (args[0] === "--all") {
  lines = everyLine();
} else {
  let [base, head] = args;
  const range = [];
  if (base && head) {
    // A first push has no "before", and a rewritten branch has one that is
    // gone: compare with the commit under the head instead.
    if (/^0+$/.test(base) || !isCommit(base)) base = `${head}~1`;
    range.push(base, head);
  } else {
    // What this branch adds since it left main, committed or not.
    range.push(git("merge-base", "origin/main", "HEAD").trim());
  }
  lines = addedLines(git("diff", "--unified=0", "--no-color", "--diff-filter=AM", ...range, "--"));
  if (!head) {
    // New files that git does not track yet are read whole.
    for (const file of git("ls-files", "--others", "--exclude-standard").split("\n").filter(Boolean)) {
      if (!isChecked(file)) continue;
      readFileSync(file, "utf8").split("\n").forEach((row, i) => lines.push({ file, line: i + 1, text: row }));
    }
  }
}

let found = 0;
for (const { file, line, text } of lines) {
  for (const issue of findIssues(file, text)) {
    found++;
    const shown = text.trim().slice(0, 120);
    console.log(`${file}:${line}  ${issue.why}\n    ${shown}`);
    if (process.env.GITHUB_ACTIONS) {
      console.log(`::error file=${file},line=${line},title=Comment check::This line ${issue.why}.`);
    }
  }
}
if (found) {
  console.log(`\n${found} line(s) to reword. If a line is right as it is, add "comment-check: ok" to it.`);
  process.exit(1);
}
console.log(`Comment check: ${lines.length} line(s) read, nothing to reword.`);
