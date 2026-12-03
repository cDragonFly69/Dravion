import assert from 'node:assert/strict'
import { test } from 'node:test'
import { WorkOS } from '@workos-inc/node'
import { activeOrganizations, organizationAction } from '../src/workos-organizations.mjs'

const A = 'org_a'
const B = 'org_b'
const OWNER = 'user_owner'
const ADMIN = 'user_admin'
const MEMBER = 'user_member'
const WHEN = '2026-11-01T00:00:00.000Z'

function membership(userId, slug, org = A, extra = {}) {
  return {
    object: 'organization_membership',
    id: `${org}_${userId}`,
    organization_id: org,
    organization_name: org === A ? 'Team A' : 'Team B',
    user_id: userId,
    status: 'active',
    role: { slug },
    user: { object: 'user', id: userId, email: `${userId}@example.test`, name: userId },
    created_at: WHEN,
    updated_at: WHEN,
    ...extra
  }
}

function invite(id, email, role = 'member', org = A) {
  return {
    object: 'invitation',
    id,
    organization_id: org,
    email,
    role_slug: role,
    state: 'pending',
    created_at: WHEN,
    token: `secret:${id}`
  }
}

const list = (data, after = null) => ({
  object: 'list',
  data,
  list_metadata: { before: null, after }
})

function provider(serve) {
  const workos = new WorkOS({
    apiKey: 'sk_test_synthetic',
    clientId: 'client_test_synthetic',
    maxRetries: 0,
    fetchFn: async (address, init) => {
      const url = new URL(address)
      assert.equal(url.origin, 'https://api.workos.com')
      const path = url.pathname.replace('/user_management/', '')
      const result = await serve(path, url.searchParams, init)
      return Response.json(result)
    }
  })
  return workos.userManagement
}

test('WorkOS pagination, org/user scope and effective roles determine the account organization summary', async () => {
  const primary = membership(OWNER, 'member', A, { roles: [{ slug: 'owner' }, { slug: 'member' }] })
  const otherTenant = membership(OWNER, 'custom', B, { organization_name: undefined })
  const users = provider((path, query) => {
    assert.equal(path, 'organization_memberships')
    assert.equal(query.get('user_id'), OWNER)
    assert.equal(query.get('statuses'), 'active')
    if (query.get('after')) {
      return list([otherTenant])
    }
    return list(
      [
        primary,
        membership(ADMIN, 'owner'),
        membership(OWNER, 'admin', 'org_inactive', { status: 'pending' })
      ],
      'next'
    )
  })
  assert.deepEqual(await activeOrganizations(users, OWNER), [
    { orgId: A, name: 'Team A', role: 'owner' },
    { orgId: B, name: B }
  ])
})

test('the roster includes only active members and scoped pending invitations and never exposes acceptance tokens', async () => {
  const actors = [membership(OWNER, 'owner'), membership(MEMBER, 'member')]
  const users = provider((path, query) => {
    assert.equal(query.get('organization_id'), A)
    if (path === 'organization_memberships') {
      const requested = query.get('user_id')
      return list(
        requested
          ? actors.filter((row) => row.user_id === requested)
          : [
              ...actors,
              membership('user_foreign', 'admin', B),
              membership('user_pending', 'owner', A, { status: 'pending' })
            ]
      )
    }
    if (path === 'invitations') {
      return list([
        invite('allowed', 'invite@example.test'),
        invite('foreign', 'foreign@example.test', 'member', B),
        { ...invite('stale', 'stale@example.test'), state: 'revoked' }
      ])
    }
    if (path === 'users') {
      return list(actors.map((row) => row.user))
    }
    assert.fail(path)
  })
  const roster = await organizationAction(users, OWNER, A, 'members')
  assert.equal(roster.canManageMembers, true)
  assert.deepEqual(
    roster.members.map((row) => row.userId),
    [OWNER, MEMBER]
  )
  assert.deepEqual(roster.pendingInvites, [
    { email: 'invite@example.test', role: 'member', createdAt: Date.parse(WHEN) }
  ])
  const readOnly = await organizationAction(users, MEMBER, A, 'members')
  assert.equal(readOnly.canManageMembers, false)
  assert.deepEqual(readOnly.pendingInvites, [])
})

