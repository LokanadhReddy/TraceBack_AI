import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getDataStore } from '../services/dataStore.js';
import { registerProfileSchema } from '../../../shared/schemas.js';
import { isDemoMode } from '../config/env.js';

export const authRouter = Router();

authRouter.get('/demo-users', async (_req, res) => {
  if (!isDemoMode) {
    return res.status(404).json({ error: 'Demo users disabled in production mode' });
  }
  const store = getDataStore();
  const users = await store.listUsers();
  res.json({ users });
});

authRouter.get('/profile', requireAuth, async (req, res, next) => {
  try {
    const store = getDataStore();
    const profile = await store.getUser(req.user!.uid);
    res.json({
      profile: profile || {
        uid: req.user!.uid,
        fullName: req.user!.fullName,
        email: req.user!.email,
        role: req.user!.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/profile', requireAuth, async (req, res, next) => {
  try {
    const parsed = registerProfileSchema.parse(req.body);
    const store = getDataStore();
    const existing = await store.getUser(req.user!.uid);
    const now = new Date().toISOString();

    const profile = {
      uid: req.user!.uid,
      fullName: parsed.fullName,
      email: parsed.email,
      phoneNumber: parsed.phoneNumber || undefined,
      role: existing?.role || ('user' as const), // Never allow client self-escalation
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    await store.upsertUser(profile);
    res.json({ profile });
  } catch (err) {
    next(err);
  }
});
