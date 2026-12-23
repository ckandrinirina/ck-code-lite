// The chat's name: what it is working on, such as `E02-S03 · Login form`, instead of a guess
// from its first words. Kept word for word in ck-code, ck-code-lite and ck-oneshot; each plugin
// says how its own commands are named (chat.ts).
//
// Set through the prompt hook's own `sessionTitle`, so it costs no token and no tool call. A
// name the person typed stays: the desktop app refuses to replace one, and anywhere else this
// module leaves a name it did not write.

import type { Register } from "claude-code";

import { chatName } from "./chat";
import { isOurTitle, parseCommand } from "./chat-text";

type On = Parameters<Register>[0];

export type TitleConfig = { plugin: string; isOn: () => boolean };

export function registerTitle(on: On, config: TitleConfig): void {
  // The command whose name is not known yet.
  let pending: { skill: string; args: string } | undefined;

  // A skill the model starts itself, from plain words or a hand-off, names the chat at the next
  // prompt. A test session keeps its name through the fixes it hands out.
  on("tool.call", { tool: "Skill" }, async ($, e, next) => {
    if (e.agentId === undefined && config.isOn()) {
      const call = parseCommand(`/${e.skill} ${e.args ?? ""}`, config.plugin);
      if (call) pending = call;
    }
    return next(e);
  }).catch(($, e, next) => next(e));

  on("classic.UserPromptSubmit", async ($, e, next) => {
    const out = await next(e);
    if (!config.isOn() || out.sessionTitle !== undefined || e.agent_id !== undefined)
      return out;
    const typed = parseCommand(e.prompt, config.plugin);
    const command = typed ?? pending;
    if (command === undefined) return out;
    const now = (e.session_title ?? "").trim();
    if (typed === undefined && now.startsWith("Verify · ")) {
      pending = undefined;
      return out;
    }
    if (
      now !== "" &&
      !isOurTitle(now) &&
      (await $.env.get("CLAUDE_CODE_ENTRYPOINT")) !== "claude-desktop"
    )
      return out;
    const title = await chatName($, command.skill, command.args, typed === undefined);
    pending = title === undefined ? command : undefined;
    return title && title !== now ? { ...out, sessionTitle: title } : out;
  }).catch(($, e, next) => next(e));

  on("session.end", { reason: "clear" }, async ($, e, next) => {
    pending = undefined;
    return next(e);
  });
}
