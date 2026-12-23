// The Summary panel: what this chat is about to build, read from the plan files with no model
// turn. Kept word for word in ck-code and ck-code-lite; each plugin says what to load (chat.ts).
//
// The desktop app has no dialog a plugin can open. A pane that asks for the full seat is the
// nearest thing: it opens expanded over the chat, and Escape or Close leaves it.

import type { EngineInterface, Register } from "claude-code";

import { loadSummary } from "./chat";
import type { Summary } from "./chat-text";

type On = Parameters<Register>[0];

export type SummaryConfig = {
  pane: string;
  // The slash command, without its slash: its arguments name what to show, none means this chat's.
  command: string;
};

let shown: Summary | undefined;

// Opens the panel; the summary as text where no surface places one, or what kept it from loading.
export async function openSummary(
  $: EngineInterface,
  config: SummaryConfig,
  args: string,
): Promise<string> {
  const loaded = await loadSummary($, args.trim());
  if (typeof loaded === "string") return loaded;
  shown = loaded;
  const opened = await $.ui.open({
    id: config.pane,
    title: loaded.title,
    placement: "full",
    focus: true,
    closeOnEscape: true,
  });
  $.ui.invalidate("ui.render");
  return opened.isPlaced ? "" : `# ${loaded.title}\n\n${loaded.markdown}`;
}

// The band's Summary button: a press has no output of its own, so a failure is a toast.
export async function pressSummary($: EngineInterface, config: SummaryConfig): Promise<void> {
  try {
    const said = await openSummary($, config, "");
    if (said !== "") $.ui.toast(said.startsWith("# ") ? `Run /${config.command} to read it` : said);
  } catch {
    $.ui.toast(`Could not read the plan; try /${config.command}`);
  }
}

export function registerSummary(on: On, config: SummaryConfig): void {
  on("command.run", { command: config.command }, async ($, e) => {
    const text = await openSummary($, config, e.args);
    return text === "" ? {} : { text };
  });

  on("ui.render", { component: "Pane", requestId: config.pane }, async ($, e) => {
    const { Box, Button, Markdown, Text } = $.ui.resolve(e);
    if (shown === undefined) return <Text dimColor>Run /{config.command} to load a summary.</Text>;
    return (
      <Box flexDirection="column" gap={1}>
        <Text bold color="claude" wrap="wrap">
          {shown.title}
        </Text>
        <Markdown text={shown.markdown} />
        <Box>
          <Button
            key="close"
            label="Close"
            hotkey="c"
            onPress={() => $.ui.close({ id: config.pane })}
          />
        </Box>
      </Box>
    );
  });
}
