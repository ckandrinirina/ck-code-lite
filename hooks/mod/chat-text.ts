// The words of a chat's name (title.ts) and of its Summary panel (summary.tsx). Kept word for
// word in ck-code, ck-code-lite and ck-oneshot. Pure: no `$` here.

// ---- the name -------------------------------------------------------------------------

// A name; null for a command that leaves the chat's name alone; undefined when what the command
// works on is not known yet (a bare build picks its story later): asked again at the next prompt.
export type ChatName = string | null | undefined;

const DETAIL_MAX = 48;
const OURS =
  /^(?:E\d{2}-S\d{2}(?: \+\d+)?|Epic \d{2}|T-\d{2,}(?: \+\d+)?|Feature|Plan|Fix|Verify|Design|Spec|Issues|One-shot) · \S/;

export function isOurTitle(title: string): boolean {
  return OURS.test(title);
}

// `/ck-code:build 02-03` → { skill: "build", args: "02-03" }, for this plugin's commands only.
export function parseCommand(
  prompt: string,
  plugin: string,
): { skill: string; args: string } | undefined {
  const m = /^\s*\/([a-z-]+):([a-z-]+)(?:\s+([\s\S]*))?$/.exec(prompt);
  return m && m[1] === plugin
    ? { skill: m[2] ?? "", args: (m[3] ?? "").trim() }
    : undefined;
}

// Free text cut to a few words: flags out, a path to its file's name, a link to its host.
export function detail(text: string): string {
  const words = text
    .split(/\s+/)
    .filter((w) => w !== "" && !/^--?[a-z]/i.test(w))
    .map((w) => {
      const url = /^https?:\/\/([^/?#]+)/.exec(w);
      if (url) return url[1] ?? "";
      if (!/^[\w.@~-]*\/[\w./@-]+$/.test(w)) return w;
      const file = w.replace(/\/+$/, "").split("/").pop() ?? w;
      return plain(file.replace(/\.[a-z0-9]+$/i, ""));
    });
  const line = words.join(" ").replace(/^["'`]+|["'`]+$/g, "").trim();
  const chars = Array.from(line);
  if (chars.length <= DETAIL_MAX) return capital(line);
  const cut = chars.slice(0, DETAIL_MAX).join("");
  return capital(`${cut.replace(/\s+\S*$/, "") || cut}…`);
}

// `2026-01-01_csv-export` → `csv export`
export function plain(slug: string): string {
  return slug.replace(/^\d{4}-\d{2}-\d{2}_/, "").replace(/[-_]+/g, " ").trim();
}

function capital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// `Fix` + what it is about; null when there is nothing to say.
export function named(kind: string, about: string): string | null {
  const text = detail(about);
  return text === "" ? null : `${kind} · ${text}`;
}

// ---- the summary ----------------------------------------------------------------------

export type Summary = { title: string; markdown: string };

// The body under the last `## <heading>` (or `### …`, or `## <heading>: <date>`), to the next heading of the same or a higher level.
export function section(md: string, heading: string): string {
  const lines = md.split(/\r?\n/);
  const at = lines.findLastIndex((l) => {
    const text = /^#{2,3}\s+(.*?)\s*$/.exec(l)?.[1];
    return text === heading || text?.startsWith(`${heading}:`) === true;
  });
  if (at < 0) return "";
  const level = /^#+/.exec(lines[at] ?? "")?.[0].length ?? 2;
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((l) => {
    const h = /^(#+)\s/.exec(l);
    return h !== null && (h[1] ?? "").length <= level;
  });
  return (end < 0 ? rest : rest.slice(0, end)).join("\n").trim();
}

// `## Acceptance criteria (1/3)` and its boxes; "" when the section is empty.
export function boxes(title: string, body: string): string {
  if (body === "") return "";
  const all = body.match(/^\s*(?:[-*]|\d+\.)\s+\[[ xX]\]/gm) ?? [];
  const done = all.filter((b) => /\[[xX]\]/.test(b)).length;
  const lines = body
    .replace(/^(\s*(?:[-*]|\d+\.)\s+)\[[xX]\]/gm, "$1✓")
    .replace(/^(\s*(?:[-*]|\d+\.)\s+)\[ \]/gm, "$1○");
  return `## ${title}${all.length ? ` (${done}/${all.length})` : ""}\n\n${lines}`;
}

export function block(title: string, body: string): string {
  return body === "" ? "" : `## ${title}\n\n${body}`;
}

export function joined(parts: readonly string[]): string {
  return parts.filter((p) => p !== "").join("\n\n");
}
