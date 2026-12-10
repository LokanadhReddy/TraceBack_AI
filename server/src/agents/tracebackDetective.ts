import { logger } from '../config/logger.js';
import {
  analyzeItemImageAndText,
  generateVerificationQuestions,
  assessVerificationAnswers,
} from '../services/geminiService.js';
import { evaluateCandidateMatch } from '../services/matchingEngine.js';
import { getDataStore, generateId } from '../services/dataStore.js';
import { isValidRecoveryTransition, SAFE_HANDOVER_LOCATIONS } from '../../../shared/recovery.js';
import type {
  ItemReport,
  MatchRecord,
  VerificationRecord,
  RecoveryRecord,
  RecoveryStatus,
  NotificationCategory,
} from '../../../shared/types.js';

const MIN_MATCH_NOTIFICATION_SCORE = 50;

// AGENT 1: IMAGE ANALYSIS AGENT
export const ImageAnalysisAgent = {
  async run(
    report: ItemReport,
    imageBuffer?: Buffer,
    imageMimeType?: string,
  ): Promise<ItemReport['aiAnalysis']> {
    logger.info('ImageAnalysisAgent started', { reportId: report.id, type: report.type });
    return analyzeItemImageAndText({
      itemName: report.itemName,
      category: report.category,
      description: report.description,
      identifyingCharacteristics: report.identifyingCharacteristics,
      imageBuffer,
      imageMimeType,
    });
  },
};

// AGENT 4: NOTIFICATION AGENT (defined early so other agents can notify)
export const NotificationAgent = {
  async notify(params: {
    userId: string;
    category: NotificationCategory;
    title: string;
    message: string;
    dedupeKey: string;
    relatedMatchId?: string;
    relatedReportId?: string;
    relatedRecoveryId?: string;
  }) {
    const store = getDataStore();
    const created = await store.createNotification({
      id: generateId('notif'),
      userId: params.userId,
      category: params.category,
      title: params.title,
      message: params.message,
      dedupeKey: params.dedupeKey,
      relatedMatchId: params.relatedMatchId,
      relatedReportId: params.relatedReportId,
      relatedRecoveryId: params.relatedRecoveryId,
      read: false,
      createdAt: new Date().toISOString(),
    });
    if (created) {
      logger.info('NotificationAgent delivered notification', {
        userId: params.userId,
        category: params.category,
      });
    }
    return created;
  },
};

// AGENT 2: MATCHING AGENT
export const MatchingAgent = {
  async findAndScoreCandidates(newReport: ItemReport): Promise<MatchRecord[]> {
    const store = getDataStore();
    const oppositeType = newReport.type === 'lost' ? 'found' : 'lost';
    const candidates = await store.listReports(oppositeType);

    logger.info('MatchingAgent scanning candidates', {
      reportId: newReport.id,
      candidateCount: candidates.length,
    });

    const eligibleCandidates = candidates.filter(
      (c) =>
        c.userId !== newReport.userId &&
        c.status !== 'Successfully Returned' &&
        c.status !== 'Closed',
    );

    // Fast local pre-score in parallel; only invoke Gemini semantic comparison for plausible candidates (>= 35)
    const evaluatedList = await Promise.all(
      eligibleCandidates.map(async (candidate) => {
        const lost = newReport.type === 'lost' ? newReport : candidate;
        const found = newReport.type === 'found' ? newReport : candidate;
        const preCheck = await evaluateCandidateMatch(lost, found, false);
        if (preCheck.overallScore < 35) {
          return { lost, found, evaluated: preCheck };
        }
        const evaluated = await evaluateCandidateMatch(lost, found, true);
        return { lost, found, evaluated };
      }),
    );

    const createdMatches: MatchRecord[] = [];
    for (const { lost, found, evaluated } of evaluatedList) {
      if (evaluated.overallScore < MIN_MATCH_NOTIFICATION_SCORE) {
        continue;
      }

      const now = new Date().toISOString();
      const match: MatchRecord = {
        ...evaluated,
        id: generateId('match'),
        createdAt: now,
        updatedAt: now,
      };
      await store.saveMatch(match);
      createdMatches.push(match);

      // Update report statuses to Potential Match if still Reported
      if (lost.status === 'Reported') await store.updateReportStatus('lost', lost.id, 'Potential Match');
      if (found.status === 'Reported') await store.updateReportStatus('found', found.id, 'Potential Match');

      // Notify both users with deduplication
      await NotificationAgent.notify({
        userId: lost.userId,
        category: 'potential_match',
        title: `${match.overallScore}% ${match.classification}`,
        message: `Potential match found for your lost "${lost.itemName}" near ${found.location}. Start ownership verification to proceed.`,
        relatedMatchId: match.id,
        relatedReportId: lost.id,
        dedupeKey: `match-${lost.id}-${found.id}-${lost.userId}`,
      });

      await NotificationAgent.notify({
        userId: found.userId,
        category: 'potential_match',
        title: `${match.overallScore}% ${match.classification}`,
        message: `Your found "${found.itemName}" matched a lost report. Wait for claimant verification.`,
        relatedMatchId: match.id,
        relatedReportId: found.id,
        dedupeKey: `match-${lost.id}-${found.id}-${found.userId}`,
      });
    }

    return createdMatches.sort((a, b) => b.overallScore - a.overallScore);
  },
};