test('admins only manage regular members and invitations inside their organization; custom/peer/owner roles stay protected', async () => {
  const actors = [
    membership(OWNER, 'owner'),
    membership(ADMIN, 'admin'),
    membership(MEMBER, 'member'),
    membership('user_peer', 'member', A, { roles: [{ slug: 'admin' }] }),
    membership('user_custom', 'member', A, { roles: [{ slug: 'billing' }] })
  ]
  let changedRole
  let sent
  const users = provider((path, query, init) => {
    const method = init.method.toUpperCase()
    const scoped = Object.fromEntries(query)
    if (path === 'organization_memberships' && method === 'GET') {
      assert.deepEqual(scoped.statuses, 'active')
      return list([...actors, membership('user_other', 'owner', B)])
    }
    if (path === 'users' && method === 'GET') {
      return list(actors.map((row) => row.user).filter((user) => user.email === scoped.email))
    }
    if (path === 'invitations' && method === 'GET') {
      return list([
        invite('peer', 'peer@example.test', 'admin'),
        invite('foreign', 'new@example.test', 'owner', B)
      ])
    }
    if (path === `organization_memberships/${A}_${MEMBER}`) {
      if (method === 'PUT') {
        changedRole = JSON.parse(init.body).role_slug
        return actors[2]
      }
    }
    if (path === 'invitations' && method === 'POST') {
      sent = JSON.parse(init.body)
      return invite('new', sent.email)
    }
    assert.fail(`unexpected WorkOS request ${method} ${path}`)
  })
  const reject = (id, action, body, status, code = 'forbidden') =>
    assert.rejects(organizationAction(users, id, A, action, body), { status, code })
  await reject(ADMIN, 'members/remove', { userId: OWNER }, 403)
  await reject(ADMIN, 'members/remove', { userId: 'user_peer' }, 403)
  await reject(ADMIN, 'members/remove', { userId: 'user_custom' }, 403)
  await reject(ADMIN, 'members/remove', { userId: 'user_other' }, 404, 'member_not_found')
  await reject(OWNER, 'members/remove', { userId: OWNER }, 400, 'cannot_remove_self')
  await reject(ADMIN, 'members/role', { userId: MEMBER, role: 'admin' }, 403)
  await reject(ADMIN, 'invites', { email: 'new@example.test', role: 'admin' }, 403)
  await reject(ADMIN, 'invites/revoke', { email: 'peer@example.test' }, 403)
  await reject('user_custom', 'invites', { email: 'new@example.test', role: 'member' }, 403)
  await reject('user_other', 'members', {}, 403, 'not_a_member')
  await reject(
    OWNER,
    'invites',
    { email: `${MEMBER}@example.test`, role: 'member' },
    409,
    'already_member'
  )
  await reject(
    OWNER,
    'invites',
    { email: 'peer@example.test', role: 'member' },
    409,
    'already_invited'
  )
  await organizationAction(users, OWNER, A, 'members/role', { userId: MEMBER, role: 'admin' })
  assert.equal(changedRole, 'admin')
  await organizationAction(users, ADMIN, A, 'invites', {
    email: ' New@Example.Test ',
    role: 'member'
  })
  assert.deepEqual(sent, {
    email: 'new@example.test',
    organization_id: A,
    inviter_user_id: ADMIN,
    role_slug: 'member'
  })
})

test('concurrent owner removals serialize and the party removed by the first write cannot act as an owner', async () => {
  let actors = [membership(OWNER, 'owner'), membership(ADMIN, 'owner')]
  const users = provider((path, query, init) => {
    if (path === 'organization_memberships') {
      assert.equal(query.get('organization_id'), A)
      return list(actors.filter((row) => row.user_id === query.get('user_id')))
    }
    if (init.method.toUpperCase() === 'DELETE') {
      actors = actors.filter((row) => `organization_memberships/${row.id}` !== path)
      return {}
    }
    assert.fail(path)
  })
  const [first, second] = await Promise.allSettled([
    organizationAction(users, OWNER, A, 'members/remove', { userId: ADMIN }),
    organizationAction(users, ADMIN, A, 'members/remove', { userId: OWNER })
  ])
  assert.equal(first.status, 'fulfilled')
  assert.equal(second.status, 'rejected')
  assert.equal(second.reason.code, 'not_a_member')
  assert.deepEqual(
    actors.map((row) => row.user_id),
    [OWNER]
  )
})
