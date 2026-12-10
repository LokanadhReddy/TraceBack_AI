import type { RecoveryStatus, MatchClassification } from './types.js';

export const MATCH_WEIGHTS = {
  image: 0.35,
  description: 0.3,
  location: 0.15,
  time: 0.1,
  category: 0.1,
} as const;

export const MATCH_THRESHOLDS = {
  veryStrong: 85,
  strong: 70,
  possible: 50,
} as const;

export function classifyMatchScore(score: number): MatchClassification {
  if (score >= MATCH_THRESHOLDS.veryStrong) return 'Very Strong Match';
  if (score >= MATCH_THRESHOLDS.strong) return 'Strong Match';
  if (score >= MATCH_THRESHOLDS.possible) return 'Possible Match';
  return 'Low Confidence';
}

export const ALLOWED_RECOVERY_TRANSITIONS: Record<RecoveryStatus, RecoveryStatus[]> = {
  Reported: ['Potential Match', 'Closed'],
  'Potential Match': ['Verification Pending', 'Closed'],
  'Verification Pending': ['Verification In Progress', 'Closed'],
  'Verification In Progress': ['Ownership Verified', 'Potential Match', 'Closed'],
  'Ownership Verified': ['Recovery Arranged', 'Closed'],
  'Recovery Arranged': ['Successfully Returned', 'Closed'],
  'Successfully Returned': ['Closed'],
  Closed: [],
};

export function isValidRecoveryTransition(from: RecoveryStatus, to: RecoveryStatus): boolean {
  if (from === to) return true;
  return ALLOWED_RECOVERY_TRANSITIONS[from]?.includes(to) ?? false;
}

export const SAFE_HANDOVER_LOCATIONS = [
  'Main Campus Security & Lost & Found Desk (Building A, Ground Floor)',
  'Student Union Information Counter (CCTV Monitored)',
  'Central Library Front Reception Desk',
  'City Transit Hub Customer Service Office',
  'Local Police Station Community Safe-Exchange Zone',
] as const;
