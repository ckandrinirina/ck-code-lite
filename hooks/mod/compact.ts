// When to compact, and what a compaction must keep. Kept word for word in ck-code, ck-code-lite
// and ck-oneshot; each plugin says what its own project and progress are.
//
// Quality first: a compaction trades detail for tokens, so it runs where the detail is already
// on disk (a finished step), never under a live agent, and mid-step or over an open question
// only when the context is so large that the engine's own, unplanned one is close. Tokens
// second: every request reads the whole context again, so waiting for the engine's threshold
// (near 400K on a 1M model) pays for spent detail on every call in between.

import type { EngineInterface } from "claude-code";

// Under this a compaction costs more than it saves.
export const COMPACT_FLOOR = 60_000;
// Idle with the cache about to expire: compacting now reads the context from the cache; the
// next prompt after the expiry would write all of it again.
export const COMPACT_CACHE_FLOOR = 90_000;
export const COMPACT_AT = 150_000;
const CACHE_MARGIN_MS = 60_000;
// After a skip (the next prompt is typed, a PreCompact hook said no), wait for this much more.
const RETRY_TOKENS = 10_000;

// The compact_at option: thousands of tokens, 80 at least; anything else is the default.
export function parseCompactAt(value: unknown): number {
  const k = Number(String(value ?? "").trim().replace(/k$/i, ""));
  return Number.isFinite(k) && k >= 80 ? Math.round(k) * 1000 : COMPACT_AT;
}

