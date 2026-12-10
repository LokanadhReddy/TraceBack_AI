import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompareArrows, ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { ItemReport, MatchRecord } from '../../../shared/types';

interface EnrichedMatch extends MatchRecord {
  lostItem?: ItemReport;
  foundItem?: ItemReport;
}

export function MatchesPage() {
  const [matches, setMatches] = useState<EnrichedMatch[]>([]);

  useEffect(() => {
    apiRequest<{ matches: EnrichedMatch[] }>('/matches')
      .then((res) => setMatches(res.matches))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <GitCompareArrows className="h-6 w-6 text-cyan-400" /> Potential Matches
        </h1>
        <p className="text-sm text-slate-400">
          Ranked by our 5-dimension hybrid matching engine. High confidence requires ownership verification.
        </p>
      </div>

      {matches.length === 0 ? (
        <div className="tb-card rounded-2xl p-8 text-center text-sm text-slate-400">
          No potential matches found yet.
        </div>
      ) : (
        <div className="grid gap-4">
          {matches.map((m) => (
            <div key={m.id} className="tb-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-500/15 px-3 py-0.5 text-xs font-bold text-emerald-300">
                    {m.overallScore}% — {m.classification}
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] uppercase text-slate-300">
                    {m.status}
                  </span>
                  {m.isDemoData && (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] text-amber-300">
                      Sample Demo
                    </span>
                  )}
                </div>
                <h2 className="text-base font-bold text-white">
                  {m.lostItem?.itemName || m.lostItemId} ↔ {m.foundItem?.itemName || m.foundItemId}
                </h2>
                <p className="text-xs text-slate-400">{m.aiExplanation}</p>
              </div>
              <Link
                to={`/dashboard/matches/${m.id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-xs font-semibold text-white shrink-0"
              >
                Open Detective Report <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
