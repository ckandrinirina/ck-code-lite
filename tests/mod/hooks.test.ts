import { expect, mock, test } from "claude-code/testing";
import type { Engine } from "claude-code/testing";
import type { On } from "claude-code";

function project(on: On, files: string[], cwd = "/p") {
  on("session.cwd", () => ({ value: cwd }));
  on("fs.exists", (_$, e) => ({ value: files.includes(e.path) }));
}
const LITE = ["/p/.git", "/p/tasks", "/p/_ck-code-lite/tasks/PLAN.md"];
// Stamped: ck-code's, even with a lite plan left in it.
const CODE = [
  "/p/.git",
  "/p/tasks",
  "/p/docs",
  "/p/_ck-code/tasks/VERSION.md",
  "/p/_ck-code-lite/tasks/PLAN.md",
  "/p/_ck-code/docs/architecture",
];

test("a hand write of _ck-code-lite/tasks/PLAN.md is refused in a lite project", async ($, on) => {
  project(on, LITE);
  on("tool.call", () => ({ result: "written" }));
  const r = await $.tool.call({
    tool: "Edit",
    file_path: "/p/_ck-code-lite/tasks/PLAN.md",
    old_string: "a",
    new_string: "b",
  });
  expect(JSON.stringify(r)).toContain("ck-lite");
});

test("a half-migrated project (a lite plan beside an unstamped _ck-code/docs/architecture/) stays lite", async ($, on) => {
  project(on, [
    "/p/.git",
    "/p/tasks",
    "/p/docs",
    "/p/_ck-code-lite/tasks/PLAN.md",
    "/p/_ck-code/docs/architecture",
  ]);
  on("tool.call", () => ({ result: "written" }));
  const r = await $.tool.call({
    tool: "Write",
    file_path: "/p/_ck-code-lite/tasks/PLAN.md",
    content: "x",
  });
  expect(JSON.stringify(r)).toContain("ck-lite");
});

test("a shell cd into a subfolder keeps the guard on the project root, and only its plans", async ($, on) => {
  project(on, LITE, "/p/src/lib");
  on("tool.call", () => ({ result: "written" }));
  const plan = await $.tool.call({
    tool: "Write",
    file_path: "/p/_ck-code-lite/tasks/PLAN.md",
    content: "x",
  });
  expect(JSON.stringify(plan)).toContain("ck-lite");
  const worktree = await $.tool.call({
    tool: "Edit",
    file_path: "/p/.claude/worktrees/t-03/_ck-code-lite/tasks/PLAN.md",
    old_string: "a",
    new_string: "b",
  });
  expect(JSON.stringify(worktree)).toContain("ck-lite");
  const other = await $.tool.call({
    tool: "Write",
    file_path: "/elsewhere/_ck-code-lite/tasks/PLAN.md",
    content: "x",
  });
  expect(JSON.stringify(other)).toContain("written");
});

test("a monorepo sub-package with its own docs/ and tasks/ does not hide the project root", async ($, on) => {
  project(on, [...LITE, "/p/pkg/a/docs", "/p/pkg/a/tasks"], "/p/pkg/a");
  on("tool.call", () => ({ result: "written" }));
  const r = await $.tool.call({
    tool: "Write",
    file_path: "/p/_ck-code-lite/tasks/PLAN.md",
    content: "x",
  });
  expect(JSON.stringify(r)).toContain("ck-lite");
});

test("a plain repository with its own docs/ARCHITECTURE.md is not a lite project", async ($, on) => {
  project(on, ["/p/.git", "/p/_ck-code-lite", "/p/docs/ARCHITECTURE.md"]);
  on("tool.call", () => ({ result: "written" }));
  const r = await $.tool.call({
    tool: "Write",
    file_path: "/p/_ck-code-lite/tasks/PLAN.md",
    content: "x",
  });
  expect(JSON.stringify(r)).toContain("written");
});

test("a /lite- command whose ck-lite cannot run answers instead of throwing", async ($, on) => {
  project(on, LITE);
  on("process.run", () => {
    throw new Error("spawn failed");
  });
  const r = await $.command.run({
    command: "lite-status",
    args: "",
    origin: { kind: "composer" },
    presentation: { isFullscreen: true, columns: 160 },
  });
  expect(JSON.stringify(r)).toContain("ck-lite could not run:");
});

