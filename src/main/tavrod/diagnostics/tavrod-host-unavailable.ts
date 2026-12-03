// Remember repeatable deployment refusals per app version; host-fixable settings must be reprobed.

export class TavrodHostUnsupportedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TavrodHostUnsupportedError'
  }
}

export class TavrodArtifactsUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TavrodArtifactsUnavailableError'
  }
}

export class TavrodStdioBridgeUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TavrodStdioBridgeUnavailableError'
  }
}

export const TAVROD_TUNNEL_UNAVAILABLE_REASON = 'ssh_tunnel_unavailable'
export const TAVROD_WINDOWS_LAUNCH_REFUSED_CODE = 'tavrod_windows_launch_refused'
export const TAVROD_WINDOWS_COMMAND_LINE_UNSAFE_CODE = 'tavrod_windows_command_line_unsafe'

export type TavrodHostUnavailableReason =
  | 'unsupported_host'
  | 'artifacts_unavailable'
  | 'libc_unidentified'
  | 'runtime_self_test'
  | 'runtime_noexec'
  | 'windows_build_unsupported'
  | 'windows_no_extractor'
  | 'security_software'
  | 'native_preflight'
  | typeof TAVROD_TUNNEL_UNAVAILABLE_REASON

const UNAVAILABLE_BY_ERROR_NAME: Record<string, TavrodHostUnavailableReason> = {
  TavrodHostUnsupportedError: 'unsupported_host',
  TavrodArtifactsUnavailableError: 'artifacts_unavailable',
  TavrodRemoteLaunchUnsupportedError: 'unsupported_host',
  UnidentifiedHostLibcError: 'libc_unidentified',
  RemoteNodeRuntimeSelfTestError: 'runtime_self_test',
  RemoteNodeRuntimeNoexecError: 'runtime_noexec',
  RemoteWindowsBuildUnsupportedError: 'windows_build_unsupported',
  RemoteNodeRuntimeNoExtractorError: 'windows_no_extractor',
  RemoteNodeRuntimeSecurityModifiedError: 'security_software',
  TavrodStdioBridgeUnavailableError: TAVROD_TUNNEL_UNAVAILABLE_REASON,
  TavrodWindowsLaunchRefusedError: 'unsupported_host',
  TavrodWindowsCommandLineError: 'unsupported_host'
}

// Native preflight, PTY self-test and permanent Windows refusals repeat; transient races do not.
const UNAVAILABLE_BY_DEFERRAL_CODE: Record<string, TavrodHostUnavailableReason> = {
  tavrod_candidate_preflight_failed: 'native_preflight',
  tavrod_activation_pty_self_test_failed: 'native_preflight',
  [TAVROD_WINDOWS_LAUNCH_REFUSED_CODE]: 'unsupported_host',
  [TAVROD_WINDOWS_COMMAND_LINE_UNSAFE_CODE]: 'unsupported_host'
}

// Reprobed on every connect, so fixing or upgrading the host needs no new Tavro version.
const FIXABLE_ON_HOST: ReadonlySet<string> = new Set<TavrodHostUnavailableReason>([
  'runtime_noexec',
  'windows_build_unsupported',
  'windows_no_extractor'
])

export function isTavrodHostUnavailableFixableOnHost(reason: string): boolean {
  return FIXABLE_ON_HOST.has(reason)
}

export function tavrodCandidateLaunchFailureCode(error: unknown): string {
  const code = error instanceof Error && 'code' in error ? error.code : undefined
  return code === TAVROD_WINDOWS_LAUNCH_REFUSED_CODE ||
    code === TAVROD_WINDOWS_COMMAND_LINE_UNSAFE_CODE
    ? code
    : 'tavrod_candidate_launch_failed'
}

export function classifyTavrodHostUnavailable(failure: unknown): TavrodHostUnavailableReason | null {
  if (failure instanceof Error) {
    return UNAVAILABLE_BY_ERROR_NAME[failure.name] ?? null
  }
  if (failure && typeof failure === 'object' && 'code' in failure) {
    const code = failure.code
    return typeof code === 'string' ? (UNAVAILABLE_BY_DEFERRAL_CODE[code] ?? null) : null
  }
  return null
}
