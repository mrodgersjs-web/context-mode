# Install context-mode v2 on Aside

## Install

```sh
npm i -g context-mode
context-mode setup --agents aside
```

Update:

```sh
context-mode upgrade
```

Check: `context-mode doctor`

Aside is a stdio MCP host with no plugin API, so setup is the install path here. `npm i -g context-mode` also gives the `context-mode` command for doctor.

With no terminal (a script or CI), add `--yes`: `context-mode setup --yes --agents aside`. Without it, setup stops with exit 2.

Restart Aside after setup.

To do the setup step by hand, run `context-mode setup --print aside` and follow what it prints.

## What setup changes

- Writes the MCP entry to `~/.aside/u/0/settings.json` under `mcp.servers.context-mode`, with the command the entry needs to pass `--agent aside`.
- Writes the hooks to `~/.aside/u/0/hooks.json` (sessionStart, userPromptSubmit, preToolUse, postToolUse). Aside does not run this file; it exists so the doctor round trip has a host file to read.
- Writes the skills `/ctx-doctor`, `/ctx-stats` and `/ctx-upgrade` to `~/.aside/u/0/skills/<name>/SKILL.md`.
- Effect: none at run time. Aside never fires the hooks, so large results are not cut in a live session. The `ctx_*` tools stay callable by name.
- Backs up each file first. A failed step is rolled back byte for byte.
- Never edits `CLAUDE.md`, `AGENTS.md` or other instruction files.

## Verify

```sh
context-mode doctor --agents aside
```

`context-mode` must be listed. Then run `/ctx-doctor` in Aside.

## Remove

```sh
context-mode setup --remove --agents aside
```

It puts each touched file back. To remove the package too, see [Uninstall](./README.md#uninstall).

## Known limits

- Aside does not run hooks, so the D5 row is a round trip of the binary, not a live host firing.
- Doctor check `hook-enabled` needs the Aside app settings file. Without it, the check is a WARN.
- The `aside` agent id exists only in the `mrodgersjs-web/context-mode` fork.

## Report a problem

Run `context-mode doctor --agents aside`. A failed check prints a `gh issue create` command and a report file under `~/.context-mode/reports/`.

## Verified

Tested on macOS (arm64), Node 24.23.0, a clean temporary HOME, the release build of the fork.

| Command | Aside build | Date | Result |
|---|---|---|---|
| `context-mode setup --yes --agents aside` | fork 2.2.20 | 2026-12-15 | Pass: `~/.aside/u/0/settings.json` written |
| `context-mode doctor --agents aside` | fork 2.2.20 | 2026-12-15 | Pass |
| `context-mode setup --remove --yes` | fork 2.2.20 | 2026-12-15 | Pass: files restored (`Restored N file(s).`) |