test("the same write runs in a full ck-code project, which owns its own rules", async ($, on) => {
  project(on, CODE);
  on("tool.call", () => ({ result: "written" }));
  const r = await $.tool.call({
    tool: "Write",
    file_path: "/p/_ck-code-lite/tasks/PLAN.md",
    content: "x",
  });
  expect(JSON.stringify(r)).toContain("written");
});

test("commit attribution is empty in a lite project only", async ($, on) => {
  project(on, LITE);
  on("attribution.text", (_$, e) => ({ text: e.text }));
  expect(
    (
      await $.attribution.text({
        kind: "pr",
        text: "Generated with Claude Code",
      })
    ).text,
  ).toBe("");
});

test("a free-text prompt gets the lite routing table", async ($, on) => {
  project(on, LITE);
  on("fs.read", () => ({ value: "<!-- x -->\nck-code-lite router" }));
  on("prompt.submit", (_$, e) => ({ text: e.text, context: e.context }));
  const r = await $.prompt.submit({
    text: "add a dark mode toggle please",
    wait: false,
    origin: { kind: "composer" },
  });
  expect(JSON.stringify(r.context)).toContain("ck-code-lite router");
});

test("no routing outside a lite project", async ($, on) => {
  project(on, CODE);
  on("fs.read", () => ({ value: "ck-code-lite router" }));
  on("prompt.submit", (_$, e) => ({ text: e.text, context: e.context }));
  const r = await $.prompt.submit({
    text: "add a dark mode toggle please",
    wait: false,
    origin: { kind: "composer" },
  });
  expect(r.context ?? []).toEqual([]);
});

test("compaction waits for background builders, then runs once", async ($, on) => {
  const clock = mock.clock(on);
  mock.store(on);
  let doing = true;
  let compacted = 0;
  project(on, LITE);
  on("agent.list", () => ({ value: [] }));
  on("process.run", () => {
    const stdout = doing
      ? "T-01 doing S · needs: — · files: src/a.js · Count words\nopen 1 · ready 0 · done 1 · total 2"
      : "open 0 · ready 0 · done 2 · total 2";
    return { value: { exitCode: 0, stdout, stderr: "", isStdoutTruncated: false, isStderrTruncated: false } };
  });
  on("ui.toast", () => ({ value: undefined }));
  const sent: string[] = [];
  on("ui.notify", (_$, e) => {
    sent.push(e.text);
    return { value: { isSent: true, channel: "client" } };
  });
  on("session.usage", () => ({ value: { startedAt: 0, context: { window: 1_000_000, tokens: 420_000 }, rateLimits: [] } }));
  on("session.compact", () => {
    compacted += 1;
    return { skip: "the test keeps its messages" };
  });
  on("tool.call", () => ({ result: "dispatched" }));
  on("turn.start", (_$, e) => ({ turnId: e.turnId }));
  on("turn.complete", () => ({ text: "" }));
  const end = (turnId: string) =>
    $.turn.complete({ turnId, reason: "answer", answer: "", durationMs: 1, isAborted: false });

  // Turn 1 dispatches two background builders and ends with a task still doing.
  await $.turn.start({ text: "build --waves", turnId: "t1" });
  for (const n of [1, 2])
    await $.tool.call({ tool: "Agent", description: `task ${n}`, prompt: "x", subagent_type: "ck-code-lite:task-builder" });
  await end("t1");
  await clock.advance(600);
  expect(compacted).toBe(0);
  expect(sent.length).toBe(1);
  expect(sent[0]).toContain("needs you");

  // Turn 2, a notification turn, dispatches none and ends with nothing doing.
  doing = false;
  await $.turn.start({ text: "", turnId: "t2" });
  await end("t2");
  await clock.advance(600);
  expect(compacted).toBe(1);

  // Turn 3 has nothing left to compact.
  await $.turn.start({ text: "thanks", turnId: "t3" });
  await end("t3");
  await clock.advance(600);
  expect(compacted).toBe(1);
  expect(sent.length).toBe(1);
});

const MESSAGES = [{ role: "user", text: "the summary", toolUses: [], toolResults: [] }] as never;

