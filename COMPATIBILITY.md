# Agent Compatibility Matrix

`roblox-cinematic-studio` follows standard Agent Skills conventions: YAML frontmatter in `SKILL.md`, concise top-level operational rules, and progressive disclosure into `references/`, `workflows/`, `templates/`, and `scripts/`.

## Target Agents

| Agent | Integration Approach | Notes |
| --- | --- | --- |
| **OpenCode** | Place the folder where your project or configured skills live and instruct the agent to load `SKILL.md`. | Avoid hardcoding absolute machine paths; keep project work inside a relative `projects/` folder. |
| **Claude Code** | Reference the skill directory using your documented Claude Code skill configuration or project instructions. | Load only the relevant `references/*.md` and `workflows/*.md` files per step to preserve context window. |
| **Codex** | Keep the folder in-repo or mount it in the workspace sandbox and reference `SKILL.md`. | Check headless Chromium / software WebGL availability in sandboxed containers early. |
| **Generic Agent Skills** | Expose `SKILL.md` via standard Agent Skills discovery or system context. | Every script uses standard CLI arguments and exit codes (`0` pass, non-zero fail). |

## Context-Window Discipline

Do not instruct agents to ingest all 28 reference files at once. Follow the routing table in [SKILL.md](./SKILL.md):

- Planning a story? Read `references/storywriting.md` + `workflows/create-story.md`.
- Building an R6 character? Read `references/r6-character-system.md` + `references/authentic-roblox-style.md`.
- Fixing audio drift? Read `references/audio-mixing.md` + `workflows/fix-audio-sync.md`.

## Avoiding Platform Lock-In

- No undocumented MCP server names are assumed.
- No vendor-specific slash commands are required.
- All file paths use POSIX forward slashes (`/`).
- All starter scripts execute with standard Node.js + `tsx`.
