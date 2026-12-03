import { realpath } from 'node:fs/promises'
import { runProcess } from '@tavro/process-host'
import { windowsPowerShellPath } from '@tavro/process-host/windows-system-binary'
import type {
  SystemEnvironmentSnapshot,
  SystemPreferenceKey,
  SystemPreferenceValue
} from '../../shared/agent-environment/agent-environment-types'
import { quotePosixShell } from '../../shared/shell/launch/shell-argument-quoting'
import { runMacPrivilegedCommand } from '../cli/installation/cli-privileged-processes'
import {
  openLocalRegularFile,
  readLocalFileBounded
} from '../filesystem/local-file-io/local-regular-file-read'
import {
  parseSystemEnvironmentSnapshot,
  SYSTEM_ENVIRONMENT_MAX_BYTES,
  validateSystemPreference
} from './system-environment-codec'
import {
  buildMacSystemEnvironmentWriteGuard,
  type SystemEnvironmentWriteGuard
} from './system-environment-write-guard'

const READ_TIMEOUT_MS = 10_000
const MAC_PREFERENCES_SCRIPT = `ObjC.import('Foundation');
const domain = $.NSUserDefaults.standardUserDefaults.persistentDomainForName($.NSGlobalDomain);
const own = (key) => {
  const value = ObjC.deepUnwrap(domain.objectForKey(key));
  return value === undefined ? null : value;
};
let locationServices = 'unavailable';
try {
  ObjC.import('CoreLocation');
  ObjC.bindFunction('objc_msgSend', ['bool', ['id', 'SEL']]);
  locationServices = $.objc_msgSend($.CLLocationManager, 'locationServicesEnabled') ? 'enabled' : 'disabled';
} catch (_) {}
JSON.stringify({
  platform: 'darwin', configurable: true,
  preferences: {
    timezone: ObjC.unwrap($.NSTimeZone.systemTimeZone.name),
    locale: own('AppleLocale'), languages: own('AppleLanguages')
  },
  effectiveLocale: ObjC.unwrap($.NSLocale.currentLocale.localeIdentifier),
  effectiveLanguages: ObjC.deepUnwrap($.NSLocale.preferredLanguages),
  locationServices
});`
const WINDOWS_PREFERENCES_SCRIPT = `$ErrorActionPreference = 'Stop';
$languages = @((Get-WinUserLanguageList).LanguageTag);
$locale = (Get-Culture).Name;
@{
  platform = 'win32'; configurable = $false;
  preferences = @{ timezone = (Get-TimeZone).Id; locale = $locale; languages = $languages };
  effectiveLocale = $locale; effectiveLanguages = $languages; locationServices = 'unavailable'
} | ConvertTo-Json -Compress -Depth 3`

export type SystemEnvironmentAdapter = {
  read(): Promise<SystemEnvironmentSnapshot>
  write(
    key: SystemPreferenceKey,
    value: SystemPreferenceValue,
    guard?: SystemEnvironmentWriteGuard
  ): Promise<void>
}

export class SystemEnvironmentWriteError extends Error {
  constructor(
    key: SystemPreferenceKey,
    readonly cancelled = false
  ) {
    super(
      cancelled
        ? `System ${key} authorization was cancelled; the restore record was preserved`
        : `Could not write system ${key}; the restore record was preserved`
    )
  }
}

async function readCommand(program: string, args: string[]): Promise<SystemEnvironmentSnapshot> {
  try {
    const result = await runProcess({
      program,
      args,
      timeoutMs: READ_TIMEOUT_MS,
      maxOutputBytes: SYSTEM_ENVIRONMENT_MAX_BYTES,
      killOnOutputLimit: true
    })
    if (result.code !== 0 || result.timedOut || result.outputTruncated) {
      throw new Error('System environment command failed')
    }
    return parseSystemEnvironmentSnapshot(JSON.parse(result.stdout))
  } catch {
    throw new Error('Could not read system environment preferences')
  }
}

async function readSystemFile(path: string): Promise<string | null> {
  let file: Awaited<ReturnType<typeof openLocalRegularFile>>
  try {
    file = await openLocalRegularFile(path)
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return null
    }
    throw new Error('Could not read system environment preferences')
  }
  try {
    return (await readLocalFileBounded(file.handle, SYSTEM_ENVIRONMENT_MAX_BYTES, file.stats.size))
      .toString('utf8')
      .trim()
  } finally {
    await file.handle.close()
  }
}

