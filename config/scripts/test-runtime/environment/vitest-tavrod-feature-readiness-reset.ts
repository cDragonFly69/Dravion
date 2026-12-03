// A startTavrod test that fails partway must not leave latches closed: later tests in the worker would wait 10 s.
import { afterEach } from 'vitest'
import { _resetTavrodFeatureReadinessForTests } from '../../../../src/main/runtime/rpc/startup/tavrod-readiness'

afterEach(() => {
  _resetTavrodFeatureReadinessForTests()
})