// A lite session whose context and plan the test moves, with every compaction collected.
function sized(on: On) {
  const clock = mock.clock(on, { now: 1_000_000 });
  mock.store(on);
  const s = { tokens: 420_000, done: 1, doing: false, expiresAt: undefined as number | undefined };
  const asked: string[] = [];
  const toasts: string[] = [];
  project(on, LITE);
  on("agent.list", () => ({ value: [] }));
  on("process.run", () => ({
    value: {
      exitCode: 0,
      stdout: `${s.doing ? "T-03 doing S · needs: — · files: src/a.js · Count words\n" : ""}open ${3 - s.done} · ready 0 · done ${s.done} · total 3`,
      stderr: "",
      isStdoutTruncated: false,
      isStderrTruncated: false,
    },
  }));
  on("session.usage", () => ({
    value: {
      startedAt: 0,
      context: { window: 1_000_000, tokens: s.tokens },
      rateLimits: [],
      promptCache: { isWarm: true, ttl: "1h", expiresAt: s.expiresAt },
    },
  }) as never);
  on("ui.toast", (_$, e) => {
    toasts.push(e.text);
    return { value: undefined };
  });
  on("session.compact", (_$, e) => {
    asked.push(e.instructions ?? "");
    const before = s.tokens;
    s.tokens = 12_000;
    return { messages: MESSAGES, tokensBefore: before, tokensAfter: 12_000 };
  });
  on("turn.start", (_$, e) => ({ turnId: e.turnId }));
  on("turn.complete", () => ({ text: "" }));
  let n = 0;
  const turn = async (answer = "Done.") => {
    const turnId = `t${++n}`;
    await $turn.start(turnId);
    await $turn.end(turnId, answer);
    await clock.advance(600);
  };
  const $turn = { start: async (_: string) => {}, end: async (_: string, __: string) => {} };
  return { s, asked, toasts, clock, turn, $turn };
}
type Sized = ReturnType<typeof sized>;
function drive($: Engine, t: Sized["$turn"]) {
  t.start = async (turnId) => void (await $.turn.start({ text: "go", turnId }));
  t.end = async (turnId, answer) =>
    void (await $.turn.complete({ turnId, reason: "answer", answer, durationMs: 1, isAborted: false }));
}

test("a task finished by a solo build compacts the session, once", async ($, on) => {
  const t = sized(on);
  drive($, t.$turn);
  await t.turn();
  expect(t.asked).toHaveLength(0);
  t.s.done = 2;
  await t.turn("T-02 is done. Ship it?");
  expect(t.asked).toHaveLength(0);
  await t.turn("Shipped.");
  expect(t.asked).toHaveLength(1);
  expect(t.asked[0]).toContain("word for word");
  expect(t.toasts.some((x) => x.includes("step finished, session compacted (420K → 12K)"))).toBe(true);
  t.s.tokens = 420_000;
  await t.turn();
  expect(t.asked).toHaveLength(1);
});

test("a task in progress holds it until the context passes the ceiling", async ($, on) => {
  const t = sized(on);
  drive($, t.$turn);
  t.s.doing = true;
  t.s.tokens = 480_000;
  await t.turn();
  expect(t.asked).toHaveLength(0);
  t.s.tokens = 500_000;
  await t.turn();
  expect(t.asked).toHaveLength(1);
});

test("an idle session compacts just before its cache expires; a new turn cancels that", async ($, on) => {
  const t = sized(on);
  drive($, t.$turn);
  t.s.expiresAt = 1_000_000 + 3_600_000;
  await t.turn();
  await t.clock.advance(3_000_000);
  expect(t.asked).toHaveLength(0);
  await $.turn.start({ text: "wait", turnId: "x" });
  await t.clock.advance(600_000);
  expect(t.asked).toHaveLength(0);
  t.s.expiresAt = 8_000_000;
  await t.turn();
  await t.clock.advance(3_400_000);
  expect(t.asked).toHaveLength(1);
});

test("the engine's own compaction is told what to keep; a subagent's is left alone", async ($, on) => {
  const t = sized(on);
  await $.session.compact({ trigger: "auto", messages: MESSAGES } as never);
  await $.session.compact({ trigger: "auto", messages: MESSAGES, agentId: "a1" } as never);
  expect(t.asked).toHaveLength(2);
  expect(t.asked[0]).toContain("This is a ck-code-lite session");
  expect(t.asked[1]).toBe("");
});
