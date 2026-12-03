/** Legacy SSH omits source.kind to preserve signed bytes/digests. Other kinds must set kind and omit sshTargetId:
 * older destinations strip unknown fields, then fail parsing instead of importing a non-SSH source as SSH. */
import type {
  TavrodMigrationLocalWslManifestSource,
  TavrodMigrationManifestSource,
  TavrodMigrationSshManifestSource
} from './tavrod-migration-manifest'
import { TAVROD_MIGRATION_LOCAL_WSL_SOURCE_RUNTIME_CAPABILITY } from '../remote-runtime/protocol/tavrod-runtime-capabilities'

export const TAVROD_MIGRATION_SSH_RELAY_SOURCE_KIND = 'ssh-relay' as const

/** Non-SSH kinds and the destination capability that proves a destination parses each one. */
export const TAVROD_MIGRATION_SOURCE_KIND_CAPABILITIES = {
  'local-wsl': TAVROD_MIGRATION_LOCAL_WSL_SOURCE_RUNTIME_CAPABILITY
} as const

export type TavrodMigrationNonSshSourceKind = keyof typeof TAVROD_MIGRATION_SOURCE_KIND_CAPABILITIES
export type TavrodMigrationSourceKind =
  | typeof TAVROD_MIGRATION_SSH_RELAY_SOURCE_KIND
  | TavrodMigrationNonSshSourceKind

export const TAVROD_MIGRATION_SOURCE_KIND_UNKNOWN = 'tavrod_migration_source_kind_unknown'

/** A manifest source as it travels: this build may not know every field a newer peer signed. */
export type TavrodMigrationWireSource = Readonly<Record<string, unknown>>

export function tavrodMigrationManifestSourceKind(
  source: TavrodMigrationWireSource
): TavrodMigrationSourceKind {
  if (source.kind === undefined) {
    return TAVROD_MIGRATION_SSH_RELAY_SOURCE_KIND
  }
  // An explicit 'ssh-relay' is refused too: SSH has exactly one encoding, so one digest.
  if (isNonSshSourceKind(source.kind)) {
    return source.kind
  }
  throw new Error(TAVROD_MIGRATION_SOURCE_KIND_UNKNOWN)
}

function isNonSshSourceKind(kind: unknown): kind is TavrodMigrationNonSshSourceKind {
  return typeof kind === 'string' && Object.hasOwn(TAVROD_MIGRATION_SOURCE_KIND_CAPABILITIES, kind)
}

/** The capability a destination must advertise before it may see this source; null for SSH. */
export function requiredTavrodMigrationSourceCapability(
  source: TavrodMigrationWireSource
): string | null {
  const kind = tavrodMigrationManifestSourceKind(source)
  return kind === TAVROD_MIGRATION_SSH_RELAY_SOURCE_KIND
    ? null
    : TAVROD_MIGRATION_SOURCE_KIND_CAPABILITIES[kind]
}

export function isTavrodMigrationLocalWslSource(
  source: TavrodMigrationManifestSource
): source is TavrodMigrationLocalWslManifestSource {
  return 'kind' in source && source.kind === 'local-wsl'
}

/** For the SSH conversion's own steps: a WSL manifest reaching them is a bug, never a fallback. */
export function requireTavrodMigrationSshSource(
  source: TavrodMigrationManifestSource
): TavrodMigrationSshManifestSource {
  if (isTavrodMigrationLocalWslSource(source)) {
    throw new Error('tavrod_migration_source_not_ssh')
  }
  return source
}
