import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { getDataStore, generateId } from '../services/dataStore.js';
import { getStorageBucket } from '../config/firebase.js';
import { createLostItemSchema, createFoundItemSchema } from '../../../shared/schemas.js';
import { ImageAnalysisAgent, MatchingAgent } from '../agents/tracebackDetective.js';
import type { ItemReport } from '../../../shared/types.js';

export const reportRouter = Router();

async function persistUploadedImage(
  userId: string,
  reportId: string,
  file?: Express.Multer.File,
): Promise<{ imageUrl?: string; imageMimeType?: string }> {
  if (!file) return {};
  const bucket = getStorageBucket();
  if (bucket) {
    const ext = file.mimetype.split('/')[1] || 'jpg';
    const filePath = `items/${userId}/${reportId}.${ext}`;
    const blob = bucket.file(filePath);
    await blob.save(file.buffer, { metadata: { contentType: file.mimetype } });
    const [signedUrl] = await blob.getSignedUrl({
      action: 'read',
      expires: Date.now() + 1000 * 60 * 60 * 24 * 30,
    });
    return { imageUrl: signedUrl, imageMimeType: file.mimetype };
  }
  // Demo / local fallback: store safe base64 data URL (already validated <= 5MB & JPEG/PNG/WebP)
  const base64 = file.buffer.toString('base64');
  return {
    imageUrl: `data:${file.mimetype};base64,${base64}`,
    imageMimeType: file.mimetype,
  };
}

reportRouter.post('/lost', requireAuth, imageUpload.single('image'), async (req, res, next) => {
  try {
    const parsed = createLostItemSchema.parse(req.body);
    const store = getDataStore();
    const id = generateId('lost');
    const now = new Date().toISOString();

    const { imageUrl, imageMimeType } = await persistUploadedImage(req.user!.uid, id, req.file);

    const draftReport: ItemReport = {
      id,
      type: 'lost',
      userId: req.user!.uid,
      reporterName: req.user!.fullName,
      itemName: parsed.itemName,
      category: parsed.category,
      description: parsed.description,
      imageUrl,
      imageMimeType,
      dateOccurred: parsed.dateOccurred,
      timeOccurred: parsed.timeOccurred,
      location: parsed.location,
      identifyingCharacteristics: parsed.identifyingCharacteristics,
      status: 'Reported',
      createdAt: now,
      updatedAt: now,
    };

    // Agent 1: Image Analysis Agent
    draftReport.aiAnalysis = await ImageAnalysisAgent.run(
      draftReport,
      req.file?.buffer,
      req.file?.mimetype,
    );

    await store.createReport(draftReport);

    // Agent 2: Matching Agent (+ Agent 4: Notification Agent)
    const matches = await MatchingAgent.findAndScoreCandidates(draftReport);
    const refreshed = await store.getReport('lost', id);

    res.status(201).json({
      report: refreshed || draftReport,
      matchesFound: matches.length,
      topMatches: matches.slice(0, 5),
    });
  } catch (err) {
    next(err);
  }
});

reportRouter.post('/found', requireAuth, imageUpload.single('image'), async (req, res, next) => {
  try {
    const parsed = createFoundItemSchema.parse(req.body);
    const store = getDataStore();
    const id = generateId('found');
    const now = new Date().toISOString();

    const { imageUrl, imageMimeType } = await persistUploadedImage(req.user!.uid, id, req.file);

    const draftReport: ItemReport = {
      id,
      type: 'found',
      userId: req.user!.uid,
      reporterName: req.user!.fullName,
      itemName: parsed.itemName,
      category: parsed.category,
      description: parsed.description,
      imageUrl,
      imageMimeType,
      dateOccurred: parsed.dateOccurred,
      timeOccurred: parsed.timeOccurred,
      location: parsed.location,
      identifyingCharacteristics: parsed.identifyingCharacteristics,
      hasPrivateVerificationInfo: true,
      status: 'Reported',
      createdAt: now,
      updatedAt: now,
    };

    draftReport.aiAnalysis = await ImageAnalysisAgent.run(
      draftReport,
      req.file?.buffer,
      req.file?.mimetype,
    );

    await store.createReport(draftReport, {
      reportId: id,
      finderId: req.user!.uid,
      privateNotes: parsed.privateVerificationInfo,
      createdAt: now,
    });

    const matches = await MatchingAgent.findAndScoreCandidates(draftReport);
    const refreshed = await store.getReport('found', id);

    res.status(201).json({
      report: refreshed || draftReport,
      matchesFound: matches.length,
      topMatches: matches.slice(0, 5),
    });
  } catch (err) {
    next(err);
  }
});

reportRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const store = getDataStore();
    const scope = req.query.scope === 'mine' ? { userId: req.user!.uid } : undefined;
    const typeFilter = req.query.type as 'lost' | 'found' | undefined;
    const category = req.query.category as string | undefined;
    const search = (req.query.q as string | undefined)?.toLowerCase().trim();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));

    const [lost, found] = await Promise.all([
      typeFilter === 'found' ? Promise.resolve([]) : store.listReports('lost', scope),
      typeFilter === 'lost' ? Promise.resolve([]) : store.listReports('found', scope),
    ]);

    let combined = [...lost, ...found].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (category && category !== 'All') {
      combined = combined.filter((r) => r.category === category);
    }
    if (search) {
      combined = combined.filter(
        (r) =>
          r.itemName.toLowerCase().includes(search) ||
          r.description.toLowerCase().includes(search) ||
          r.location.toLowerCase().includes(search),
      );
    }

    const total = combined.length;
    const items = combined.slice((page - 1) * limit, page * limit);

    res.json({ items, total, page, limit });
  } catch (err) {
    next(err);
  }
});

reportRouter.get('/:type/:id', requireAuth, async (req, res, next) => {
  try {
    const type = req.params.type === 'found' ? 'found' : 'lost';
    const store = getDataStore();
    const report = await store.getReport(type, String(req.params.id));
    if (!report) return res.status(404).json({ error: 'Report not found' });
    res.json({ report });
  } catch (err) {
    next(err);
  }
});
