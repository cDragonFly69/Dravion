import type { RuntimeNotifier } from './runtime-notifier-contract'
import { TavroRuntimeWithPtyController } from '../../terminal/lifecycle/tavro-runtime-pty-controller'

export abstract class RuntimeNotifierBinding extends TavroRuntimeWithPtyController {
  setNotifier(notifier: RuntimeNotifier | null): void {
    this.notifier = notifier
    if (notifier) {
      this.repositoryForkBackfill.start()
      queueMicrotask(() => this.retrySleptMailboxWakes())
    }
  }

  protected countTerminalSideEffectConsumingClientEventListeners(): number {
    return this.clientEvents.countTerminalSideEffectConsumers()
  }
}
