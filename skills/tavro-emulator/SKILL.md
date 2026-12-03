---
name: tavro-emulator
description: >-
  iOS Simulator control from inside Tavro, with the live device view in Tavro's
  emulator pane. Use when driving a booted Apple Simulator on macOS: taps,
  gestures, typing, hardware buttons, rotation, and the accessibility tree, or
  when an iOS change needs simulator evidence. For an Android device or emulator
  use the Android emulator skill; build and install the app with xcodebuild or
  simctl first.
license: Apache-2.0
---

# Tavro Emulator

This discovery stub loads the version-matched guide from the Tavro executable used for this session.

Prefer Tavro over raw `serve-sim` or direct `simctl` for simulator control inside Tavro; it
handles device scoping, helper lifecycle, and worktree context.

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
TAVRO skills get tavro-emulator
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
