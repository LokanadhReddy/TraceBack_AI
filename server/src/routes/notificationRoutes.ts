import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getDataStore } from '../services/dataStore.js';

export const notificationRouter = Router();

notificationRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const store = getDataStore();
    const notifications = await store.listNotificationsForUser(req.user!.uid);
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

notificationRouter.post('/:id/read', requireAuth, async (req, res, next) => {
  try {
    const store = getDataStore();
    const ok = await store.markNotificationRead(String(req.params.id), req.user!.uid);
    if (!ok) return res.status(404).json({ error: 'Notification not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