// AGENT 3: VERIFICATION AGENT
export const VerificationAgent = {
  async initiateVerification(matchId: string, requesterId: string): Promise<VerificationRecord> {
    const store = getDataStore();
    const match = await store.getMatch(matchId);
    if (!match) throw new Error('Match not found');
    if (match.lostUserId !== requesterId && match.foundUserId !== requesterId) {
      throw new Error('Unauthorized to initiate verification for this match');
    }

    const existing = await store.getVerificationByMatch(matchId);
    if (existing) return existing;

    const lostItem = await store.getReport('lost', match.lostItemId);
    const foundItem = await store.getReport('found', match.foundItemId);
    if (!lostItem || !foundItem) throw new Error('Associated reports not found');

    const secret = await store.getPrivateSecret(foundItem.id);
    const questions = await generateVerificationQuestions({
      lostItem,
      foundItem,
      privateFinderNotes: secret?.privateNotes || foundItem.identifyingCharacteristics,
    });

    const now = new Date().toISOString();
    const verification: VerificationRecord = {
      id: generateId('verif'),
      matchId: match.id,
      lostItemId: lostItem.id,
      foundItemId: foundItem.id,
      claimantId: match.lostUserId,
      finderId: match.foundUserId,
      questions,
      answers: [],
      status: 'pending_answers',
      createdAt: now,
      updatedAt: now,
    };

    await store.saveVerification(verification);
    await store.updateReportStatus('lost', lostItem.id, 'Verification Pending');
    await store.updateReportStatus('found', foundItem.id, 'Verification Pending');

    await NotificationAgent.notify({
      userId: match.lostUserId,
      category: 'verification_request',
      title: 'Ownership Verification Ready',
      message: `Answer ${questions.length} verification questions for "${foundItem.itemName}" to verify ownership.`,
      relatedMatchId: match.id,
      dedupeKey: `verif-init-${match.id}`,
    });

    return verification;
  },

  async submitAnswers(
    verificationId: string,
    claimantId: string,
    answersInput: Array<{ questionId: string; answer: string }>,
  ): Promise<VerificationRecord> {
    const store = getDataStore();
    const verif = await store.getVerification(verificationId);
    if (!verif) throw new Error('Verification record not found');
    if (verif.claimantId !== claimantId) throw new Error('Only the claimant can submit verification answers');

    const foundItem = await store.getReport('found', verif.foundItemId);
    if (!foundItem) throw new Error('Found item not found');

    const secret = await store.getPrivateSecret(foundItem.id);
    const mappedAnswers = verif.questions.map((q) => {
      const foundAns = answersInput.find((a) => a.questionId === q.id);
      return {
        questionId: q.id,
        question: q.question,
        answer: foundAns?.answer || '',
      };
    });

    const assessment = await assessVerificationAnswers({
      foundItem,
      privateFinderNotes: secret?.privateNotes || foundItem.identifyingCharacteristics,
      answers: mappedAnswers,
    });

    const updated: VerificationRecord = {
      ...verif,
      answers: mappedAnswers,
      aiAssessment: assessment,
      status: assessment.outcome,
      updatedAt: new Date().toISOString(),
    };

    await store.saveVerification(updated);

    const newReportStatus: RecoveryStatus =
      assessment.outcome === 'passed' ? 'Ownership Verified' : 'Verification In Progress';
    await store.updateReportStatus('lost', verif.lostItemId, newReportStatus);
    await store.updateReportStatus('found', verif.foundItemId, newReportStatus);

    if (assessment.outcome === 'passed') {
      await store.updateMatchStatus(verif.matchId, 'verified');
      await RecoveryAgent.ensureRecoveryForVerifiedMatch(verif.matchId);
    }

    await NotificationAgent.notify({
      userId: verif.finderId,
      category: 'verification_update',
      title: `Verification ${assessment.outcome === 'passed' ? 'Passed' : 'Requires Review'}`,
      message: `Claimant submitted verification answers (consistency: ${assessment.consistencyScore}%).`,
      relatedMatchId: verif.matchId,
      dedupeKey: `verif-submit-finder-${verif.id}-${updated.updatedAt}`,
    });

    await NotificationAgent.notify({
      userId: verif.claimantId,
      category: 'verification_update',
      title:
        assessment.outcome === 'passed'
          ? 'Ownership Verified — Arrange Recovery'
          : 'Verification Under Review',
      message: assessment.reasoning,
      relatedMatchId: verif.matchId,
      dedupeKey: `verif-submit-claimant-${verif.id}-${updated.updatedAt}`,
    });

    return updated;
  },
};

