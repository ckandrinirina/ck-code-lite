// One line above a permission prompt saying what a git or gh command does outside this machine.
// Kept word for word in ck-code and ck-code-lite. Pure: no `$` here.

// Only a single plain command is explained: a chain, a pipe or a substitution could do more
// than the line says, and then it says nothing. The branch lookup the ship skills use is plain.
const BRANCH = /"?\$\(git (?:branch --show-current|rev-parse --abbrev-ref HEAD)\)"?/g;

export function askNote(command: unknown): string | undefined {
  if (typeof command !== "string") return undefined;
  const plain = command.trim().replace(BRANCH, "THIS_BRANCH");
  // A quoted title or body may hold any character but a live substitution.
  const bare = plain.replace(/'[^']*'/g, "''").replace(/"[^"`$]*"/g, '""');
  if (/[;&|`\n]|\$\(|>>?(?!$)/.test(bare)) return undefined;
  const words = bare.split(/\s+/);
  const has = (...flags: string[]) => words.some((w) => flags.includes(w));
  if (words[0] === "git" && words[1] === "push") {
    const refs = words.slice(2).filter((w) => !w.startsWith("-"));
    if (has("-d", "--delete") || refs.some((r) => r.startsWith(":")))
      return "Deletes a branch or tag on the remote.";
    if (words.some((w) => /^(-f|--force(-.*)?)$/.test(w)) || refs.some((r) => r.startsWith("+")))
      return "Overwrites the remote branch's history.";
    if (has("--tags", "--follow-tags") || refs.some((r) => /^(refs\/tags\/|v\d)/.test(r)))
      return "Publishes tags to the remote: a release workflow may start.";
    if (refs.slice(1).some((r) => /(^|:)(main|master)$/.test(r)))
      return "Sends commits straight to the trunk on the remote.";
    return "Sends this branch's commits to the remote; it merges nothing.";
  }
  if (words[0] !== "gh") return undefined;
  const what = `${words[1]} ${words[2]}`;
  return {
    "pr create": "Opens a pull request on GitHub; it merges nothing.",
    "pr edit": "Changes the pull request's text or labels on GitHub.",
    "pr merge": "Merges the pull request on GitHub.",
    "pr close": "Closes the pull request on GitHub without merging it.",
    "release create": "Publishes a release on GitHub.",
    "issue create": "Opens an issue on GitHub.",
    "issue close": "Closes an issue on GitHub.",
    "issue comment": "Posts a comment on a GitHub issue.",
  }[what];
}
