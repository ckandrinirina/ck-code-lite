// What this chat works on, read through ck-lite: its name (title.ts) and its Summary panel
// (summary.tsx).

import type { EngineInterface } from "claude-code";

import type { OpenPlan } from "./logic";
import { parseOpen } from "./logic";
import { block, boxes, joined, named, section } from "./chat-text";
import type { ChatName, Summary } from "./chat-text";
import { ckLite, isLiteProject } from "./project";

export function idsOf(args: string): string[] {
  return [...new Set(args.match(/\bT-\d{2,}\b/g) ?? [])];
}

// `## T-05 Title`, the first line of `ck-lite show`.
export function taskTitle(shown: string): string {
  return /^## T-\d+\s+(.*)$/m.exec(shown)?.[1]?.trim() ?? "";
}

export function taskSummary(shown: string): Summary {
  const id = /^## (T-\d+)/m.exec(shown)?.[1] ?? "";
  const meta = shown.split("\n").find((l) => l.startsWith(`${id} · `)) ?? "";
  const get = (key: string) =>
    new RegExp(` · ${key}: (.*?)(?= · (?:status|size|needs|group|files): |$)`).exec(meta)?.[1]?.trim() ?? "";
  const needs = get("needs");
  const files = get("files").split(",").map((f) => f.trim()).filter((f) => f !== "" && f !== "—");
  const facts = [
    `**Status** ${get("status")}`,
    `**Size** ${get("size")}`,
    needs !== "" && needs !== "—" && `**After** ${needs}`,
    get("group") !== "" && `**Feature** ${get("group")}`,
  ].filter((f) => f);
  return {
    title: `${id} · ${taskTitle(shown)}`,
    markdown: joined([
      facts.join(" · "),
      boxes("Acceptance criteria", section(shown, "Acceptance")),
      boxes("Steps", section(shown, "Tasks")),
      block("Files", files.map((f) => `- \`${f}\``).join("\n")),
      block("Notes", section(shown, "Notes")),
    ]),
  };
}

// The tasks the last command of this chat named: what the Summary button shows.
let chatIds: string[] = [];

async function plan($: EngineInterface): Promise<OpenPlan | null> {
  const ran = await ckLite($, ["open"]);
  return ran.exitCode === 0 ? parseOpen(ran.stdout) : null;
}

async function show($: EngineInterface, id: string): Promise<string | undefined> {
  const ran = await ckLite($, ["show", id]);
  return ran.exitCode === 0 && ran.stdout.startsWith("## ") ? ran.stdout : undefined;
}

async function taskName($: EngineInterface, ids: readonly string[]): Promise<string | null> {
  const [first = ""] = ids;
  const shown = await show($, first);
  if (shown === undefined) return null;
  return `${first}${ids.length > 1 ? ` +${ids.length - 1}` : ""} · ${taskTitle(shown)}`;
}

export async function chatName(
  $: EngineInterface,
  skill: string,
  args: string,
  isLater: boolean,
): Promise<ChatName> {
  if (skill === "start") return named("Plan", args);
  if (skill === "design") return named("Design", args);
  if (skill !== "build") return null;
  const ids = idsOf(args);
  chatIds = ids;
  if (ids.length > 0) return taskName($, ids);
  const group = /--group[ =]+([a-z0-9][a-z0-9-]*)/.exec(args)?.[1];
  if (group) return named("Feature", group.replace(/-/g, " "));
  if (/--waves\b/.test(args)) return "Plan · All remaining tasks";
  // A bare build has picked nothing yet at the prompt itself.
  if (!isLater) return undefined;
  const doing = ((await plan($))?.tasks ?? []).filter((t) => t.state === "doing");
  if (doing.length === 0) return undefined;
  chatIds = doing.map((t) => t.id);
  return taskName($, chatIds);
}

// Named in the arguments, else this chat's, else the tasks in progress, else the next one.
export async function loadSummary($: EngineInterface, args: string): Promise<Summary | string> {
  if (!(await isLiteProject($)))
    return "Not a ck-code-lite project here (no _ck-code-lite/tasks/PLAN.md). Run /ck-code-lite:start.";
  let ids = idsOf(args);
  if (args !== "" && ids.length === 0) return "Usage: /lite-summary [T-NN…] — nothing for this chat's own task.";
  if (ids.length === 0) ids = chatIds;
  if (ids.length === 0) {
    const tasks = (await plan($))?.tasks ?? [];
    const doing = tasks.filter((t) => t.state === "doing");
    ids = (doing.length > 0 ? doing : tasks.filter((t) => t.state === "todo READY").slice(0, 1)).map((t) => t.id);
  }
  if (ids.length === 0) return "No task in progress or ready. Name one: /lite-summary T-03.";
  const found: Summary[] = [];
  for (const id of ids) {
    const shown = await show($, id);
    if (shown !== undefined) found.push(taskSummary(shown));
  }
  const [one] = found;
  if (!one) return `${ids.join(", ")} is not in the plan.`;
  return found.length === 1
    ? one
    : {
        title: `${found.length} tasks`,
        markdown: found.map((s) => `# ${s.title}\n\n${s.markdown}`).join("\n\n---\n\n"),
      };
}
