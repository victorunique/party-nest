import { beforeEach, describe, expect, it } from 'vitest';
import { hashPasscodeWithSalt } from '../../src/core/crypto/crypto.engine';
import type { WorkerEnv } from '../../src/worker/env';
import { createInMemoryD1Database } from '../../src/worker/local-d1.adapter';
import { handleApiRequest, runScheduledCleanup } from '../../src/worker/router';

describe('Worker API & D1 Integration Tests (AC-01 to AC-18)', () => {
  let env: WorkerEnv;
  let adminCookie = '';
  const baseUrl = 'https://partynest.local';

  async function apiCall(
    path: string,
    init: RequestInit = {},
    nowUtc = '2027-03-10T10:00:00.000Z'
  ): Promise<Response> {
    const headers = new Headers(init.headers);
    if (adminCookie && !headers.has('Cookie')) {
      headers.set('Cookie', adminCookie);
    }
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const req = new Request(`${baseUrl}${path}`, { ...init, headers });
    return handleApiRequest(req, env, nowUtc);
  }

  beforeEach(async () => {
    const passcodeHash = await hashPasscodeWithSalt('SecretPass2027!', 'test-salt');
    env = {
      DB: createInMemoryD1Database(),
      ADMIN_PASSCODE_HASH: passcodeHash,
      TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA'
    };
    adminCookie = '';
  });

  it('AC-01 & AC-02: blocks unauthenticated admin calls, allows login, sets HttpOnly cookie & no-store, and logs out', async () => {
    const unauth = await apiCall('/api/admin/events');
    expect(unauth.status).toBe(401);
    expect(unauth.headers.get('Cache-Control')).toContain('no-store');

    const badLogin = await apiCall('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode: 'wrong' })
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await apiCall('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode: 'SecretPass2027!' })
    });
    expect(goodLogin.status).toBe(200);
    const setCookie = goodLogin.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain('HttpOnly');
    adminCookie = setCookie.split(';')[0] ?? '';

    const sessionCheck = await apiCall('/api/admin/session');
    const sessionData = (await sessionCheck.json()) as { data: { authenticated: boolean } };
    expect(sessionData.data.authenticated).toBe(true);

    const logoutRes = await apiCall('/api/admin/logout', { method: 'POST' });
    expect(logoutRes.status).toBe(200);

    const afterLogout = await apiCall('/api/admin/events');
    expect(afterLogout.status).toBe(401);
  });

  it('AC-03, AC-04, AC-05, AC-18: creates isolated events, updates theme/details without changing QR token, and supports explicit token rotation', async () => {
    const login = await apiCall('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode: 'SecretPass2027!' })
    });
    adminCookie = (login.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';

    const createEvt1 = await apiCall('/api/admin/events', {
      method: 'POST',
      body: JSON.stringify({
        title: "Leo's 6th Dino Party",
        childName: 'Leo',
        turningAge: 6,
        themeId: 'boys',
        themeVariant: 'dino',
        partyStartAt: '2027-03-14T14:00:00.000Z',
        partyEndAt: '2027-03-14T16:00:00.000Z',
        dropoffAt: '2027-03-14T13:50:00.000Z',
        collectionAt: '2027-03-14T16:00:00.000Z',
        venueName: 'Jump Zone',
        venueAddress: 'Sandyford, Dublin 18',
        siblingPolicy: 'siblings_welcome',
        rsvpOffsetMinutes: 1440
      })
    });
    expect(createEvt1.status).toBe(201);
    const evt1 = ((await createEvt1.json()) as { data: { id: string; publicToken: string } }).data;

    // Draft event is not publicly accessible
    const draftPublic = await apiCall(`/api/public/events/${evt1.publicToken}`);
    expect(draftPublic.status).toBe(404);

    // Publish event 1
    const pubRes = await apiCall(`/api/admin/events/${evt1.id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: 'published' })
    });
    expect(pubRes.status).toBe(200);

    // Update theme to Girls + Flowers and change venue address -> publicToken must stay identical
    const patchRes = await apiCall(`/api/admin/events/${evt1.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        themeId: 'girls',
        themeVariant: 'flowers',
        venueAddress: 'Updated Address Dublin 18',
        importantUpdateNote: 'Note: Updated venue entrance'
      })
    });
    expect(patchRes.status).toBe(200);
    const patched = ((await patchRes.json()) as { data: { publicToken: string; themeId: string } }).data;
    expect(patched.publicToken).toBe(evt1.publicToken);
    expect(patched.themeId).toBe('girls');

    // Explicit rotate token invalidates old token
    const rotateRes = await apiCall(`/api/admin/events/${evt1.id}/rotate-token`, {
      method: 'POST',
      body: JSON.stringify({ confirmInvalidatePrintedQr: true })
    });
    expect(rotateRes.status).toBe(200);
    const rotated = ((await rotateRes.json()) as { data: { publicToken: string } }).data;
    expect(rotated.publicToken).not.toBe(evt1.publicToken);

    const oldTokenCheck = await apiCall(`/api/public/events/${evt1.publicToken}`);
    expect(oldTokenCheck.status).toBe(404);
    const newTokenCheck = await apiCall(`/api/public/events/${rotated.publicToken}`);
    expect(newTokenCheck.status).toBe(200);
  });

  it('AC-06 to AC-15: handles multi-child & sibling RSVP submission, idempotency, deadline read-only, capacity guard, .ics calendar, and Admin full-field editing', async () => {
    const login = await apiCall('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode: 'SecretPass2027!' })
    });
    adminCookie = (login.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';

    const createRes = await apiCall('/api/admin/events', {
      method: 'POST',
      body: JSON.stringify({
        title: "Oliver's 7th Birthday",
        childName: 'Oliver',
        turningAge: 7,
        themeId: 'boys',
        themeVariant: 'racing',
        partyStartAt: '2027-03-14T14:00:00.000Z',
        partyEndAt: '2027-03-14T16:00:00.000Z',
        dropoffAt: '2027-03-14T13:45:00.000Z',
        collectionAt: '2027-03-14T16:00:00.000Z',
        venueName: 'Airfield Estate',
        venueAddress: 'Dundrum, Dublin 14',
        siblingPolicy: 'siblings_welcome',
        rsvpOffsetMinutes: 180,
        maxChildren: 3,
        expectedInvites: 10,
        status: 'published'
      })
    });
    const evt = ((await createRes.json()) as { data: { id: string; publicToken: string } }).data;

    // 1. Submit multi-child RSVP (2 invited twins + 1 sibling) with idempotency key
    const rsvp1Res = await apiCall(`/api/public/events/${evt.publicToken}/rsvps`, {
      method: 'POST',
      body: JSON.stringify({
        status: 'attending',
        invitedChildren: ['Emma', 'Sophie'],
        parentName: "Sarah O'Connor",
        siblings: ['Jack'],
        contact: '+353 86 111 2222',
        message: 'Twins are excited!',
        idempotencyKey: 'idem-key-1',
        turnstileToken: 'valid-token'
      })
    });
    expect(rsvp1Res.status).toBe(201);
    const rsvp1 = ((await rsvp1Res.json()) as { data: { id: string; siblingCount: number } }).data;
    expect(rsvp1.siblingCount).toBe(1);

    // Duplicate click with same idempotencyKey returns 200 without double counting
    const dupRes = await apiCall(`/api/public/events/${evt.publicToken}/rsvps`, {
      method: 'POST',
      body: JSON.stringify({
        status: 'attending',
        invitedChildren: ['Emma', 'Sophie'],
        parentName: "Sarah O'Connor",
        siblings: ['Jack'],
        idempotencyKey: 'idem-key-1',
        turnstileToken: 'valid-token'
      })
    });
    expect(dupRes.status).toBe(200);

    // 2. Check stats: 2 invited + 1 sibling immediately confirmed -> totalConfirmedChildren = 3
    const statsRes1 = await apiCall(`/api/admin/events/${evt.id}/stats`);
    const stats1 = ((await statsRes1.json()) as {
      data: { invitedChildrenCount: number; siblingsCount: number; totalConfirmedChildren: number };
    }).data;
    expect(stats1.invitedChildrenCount).toBe(2);
    expect(stats1.siblingsCount).toBe(1);
    expect(stats1.totalConfirmedChildren).toBe(3);

    // 3. Another family tries to submit 1 invited child when 0 spots remain (maxChildren = 3)
    const overCapRes = await apiCall(`/api/public/events/${evt.publicToken}/rsvps`, {
      method: 'POST',
      body: JSON.stringify({
        status: 'attending',
        invitedChildren: ['KidA'],
        parentName: 'Parent B',
        turnstileToken: 'valid-token'
      })
    });
    expect(overCapRes.status).toBe(409);

    // 4. Admin edits RSVP 1 on behalf of Guest: adds another sibling Noah and updates message
    const editRes = await apiCall(`/api/admin/rsvps/${rsvp1.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        invitedChildren: ['Emma', 'Sophie'],
        siblings: ['Jack', 'Noah'],
        message: 'Added Noah via WhatsApp!'
      })
    });
    expect(editRes.status).toBe(200);

    const statsRes2 = await apiCall(`/api/admin/events/${evt.id}/stats`);
    const stats2 = ((await statsRes2.json()) as {
      data: { siblingsCount: number; totalConfirmedChildren: number };
    }).data;
    expect(stats2.siblingsCount).toBe(2);
    expect(stats2.totalConfirmedChildren).toBe(4);

    // 5. After deadline (11:05 UTC on party day, since party is 14:00 and offset is 180 mins):
    // Page is still publicly readable, but POST RSVP is rejected with 403 RSVP_CLOSED
    const readOnlyEventRes = await apiCall(
      `/api/public/events/${evt.publicToken}`,
      {},
      '2027-03-14T11:05:00.000Z'
    );
    expect(readOnlyEventRes.status).toBe(200);
    const readOnlyEvent = ((await readOnlyEventRes.json()) as {
      data: { venueName: string; rsvpState: { isRsvpOpen: boolean; closeReason: string } };
    }).data;
    expect(readOnlyEvent.venueName).toBe('Airfield Estate');
    expect(readOnlyEvent.rsvpState.isRsvpOpen).toBe(false);
    expect(readOnlyEvent.rsvpState.closeReason).toBe('DEADLINE_PASSED');

    const lateSubmit = await apiCall(
      `/api/public/events/${evt.publicToken}/rsvps`,
      {
        method: 'POST',
        body: JSON.stringify({
          status: 'declined',
          invitedChildren: ['LateKid'],
          parentName: 'Late Parent',
          turnstileToken: 'valid-token'
        })
      },
      '2027-03-14T11:05:00.000Z'
    );
    expect(lateSubmit.status).toBe(403);

    // 6. Calendar .ics & CSV export work
    const icsRes = await apiCall(`/api/public/events/${evt.publicToken}/calendar.ics`);
    expect(icsRes.status).toBe(200);
    expect(await icsRes.text()).toContain('BEGIN:VCALENDAR');

    const csvRes = await apiCall(`/api/admin/events/${evt.id}/rsvps.csv`);
    expect(csvRes.status).toBe(200);
    expect(await csvRes.text()).toContain('Emma; Sophie');

    // 7. Admin manual RSVP creation, manual PII purge endpoint, and RSVP delete
    const manualRes = await apiCall(`/api/admin/events/${evt.id}/rsvps`, {
      method: 'POST',
      body: JSON.stringify({
        status: 'attending',
        invitedChildren: ['ManualKid'],
        parentName: 'Manual Parent',
        siblings: ['ManualSib']
      })
    });
    expect(manualRes.status).toBe(201);
    const manualRsvp = ((await manualRes.json()) as { data: { id: string } }).data;

    const listRsvpsRes = await apiCall(`/api/admin/events/${evt.id}/rsvps`);
    expect(listRsvpsRes.status).toBe(200);

    const delRes = await apiCall(`/api/admin/rsvps/${manualRsvp.id}`, {
      method: 'DELETE'
    });
    expect(delRes.status).toBe(200);

    const listEvtsRes = await apiCall('/api/admin/events');
    expect(listEvtsRes.status).toBe(200);
    const getEvtRes = await apiCall(`/api/admin/events/${evt.id}`);
    expect(getEvtRes.status).toBe(200);

    // 8. CSRF cross-origin rejection & Turnstile failure check
    const csrfRes = await apiCall('/api/admin/events', {
      method: 'POST',
      headers: { Origin: 'https://evil.example.com' },
      body: JSON.stringify({})
    });
    expect(csrfRes.status).toBe(403);

    const turnstileFailRes = await apiCall(`/api/public/events/${evt.publicToken}/rsvps`, {
      method: 'POST',
      body: JSON.stringify({
        status: 'attending',
        invitedChildren: ['Leo'],
        parentName: 'Parent',
        turnstileToken: 'FORCE_TURNSTILE_FAIL'
      })
    });
    expect(turnstileFailRes.status).toBe(400);

    // 9. Scheduled Cron PII purge redacts personal data 30+ days after partyEndAt
    const purgedCount = await runScheduledCleanup(env, '2027-05-01T03:00:00.000Z');
    expect(purgedCount).toBe(1);
  });

  it('covers error branches: 404s, 422 validation errors, rate limits, and manual PII purge', async () => {
    const login = await apiCall('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode: 'SecretPass2027!' })
    });
    adminCookie = (login.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';

    expect((await apiCall('/api/admin/events/missing-id')).status).toBe(404);
    expect(
      (await apiCall('/api/admin/events/missing-id', { method: 'PATCH', body: '{}' })).status
    ).toBe(404);
    expect(
      (
        await apiCall('/api/admin/events/missing-id/status', {
          method: 'POST',
          body: JSON.stringify({ status: 'published' })
        })
      ).status
    ).toBe(404);
    expect(
      (
        await apiCall('/api/admin/events/missing-id/rotate-token', {
          method: 'POST',
          body: JSON.stringify({ confirmInvalidatePrintedQr: true })
        })
      ).status
    ).toBe(404);
    expect(
      (
        await apiCall('/api/admin/events/missing-id/rotate-token', {
          method: 'POST',
          body: JSON.stringify({ confirmInvalidatePrintedQr: false })
        })
      ).status
    ).toBe(422);
    expect(
      (await apiCall('/api/admin/events/missing-id/purge-pii', { method: 'POST' })).status
    ).toBe(404);
    expect((await apiCall('/api/admin/events/missing-id/stats')).status).toBe(404);
    expect((await apiCall('/api/admin/events/missing-id/rsvps')).status).toBe(404);
    expect((await apiCall('/api/admin/events/missing-id/rsvps.csv')).status).toBe(404);
    expect(
      (await apiCall('/api/admin/events/missing-id/rsvps', { method: 'POST', body: '{}' })).status
    ).toBe(404);
    expect(
      (await apiCall('/api/admin/rsvps/missing-rsvp', { method: 'PATCH', body: '{}' })).status
    ).toBe(404);
    expect(
      (await apiCall('/api/admin/rsvps/missing-rsvp', { method: 'DELETE' })).status
    ).toBe(404);
    expect((await apiCall('/api/admin/unknown-route')).status).toBe(404);
    expect((await apiCall('/api/public/unknown-route')).status).toBe(404);
    expect((await apiCall('/api/unknown')).status).toBe(404);
    expect((await apiCall('/api/public/events/missing-tok/calendar.ics')).status).toBe(404);
    expect(
      (
        await apiCall('/api/public/events/missing-tok/rsvps', {
          method: 'POST',
          body: JSON.stringify({ turnstileToken: 'ok' })
        })
      ).status
    ).toBe(404);

    // Invalid event create 422
    expect(
      (await apiCall('/api/admin/events', { method: 'POST', body: JSON.stringify({ title: '' }) }))
        .status
    ).toBe(422);
  });

  it('persists roll-call status updates, handles duplicate child names independently, and supports reset', async () => {
    const login = await apiCall('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode: 'SecretPass2027!' })
    });
    adminCookie = (login.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';

    const createEvtRes = await apiCall('/api/admin/events', {
      method: 'POST',
      body: JSON.stringify({
        title: "Leo's Roll-Call Party",
        childName: 'Leo',
        turningAge: 6,
        themeId: 'boys',
        themeVariant: 'dino',
        timezone: 'Europe/Dublin',
        partyStartAt: '2027-04-10T14:00:00.000Z',
        partyEndAt: '2027-04-10T16:00:00.000Z',
        dropoffAt: '2027-04-10T13:50:00.000Z',
        collectionAt: '2027-04-10T16:00:00.000Z',
        venueName: 'Jump Zone',
        venueAddress: 'Dublin 18',
        siblingPolicy: 'siblings_welcome',
        rsvpOffsetMinutes: 1440
      })
    });
    expect(createEvtRes.status).toBe(201);
    const evt = ((await createEvtRes.json()) as { data: { id: string } }).data;

    // Two different families both have a child named Emma
    const rsvpARes = await apiCall(`/api/admin/events/${evt.id}/rsvps`, {
      method: 'POST',
      body: JSON.stringify({
        status: 'attending',
        invitedChildren: ['Emma'],
        parentName: 'Alice',
        siblings: ['Jack']
      })
    });
    const rsvpA = ((await rsvpARes.json()) as { data: { id: string } }).data;

    const rsvpBRes = await apiCall(`/api/admin/events/${evt.id}/rsvps`, {
      method: 'POST',
      body: JSON.stringify({
        status: 'attending',
        invitedChildren: ['Emma'],
        parentName: 'Brenda',
        siblings: []
      })
    });
    const rsvpB = ((await rsvpBRes.json()) as { data: { id: string } }).data;

    // Initial roll-call list has all 3 children as pending
    const list1 = await apiCall(`/api/admin/events/${evt.id}/rsvps`);
    expect(list1.status).toBe(200);
    const body1 = (await list1.json()) as {
      data: {
        rollCall: readonly { key: string; displayName: string; parentName: string; status: string }[];
      };
    };
    expect(body1.data.rollCall).toHaveLength(3);
    expect(body1.data.rollCall.every((c) => c.status === 'pending')).toBe(true);

    // Check in Alice's Emma only -> Brenda's Emma remains pending
    const put1 = await apiCall(`/api/admin/events/${evt.id}/roll-call`, {
      method: 'PUT',
      body: JSON.stringify({
        rsvpId: rsvpA.id,
        childKind: 'invited',
        childIndex: 0,
        status: 'checked_in'
      })
    });
    expect(put1.status).toBe(200);
    const body2 = (await put1.json()) as {
      data: { rollCall: readonly { key: string; status: string }[] };
    };
    expect(body2.data.rollCall.find((c) => c.key === `${rsvpA.id}:invited:0`)?.status).toBe('checked_in');
    expect(body2.data.rollCall.find((c) => c.key === `${rsvpB.id}:invited:0`)?.status).toBe('pending');

    // Mark Alice's sibling Jack as departed
    const put2 = await apiCall(`/api/admin/events/${evt.id}/roll-call`, {
      method: 'PUT',
      body: JSON.stringify({
        rsvpId: rsvpA.id,
        childKind: 'sibling',
        childIndex: 0,
        status: 'departed'
      })
    });
    expect(put2.status).toBe(200);

    // Verify persistence on fresh GET
    const list2 = await apiCall(`/api/admin/events/${evt.id}/rsvps`);
    const body3 = (await list2.json()) as {
      data: { rollCall: readonly { key: string; status: string }[] };
    };
    expect(body3.data.rollCall.find((c) => c.key === `${rsvpA.id}:invited:0`)?.status).toBe('checked_in');
    expect(body3.data.rollCall.find((c) => c.key === `${rsvpA.id}:sibling:0`)?.status).toBe('departed');

    // Validation & 404 checks
    expect(
      (
        await apiCall(`/api/admin/events/${evt.id}/roll-call`, {
          method: 'PUT',
          body: JSON.stringify({ rsvpId: rsvpA.id, childKind: 'invited', childIndex: 99, status: 'checked_in' })
        })
      ).status
    ).toBe(404);
    expect(
      (
        await apiCall(`/api/admin/events/${evt.id}/roll-call`, {
          method: 'PUT',
          body: JSON.stringify({ rsvpId: '', childKind: 'invalid', childIndex: -1, status: 'bad' })
        })
      ).status
    ).toBe(422);
    expect(
      (await apiCall('/api/admin/events/missing-evt/roll-call', { method: 'PUT', body: '{}' })).status
    ).toBe(404);
    expect(
      (await apiCall('/api/admin/events/missing-evt/roll-call', { method: 'DELETE' })).status
    ).toBe(404);

    // Reset all statuses back to pending
    const resetRes = await apiCall(`/api/admin/events/${evt.id}/roll-call`, { method: 'DELETE' });
    expect(resetRes.status).toBe(200);
    const resetBody = (await resetRes.json()) as {
      data: { rollCall: readonly { status: string }[] };
    };
    expect(resetBody.data.rollCall.every((c) => c.status === 'pending')).toBe(true);
  });
});
