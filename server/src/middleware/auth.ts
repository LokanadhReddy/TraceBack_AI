import type { Request, Response, NextFunction } from 'express';
import { getFirebaseAdmin } from '../config/firebase.js';
import { isDemoMode } from '../config/env.js';
import { getDataStore } from '../services/dataStore.js';
import type { UserRole } from '../../../shared/types.js';

export interface AuthenticatedUser {
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    const demoUserId = req.headers['x-demo-user-id'] as string | undefined;

    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const admin = getFirebaseAdmin();
      if (admin) {
        const decoded = await admin.auth().verifyIdToken(token);
        const store = getDataStore();
        const profile = await store.getUser(decoded.uid);
        req.user = {
          uid: decoded.uid,
          email: decoded.email || profile?.email || '',
          fullName: profile?.fullName || decoded.name || 'TraceBack User',
          role: profile?.role || 'user',
        };
        return next();
      }
    }

    if (isDemoMode && demoUserId) {
      const store = getDataStore();
      const profile = await store.getUser(demoUserId);
      if (profile) {
        req.user = {
          uid: profile.uid,
          email: profile.email,
          fullName: profile.fullName,
          role: profile.role,
        };
        return next();
      }
    }

    res.status(401).json({ error: 'Authentication required' });
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges required' });
  }
  next();
}
