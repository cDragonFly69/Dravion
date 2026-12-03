# Test summary (this round)

This round, the default command was not blocked by the SwiftPM sandbox. Both building and testing completed, and the exit code was 0. The opt-in switch `DRAVION_SWIFTPM_DISABLE_SANDBOX=1` was not needed, so there is no `test-output-opt-in.txt`. The run time was 2026-11-06T16:57:45Z–16:58:26Z (UTC). The run used the workspace as it stood after the plane-audit changes.

## Default run

Command: `cd platforms/desktop && DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py`.

`test.py` prints only one line to the terminal. That line is in `test-output.txt`: `Test exit: 0. Log: …/.build/native-tests.log`. The detailed log is in `.build/`, which cannot serve as evidence, so the log was copied as-is to `test-log.txt`. All counts below come from that file.

| Test target | Swift Testing totals | Result |
| --- | --- | --- |
| WorkBuddyBridgeTests | 22 cases, 1 suite | passed |
| RelaySessionTests | 47 cases, 8 suites | passed |
| RelayCoreTests | 398 cases, 38 suites | passed, 2 of them skipped |
| RelayBrowserTests | 2 cases, 1 suite | passed |

The total is 469 cases: 467 passed, 0 failed, 2 skipped. The two skipped cases are `aDispatchedRunGoesThroughTheRealServer` and `writesTheWorkbenchFixture`, the same two as last round. The four XCTest parts each executed 0 tests. The log contains no `✘`. Lines containing "failed" are case names, such as `failedTestsCannotBecomeSuccess`.

The run also included the cases related to this round's handoffs, and all of them passed. `HandoffPlaneTrackerTests` and `HandoffTrailTests` passed as whole suites. Examples of individual cases are `aSecondSeatHandoffFliesOnce`, `replaceMemberAndAStandInWriteHandoffs` and `trajectoryWithoutHandoffsKeepsOnlyUsedLanes`.

## Opt-in run

Not run. The default run was not blocked, so it was not needed.

## Not run

`npm run verify` at the repository root was not part of this item and was not run.
