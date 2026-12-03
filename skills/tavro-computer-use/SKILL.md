---
name: tavro-computer-use
description: >-
  Drives the GUI of a local app window in the background through `tavro computer`,
  without bringing it forward or taking the user's keyboard and pointer where the
  platform allows: accessibility tree, clicks, typing, menus, dialogs, and screenshots
  in native apps and external browser windows (Chrome, Edge, Safari) or webviews.
  Prefer a programmatic path (shell, filesystem, git, HTTP, existing CLIs) whenever
  it can complete the task. Use only when an app window needs GUI control those
  cannot reach. Do not use for Tavro's embedded browser (`tavro-cli`).
---

# Tavro Computer Use

This discovery stub loads the version-matched guide from the Tavro executable used for this session.

## Resolve the CLI for this session

Choose the executable once and reuse it for every later command:

- If the `TAVRO_CLI_COMMAND` environment variable is set, use its value. Tavro exports it
  in sessions it starts when it knows their executable, such as WSL terminals and agent
  chats.
- Otherwise, in a dev checkout whose session exposes `TAVRO_DEV_REPO_ROOT`, use `tavro-dev`.
- Otherwise, on Linux outside a Tavro-managed terminal, use `tavro-ide` for a desktop install.
  If you are on a headless server that publishes `tavro`, use that launcher instead.
  The GNOME Orca screen reader uses `orca` (`/usr/bin/orca`), a separate command.
- Otherwise, use `tavro`.

Below, `TAVRO` is a placeholder for the executable you resolved. Substitute it before
running anything; do not create a shell variable or run `TAVRO` literally. This works the
same way in POSIX shells, PowerShell, and cmd.exe.

If the selected executable cannot run, report its exact error and stop. Do not fall through
to another executable, which could silently target a different Tavro build. Exception: on
Windows, when `TAVRO_CLI_COMMAND` or `TAVRO_TERMINAL_HANDLE` is set (Tavro supplied the
executable), a sandboxed shell that reports it as not recognized or access denied before
Tavro itself runs cannot read Tavro's install. Re-run that command, and later Tavro commands,
with escalated permissions before giving up.

## Load the version-matched guide before running Tavro commands

```text
TAVRO skills get tavro-computer-use
```

Run `skills get` as shown, without `--json`: `--json` packs the guide into one escaped line.
If your tool cuts the middle out of the guide, read only the missing line range rather than
loading the whole guide again. Prefer `--json` for other commands. Use the selected
executable's `--help` for commands or flags the guide does not cover. A
`runtime_unavailable` error is usually transient while Tavro is busy or restarting: wait a
few seconds and retry the command. Before retrying a command that changes something, check
whether it already took effect, and reuse any request ID the error names. `TAVRO open` can
bring Tavro's window to the front over the user's work, so never run it to retry a failed
command. Run it only when the user asks, or when Tavro is really not running:
`TAVRO status --json` reports `result.app.running: false`, or every command, `TAVRO status`
included, still cannot connect after about 30 seconds of retries. If a command fails with
`runtime_access_denied`, your sandbox blocked the connection: re-run it with escalated
permissions, and do not run `TAVRO open` or restart Tavro. If `skills get` is unknown, explain
that updating Tavro restores the guide; use `--help` for read-only discovery and do not guess
unsupported commands.
