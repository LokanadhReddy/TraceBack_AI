import admin from 'firebase-admin';
import { env, hasFirebaseAdminConfig } from './env.js';
import { logger } from './logger.js';

let initialized = false;

export function getFirebaseAdmin() {
  if (!hasFirebaseAdminConfig) {
    return null;
  }
  if (!initialized && admin.apps.length === 0) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: env.firebaseProjectId,
        clientEmail: env.firebaseClientEmail,
        privateKey: env.firebasePrivateKey,
      }),
      storageBucket: env.firebaseStorageBucket || `${env.firebaseProjectId}.appspot.com`,
    });
    initialized = true;
    logger.info('Firebase Admin SDK initialized', { projectId: env.firebaseProjectId });
  }
  return admin;
}

export function getFirestoreDb() {
  const app = getFirebaseAdmin();
  return app ? app.firestore() : null;
}

export function getStorageBucket() {
  const app = getFirebaseAdmin();
  if (!app) return null;
  return app.storage().bucket();
}