// AGENT 5: RECOVERY AGENT
export const RecoveryAgent = {
  async ensureRecoveryForVerifiedMatch(matchId: string): Promise<RecoveryRecord> {
    const store = getDataStore();
    const existing = await store.getRecoveryByMatch(matchId);
    if (existing) return existing;

    const match = await store.getMatch(matchId);
    if (!match) throw new Error('Match not found');

    const now = new Date().toISOString();
    const recovery: RecoveryRecord = {
      id: generateId('rec'),
      matchId: match.id,
      lostItemId: match.lostItemId,
      foundItemId: match.foundItemId,
      ownerId: match.lostUserId,
      finderId: match.foundUserId,
      status: 'Ownership Verified',
      suggestedHandoverLocation: SAFE_HANDOVER_LOCATIONS[0],
      ownerConfirmed: false,
      finderConfirmed: false,
      history: [
        {
          status: 'Ownership Verified',
          actorId: 'system-verification-agent',
          note: 'Ownership verification passed; safe handover coordination initiated.',
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    await store.saveRecovery(recovery);
    return recovery;
  },

  async transitionRecovery(params: {
    recoveryId: string;
    actorId: string;
    isAdmin: boolean;
    nextStatus: RecoveryStatus;
    suggestedHandoverLocation?: string;
    scheduledTime?: string;
    note?: string;
    confirmHandover?: boolean;
  }): Promise<RecoveryRecord> {
    const store = getDataStore();
    const rec = await store.getRecovery(params.recoveryId);
    if (!rec) throw new Error('Recovery record not found');

    const isParticipant = rec.ownerId === params.actorId || rec.finderId === params.actorId;
    if (!isParticipant && !params.isAdmin) {
      throw new Error('Unauthorized to update this recovery');
    }

    if (!isValidRecoveryTransition(rec.status, params.nextStatus)) {
      throw new Error(`Invalid recovery state transition from "${rec.status}" to "${params.nextStatus}"`);
    }

    let ownerConfirmed = rec.ownerConfirmed;
    let finderConfirmed = rec.finderConfirmed;
    if (params.confirmHandover) {
      if (params.actorId === rec.ownerId) ownerConfirmed = true;
      if (params.actorId === rec.finderId) finderConfirmed = true;
    }

    if (params.nextStatus === 'Successfully Returned' && (!ownerConfirmed || !finderConfirmed)) {
      throw new Error('Both owner and finder must confirm handover before marking Successfully Returned');
    }

    const now = new Date().toISOString();
    const updated: RecoveryRecord = {
      ...rec,
      status: params.nextStatus,
      suggestedHandoverLocation: params.suggestedHandoverLocation || rec.suggestedHandoverLocation,
      scheduledTime: params.scheduledTime || rec.scheduledTime,
      ownerConfirmed,
      finderConfirmed,
      notes: params.note || rec.notes,
      history: [
        ...rec.history,
        {
          status: params.nextStatus,
          actorId: params.actorId,
          note: params.note || `Transitioned to ${params.nextStatus}`,
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    await store.saveRecovery(updated);
    await store.updateReportStatus('lost', rec.lostItemId, params.nextStatus);
    await store.updateReportStatus('found', rec.foundItemId, params.nextStatus);

    if (params.nextStatus === 'Successfully Returned') {
      await store.updateMatchStatus(rec.matchId, 'recovered');
    }

    const category: NotificationCategory =
      params.nextStatus === 'Successfully Returned'
        ? 'recovery_completed'
        : params.nextStatus === 'Recovery Arranged'
          ? 'recovery_request'
          : 'recovery_confirmation';

    const targetUser = params.actorId === rec.ownerId ? rec.finderId : rec.ownerId;
    await NotificationAgent.notify({
      userId: targetUser,
      category,
      title: `Recovery Update: ${params.nextStatus}`,
      message: `Handover location: ${updated.suggestedHandoverLocation}${updated.scheduledTime ? ` at ${updated.scheduledTime}` : ''}.`,
      relatedRecoveryId: updated.id,
      relatedMatchId: updated.matchId,
      dedupeKey: `rec-${updated.id}-${params.nextStatus}-${now}`,
    });

    return updated;
  },
};
