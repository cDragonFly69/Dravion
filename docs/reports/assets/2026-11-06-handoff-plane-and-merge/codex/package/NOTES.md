# Screenshots of the packaged app (this round)

All 10 images in this directory are fixtures, not real runs. They were rendered offscreen with the packaged `platforms/desktop/release/Dravion.app` (1.1.0, build 20261107005854) against an isolated data directory. All connectors point at fixtures and no model was called. The real Codex run did not work because of the 403 (see `../../live-codex/handoff-live-record.md`), so no real-run screenshots exist.

The render was done at 2026-11-06T17:02:34Z–17:02:40Z (UTC), with data directory `/tmp/dravion-package-shots.e1NdJK`. The raw render output is in `render-output.txt`.

| File | Shows | Type |
| --- | --- | --- |
| light-session-handoff.png / dark-session-handoff.png | Unified session page: left column grouped as direct messages, standing groups and project tasks; task-group status bar in the middle; right column with the trajectory (including handoff nodes) and member cards | Offscreen fixture; history already marked as seen, so no plane plays |
| light-taskgroup.png / dark-taskgroup.png | Task group page and member status bar | Offscreen fixture, same as above |
| light-plane-flight.png / dark-plane-flight.png | Plane flying from Claude · Coordinator to Codex · Engineer, mid-flight | Offscreen fixture, fixed frame at 55% |
| light-plane-landing.png / dark-plane-landing.png | Landing halo | Offscreen fixture, fixed frame at 45% |
| light-trajectory-handoff.png / dark-trajectory-handoff.png | Standalone trajectory panel with a handoff | Offscreen fixture |

The three groups required by the acceptance criteria map as follows: the task session is `*-session-handoff.png`, the task group is `*-taskgroup.png`, and the plane is `*-plane-flight.png`. The landing frame and the standalone trajectory are extras.

## Things noticed while checking the images

Both handoff endpoints in this fixture were already task members, and the task has ended. The status bar therefore shows "task ended", and the new "handed over · work handed to someone" card from plane-audit does not appear in these images. That card is covered only by unit tests; no image of it exists yet.

In the dark images, the project names in the left column ("Dravion 界面夹具" and the like) and the "归档全部已结束任务" (archive all ended tasks) row have low contrast and are hard to read. This round did not touch that area. It is recorded here and was not fixed in this item.

## Render command

```sh
D=$(mktemp -d /tmp/dravion-package-shots.XXXXXX)
platforms/desktop/.build/debug/RelaySmoke ui-fixture "$D" platforms/desktop/.sidecars none
RELAY_DATA_DIR="$D/data" RELAY_RENDER_DIR="$D/shots" RELAY_RENDER_READING=1 \
  platforms/desktop/release/Dravion.app/Contents/MacOS/Relay --ui-test --render-fixture
```

Packaging updated only `platforms/desktop/release/`. It did not install, replace or publish the everyday app. The build number of `/Applications/Dravion.app` stayed at 20261106230704 (see `../package-verify.txt`).
