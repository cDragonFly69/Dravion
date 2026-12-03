import { afterEach, describe, expect, it, vi } from 'vitest'
import { resolveProviderChildEnv } from './provider-process-launch'

describe('resolveProviderChildEnv', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  // zsh honors exported ARGV0, so agent tool shells ran host commands as `tavro-ide` (#49649).
  it('keeps the AppImage runtime out of Linux provider children', () => {
    vi.spyOn(process, 'platform', 'get').mockReturnValue('linux')
    const env = resolveProviderChildEnv(
      {
        env: {
          PATH: '/home/u/.config/tavro/linux-tavro-cli-shim:/tmp/.mount_tavroX/usr/bin:/usr/bin',
          TAVRO_CLI_COMMAND: '/home/u/.config/tavro/linux-tavro-cli-shim/tavro'
        }
      },
      {
        APPIMAGE: '/home/u/Tavro.AppImage',
        APPDIR: '/tmp/.mount_tavroX',
        ARGV0: 'tavro-ide',
        OWD: '/home/u',
        LD_LIBRARY_PATH: '/tmp/.mount_tavroX/usr/lib',
        PATH: '/usr/bin',
        HOME: '/home/u'
      }
    )

    expect(env).toEqual({
      PATH: '/home/u/.config/tavro/linux-tavro-cli-shim:/usr/bin',
      TAVRO_CLI_COMMAND: '/home/u/.config/tavro/linux-tavro-cli-shim/tavro',
      HOME: '/home/u'
    })
  })
})
