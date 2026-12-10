import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getDataStore } from '../services/dataStore.js';
import { RecoveryAgent } from '../agents/tracebackDetective.js';
import { updateRecoverySchema } from '../../../shared/schemas.js';
import { SAFE_HANDOVER_LOCATIONS } from '../../../shared/recovery.js';

export const recoveryRouter = Router();

recoveryRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const store = getDataStore();
    const recoveries = await store.listRecoveriesForUser(req.user!.uid, req.user!.role === 'admin');
    res.json({ recoveries, safeHandoverLocations: SAFE_HANDOVER_LOCATIONS });
  } catch (err) {
    next(err);
  }
});

recoveryRouter.post('/:id/transition', requireAuth, async (req, res, next) => {
  try {
    const parsed = updateRecoverySchema.parse(req.body);
    const updated = await RecoveryAgent.transitionRecovery({
      recoveryId: String(req.params.id),
      actorId: req.user!.uid,
      isAdmin: req.user!.role === 'admin',
      nextStatus: parsed.nextStatus,
      suggestedHandoverLocation: parsed.suggestedHandoverLocation,
      scheduledTime: parsed.scheduledTime,
      note: parsed.note,
      confirmHandover: parsed.confirmHandover,
    });
    res.json({ recovery: updated });
  } catch (err) {
    next(err);
  }
});
