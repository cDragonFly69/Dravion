import { requireThat } from './session-store.mjs'

const ROLES = ['owner', 'admin', 'member']
const writes = new Map()

function validId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,256}$/.test(value)
}

function emailInput(input) {
  const email = typeof input === 'string' ? input.trim().toLowerCase() : ''
  requireThat(
    email.length <= 320 && /^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+$/u.test(email),
    400,
    'invalid_email'
  )
  return email
}

// WorkOS supports secondary and custom roles. Protect custom memberships from single-role edits.
function effectiveRole(membership) {
  if (membership.roles != null && !Array.isArray(membership.roles)) {
    return undefined
  }
  const slugs = [membership.role?.slug, ...(membership.roles ?? []).map((role) => role?.slug)]
  if (slugs.some((role) => !ROLES.includes(role))) {
    return undefined
  }
  return ROLES.find((role) => slugs.includes(role))
}

function canManage(viewer) {
  return viewer === 'owner' || viewer === 'admin'
}

function canChange(viewer, role) {
  return ROLES.includes(role) && (viewer === 'owner' || (viewer === 'admin' && role === 'member'))
}

async function memberships(users, userId, organizationId) {
  const page = await users.listOrganizationMemberships({
    ...(userId && { userId }),
    ...(organizationId && { organizationId }),
    statuses: ['active']
  })
  return (await page.autoPagination()).filter(
    (row) =>
      row.status === 'active' &&
      (!userId || row.userId === userId) &&
      (!organizationId || row.organizationId === organizationId)
  )
}

export async function activeOrganizations(users, userId) {
  requireThat(validId(userId), 400, 'invalid_user')
  const rows = await memberships(users, userId)
  return rows.map((row) => {
    requireThat(validId(row.organizationId), 502, 'invalid_membership_response')
    const role = effectiveRole(row)
    return {
      orgId: row.organizationId,
      name: row.organizationName?.trim() || row.organizationId,
      ...(role && { role })
    }
  })
}

async function member(users, userId, orgId) {
  const entries = await memberships(users, userId, orgId)
  requireThat(entries.length <= 1, 502, 'invalid_membership_response')
  const result = entries[0]
  if (result) {
    requireThat(validId(result.id), 502, 'invalid_membership_response')
  }
  return result
}

async function actorMembership(users, userId, orgId) {
  const actor = await member(users, userId, orgId)
  requireThat(actor, 403, 'not_a_member')
  return actor
}

async function pendingInvitations(users, orgId, email) {
  const page = await users.listInvitations({ organizationId: orgId, ...(email && { email }) })
  return (await page.autoPagination()).filter(
    (row) =>
      row.organizationId === orgId &&
      row.state === 'pending' &&
      (!email || row.email?.toLowerCase() === email)
  )
}

async function roster(users, orgId, userId) {
  const rows = await memberships(users, undefined, orgId)
  const actor = rows.find((row) => row.userId === userId)
  requireThat(actor, 403, 'not_a_member')
  const role = effectiveRole(actor)
  const invites = canManage(role) ? await pendingInvitations(users, orgId) : []
  let providerUsers
  if (rows.some((row) => !row.user)) {
    const page = await users.listUsers({ organizationId: orgId })
    providerUsers = new Map((await page.autoPagination()).map((user) => [user.id, user]))
  }
  return {
    viewerRole: role ?? 'member',
    canManageMembers: canManage(role),
    members: rows.map((row) => {
      const user = row.user ?? providerUsers.get(row.userId)
      requireThat(
        user && user.id === row.userId && typeof user.email === 'string',
        502,
        'invalid_membership_response'
      )
      const displayName = user.name || [user.firstName, user.lastName].filter(Boolean).join(' ')
      return {
        userId: row.userId,
        email: user.email,
        ...(displayName && { displayName }),
        role: effectiveRole(row) ?? 'member'
      }
    }),
    pendingInvites: invites.map((invite) => {
      const createdAt = new Date(invite.createdAt).getTime()
      requireThat(
        typeof invite.email === 'string' && Number.isFinite(createdAt),
        502,
        'invalid_invitation_response'
      )
      return {
        email: invite.email,
        role: ROLES.includes(invite.roleSlug) ? invite.roleSlug : 'member',
        createdAt
      }
    })
  }
}

