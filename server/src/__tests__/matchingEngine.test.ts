import { describe, it, expect } from 'vitest';
import {
  calculateWeightedScore,
  computeLocalDescriptionSimilarity,
  computeLocationSimilarity,
  computeTimeSimilarity,
  evaluateCandidateMatch,
} from '../services/matchingEngine.js';
import { classifyMatchScore, isValidRecoveryTransition } from '../../../shared/recovery.js';
import type { ItemReport } from '../../../shared/types.js';

const baseLost: ItemReport = {
  id: 'l-1',
  type: 'lost',
  userId: 'u-1',
  reporterName: 'Aarav',
  itemName: 'Black Wireless Headphones',
  category: 'Headphones',
  description: 'Black wireless headphones with a red mark on the charging case.',
  dateOccurred: '2026-12-09',
  timeOccurred: '14:00',
  location: 'Central Library 2nd Floor',
  identifyingCharacteristics: 'Red mark on charging case',
  status: 'Reported',
  createdAt: '2026-12-09T14:30:00Z',
  updatedAt: '2026-12-09T14:30:00Z',
};

const matchingFound: ItemReport = {
  id: 'f-1',
  type: 'found',
  userId: 'u-2',
  reporterName: 'Maya',
  itemName: 'Dark Bluetooth Headset',
  category: 'Headphones',
  description: 'Found a dark Bluetooth headset with a small red spot on its case.',
  dateOccurred: '2026-12-09',
  timeOccurred: '15:30',
  location: 'Central Library Reading Room',
  identifyingCharacteristics: 'Red spot on charging case',
  hasPrivateVerificationInfo: true,
  status: 'Reported',
  createdAt: '2026-12-09T16:00:00Z',
  updatedAt: '2026-12-09T16:00:00Z',
};

describe('Matching Engine & Recovery State Machine', () => {
  it('computes exact weighted score according to 35/30/15/10/10 formula', () => {
    const score = calculateWeightedScore({
      image: 100,
      description: 80,
      location: 100,
      time: 100,
      category: 100,
    });
    expect(score).toBe(94);
  });

  it('classifies match scores into official tiers', () => {
    expect(classifyMatchScore(90)).toBe('Very Strong Match');
    expect(classifyMatchScore(75)).toBe('Strong Match');
    expect(classifyMatchScore(55)).toBe('Possible Match');
    expect(classifyMatchScore(40)).toBe('Low Confidence');
  });

  it('recognizes semantic equivalents in descriptions', () => {
    const sim = computeLocalDescriptionSimilarity(baseLost, matchingFound);
    expect(sim).toBeGreaterThanOrEqual(65);
  });

  it('scores same campus zone locations highly and distant locations low', () => {
    const sameZone = computeLocationSimilarity('Central Library 2nd Floor', 'Central Library Reading Room');
    const distant = computeLocationSimilarity('Central Library', 'City Transit Metro Gate 4');
    expect(sameZone.score).toBeGreaterThanOrEqual(80);
    expect(distant.score).toBeLessThan(40);
  });

  it('penalizes chronologically incompatible timelines (found days before lost)', () => {
    const incompatibleFound: ItemReport = {
      ...matchingFound,
      dateOccurred: '2026-11-20',
    };
    const res = computeTimeSimilarity(baseLost, incompatibleFound);
    expect(res.score).toBeLessThanOrEqual(10);
  });

  it('evaluates full candidate match cleanly', async () => {
    const match = await evaluateCandidateMatch(baseLost, matchingFound, false);
    expect(match.overallScore).toBeGreaterThanOrEqual(70);
    expect(match.matchingCharacteristics.length).toBeGreaterThan(0);
  });

  it('validates recovery state machine transitions', () => {
    expect(isValidRecoveryTransition('Reported', 'Potential Match')).toBe(true);
    expect(isValidRecoveryTransition('Reported', 'Successfully Returned')).toBe(false);
    expect(isValidRecoveryTransition('Recovery Arranged', 'Successfully Returned')).toBe(true);
    expect(isValidRecoveryTransition('Closed', 'Reported')).toBe(false);
  });
});
