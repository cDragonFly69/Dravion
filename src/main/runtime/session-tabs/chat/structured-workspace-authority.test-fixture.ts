import type { TavroRuntimeService } from '../../tavro-runtime'

export const availableRevealWorkspace: TavroRuntimeService['prepareStructuredAgentSessionRevealWorkspace'] =
  async () => ({
    current: () => true,
    check: () => {},
    release: Object.assign(() => {}, { isCurrent: () => true })
  })
