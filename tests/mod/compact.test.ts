// The compaction rule, kept word for word in ck-code, ck-code-lite and ck-oneshot like compact.ts.
import { describe, expect, test } from "claude-code/testing";

import {
  COMPACT_AT,
  compactMoment,
  compactedText,
  endsWithQuestion,
  needsPrompt,
  parseCompactAt,
  withKeep,
} from "../../hooks/mod/compact";
import type { CompactFacts } from "../../hooks/mod/compact";

const facts = (f: Partial<CompactFacts> = {}): CompactFacts => ({
  reason: "answer",
  live: false,
  tokens: 100_000,
  window: 1_000_000,
  at: COMPACT_AT,
  runOver: false,
  stepDone: false,
  inProgress: false,
  asks: false,
  cacheClosing: false,
  ...f,
});

describe("when to compact", () => {
  test("a finished step or run is a good moment, once the context is worth it", async () => {
    expect(compactMoment(facts({ stepDone: true }))).toBe("step");
    expect(compactMoment(facts({ runOver: true }))).toBe("run");
    expect(compactMoment(facts({ stepDone: true, tokens: 40_000 }))).toBeUndefined();
    expect(compactMoment(facts({ runOver: true, tokens: 40_000 }))).toBeUndefined();
    expect(compactMoment(facts())).toBeUndefined();
  });
  test("never under a live agent, after an interrupt or after an error", async () => {
    for (const f of [{ live: true }, { reason: "aborted" }, { reason: "error" }, { reason: "refusal" }])
      expect(compactMoment(facts({ runOver: true, stepDone: true, tokens: 900_000, ...f }))).toBeUndefined();
  });
  test("work in progress and an open question hold it, until the context is far past the ceiling", async () => {
    expect(compactMoment(facts({ tokens: 160_000 }))).toBe("size");
    expect(compactMoment(facts({ tokens: 160_000, inProgress: true }))).toBeUndefined();
    expect(compactMoment(facts({ tokens: 160_000, asks: true }))).toBeUndefined();
    expect(compactMoment(facts({ stepDone: true, asks: true }))).toBeUndefined();
    expect(compactMoment(facts({ tokens: 225_000, inProgress: true, asks: true }))).toBe("size");
  });
  test("a cache about to expire is the last cheap moment, but not mid-step", async () => {
    expect(compactMoment(facts({ cacheClosing: true }))).toBe("cache");
    expect(compactMoment(facts({ cacheClosing: true, asks: true }))).toBe("cache");
    expect(compactMoment(facts({ cacheClosing: true, inProgress: true }))).toBeUndefined();
    expect(compactMoment(facts({ cacheClosing: true, tokens: 70_000 }))).toBeUndefined();
  });
  test("a small window lowers the ceiling", async () => {
    expect(compactMoment(facts({ tokens: 125_000, window: 200_000 }))).toBe("size");
    expect(compactMoment(facts({ tokens: 125_000 }))).toBeUndefined();
  });
  test("with no figure, only the end of a wave run", async () => {
    expect(compactMoment(facts({ tokens: undefined, runOver: true }))).toBe("run");
    expect(compactMoment(facts({ tokens: undefined, stepDone: true }))).toBeUndefined();
  });
});

test("the compact_at option is thousands of tokens, 80 at least", async () => {
  expect(parseCompactAt("200")).toBe(200_000);
  expect(parseCompactAt(" 120K ")).toBe(120_000);
  for (const v of [undefined, "", "abc", "20", "-5"]) expect(parseCompactAt(v)).toBe(COMPACT_AT);
});

test("only a question on the answer's last lines is waiting", async () => {
  expect(endsWithQuestion("All done.\n\n**Shall I ship it?**")).toBe(true);
  expect(endsWithQuestion("Commit now?\n1. yes\n2. no")).toBe(true);
  expect(endsWithQuestion("Why did it fail? A race.\n\nFixed.\nTests pass.\nNext: ship")).toBe(false);
  expect(endsWithQuestion("")).toBe(false);
});

test("what to keep follows the person's words and leaves a plugin's call alone", async () => {
  const c = { plugin: "p", isOn: () => true, at: () => 1, keep: "KEEP", onSpent: () => {} };
  expect(withKeep(c, "auto")).toBe("KEEP");
  expect(withKeep(c, "manual", "stress the API")).toBe("stress the API\n\nKEEP");
  expect(withKeep(c, "plugin", "x")).toBe("x");
});

test("the toast gives the sizes when the engine recorded them", async () => {
  expect(compactedText("p", "step", 182_400, 14_100)).toBe("p: step finished, session compacted (182K → 14K)");
  expect(compactedText("p", "run")).toBe("p: wave run finished, session compacted");
});

test("only a host that refuses the call gets a /compact prompt instead", async () => {
  expect(
    needsPrompt(new Error("$.session.compact: not available in a headless (-p / SDK) session yet")),
  ).toBe(true);
  expect(needsPrompt(new Error("a turn is running"))).toBe(false);
});
