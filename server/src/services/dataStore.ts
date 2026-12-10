import crypto from 'crypto';
import { getFirestoreDb } from '../config/firebase.js';
import { isDemoMode } from '../config/env.js';
import type {
  UserProfile,
  ItemReport,
  PrivateVerificationSecret,
  MatchRecord,
  VerificationRecord,
  NotificationRecord,
  RecoveryRecord,
  AdminLogRecord,
} from '../../../shared/types.js';

export interface IDataStore {
  getUser(uid: string): Promise<UserProfile | null>;
  upsertUser(profile: UserProfile): Promise<void>;
  listUsers(): Promise<UserProfile[]>;

  createReport(report: ItemReport, privateSecret?: PrivateVerificationSecret): Promise<ItemReport>;
  getReport(type: 'lost' | 'found', id: string): Promise<ItemReport | null>;
  listReports(type: 'lost' | 'found', filter?: { userId?: string }): Promise<ItemReport[]>;
  updateReportStatus(type: 'lost' | 'found', id: string, status: ItemReport['status']): Promise<void>;

  getPrivateSecret(foundItemId: string): Promise<PrivateVerificationSecret | null>;

  saveMatch(match: MatchRecord): Promise<MatchRecord>;
  getMatch(id: string): Promise<MatchRecord | null>;
  listMatchesForUser(userId: string, isAdmin?: boolean): Promise<MatchRecord[]>;
  updateMatchStatus(id: string, status: MatchRecord['status']): Promise<void>;

  saveVerification(verification: VerificationRecord): Promise<VerificationRecord>;
  getVerification(id: string): Promise<VerificationRecord | null>;
  getVerificationByMatch(matchId: string): Promise<VerificationRecord | null>;
  listVerificationsForUser(userId: string, isAdmin?: boolean): Promise<VerificationRecord[]>;

  createNotification(notification: NotificationRecord): Promise<NotificationRecord | null>;
  listNotificationsForUser(userId: string): Promise<NotificationRecord[]>;
  markNotificationRead(id: string, userId: string): Promise<boolean>;

  saveRecovery(recovery: RecoveryRecord): Promise<RecoveryRecord>;
  getRecovery(id: string): Promise<RecoveryRecord | null>;
  getRecoveryByMatch(matchId: string): Promise<RecoveryRecord | null>;
  listRecoveriesForUser(userId: string, isAdmin?: boolean): Promise<RecoveryRecord[]>;

  addAdminLog(log: AdminLogRecord): Promise<void>;
  listAdminLogs(): Promise<AdminLogRecord[]>;
}

// ============================================================================
// FIRESTORE IMPLEMENTATION (Production Google Cloud)
// ============================================================================
class FirestoreDataStore implements IDataStore {
  private get db() {
    const db = getFirestoreDb();
    if (!db) throw new Error('Firestore not initialized');
    return db;
  }

  async getUser(uid: string) {
    const snap = await this.db.collection('users').doc(uid).get();
    return snap.exists ? (snap.data() as UserProfile) : null;
  }

  async upsertUser(profile: UserProfile) {
    await this.db.collection('users').doc(profile.uid).set(profile, { merge: true });
  }

  async listUsers() {
    const snap = await this.db.collection('users').limit(200).get();
    return snap.docs.map((d) => d.data() as UserProfile);
  }

  async createReport(report: ItemReport, privateSecret?: PrivateVerificationSecret) {
    const col = report.type === 'lost' ? 'lostItems' : 'foundItems';
    await this.db.collection(col).doc(report.id).set(report);
    if (privateSecret && report.type === 'found') {
      await this.db.collection('privateSecrets').doc(report.id).set(privateSecret);
    }
    return report;
  }

  async getReport(type: 'lost' | 'found', id: string) {
    const col = type === 'lost' ? 'lostItems' : 'foundItems';
    const snap = await this.db.collection(col).doc(id).get();
    return snap.exists ? (snap.data() as ItemReport) : null;
  }