// Does the turn's answer end on a question? Only its last lines count: one asked and settled
// higher up is not waiting.
export function endsWithQuestion(answer: string): boolean {
  const lines = answer.split("\n").map((l) => l.trim()).filter(Boolean);
  return lines.slice(-3).some((l) => /\?[\s*_`)"'»]*$/.test(l));
}

export type CompactFacts = {
  reason: string;
  // Any agent still running: its report has yet to land in this context.
  live: boolean;
  // The context's tokens, undefined before a response or on an engine that does not say.
  tokens: number | undefined;
  window: number | undefined;
  at: number;
  // A wave run of two or more builders has ended with nothing in progress.
  runOver: boolean;
  // A story or task was finished, or a plan grew, since the last compaction.
  stepDone: boolean;
  inProgress: boolean;
  asks: boolean;
  cacheClosing: boolean;
};

export type CompactMoment = "run" | "step" | "size" | "cache";

export function compactMoment(f: CompactFacts): CompactMoment | undefined {
  if (f.reason !== "answer" || f.live) return undefined;
  // No figure: only the end of a wave run is surely worth it.
  if (f.tokens === undefined) return f.runOver ? "run" : undefined;
  if (f.tokens < COMPACT_FLOOR) return undefined;
  if (f.runOver) return "run";
  // A small window fills long before the ceiling does.
  const at = Math.min(f.at, (f.window ?? Infinity) * 0.6);
  if (f.tokens >= at * 1.5) return "size";
  if (f.inProgress) return undefined;
  if (f.cacheClosing && f.tokens >= COMPACT_CACHE_FLOOR) return "cache";
  if (f.asks) return undefined;
  if (f.stepDone) return "step";
  return f.tokens >= at ? "size" : undefined;
}

export const MOMENT_TEXT: Readonly<Record<CompactMoment, string>> = {
  run: "wave run finished",
  step: "step finished",
  size: "context large",
  cache: "prompt cache about to expire",
};

const k = (n: number) => `${Math.round(n / 1000)}K`;

export function compactedText(
  plugin: string,
  moment: CompactMoment,
  before?: number,
  after?: number,
): string {
  const size = before !== undefined && after !== undefined ? ` (${k(before)} → ${k(after)})` : "";
  return `${plugin}: ${MOMENT_TEXT[moment]}, session compacted${size}`;
}

// ---- the part that acts ----------------------------------------------------------------

export type Steps = { done: number; total: number };

export type CompactConfig = {
  plugin: string;
  isOn: () => boolean;
  at: () => number;
  // What any compaction in this plugin's project must keep.
  keep: string;
  // A compaction landed, whoever asked for it: what was counted toward the next one is spent.
  onSpent: () => void;
};

let latest: Steps | undefined;
let base: Steps | undefined;
let heldUntil = 0;
// Why this mod has asked for the compaction under way.
let asked: CompactMoment | undefined;
let idle: { cancel: () => void } | undefined;

// The plan's counts at each reading; the first one, and the one at a compaction, are the base.
export function noteSteps(now: Steps): void {
  latest = now;
  base ??= now;
}

export function isStepDone(): boolean {
  return !!latest && !!base && (latest.done > base.done || latest.total > base.total);
}

export function stopIdle(): void {
  idle?.cancel();
  idle = undefined;
}

export function forgetCompaction(): void {
  stopIdle();
  base = latest = undefined;
  heldUntil = 0;
}

export async function contextUse(
  $: EngineInterface,
): Promise<{ tokens?: number; window?: number }> {
  try {
    const { context } = await $.session.usage();
    return { tokens: context.tokens, window: context.window };
  } catch {
    return {};
  }
}

// The desktop app, the editors and the SDK refuse $.session.compact ("not available in a headless
// (-p / SDK) session yet"): there a compaction is a /compact prompt, queued until the session is
// idle. What to keep joins it at session.compact. A turn under way is no such refusal.
export function needsPrompt(err: unknown): boolean {
  return /headless|SDK/.test(String(err));
}

// Runs between turns: $.session.compact rejects while one runs, and a person who has already
// typed the next prompt keeps the session as it is; a later turn's end asks again.
export async function compactIfDue(
  $: EngineInterface,
  c: CompactConfig,
  facts: Omit<CompactFacts, "at" | "stepDone">,
  instructions: string,
): Promise<boolean> {
  const moment = compactMoment({ ...facts, at: c.at(), stepDone: isStepDone() });
  if (!c.isOn() || moment === undefined) return false;
  if (facts.tokens !== undefined && facts.tokens < heldUntil) return false;
  // Whatever stops this one, the next try waits for more context; a compaction clears it.
  if (facts.tokens !== undefined) heldUntil = facts.tokens + RETRY_TOKENS;
  asked = moment;
  const extra = moment === "run" ? instructions : "";
  try {
    const out = await $.session.compact({ instructions: [extra, c.keep].filter(Boolean).join("\n\n") });
    if (out.skip === undefined) {
      // This mod's own session.compact hook does not hear its own call.
      const said = spent(c, out.tokensBefore, out.tokensAfter);
      if (said) $.ui.toast(said);
      return true;
    }
    // With no figure to wait on, this run is spent.
    if (facts.tokens === undefined) c.onSpent();
    return false;
  } catch (err) {
    if (!needsPrompt(err)) throw err;
    await $.command.run({ command: "compact", args: extra });
    return true;
  } finally {
    asked = undefined;
  }
}

// A compaction landed, whoever asked for it. Answers the toast for one this mod asked for.
export function spent(c: CompactConfig, before?: number, after?: number): string | undefined {
  stopIdle();
  base = latest;
  heldUntil = 0;
  c.onSpent();
  const moment = asked;
  asked = undefined;
  return moment && compactedText(c.plugin, moment, before, after);
}

// Arms one look shortly before the prompt cache expires. A request made meanwhile moves the
// expiry, so the timer reads it again; a new turn cancels it.
export async function armIdle($: EngineInterface, look: () => void): Promise<void> {
  stopIdle();
  try {
    const at = (await $.session.usage()).promptCache?.expiresAt;
    if (at === undefined) return;
    const left = at - CACHE_MARGIN_MS - (await $.clock.now());
    if (left <= 0) return;
    idle = $.clock.after(left, async () => {
      try {
        const now = (await $.session.usage()).promptCache?.expiresAt;
        if (now !== undefined && now > at) await armIdle($, look);
        else look();
      } catch {
        // No figure any more: the next turn arms it again.
      }
    });
  } catch {
    // No usage or no clock here: the other moments still stand.
  }
}

// The engine's own compactions and the person's /compact get what to keep too, after the
// person's words; a plugin's call already carries its instructions.
export function withKeep(c: CompactConfig, trigger: string, instructions?: string) {
  if (trigger === "plugin") return instructions;
  return [instructions, c.keep].filter(Boolean).join("\n\n");
}
