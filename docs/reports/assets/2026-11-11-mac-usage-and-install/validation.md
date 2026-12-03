# 2026-11-11 用量监控验证摘要

以下摘录来自本轮实际执行输出。原始完整日志位于 apps/desktop-client/.build，随构建目录清理；本文件保留可追溯的结论行。

## 原生桌面服务测试

日志：`apps/desktop-client/.build/mac-usage-native-tests.log`。

```text
✔ Test privateConnectionRejectsRemoteAddressesAndReplacement() passed after 0.045 seconds.
✔ Test parserPreservesValuesAndRejectsUnknownOrRepeatedArguments() passed after 0.047 seconds.
✔ Test cancelledSpeechAuthorizationCannotStartMicrophone() passed after 0.048 seconds.
✔ Test eachNativeCallHasIndependentTokenAndEffectiveReadOnly() passed after 0.003 seconds.
✔ Test unsupportedAndExplicitAllowlistDoNotAcquireBrowserTools() passed after 0.001 seconds.
✔ Test explicitUserLinkRemainsReadOnlyAndUnavailableScopeStaysUnavailable() passed after 0.003 seconds.
✔ Test sameSendIDReturnsSameReceiptAndDifferentTextIsRejected() passed after 0.058 seconds.
✔ Test cancelledMicrophoneAuthorizationCannotStartAudio() passed after 0.010 seconds.
✔ Test writerConflictPrecedesStateRecovery() passed after 0.025 seconds.
✔ Test revokedRemoteLeaseAndClosedHostNeverReturnTools() passed after 0.048 seconds.
✔ Test delayedStopCannotCancelCurrentTurn() passed after 0.023 seconds.
✔ Test successfulNavigationReportsRevocationAndDoesNotRestoreOldToken() passed after 0.016 seconds.
✔ Test unknownEffortIsRejectedWithoutChangingEmployee() passed after 0.015 seconds.
✔ Test forwardsExactlyOnceAndRemovesPrivateEndpointOnShutdown() passed after 0.076 seconds.
✔ Test snapshotReadsDoNotTriggerRefreshLoop() passed after 0.037 seconds.
✔ Test embeddedFixtureFiltersAndPaginatesWithoutOpeningLegacyWindows() passed after 0.165 seconds.
✔ Test acquisitionCannotCompleteAfterDisconnect() passed after 0.058 seconds.
✔ Suite DesktopBrowserTests passed after 0.176 seconds.
✔ Test fixtureRejectsExternalActionsBeforeValidationOrWrites() passed after 0.019 seconds.
✔ Test fixtureQuotaChangesNeverEnableRealAccountWindowsOrAudio() passed after 0.125 seconds.
✔ Test sessionWindowUnknownPricesAndReadLimitsSurviveProjection() passed after 0.037 seconds.
✔ Test unacknowledgedSendSurvivesRestartWithoutReplay() passed after 0.024 seconds.
✔ Test quotaRowsShowRemainingTimeAllowancesAndMoneyWithoutSpendMeters() passed after 0.110 seconds.
✔ Test historyPageCarriesPrecedingReplyIdentity() passed after 0.097 seconds.
✔ Test unavailableQuotaDoesNotBecomeAnEmptyOrZeroBalance() passed after 0.018 seconds.
✔ Test newWorkflowFieldsMatchNativeValidation() passed after 0.014 seconds.
✔ Suite AuthorityTests passed after 0.317 seconds.
✔ Test fixtureInvocationUsesExistingAuthorityAndDoesNotOpenAnotherStore() passed after 0.264 seconds.
✔ Suite AutomationBridgeTests passed after 0.388 seconds.
✔ Test disabledOrClosedMonitorCannotPublishLateReads() passed after 0.204 seconds.
✔ Test readFailuresAreVisibleAndAClosedMonitorDoesNotRestart() passed after 0.047 seconds.
✔ Test missingTokenBreakdownStaysMissingAndChartPayloadIsBounded() passed after 0.001 seconds.
✔ Suite DesktopSpendTests passed after 0.454 seconds.
✔ Test externalTerminalUsesRealPTYAndPreservesTabsAndDirectory() passed after 1.826 seconds.
✔ Test fixtureCompanionOwnsNativePanelsAndRoutesNavigation() passed after 0.103 seconds.
✔ Test fixtureTerminalRejectsEscapesAndClosesAllOwnedJobs() passed after 0.428 seconds.
✔ Suite DesktopServicesTests passed after 2.671 seconds.
✔ Test run with 32 tests in 5 suites passed after 2.671 seconds.
```

## 桌面契约测试

日志：`apps/desktop-client/.build/mac-usage-js-tests.log`。

```text
 Test Files  8 passed (8)
      Tests  240 passed (240)
   Duration  619ms (tests 64%, import 22%, transform 12%, worker 1%)
```

## 仓库验证

日志：`apps/desktop-client/.build/mac-usage-root-verify.log`。

```text
> npm run check:boundaries && npm run check:licenses && npm run typecheck && npm test
> check:boundaries
> node scripts/check-boundaries.mjs
boundaries ok (2 packs checked)
> check:licenses
> node scripts/check-licenses.mjs
licenses ok (50 registered sources, 3 restricted, 3 authorized)
 Test Files  37 passed (37)
      Tests  488 passed (488)
   Duration  14.90s (tests 88%, import 10%, transform 2%)
```

## 原生 Release 构建

日志：`apps/desktop-client/.build/mac-usage-native-release.log`。

```text
Build complete! (212.38秒)
```

## Mac 签名打包

日志：`apps/desktop-client/.build/mac-usage-package.log`。

```text
MAC_PACKAGE_VERIFIED /Users/dragonfly/codeproject/Dravion/apps/desktop-client/release/mac-arm64/Dravion.app
```

## 类型与 UI 构建

`npm run typecheck`、`npm run build` 及最后一次 CSS 调整后的 `npm run build:ui` 均以退出码 0 完成。日志分别为 mac-usage-types.log、mac-usage-client-build.log 和 mac-usage-ui-build.log。

## 签名与安装

最终包构建号为 20261111135811，原生宿主、Widget 与外层应用均使用同一开发证书和原 App Group。codesign --verify --deep --strict 对构建包、暂存副本和安装包均返回 0。未进行公证。

包内原生 smoke 的 7 组检查见 packaged-native-smoke.json；执行时由外层进程组施加 60 秒硬截止。UI 使用桌面自动化工具实际操作，本轮没有执行修改后的 smoke-mac-features.mjs。

安装前的签名包用真实数据完成内嵌三视图与分页验证，并完成一次真实模型调用。安装后读取主窗口的自动化调用持续报 timeoutReached；主进程、唯一原生宿主、原数据与小组件发布分别通过非 UI 核对，因此不把安装后 GUI 再验与系统小组件点击记为通过。