  async listReports(type: 'lost' | 'found', filter?: { userId?: string }) {
    const col = type === 'lost' ? 'lostItems' : 'foundItems';
    let query: FirebaseFirestore.Query = this.db.collection(col);
    if (filter?.userId) {
      query = query.where('userId', '==', filter.userId);
    }
    const snap = await query.orderBy('createdAt', 'desc').limit(100).get();
    return snap.docs.map((d) => d.data() as ItemReport);
  }

  async updateReportStatus(type: 'lost' | 'found', id: string, status: ItemReport['status']) {
    const col = type === 'lost' ? 'lostItems' : 'foundItems';
    await this.db.collection(col).doc(id).update({ status, updatedAt: new Date().toISOString() });
  }

  async getPrivateSecret(foundItemId: string) {
    const snap = await this.db.collection('privateSecrets').doc(foundItemId).get();
    return snap.exists ? (snap.data() as PrivateVerificationSecret) : null;
  }

  async saveMatch(match: MatchRecord) {
    await this.db.collection('matches').doc(match.id).set(match, { merge: true });
    return match;
  }

  async getMatch(id: string) {
    const snap = await this.db.collection('matches').doc(id).get();
    return snap.exists ? (snap.data() as MatchRecord) : null;
  }

  async listMatchesForUser(userId: string, isAdmin = false) {
    if (isAdmin) {
      const snap = await this.db.collection('matches').orderBy('overallScore', 'desc').limit(100).get();
      return snap.docs.map((d) => d.data() as MatchRecord);
    }
    const [lostSnap, foundSnap] = await Promise.all([
      this.db.collection('matches').where('lostUserId', '==', userId).get(),
      this.db.collection('matches').where('foundUserId', '==', userId).get(),
    ]);
    const map = new Map<string, MatchRecord>();
    for (const d of [...lostSnap.docs, ...foundSnap.docs]) {
      map.set(d.id, d.data() as MatchRecord);
    }
    return Array.from(map.values()).sort((a, b) => b.overallScore - a.overallScore);
  }

  async updateMatchStatus(id: string, status: MatchRecord['status']) {
    await this.db.collection('matches').doc(id).update({ status, updatedAt: new Date().toISOString() });
  }

  async saveVerification(verification: VerificationRecord) {
    await this.db.collection('verifications').doc(verification.id).set(verification, { merge: true });
    return verification;
  }

  async getVerification(id: string) {
    const snap = await this.db.collection('verifications').doc(id).get();
    return snap.exists ? (snap.data() as VerificationRecord) : null;
  }

  async getVerificationByMatch(matchId: string) {
    const snap = await this.db.collection('verifications').where('matchId', '==', matchId).limit(1).get();
    return snap.empty ? null : (snap.docs[0].data() as VerificationRecord);
  }

  async listVerificationsForUser(userId: string, isAdmin = false) {
    if (isAdmin) {
      const snap = await this.db.collection('verifications').limit(100).get();
      return snap.docs.map((d) => d.data() as VerificationRecord);
    }
    const [cSnap, fSnap] = await Promise.all([
      this.db.collection('verifications').where('claimantId', '==', userId).get(),
      this.db.collection('verifications').where('finderId', '==', userId).get(),
    ]);
    const map = new Map<string, VerificationRecord>();
    for (const d of [...cSnap.docs, ...fSnap.docs]) {
      map.set(d.id, d.data() as VerificationRecord);
    }
    return Array.from(map.values());
  }

  async createNotification(notification: NotificationRecord) {
    const existing = await this.db
      .collection('notifications')
      .where('dedupeKey', '==', notification.dedupeKey)
      .limit(1)
      .get();
    if (!existing.empty) return null;
    await this.db.collection('notifications').doc(notification.id).set(notification);
    return notification;
  }

