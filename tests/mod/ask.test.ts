import { expect, test } from "claude-code/testing";

import { askNote } from "../../hooks/mod/ask";

test("a push says where the commits go", async () => {
  expect(askNote('git push -u origin "$(git branch --show-current)"')).toContain("it merges nothing");
  expect(askNote("git push origin main")).toContain("straight to the trunk");
  expect(askNote("git push --force-with-lease origin story/01-02")).toContain("Overwrites");
  expect(askNote("git push origin --delete story/01-02")).toContain("Deletes");
  expect(askNote("git push origin main --tags")).toContain("release workflow");
  expect(askNote("git push origin v1.2.0")).toContain("release workflow");
});
test("gh writes are named, reads are not", async () => {
  expect(askNote("gh pr create --title 'a; b' --body \"x | y\"")).toContain("Opens a pull request");
  expect(askNote("gh pr merge 4")).toContain("Merges");
  expect(askNote("gh pr list")).toBeUndefined();
  expect(askNote("npm test")).toBeUndefined();
});
test("a command that could do more than the line says gets no line", async () => {
  for (const c of [
    "git push && rm -rf x",
    "git push; ls",
    "git push $(cat x)",
    "git push `x`",
    'gh pr create --title "$(cat x)"',
    "gh pr create --body x > /etc/hosts",
    "git push\nrm x",
    undefined,
  ])
    expect(askNote(c)).toBeUndefined();
});
