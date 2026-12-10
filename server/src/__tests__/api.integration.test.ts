import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { resetDemoStoreForTests, getDataStore } from '../services/dataStore.js';

const app = createApp();

describe('TraceBack AI API Integration', () => {
  beforeEach(() => {
    resetDemoStoreForTests();
  });

  it('returns health check status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/matches');
    expect(res.status).toBe(401);
  });

  it('rejects non-admin users from admin overview with 403', async () => {
    const res = await request(app)
      .get('/api/admin/overview')
      .set('x-demo-user-id', 'demo-user-1');
    expect(res.status).toBe(403);
  });

  it('allows admin users to access admin overview', async () => {
    const res = await request(app)
      .get('/api/admin/overview')
      .set('x-demo-user-id', 'demo-admin-1');
    expect(res.status).toBe(200);
    expect(res.body.stats.totalUsers).toBeGreaterThanOrEqual(3);
  });

  it('rejects invalid file upload MIME types', async () => {
    const res = await request(app)
      .post('/api/reports/lost')
      .set('x-demo-user-id', 'demo-user-1')
      .field('itemName', 'Test Wallet')
      .field('category', 'Wallets')
      .field('description', 'Brown leather bifold wallet lost near library')
      .field('dateOccurred', '2026-12-09')
      .field('timeOccurred', '10:00')
      .field('location', 'Central Library')
      .field('identifyingCharacteristics', 'Silver clasp')
      .attach('image', Buffer.from('not-an-image'), {
        filename: 'test.txt',
        contentType: 'text/plain',
      });
    expect(res.status).toBe(400);
  });

  it('executes full end-to-end lost -> found -> match -> verify -> recover workflow without leaking private info', async () => {
    // 1. User 1 reports lost wallet
    const lostRes = await request(app)
      .post('/api/reports/lost')
      .set('x-demo-user-id', 'demo-user-1')
      .field('itemName', 'Brown Leather Wallet')
      .field('category', 'Wallets')
      .field('description', 'Brown leather bifold wallet with brass zipper lost near Student Union.')
      .field('dateOccurred', '2026-12-09')
      .field('timeOccurred', '12:00')
      .field('location', 'Student Union Cafeteria')
      .field('identifyingCharacteristics', 'Brass corner zipper');
    expect(lostRes.status).toBe(201);
    const lostId = lostRes.body.report.id;

    // 2. User 2 reports found wallet with private verification secret
    const foundRes = await request(app)
      .post('/api/reports/found')
      .set('x-demo-user-id', 'demo-user-2')
      .field('itemName', 'Brown Bifold Wallet')
      .field('category', 'Wallets')
      .field('description', 'Found a brown leather bifold wallet with brass zipper in dining commons.')
      .field('dateOccurred', '2026-12-09')
      .field('timeOccurred', '12:45')
      .field('location', 'Student Union Dining Commons')
      .field('identifyingCharacteristics', 'Brass zipper on coin pocket')
      .field('privateVerificationInfo', 'Contains university ID card ending 8821 and blue metro card');
    expect(foundRes.status).toBe(201);
    expect(foundRes.body.report.privateVerificationInfo).toBeUndefined();
    expect(foundRes.body.matchesFound).toBeGreaterThanOrEqual(1);

    const matched = foundRes.body.topMatches.find((m: { lostItemId: string }) => m.lostItemId === lostId);
    expect(matched).toBeDefined();

    // 3. Initiate verification as claimant (User 1)
    const initVerif = await request(app)
      .post(`/api/verifications/initiate/${matched.id}`)
      .set('x-demo-user-id', 'demo-user-1');
    expect(initVerif.status).toBe(201);
    const verifId = initVerif.body.verification.id;
    const questions = initVerif.body.verification.questions;
    expect(questions.length).toBeGreaterThanOrEqual(3);

    // 4. Submit accurate answers referencing private details
    const submitRes = await request(app)
      .post(`/api/verifications/${verifId}/submit`)
      .set('x-demo-user-id', 'demo-user-1')
      .send({
        answers: questions.map((q: { id: string }, idx: number) => ({
          questionId: q.id,
          answer:
            idx === 2
              ? 'It has my university ID card ending 8821 and a blue metro card inside.'
              : 'Brown leather bifold wallet with brass zipper.',
        })),
      });
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.verification.status).toBe('passed');

    // 5. Recovery transitions require dual confirmation before Successfully Returned
    const recList = await request(app)
      .get('/api/recoveries')
      .set('x-demo-user-id', 'demo-user-1');
    const rec = recList.body.recoveries.find((r: { matchId: string }) => r.matchId === matched.id);
    expect(rec).toBeDefined();

    const arrangeRes = await request(app)
      .post(`/api/recoveries/${rec.id}/transition`)
      .set('x-demo-user-id', 'demo-user-1')
      .send({ nextStatus: 'Recovery Arranged', scheduledTime: 'Tomorrow 3 PM' });
    expect(arrangeRes.status).toBe(200);

    // Should fail if only owner confirmed
    await request(app)
      .post(`/api/recoveries/${rec.id}/transition`)
      .set('x-demo-user-id', 'demo-user-1')
      .send({ nextStatus: 'Recovery Arranged', confirmHandover: true });

    const prematureReturn = await request(app)
      .post(`/api/recoveries/${rec.id}/transition`)
      .set('x-demo-user-id', 'demo-user-1')
      .send({ nextStatus: 'Successfully Returned' });
    expect(prematureReturn.status).toBe(400);

    // Finder confirms -> now Successfully Returned succeeds
    await request(app)
      .post(`/api/recoveries/${rec.id}/transition`)
      .set('x-demo-user-id', 'demo-user-2')
      .send({ nextStatus: 'Recovery Arranged', confirmHandover: true });

    const finalReturn = await request(app)
      .post(`/api/recoveries/${rec.id}/transition`)
      .set('x-demo-user-id', 'demo-user-1')
      .send({ nextStatus: 'Successfully Returned' });
    expect(finalReturn.status).toBe(200);
    expect(finalReturn.body.recovery.status).toBe('Successfully Returned');
  }, 30000);

  it('prevents duplicate notifications with the same dedupeKey', async () => {
    const store = getDataStore();
    const first = await store.createNotification({
      id: 'n-1',
      userId: 'demo-user-1',
      category: 'potential_match',
      title: 'Match',
      message: 'Test',
      dedupeKey: 'unique-key-123',
      read: false,
      createdAt: new Date().toISOString(),
    });
    const second = await store.createNotification({
      id: 'n-2',
      userId: 'demo-user-1',
      category: 'potential_match',
      title: 'Match',
      message: 'Test',
      dedupeKey: 'unique-key-123',
      read: false,
      createdAt: new Date().toISOString(),
    });
    expect(first).not.toBeNull();
    expect(second).toBeNull();
  });
});