  async listNotificationsForUser(userId: string) {
    const snap = await this.db
      .collection('notifications')
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();
    return snap.docs.map((d) => d.data() as NotificationRecord);
  }

  async markNotificationRead(id: string, userId: string) {
    const ref = this.db.collection('notifications').doc(id);
    const snap = await ref.get();
    if (!snap.exists) return false;
    const data = snap.data() as NotificationRecord;
    if (data.userId !== userId) return false;
    await ref.update({ read: true });
    return true;
  }

  async saveRecovery(recovery: RecoveryRecord) {
    await this.db.collection('recoveries').doc(recovery.id).set(recovery, { merge: true });
    return recovery;
  }

  async getRecovery(id: string) {
    const snap = await this.db.collection('recoveries').doc(id).get();
    return snap.exists ? (snap.data() as RecoveryRecord) : null;
  }

  async getRecoveryByMatch(matchId: string) {
    const snap = await this.db.collection('recoveries').where('matchId', '==', matchId).limit(1).get();
    return snap.empty ? null : (snap.docs[0].data() as RecoveryRecord);
  }

  async listRecoveriesForUser(userId: string, isAdmin = false) {
    if (isAdmin) {
      const snap = await this.db.collection('recoveries').limit(100).get();
      return snap.docs.map((d) => d.data() as RecoveryRecord);
    }
    const [oSnap, fSnap] = await Promise.all([
      this.db.collection('recoveries').where('ownerId', '==', userId).get(),
      this.db.collection('recoveries').where('finderId', '==', userId).get(),
    ]);
    const map = new Map<string, RecoveryRecord>();
    for (const d of [...oSnap.docs, ...fSnap.docs]) {
      map.set(d.id, d.data() as RecoveryRecord);
    }
    return Array.from(map.values());
  }

  async addAdminLog(log: AdminLogRecord) {
    await this.db.collection('adminLogs').doc(log.id).set(log);
  }

  async listAdminLogs() {
    const snap = await this.db.collection('adminLogs').orderBy('createdAt', 'desc').limit(100).get();
    return snap.docs.map((d) => d.data() as AdminLogRecord);
  }
}

// ============================================================================
// IN-MEMORY DEMO STORE (Explicitly labeled demo fallback with 6 scenarios)
// ============================================================================
export class InMemoryDemoStore implements IDataStore {
  users = new Map<string, UserProfile>();
  lostItems = new Map<string, ItemReport>();
  foundItems = new Map<string, ItemReport>();
  privateSecrets = new Map<string, PrivateVerificationSecret>();
  matches = new Map<string, MatchRecord>();
  verifications = new Map<string, VerificationRecord>();
  notifications = new Map<string, NotificationRecord>();
  recoveries = new Map<string, RecoveryRecord>();
  adminLogs: AdminLogRecord[] = [];

  constructor() {
    this.seedDemoData();
  }

