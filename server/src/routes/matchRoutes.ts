import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getDataStore } from '../services/dataStore.js';

export const matchRouter = Router();

matchRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const store = getDataStore();
    const matches = await store.listMatchesForUser(req.user!.uid, req.user!.role === 'admin');
    const enriched = await Promise.all(
      matches.map(async (m) => {
        const [lostItem, foundItem] = await Promise.all([
          store.getReport('lost', m.lostItemId),
          store.getReport('found', m.foundItemId),
        ]);
        return { ...m, lostItem, foundItem };
      }),
    );
    res.json({ matches: enriched });
  } catch (err) {
    next(err);
  }
});

matchRouter.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const store = getDataStore();
    const match = await store.getMatch(String(req.params.id));
    if (!match) return res.status(404).json({ error: 'Match not found' });

    const isParticipant = match.lostUserId === req.user!.uid || match.foundUserId === req.user!.uid;
    if (!isParticipant && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized to view this match' });
    }

    const [lostItem, foundItem, verification, recovery] = await Promise.all([
      store.getReport('lost', match.lostItemId),
      store.getReport('found', match.foundItemId),
      store.getVerificationByMatch(match.id),
      store.getRecoveryByMatch(match.id),
    ]);

    res.json({ match, lostItem, foundItem, verification, recovery });
  } catch (err) {
    next(err);
  }
});

matchRouter.post('/:id/reject', requireAuth, async (req, res, next) => {
  try {
    const store = getDataStore();
    const match = await store.getMatch(String(req.params.id));
    if (!match) return res.status(404).json({ error: 'Match not found' });

    const isParticipant = match.lostUserId === req.user!.uid || match.foundUserId === req.user!.uid;
    if (!isParticipant && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized to reject this match' });
    }

    await store.updateMatchStatus(match.id, 'rejected');
    res.json({ ok: true, status: 'rejected' });
  } catch (err) {
    next(err);
  }
});