async function changeInvitation(users, actor, viewer, action, input) {
  const orgId = actor.organizationId
  const email = emailInput(input.email)
  if (action === 'invites') {
    requireThat(ROLES.includes(input.role), 400, 'invalid_role')
    requireThat(canChange(viewer, input.role), 403, 'forbidden')
  }
  const invites = await pendingInvitations(users, orgId, email)
  if (action === 'invites/revoke') {
    requireThat(invites.length > 0, 404, 'invite_not_found')
    requireThat(invites.length === 1 && validId(invites[0].id), 502, 'invalid_invitation_response')
    requireThat(canChange(viewer, invites[0].roleSlug), 403, 'forbidden')
    const user = actor.user ?? (await users.getUser(actor.userId))
    requireThat(
      user?.id === actor.userId && typeof user.email === 'string',
      502,
      'invalid_identity_response'
    )
    requireThat(user.email.toLowerCase() !== email, 403, 'forbidden')
    await users.revokeInvitation(invites[0].id)
    return
  }
  const page = await users.listUsers({ organizationId: orgId, email })
  for (const user of await page.autoPagination()) {
    if (user.email?.toLowerCase() === email) {
      requireThat(validId(user.id), 502, 'invalid_identity_response')
      requireThat(!(await member(users, user.id, orgId)), 409, 'already_member')
    }
  }
  requireThat(invites.length === 0, 409, 'already_invited')
  await users.sendInvitation({
    organizationId: orgId,
    inviterUserId: actor.userId,
    email,
    roleSlug: input.role
  })
}

async function changeMember(users, actor, viewer, action, input) {
  requireThat(validId(input.userId), 400, 'invalid_user')
  const remove = action === 'members/remove'
  requireThat(
    input.userId !== actor.userId,
    400,
    remove ? 'cannot_remove_self' : 'cannot_change_own_role'
  )
  const target = await member(users, input.userId, actor.organizationId)
  requireThat(target, 404, 'member_not_found')
  requireThat(canChange(viewer, effectiveRole(target)), 403, 'forbidden')
  if (remove) {
    await users.deleteOrganizationMembership(target.id)
    return
  }
  requireThat(ROLES.includes(input.role), 400, 'invalid_role')
  requireThat(canChange(viewer, input.role), 403, 'forbidden')
  await users.updateOrganizationMembership(target.id, { roleSlug: input.role })
}

export async function organizationAction(users, userId, orgId, action, input = {}) {
  requireThat(validId(userId) && validId(orgId), 400, 'invalid_request')
  if (action === 'members') {
    return roster(users, orgId, userId)
  }
  requireThat(
    ['invites', 'invites/revoke', 'members/role', 'members/remove'].includes(action),
    404,
    'not_found'
  )
  requireThat(input && typeof input === 'object' && !Array.isArray(input), 400, 'invalid_request')
  // Each write checks both roles after the previous write, including concurrent owner demotions.
  const previous = writes.get(orgId)
  const { promise, resolve } = Promise.withResolvers()
  writes.set(orgId, promise)
  try {
    await previous
    const actor = await actorMembership(users, userId, orgId)
    const viewer = effectiveRole(actor)
    requireThat(canManage(viewer), 403, 'forbidden')
    const apply =
      action === 'invites' || action === 'invites/revoke' ? changeInvitation : changeMember
    await apply(users, actor, viewer, action, input)
    return { ok: true }
  } finally {
    resolve()
    if (writes.get(orgId) === promise) {
      writes.delete(orgId)
    }
  }
}