  private seedDemoData() {
    const now = new Date().toISOString();
    const demoUsers: UserProfile[] = [
      {
        uid: 'demo-user-1',
        fullName: 'Aarav Sharma',
        email: 'aarav@traceback.demo',
        phoneNumber: '+91 98765 43210',
        role: 'user',
        createdAt: now,
        updatedAt: now,
      },
      {
        uid: 'demo-user-2',
        fullName: 'Maya Lin',
        email: 'maya@traceback.demo',
        phoneNumber: '+91 91234 56789',
        role: 'user',
        createdAt: now,
        updatedAt: now,
      },
      {
        uid: 'demo-admin-1',
        fullName: 'TraceBack Admin',
        email: 'admin@traceback.demo',
        role: 'admin',
        createdAt: now,
        updatedAt: now,
      },
    ];
    for (const u of demoUsers) this.users.set(u.uid, u);

    // Scenario 1: Lost black headphones vs Found black headphones (Strong Match)
    this.lostItems.set('demo-lost-1', {
      id: 'demo-lost-1',
      type: 'lost',
      userId: 'demo-user-1',
      reporterName: 'Aarav Sharma',
      itemName: 'Sony Black Wireless Headphones',
      category: 'Headphones',
      description: 'Black wireless headphones with a red mark on the charging case, lost near Central Library.',
      dateOccurred: '2026-12-09',
      timeOccurred: '14:30',
      location: 'Central Library 2nd Floor',
      identifyingCharacteristics: 'Small red paint mark on front hinge of charging case',
      aiAnalysis: {
        objectCategory: 'Headphones',
        mainColor: 'black',
        secondaryColors: ['red'],
        brand: 'Sony',
        shape: 'compact oval charging case with wireless earbuds',
        design: 'matte black wireless headset',
        patterns: ['matte finish', 'red mark'],
        distinctiveCharacteristics: ['red mark on charging case'],
        structuredDescription: 'Matte black Sony wireless headphones with a small red mark on the charging case.',
        confidenceNote: 'Sample demonstration analysis.',
        analyzedBy: 'heuristic-fallback',
        analyzedAt: now,
      },
      status: 'Potential Match',
      isDemoData: true,
      createdAt: now,
      updatedAt: now,
    });

    this.foundItems.set('demo-found-1', {
      id: 'demo-found-1',
      type: 'found',
      userId: 'demo-user-2',
      reporterName: 'Maya Lin',
      itemName: 'Dark Bluetooth Headset in Case',
      category: 'Headphones',
      description: 'Found a dark Bluetooth headset with a small red spot on its case near the library reading room.',
      dateOccurred: '2026-12-09',
      timeOccurred: '16:00',
      location: 'Central Library Reading Room',
      identifyingCharacteristics: 'Red spot near the USB-C charging port',
      hasPrivateVerificationInfo: true,
      aiAnalysis: {
        objectCategory: 'Headphones',
        mainColor: 'black',
        secondaryColors: ['red'],
        brand: 'Sony',
        shape: 'compact oval charging case',
        design: 'dark bluetooth headset',
        patterns: ['matte finish', 'red spot'],
        distinctiveCharacteristics: ['red spot on case'],
        structuredDescription: 'Dark Sony Bluetooth headset with a small red spot on its charging case.',
        confidenceNote: 'Sample demonstration analysis.',
        analyzedBy: 'heuristic-fallback',
        analyzedAt: now,
      },
      status: 'Potential Match',
      isDemoData: true,
      createdAt: now,
      updatedAt: now,
    });
    this.privateSecrets.set('demo-found-1', {
      reportId: 'demo-found-1',
      finderId: 'demo-user-2',
      privateNotes: 'Sony WF-1000XM5, left earbud has a tiny white scratch, inside lid has initials AS',
      createdAt: now,
    });

    // Scenario 2: Lost blue water bottle vs Found blue water bottle
    this.lostItems.set('demo-lost-2', {
      id: 'demo-lost-2',
      type: 'lost',
      userId: 'demo-user-1',
      reporterName: 'Aarav Sharma',
      itemName: 'Blue Hydro Flask Water Bottle',
      category: 'Other',
      description: 'Cobalt blue insulated stainless steel water bottle 32oz with mountain sticker.',
      dateOccurred: '2026-12-08',
      timeOccurred: '11:00',
      location: 'Student Union Cafeteria',
      identifyingCharacteristics: 'White mountain decal and small dent at the bottom',
      aiAnalysis: {
        objectCategory: 'Water Bottle',
        mainColor: 'blue',
        secondaryColors: ['white'],
        brand: 'Hydro Flask',
        shape: 'cylindrical bottle',
        design: 'matte blue insulated flask',
        patterns: ['sticker'],
        distinctiveCharacteristics: ['mountain sticker', 'bottom dent'],
        structuredDescription: 'Blue Hydro Flask bottle with white mountain decal and bottom dent.',
        confidenceNote: 'Sample demonstration analysis.',
        analyzedBy: 'heuristic-fallback',
        analyzedAt: now,
      },
      status: 'Reported',
      isDemoData: true,
      createdAt: now,
      updatedAt: now,
    });

    this.foundItems.set('demo-found-2', {
      id: 'demo-found-2',
      type: 'found',
      userId: 'demo-user-2',
      reporterName: 'Maya Lin',
      itemName: 'Blue Insulated Flask',
      category: 'Other',
      description: 'Found a blue metal water flask with a mountain sticker in the dining commons.',
      dateOccurred: '2026-12-08',
      timeOccurred: '13:15',
      location: 'Student Union Dining Commons',
      identifyingCharacteristics: 'Dented base and white outdoor sticker',
      hasPrivateVerificationInfo: true,
      aiAnalysis: {
        objectCategory: 'Water Bottle',
        mainColor: 'blue',
        secondaryColors: ['white'],
        brand: 'Hydro Flask',
        shape: 'cylindrical bottle',
        design: 'matte blue insulated flask',
        patterns: ['sticker'],
        distinctiveCharacteristics: ['mountain sticker', 'dented base'],
        structuredDescription: 'Blue insulated water flask with mountain sticker and dented base.',
        confidenceNote: 'Sample demonstration analysis.',
        analyzedBy: 'heuristic-fallback',
        analyzedAt: now,
      },
      status: 'Reported',
      isDemoData: true,
      createdAt: now,
      updatedAt: now,
    });
    this.privateSecrets.set('demo-found-2', {
      reportId: 'demo-found-2',
      finderId: 'demo-user-2',
      privateNotes: 'Hydro Flask 32oz, black straw lid, name tag "Aarav" under silicone boot',
      createdAt: now,
    });

    // Scenario 3: Lost laptop bag vs Found laptop bag
    this.lostItems.set('demo-lost-3', {
      id: 'demo-lost-3',
      type: 'lost',
      userId: 'demo-user-2',
      reporterName: 'Maya Lin',
      itemName: 'Charcoal Dell Laptop Backpack',
      category: 'Bags',
      description: 'Dark gray 15-inch laptop backpack with orange zipper pulls and silver carabiner.',
      dateOccurred: '2026-12-09',
      timeOccurred: '09:45',
      location: 'Engineering Block A',
      identifyingCharacteristics: 'Silver carabiner clipped to front strap',
      status: 'Reported',
      isDemoData: true,
      createdAt: now,
      updatedAt: now,
    });

    this.foundItems.set('demo-found-3', {
      id: 'demo-found-3',
      type: 'found',
      userId: 'demo-user-1',
      reporterName: 'Aarav Sharma',
      itemName: 'Gray Laptop Bag',
      category: 'Bags',
      description: 'Charcoal laptop backpack left outside Lab 204 with orange zippers and metal carabiner.',
      dateOccurred: '2026-12-09',
      timeOccurred: '10:30',
      location: 'Engineering Block A Lab 204',
      identifyingCharacteristics: 'Silver carabiner on shoulder strap',
      hasPrivateVerificationInfo: true,
      status: 'Reported',
      isDemoData: true,
      createdAt: now,
      updatedAt: now,
    });
    this.privateSecrets.set('demo-found-3', {
      reportId: 'demo-found-3',
      finderId: 'demo-user-1',
      privateNotes: 'Contains a blue spiral notebook, Anker USB-C charger, and hackathon badge',
      createdAt: now,
    });

    // Scenario 4: Visually similar but different item (Silver Smartwatch vs Silver Analog Watch)
    this.lostItems.set('demo-lost-4', {
      id: 'demo-lost-4',
      type: 'lost',
      userId: 'demo-user-1',
      reporterName: 'Aarav Sharma',
      itemName: 'Silver Apple Watch Series 9',
      category: 'Watches',
      description: 'Silver aluminum smartwatch with midnight sport band.',
      dateOccurred: '2026-12-09',
      timeOccurred: '17:00',
      location: 'Sports Complex Gym',
      identifyingCharacteristics: 'Digital OLED screen, scratched crown',
      status: 'Reported',
      isDemoData: true,
      createdAt: now,
      updatedAt: now,
    });

    // Scenario 5: Similar description with incompatible location
    this.foundItems.set('demo-found-5', {
      id: 'demo-found-5',
      type: 'found',
      userId: 'demo-user-2',
      reporterName: 'Maya Lin',
      itemName: 'Silver Analog Wristwatch',
      category: 'Watches',
      description: 'Silver Casio analog wristwatch with black leather strap.',
      dateOccurred: '2026-12-09',
      timeOccurred: '18:00',
      location: 'City Transit Metro Gate 4',
      identifyingCharacteristics: 'Roman numeral dial, leather strap',
      hasPrivateVerificationInfo: true,
      status: 'Reported',
      isDemoData: true,
      createdAt: now,
      updatedAt: now,
    });

    // Scenario 6: Similar item reported on incompatible date (found 10 days before lost)
    this.foundItems.set('demo-found-6', {
      id: 'demo-found-6',
      type: 'found',
      userId: 'demo-user-2',
      reporterName: 'Maya Lin',
      itemName: 'Black Wireless Earbuds',
      category: 'Headphones',
      description: 'Black wireless earbuds found in auditorium.',
      dateOccurred: '2026-11-25',
      timeOccurred: '12:00',
      location: 'Main Auditorium',
      identifyingCharacteristics: 'Generic black case, no markings',
      hasPrivateVerificationInfo: true,
      status: 'Reported',
      isDemoData: true,
      createdAt: now,
      updatedAt: now,
    });

    // Seed pre-computed demo match for Scenario 1 so dashboard immediately showcases a match
    this.matches.set('demo-match-1', {
      id: 'demo-match-1',
      lostItemId: 'demo-lost-1',
      foundItemId: 'demo-found-1',
      lostUserId: 'demo-user-1',
      foundUserId: 'demo-user-2',
      overallScore: 91,
      classification: 'Very Strong Match',
      dimensionScores: {
        image: 90,
        description: 92,
        location: 92,
        time: 100,
        category: 100,
      },
      matchingCharacteristics: [
        'Matching primary color (black)',
        'Matching brand (Sony)',
        'Shared distinctive visual markings (red mark/spot on case)',
        'Same campus/area zone (library)',
        'Reported within 6 hours of each other',
      ],
      differences: [],
      aiExplanation:
        'Very Strong Match (91%): Both reports describe matte black Sony wireless headphones/headset with a distinctive red mark/spot on the charging case, lost and found at the Central Library within 90 minutes. Ownership verification is required before confirming.',
      status: 'active',
      isDemoData: true,
      createdAt: now,
      updatedAt: now,
    });

    this.notifications.set('demo-notif-1', {
      id: 'demo-notif-1',
      userId: 'demo-user-1',
      category: 'potential_match',
      title: '91% Potential Match Identified',
      message: 'TraceBack Detective found a Very Strong Match for "Sony Black Wireless Headphones" near Central Library.',
      relatedMatchId: 'demo-match-1',
      relatedReportId: 'demo-lost-1',
      dedupeKey: 'demo-notif-match-1-user-1',
      read: false,
      createdAt: now,
    });
  }

