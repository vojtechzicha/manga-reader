import { getPayload, Payload, type Endpoint, type PayloadRequest } from 'payload'
import config from '@/payload.config'

import { describe, it, beforeAll, afterAll, expect } from 'vitest'

// Write-free: every operation here is either refused or read-only, so the test
// is safe to run against the real database in .env.
let payload: Payload
const slug = `access-test-${Date.now()}`
const missingId = '000000000000000000000000'
const forbidden = /not allowed/i

describe('manga-requests access', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  afterAll(async () => {
    // Only matters if access control regresses and the anonymous create succeeds.
    await payload.delete({ collection: 'manga-requests', where: { slug: { equals: slug } } })
  })

  it('refuses anonymous create, read, update and delete', async () => {
    await expect(
      payload.create({
        collection: 'manga-requests',
        data: { slug, url: 'https://example.com/' },
        overrideAccess: false,
      }),
    ).rejects.toThrow(forbidden)
    await expect(
      payload.find({ collection: 'manga-requests', overrideAccess: false }),
    ).rejects.toThrow(forbidden)
    await expect(
      payload.update({
        collection: 'manga-requests',
        id: missingId,
        data: { url: 'https://example.com/' },
        overrideAccess: false,
      }),
    ).rejects.toThrow(forbidden)
    await expect(
      payload.delete({ collection: 'manga-requests', id: missingId, overrideAccess: false }),
    ).rejects.toThrow(forbidden)
  })

  it('allows a signed-in admin to read', async () => {
    const user = { id: 'admin', email: 'admin@example.com', collection: 'users' } as never
    const found = await payload.find({
      collection: 'manga-requests',
      limit: 1,
      overrideAccess: false,
      user,
    })
    expect(Array.isArray(found.docs)).toBe(true)
  })

  it('still serves the request list to the extractor through /api/requests', async () => {
    const endpoint = (payload.config.endpoints as Endpoint[]).find((e) => e.path === '/requests')
    const res = await endpoint!.handler({ payload } as unknown as PayloadRequest)
    expect(res.status).toBe(200)
    expect(Array.isArray(await res.json())).toBe(true)
  })
})
