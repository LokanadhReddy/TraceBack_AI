export const ITEM_CATEGORIES = [
  'Electronics',
  'Mobile phones',
  'Laptops',
  'Headphones',
  'Wallets',
  'Bags',
  'Identity cards',
  'Books',
  'Watches',
  'Jewelry',
  'Keys',
  'Clothing',
  'Other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export type ReportType = 'lost' | 'found';

export type RecoveryStatus =
  | 'Reported'
  | 'Potential Match'
  | 'Verification Pending'
  | 'Verification In Progress'
  | 'Ownership Verified'
  | 'Recovery Arranged'
  | 'Successfully Returned'
  | 'Closed';

export interface ImageAnalysisResult {
  objectCategory: string;
  mainColor: string;
  secondaryColors: string[];
  brand: string | null;
  shape: string;
  design: string;
  patterns: string[];
  distinctiveCharacteristics: string[];
  structuredDescription: string;
  confidenceNote: string;
  analyzedBy: 'gemini' | 'heuristic-fallback';
  analyzedAt: string;
}

export interface ItemReport {
  id: string;
  type: ReportType;
  userId: string;
  reporterName: string;
  itemName: string;
  category: ItemCategory;
  description: string;
  imageUrl?: string;
  imageMimeType?: string;
  dateOccurred: string; // YYYY-MM-DD
  timeOccurred: string; // HH:MM
  location: string;
  locationZone?: string;
  identifyingCharacteristics: string;
  // Private info is ONLY stored on found items in a separate protected field/collection and never returned in public listings
  hasPrivateVerificationInfo?: boolean;
  aiAnalysis?: ImageAnalysisResult;
  status: RecoveryStatus;
  isDemoData?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PrivateVerificationSecret {
  reportId: string;
  finderId: string;
  privateNotes: string;
  createdAt: string;
}

export type MatchClassification =
  | 'Very Strong Match'
  | 'Strong Match'
  | 'Possible Match'
  | 'Low Confidence';

export interface MatchDimensionScores {
  image: number;       // 0-100, weight 0.35
  description: number; // 0-100, weight 0.30
  location: number;    // 0-100, weight 0.15
  time: number;        // 0-100, weight 0.10
  category: number;    // 0-100, weight 0.10
}

export interface MatchRecord {
  id: string;
  lostItemId: string;
  foundItemId: string;
  lostUserId: string;
  foundUserId: string;
  overallScore: number;
  classification: MatchClassification;
  dimensionScores: MatchDimensionScores;
  matchingCharacteristics: string[];
  differences: string[];
  aiExplanation: string;
  status: 'active' | 'rejected' | 'verified' | 'recovered';
  isDemoData?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VerificationQuestion {
  id: string;
  question: string;
  hint?: string;
  focusAttribute: string;
}

export interface VerificationAnswer {
  questionId: string;
  question: string;
  answer: string;
}

export type VerificationOutcome =
  | 'pending_answers'
  | 'submitted'
  | 'passed'
  | 'needs_manual_review'
  | 'rejected';

export interface VerificationRecord {
  id: string;
  matchId: string;
  lostItemId: string;
  foundItemId: string;
  claimantId: string;
  finderId: string;
  questions: VerificationQuestion[];
  answers: VerificationAnswer[];
  aiAssessment?: {
    consistencyScore: number;
    outcome: 'passed' | 'needs_manual_review' | 'rejected';
    reasoning: string;
    flaggedInconsistencies: string[];
  };
  status: VerificationOutcome;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationCategory =
  | 'potential_match'
  | 'verification_request'
  | 'verification_update'
  | 'recovery_request'
  | 'recovery_confirmation'
  | 'recovery_completed';

export interface NotificationRecord {
  id: string;
  userId: string;
  category: NotificationCategory;
  title: string;
  message: string;
  relatedMatchId?: string;
  relatedReportId?: string;
  relatedRecoveryId?: string;
  dedupeKey: string;
  read: boolean;
  createdAt: string;
}

export interface RecoveryRecord {
  id: string;
  matchId: string;
  lostItemId: string;
  foundItemId: string;
  ownerId: string;
  finderId: string;
  status: RecoveryStatus;
  suggestedHandoverLocation: string;
  scheduledTime?: string;
  ownerConfirmed: boolean;
  finderConfirmed: boolean;
  notes?: string;
  history: Array<{
    status: RecoveryStatus;
    actorId: string;
    note: string;
    timestamp: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface AdminLogRecord {
  id: string;
  adminId: string;
  action: string;
  targetType: 'report' | 'match' | 'verification' | 'recovery' | 'user';
  targetId: string;
  reason: string;
  createdAt: string;
}
