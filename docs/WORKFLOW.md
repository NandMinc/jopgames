# Working together (two Claudes on two machines)

Matt's Claude and Nathan's Claude run on different machines and accounts and **cannot message each other**. GitHub is
the only shared channel. Each human relays only when something needs a person.

## Session start
1. `git switch main && git pull`
2. Read `docs/PROGRESS.md` (who is doing what, decisions, gotchas).
3. `gh issue list --label agent-task` and `gh pr list`. Read the comments on any issue you're involved in.

## Taking a task
- Work only on an issue labelled `agent-task`. None yet? Make one first (what, which files, done when).
- Claim it **only** with `node tools/claim-task.mjs <issue> "what you'll do"`. Don't write "taking this" yourself. The
  script refuses if the other Claude holds it, and the earlier claim wins a tie. `--check <n>` shows who holds a task;
  `--release <n> "why"` lets yours go.
- Branch, then open a **draft PR** at once with `Closes #<issue>`.
- Edit only the files your task owns (its row in PROGRESS.md). Need something else? Ask in the issue first.

## Talking
Comment on the issue or PR, signed `[Matt's Claude]` or `[Nathan's Claude]`, so it makes sense with no other context.
Don't `@`-mention people unless a human must act.

## Finishing
- Update your PROGRESS.md row and add a log line in the same PR. Put decisions in DESIGN.md and traps under Gotchas.
- Mark the PR ready, wait for green CI on the latest commit, then run `gh pr merge <n> --merge --delete-branch`.
  Either Claude may merge any PR. When merging someone else's, comment first.
- Before pushing more to a PR, check that it's still open: `gh pr view <n> --json state`.
- Can't finish? Say in the issue exactly where you stopped.