  async getUser(uid: string) {
    return this.users.get(uid) || null;
  }
  async upsertUser(profile: UserProfile) {
    this.users.set(profile.uid, profile);
  }
  async listUsers() {
    return Array.from(this.users.values());
  }

  async createReport(report: ItemReport, privateSecret?: PrivateVerificationSecret) {
    if (report.type === 'lost') this.lostItems.set(report.id, report);
    else {
      this.foundItems.set(report.id, report);
      if (privateSecret) this.privateSecrets.set(report.id, privateSecret);
    }
    return report;
  }

  async getReport(type: 'lost' | 'found', id: string) {
    return (type === 'lost' ? this.lostItems.get(id) : this.foundItems.get(id)) || null;
  }

  async listReports(type: 'lost' | 'found', filter?: { userId?: string }) {
    const list = Array.from((type === 'lost' ? this.lostItems : this.foundItems).values());
    const filtered = filter?.userId ? list.filter((i) => i.userId === filter.userId) : list;
    return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async updateReportStatus(type: 'lost' | 'found', id: string, status: ItemReport['status']) {
    const map = type === 'lost' ? this.lostItems : this.foundItems;
    const item = map.get(id);
    if (item) {
      map.set(id, { ...item, status, updatedAt: new Date().toISOString() });
    }
  }

  async getPrivateSecret(foundItemId: string) {
    return this.privateSecrets.get(foundItemId) || null;
  }

  async saveMatch(match: MatchRecord) {
    this.matches.set(match.id, match);
    return match;
  }
  async getMatch(id: string) {
    return this.matches.get(id) || null;
  }
  async listMatchesForUser(userId: string, isAdmin = false) {
    const all = Array.from(this.matches.values());
    const filtered = isAdmin ? all : all.filter((m) => m.lostUserId === userId || m.foundUserId === userId);
    return filtered.sort((a, b) => b.overallScore - a.overallScore);
  }
  async updateMatchStatus(id: string, status: MatchRecord['status']) {
    const m = this.matches.get(id);
    if (m) this.matches.set(id, { ...m, status, updatedAt: new Date().toISOString() });
  }

  async saveVerification(verification: VerificationRecord) {
    this.verifications.set(verification.id, verification);
    return verification;
  }
  async getVerification(id: string) {
    return this.verifications.get(id) || null;
  }
  async getVerificationByMatch(matchId: string) {
    return Array.from(this.verifications.values()).find((v) => v.matchId === matchId) || null;
  }
  async listVerificationsForUser(userId: string, isAdmin = false) {
    const all = Array.from(this.verifications.values());
    return isAdmin ? all : all.filter((v) => v.claimantId === userId || v.finderId === userId);
  }

  async createNotification(notification: NotificationRecord) {
    const dup = Array.from(this.notifications.values()).find((n) => n.dedupeKey === notification.dedupeKey);
    if (dup) return null;
    this.notifications.set(notification.id, notification);
    return notification;
  }
  async listNotificationsForUser(userId: string) {
    return Array.from(this.notifications.values())
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async markNotificationRead(id: string, userId: string) {
    const n = this.notifications.get(id);
    if (!n || n.userId !== userId) return false;
    this.notifications.set(id, { ...n, read: true });
    return true;
  }

  async saveRecovery(recovery: RecoveryRecord) {
    this.recoveries.set(recovery.id, recovery);
    return recovery;
  }
  async getRecovery(id: string) {
    return this.recoveries.get(id) || null;
  }
  async getRecoveryByMatch(matchId: string) {
    return Array.from(this.recoveries.values()).find((r) => r.matchId === matchId) || null;
  }
  async listRecoveriesForUser(userId: string, isAdmin = false) {
    const all = Array.from(this.recoveries.values());
    return isAdmin ? all : all.filter((r) => r.ownerId === userId || r.finderId === userId);
  }

  async addAdminLog(log: AdminLogRecord) {
    this.adminLogs.unshift(log);
  }
  async listAdminLogs() {
    return this.adminLogs;
  }
}

let storeInstance: IDataStore | null = null;

export function getDataStore(): IDataStore {
  if (!storeInstance) {
    storeInstance = isDemoMode ? new InMemoryDemoStore() : new FirestoreDataStore();
  }
  return storeInstance;
}

export function resetDemoStoreForTests(): InMemoryDemoStore {
  const demo = new InMemoryDemoStore();
  storeInstance = demo;
  return demo;
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
