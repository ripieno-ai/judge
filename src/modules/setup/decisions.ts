export const COMMIT_MSG_HOOK = `#!/bin/sh
# judge: refuse a commit whose message does not carry every judgement it needs.
if command -v judge >/dev/null 2>&1; then exec judge verify "$1"; fi
exec npx --no-install judge verify "$1"
`;

export const SETUP_GUIDE = `Gate commits with judge:

  git hook      judge init --hook        writes .git/hooks/commit-msg
  lefthook      commit-msg:
                  commands:
                    judge:
                      run: npx judge verify {1}
  husky         echo 'npx judge verify "$1"' > .husky/commit-msg
  CI            npx judge verify --range origin/main..HEAD

Teach your coding agent the flow (any agent that reads skills):

  mkdir -p .claude/skills/judge && npx judge skill > .claude/skills/judge/SKILL.md

and add to AGENTS.md / CLAUDE.md:

  Before you edit a file, read the rules over it: \`judge list <file>\`.
  Before you commit, run \`judge pending\`, judge every item it lists, and
  write the trailer lines it prints into the commit message. Never record a fail.
`;
