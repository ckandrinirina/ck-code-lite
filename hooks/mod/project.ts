// Which project this session is in, and its `ck-lite`. Read by register.tsx and chat.ts.

import type { EngineInterface } from "claude-code";

import { isLiteLayout } from "./logic";

// Kept word for word in both plugins' mods. The project is the nearest folder, from the
// session's cwd up, holding _ck-code-lite/, _ck-code/ or a pre-folder plan (tasks/PLAN.md,
// tasks/VERSION.md, tasks/<plan>/epics) — never past the repository's top (.git) — so a shell
// cd into a subfolder keeps the band, the routing and the guards. A bare tasks/ or docs/ is
// not a marker: a monorepo sub-package with its own docs/ would otherwise hide the real root.
async function holdsProject($: EngineInterface, dir: string): Promise<boolean> {
  if (
    (await $.fs.exists(`${dir}/_ck-code-lite/tasks/PLAN.md`)) ||
    (await $.fs.exists(`${dir}/_ck-code/tasks/VERSION.md`)) ||
    (await $.fs.exists(`${dir}/_ck-code-lite`)) ||
    (await $.fs.exists(`${dir}/_ck-code`)) ||
    (await $.fs.exists(`${dir}/tasks/PLAN.md`)) ||
    (await $.fs.exists(`${dir}/tasks/VERSION.md`))
  )
    return true;
  if (!(await $.fs.exists(`${dir}/tasks`))) return false;
  try {
    for (const entry of await $.fs.list(`${dir}/tasks`)) {
      if (entry.kind === "dir" && (await $.fs.exists(`${dir}/tasks/${entry.name}/epics`)))
        return true;
    }
  } catch {
    // an unreadable tasks/ is no marker
  }
  return false;
}

export async function projectRoot($: EngineInterface): Promise<string> {
  const cwd = await $.session.cwd();
  for (let dir = cwd; ;) {
    if (await holdsProject($, dir)) return dir;
    const up = dir.replace(/\/[^/]+$/, "");
    if ((await $.fs.exists(`${dir}/.git`)) || up === dir || up === "")
      return cwd;
    dir = up;
  }
}

// The lite-project rule (logic.ts isLiteLayout) on the four markers at the project's root;
// a full ck-code project's own plugin owns the prompt. Each marker is its current path or the
// pre-folder one (references/layout.md), so a project not yet moved keeps its owner.
export async function isLiteProject($: EngineInterface): Promise<boolean> {
  const root = await projectRoot($);
  const either = async (now: string, before: string) =>
    (await $.fs.exists(`${root}/${now}`)) || (await $.fs.exists(`${root}/${before}`));
  return isLiteLayout({
    stamp: await either("_ck-code/tasks/VERSION.md", "tasks/VERSION.md"),
    plan: await either("_ck-code-lite/tasks/PLAN.md", "tasks/PLAN.md"),
    // Only ck-code's own feature docs count: a plain docs/architecture (ADRs, arc42) is any
    // repository's, and tasks/VERSION.md above already catches a pre-folder ck-code project.
    architectureDir: await $.fs.exists(`${root}/_ck-code/docs/architecture`),
    // A root docs/ARCHITECTURE.md is any repository's; beside a pre-folder lite plan the plan
    // above already decides, and a pre-v8 ck-code project (tasks/*/epics, docs/architecture)
    // keeps it for ck-code. So only the folder's own doc counts here.
    architectureDoc: await $.fs.exists(`${root}/_ck-code-lite/docs/ARCHITECTURE.md`),
  });
}

export async function ckLite($: EngineInterface, args: readonly string[]) {
  return $.process.run([`${$.plugin.root}/bin/ck-lite`, ...args], {
    cwd: await projectRoot($),
    timeoutMs: 30_000,
  });
}