function systemLocaleVariable(contents: string | null, name: string): string | null {
  const line = contents?.split(/\r?\n/).find((item) => item.trimStart().startsWith(`${name}=`))
  if (!line) {
    return null
  }
  const value = line.slice(line.indexOf('=') + 1).trim()
  return value.replace(/^(['"])(.*)\1$/, '$2') || null
}

async function readLinuxPreferences(): Promise<SystemEnvironmentSnapshot> {
  let timezone: string | null = null
  try {
    const target = await realpath('/etc/localtime')
    const match = /\/zoneinfo\/(?:posix\/|right\/)?(.+)$/.exec(target)
    timezone = match?.[1] ?? null
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) {
      throw new Error('Could not read the system timezone')
    }
  }
  timezone ??= await readSystemFile('/etc/timezone')
  const localeFile =
    (await readSystemFile('/etc/locale.conf')) ?? (await readSystemFile('/etc/default/locale'))
  const locale = systemLocaleVariable(localeFile, 'LANG')
  const language = systemLocaleVariable(localeFile, 'LANGUAGE')
  const effectiveLocale = locale?.replace(/\.[^@]+/, '').replaceAll('_', '-') ?? null
  return parseSystemEnvironmentSnapshot({
    platform: 'linux',
    configurable: false,
    preferences: { timezone, locale, languages: language?.split(':') ?? null },
    effectiveLocale,
    effectiveLanguages: language?.split(':') ?? (effectiveLocale ? [effectiveLocale] : []),
    locationServices: 'unavailable'
  })
}

async function writeMacPreference(
  key: SystemPreferenceKey,
  value: SystemPreferenceValue,
  guard?: SystemEnvironmentWriteGuard
): Promise<void> {
  validateSystemPreference(key, value)
  try {
    if (key === 'timezone') {
      if (!guard || typeof value !== 'string') {
        throw new Error('A verified system timezone and write guard are required')
      }
      await runMacPrivilegedCommand(
        `${buildMacSystemEnvironmentWriteGuard(guard)}\nexec /usr/sbin/systemsetup -settimezone ${quotePosixShell(value)}`
      )
      return
    }
    const preference = key === 'locale' ? 'AppleLocale' : 'AppleLanguages'
    if (value === null) {
      const current = await readCommand('/usr/bin/osascript', [
        '-l',
        'JavaScript',
        '-e',
        MAC_PREFERENCES_SCRIPT
      ])
      if (current.preferences[key] === null) {
        return
      }
    }
    const args =
      value === null
        ? ['delete', 'NSGlobalDomain', preference]
        : [
            'write',
            'NSGlobalDomain',
            preference,
            ...(Array.isArray(value) ? ['-array', ...value] : ['-string', value])
          ]
    const result = await runProcess({
      program: '/usr/bin/defaults',
      args,
      timeoutMs: READ_TIMEOUT_MS,
      maxOutputBytes: SYSTEM_ENVIRONMENT_MAX_BYTES,
      killOnOutputLimit: true
    })
    if (result.code !== 0 || result.timedOut || result.outputTruncated) {
      throw new Error('System preference write failed')
    }
  } catch (error) {
    const cancelled =
      error instanceof Error && /(?:\(-128\)|user cancel(?:ed|led))/i.test(error.message)
    throw new SystemEnvironmentWriteError(key, cancelled)
  }
}

export function createSystemEnvironmentAdapter(): SystemEnvironmentAdapter {
  return {
    async read() {
      if (process.platform === 'darwin') {
        return readCommand('/usr/bin/osascript', ['-l', 'JavaScript', '-e', MAC_PREFERENCES_SCRIPT])
      }
      if (process.platform === 'win32') {
        return readCommand(windowsPowerShellPath(), [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          WINDOWS_PREFERENCES_SCRIPT
        ])
      }
      if (process.platform === 'linux') {
        return readLinuxPreferences()
      }
      return {
        platform: process.platform,
        configurable: false,
        preferences: { timezone: null, locale: null, languages: null },
        effectiveLocale: null,
        effectiveLanguages: [],
        locationServices: 'unavailable'
      }
    },
    async write(key, value, guard) {
      if (process.platform !== 'darwin') {
        throw new Error('System environment configuration is unavailable on this platform')
      }
      await writeMacPreference(key, value, guard)
    }
  }
}
