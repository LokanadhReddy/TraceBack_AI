import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { getDataStore, generateId } from '../services/dataStore.js';

const closeReportSchema = z.object({
  type: z.enum(['lost', 'found']),
  id: z.string().trim().min(1).max(64),
  reason: z.string().trim().max(300).optional(),
});

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/overview', async (_req, res, next) => {
  try {
    const store = getDataStore();
    const [users, lostItems, foundItems, matches, verifications, recoveries, logs] =
      await Promise.all([
        store.listUsers(),
        store.listReports('lost'),
        store.listReports('found'),
        store.listMatchesForUser('admin', true),
        store.listVerificationsForUser('admin', true),
        store.listRecoveriesForUser('admin', true),
        store.listAdminLogs(),
      ]);

    const disputedVerifications = verifications.filter(
      (v) => v.status === 'needs_manual_review' || v.status === 'rejected',
    );
    const completedRecoveries = recoveries.filter((r) => r.status === 'Successfully Returned');

    res.json({
      stats: {
        totalUsers: users.length,
        lostReports: lostItems.length,
        foundReports: foundItems.length,
        potentialMatches: matches.length,
        completedRecoveries: completedRecoveries.length,
        disputedClaims: disputedVerifications.length,
      },
      users,
      lostItems,
      foundItems,
      matches,
      disputedVerifications,
      recoveries,
      logs,
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/close-report', async (req, res, next) => {
  try {
    const { type, id, reason } = closeReportSchema.parse(req.body);
    const store = getDataStore();
    await store.updateReportStatus(type, id, 'Closed');
    await store.addAdminLog({
      id: generateId('alog'),
      adminId: req.user!.uid,
      action: `Closed ${type} report`,
      targetType: 'report',
      targetId: id,
      reason: reason || 'Administrative review',
      createdAt: new Date().toISOString(),
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
