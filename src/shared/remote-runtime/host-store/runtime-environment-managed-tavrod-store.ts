import type * as core from './runtime-environment-managed-tavrod-operations'
import { submitEnvironmentStoreCommand } from './runtime-environment-store-worker-client'

export async function addManagedTavrodEnvironment(
  ...args: Parameters<typeof core.addManagedTavrodEnvironment>
): Promise<ReturnType<typeof core.addManagedTavrodEnvironment>> {
  const reply = await submitEnvironmentStoreCommand({
    operation: 'addManagedTavrodEnvironment',
    args
  })
  if (reply.operation !== 'addManagedTavrodEnvironment') {
    throw new Error('Unexpected environment store response')
  }
  return reply.value
}

export async function removeManagedTavrodEnvironment(
  ...args: Parameters<typeof core.removeManagedTavrodEnvironment>
): Promise<ReturnType<typeof core.removeManagedTavrodEnvironment>> {
  const reply = await submitEnvironmentStoreCommand({
    operation: 'removeManagedTavrodEnvironment',
    args
  })
  if (reply.operation !== 'removeManagedTavrodEnvironment') {
    throw new Error('Unexpected environment store response')
  }
  return reply.value
}

export async function refreshManagedTavrodPairing(
  ...args: Parameters<typeof core.refreshManagedTavrodPairing>
): Promise<ReturnType<typeof core.refreshManagedTavrodPairing>> {
  const reply = await submitEnvironmentStoreCommand({
    operation: 'refreshManagedTavrodPairing',
    args
  })
  if (reply.operation !== 'refreshManagedTavrodPairing') {
    throw new Error('Unexpected environment store response')
  }
  return reply.value
}

export async function moveManagedTavrodLocalPort(
  ...args: Parameters<typeof core.moveManagedTavrodLocalPort>
): Promise<ReturnType<typeof core.moveManagedTavrodLocalPort>> {
  const reply = await submitEnvironmentStoreCommand({
    operation: 'moveManagedTavrodLocalPort',
    args
  })
  if (reply.operation !== 'moveManagedTavrodLocalPort') {
    throw new Error('Unexpected environment store response')
  }
  return reply.value
}

export async function recordManagedTavrodMigration(
  ...args: Parameters<typeof core.recordManagedTavrodMigration>
): Promise<ReturnType<typeof core.recordManagedTavrodMigration>> {
  const reply = await submitEnvironmentStoreCommand({
    operation: 'recordManagedTavrodMigration',
    args
  })
  if (reply.operation !== 'recordManagedTavrodMigration') {
    throw new Error('Unexpected environment store response')
  }
  return reply.value
}
