import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getDataStore } from '../services/dataStore.js';
import { VerificationAgent, RecoveryAgent, NotificationAgent } from '../agents/tracebackDetective.js';
import { submitVerificationAnswersSchema } from '../../../shared/schemas.js';

export const verificationRouter = Router();

verificationRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const store = getDataStore();
    const verifications = await store.listVerificationsForUser(
      req.user!.uid,
      req.user!.role === 'admin',
    );
    res.json({ verifications });
  } catch (err) {
    next(err);
  }
});

verificationRouter.post('/initiate/:matchId', requireAuth, async (req, res, next) => {
  try {
    const verification = await VerificationAgent.initiateVerification(
      String(req.params.matchId),
      req.user!.uid,
    );
    res.status(201).json({ verification });
  } catch (err) {
    next(err);
  }
});

verificationRouter.post('/:id/submit', requireAuth, async (req, res, next) => {
  try {
    const parsed = submitVerificationAnswersSchema.parse(req.body);
    const normalizedAnswers = parsed.answers.map((a) => ({
      questionId: a.questionId,
      answer: a.answer,
    }));
    const verification = await VerificationAgent.submitAnswers(
      String(req.params.id),
      req.user!.uid,
      normalizedAnswers,
    );
    res.json({ verification });
  } catch (err) {
    next(err);
  }
});

verificationRouter.post('/:id/review', requireAuth, async (req, res, next) => {
  try {
    const store = getDataStore();
    const verif = await store.getVerification(String(req.params.id));
    if (!verif) return res.status(404).json({ error: 'Verification not found' });

    const isFinderOrAdmin = verif.finderId === req.user!.uid || req.user!.role === 'admin';
    if (!isFinderOrAdmin) {
      return res.status(403).json({ error: 'Only the finder or an administrator can manually review' });
    }

    const decision = req.body.decision === 'approve' ? 'passed' : 'rejected';
    const updated = {
      ...verif,
      status: decision as 'passed' | 'rejected',
      reviewedBy: req.user!.uid,
      updatedAt: new Date().toISOString(),
    };
    await store.saveVerification(updated);

    if (decision === 'passed') {
      await store.updateReportStatus('lost', verif.lostItemId, 'Ownership Verified');
      await store.updateReportStatus('found', verif.foundItemId, 'Ownership Verified');
      await store.updateMatchStatus(verif.matchId, 'verified');
      await RecoveryAgent.ensureRecoveryForVerifiedMatch(verif.matchId);
    } else {
      await store.updateMatchStatus(verif.matchId, 'rejected');
    }

    await NotificationAgent.notify({
      userId: verif.claimantId,
      category: 'verification_update',
      title: decision === 'passed' ? 'Manual Verification Approved' : 'Verification Declined',
      message:
        decision === 'passed'
          ? 'Your ownership claim was approved. Proceed to Recovery Management to arrange safe handover.'
          : 'Your verification responses did not match the finder’s records.',
      relatedMatchId: verif.matchId,
      dedupeKey: `verif-manual-${verif.id}-${decision}`,
    });

    res.json({ verification: updated });
  } catch (err) {
    next(err);
  }
});
