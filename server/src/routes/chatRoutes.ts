import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getDataStore } from '../services/dataStore.js';
import { chatWithDetective } from '../services/geminiService.js';
import { chatRequestSchema } from '../../../shared/schemas.js';

export const chatRouter = Router();

chatRouter.post('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = chatRequestSchema.parse(req.body);
    const store = getDataStore();
    const uid = req.user!.uid;

    const [myLost, myFound, myMatches, myRecoveries] = await Promise.all([
      store.listReports('lost', { userId: uid }),
      store.listReports('found', { userId: uid }),
      store.listMatchesForUser(uid, false),
      store.listRecoveriesForUser(uid, false),
    ]);

    const userContextSummary = [
      `User: ${req.user!.fullName}`,
      `Lost reports (${myLost.length}): ${myLost.map((i) => `${i.itemName} [${i.status}]`).join(', ') || 'none'}`,
      `Found reports (${myFound.length}): ${myFound.map((i) => `${i.itemName} [${i.status}]`).join(', ') || 'none'}`,
      `Potential matches (${myMatches.length}): ${myMatches.map((m) => `${m.overallScore}% ${m.classification} (${m.status})`).join(', ') || 'none'}`,
      `Active recoveries (${myRecoveries.length}): ${myRecoveries.map((r) => `${r.status} at ${r.suggestedHandoverLocation}`).join(', ') || 'none'}`,
    ].join('\n');

    const normalizedHistory = (parsed.history ?? []).map((h) => ({
      role: h.role,
      content: h.content,
    }));

    const reply = await chatWithDetective({
      message: parsed.message,
      history: normalizedHistory,
      userContextSummary,
    });

    res.json({ reply });
  } catch (err) {
    next(err);
  }
});
