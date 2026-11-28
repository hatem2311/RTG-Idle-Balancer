## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for hatem2311/RTG-Idle-Balancer (via `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## What this is

A small web tool for balancing idle/incremental games: sliders for the numbers, charts that update live, and the key number (how long to reach the big goal). Generic for any idle game, not one specific game. Every chart shows its formula next to it, because the tool is also for learning the math. It grows later into the AI player simulator for "Game 1: balance sheet + AI player simulator".

## Working in this repo

- Work directly in the main checkout on a branch named `issue-<n>-<slug>`. After opening the PR, switch back to `main`. Leave unrelated local changes alone.
- The stack is decided in `/grill-with-docs` and recorded in `docs/adr/`. Keep it simple and fast to open (no heavy build unless an ADR says so).
- Keep tickets few and large. This is a small tool.
- **Never use Computer Use** (mouse, keyboard or screen control). Use only the CLI, git and gh. If something blocks, stop and report to Hatem.

## Notion sync (required)

Whoever works on this project (Claude, Sol, any thread) keeps Notion updated as they go. Notion is the big-picture source of truth.
- Project page: https://app.notion.com/p/42663fa84be381deb64ed112931b477d (Idle Balancer). Put the live tool link there when v1 ships.
- Versions DB on that page: `collection://42663fa8-4be3-81c0-bd60-000b4da1bafc` (Status: To Do / Doing / Done). Only one version is `Doing` at a time. When a version's spec issue exists, put its link in `GitHub`. When it ships, set it to `Done` and the next one to `Doing`.
- Plan DB: `collection://42163fa8-4be3-8190-a3fc-000b96d4bf2b` (page https://app.notion.com/p/42163fa84be381029e9ec7fc3e2f3c84).
- Learning row (Done): "Learn: idle game balancing basics" https://app.notion.com/p/42163fa84be3813d9585f0cd21445ef2. Next: "Game 1: balance sheet + AI player simulator" https://app.notion.com/p/42163fa84be381828a48cbc794038d66.
- At task start: set the Plan row to `In progress`. At task end: `Done`, and tick its checklist. No dates in the Plan DB (removed 2026-11-28); the `Order` column sets the sequence.
- Status 2026-11-28: v1 shipped (PR #3) and the tool is PAUSED at v1 until Game 1 needs more. Don't start v2/v3 unless Hatem asks.
- Don't create a parallel tracker. GitHub keeps tickets; Notion keeps status.
