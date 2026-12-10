import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShieldCheck, XCircle, BrainCircuit, CheckCircle2, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { ItemReport, MatchRecord, VerificationRecord } from '../../../shared/types';

export function MatchDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<{
    match: MatchRecord;
    lostItem: ItemReport;
    foundItem: ItemReport;
    verification: VerificationRecord | null;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    apiRequest<{
      match: MatchRecord;
      lostItem: ItemReport;
      foundItem: ItemReport;
      verification: VerificationRecord | null;
    }>(`/matches/${id}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load match'));
  }, [id]);

  const startVerification = async () => {
    if (!id) return;
    setBusy(true);
    try {
      await apiRequest(`/verifications/initiate/${id}`, { method: 'POST' });
      navigate('/dashboard/verifications');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start verification');
    } finally {
      setBusy(false);
    }
  };

  const rejectMatch = async () => {
    if (!id) return;
    setBusy(true);
    try {
      await apiRequest(`/matches/${id}/reject`, { method: 'POST' });
      navigate('/dashboard/matches');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject match');
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return <div className="tb-card rounded-2xl p-6 text-rose-300 text-sm">{error}</div>;
  }
  if (!data) {
    return <div className="text-slate-400 text-sm">Loading TraceBack Detective Report...</div>;
  }

  const { match, lostItem, foundItem, verification } = data;
  const dims = [
    ['Image Attributes (35%)', match.dimensionScores.image],
    ['Semantic Description (30%)', match.dimensionScores.description],
    ['Location Zone (15%)', match.dimensionScores.location],
    ['Time Proximity (10%)', match.dimensionScores.time],
    ['Category Match (10%)', match.dimensionScores.category],
  ] as const;

  return (
    <div className="space-y-6">
      <div className="tb-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-300">
              <BrainCircuit className="h-4 w-4" /> TraceBack Detective Report
            </div>
            <h1 className="mt-1 text-2xl font-bold text-white">
              &lt;Potential Match Identified&gt;
            </h1>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-emerald-300">{match.overallScore}%</div>
            <div className="text-xs font-semibold text-slate-300">{match.classification}</div>
          </div>
        </div>

        {/* Side-by-side comparison */}
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {[
            { label: 'Lost Item Report', item: lostItem, accent: 'border-purple-500/30' },
            { label: 'Found Item Report', item: foundItem, accent: 'border-cyan-500/30' },
          ].map(({ label, item, accent }) => (
            <div key={label} className={`rounded-xl border ${accent} bg-[#060918]/80 p-4 space-y-2`}>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</span>
              {item.imageUrl && (
                <img src={item.imageUrl} alt={item.itemName} className="h-44 w-full rounded-lg object-cover" />
              )}
              <h2 className="text-lg font-bold text-white">{item.itemName}</h2>
              <p className="text-sm text-slate-300">{item.description}</p>
              <div className="text-xs text-slate-400">
                Location: <span className="text-slate-200">{item.location}</span> • Time:{' '}
                <span className="text-slate-200">{item.dateOccurred} {item.timeOccurred}</span>
              </div>
              <div className="text-xs text-slate-400">
                Visible Features: <span className="text-slate-200">{item.identifyingCharacteristics}</span>
              </div>
            </div>
          ))}
        </div>

        {/* 5-Dimension Score Breakdown */}
        <div className="mt-6 space-y-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">5-Dimension Confidence Breakdown</h3>
          {dims.map(([label, score]) => (
            <div key={label}>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>{label}</span>
                <span className="font-semibold text-white">{score}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-cyan-400"
                  style={{ width: `${score}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Reasons & Differences */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-4">
            <h4 className="text-xs font-bold uppercase text-emerald-300 mb-2">Matching Characteristics</h4>
            <ul className="space-y-1.5 text-xs text-slate-200">
              {match.matchingCharacteristics.map((c) => (
                <li key={c} className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 mt-0.5 shrink-0" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-amber-500/5 border border-amber-500/20 p-4">
            <h4 className="text-xs font-bold uppercase text-amber-300 mb-2">Differences / Cautions</h4>
            {match.differences.length === 0 ? (
              <p className="text-xs text-slate-400">No major conflicts detected.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-slate-200">
                {match.differences.map((d) => (
                  <li key={d} className="flex items-start gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400 mt-0.5 shrink-0" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <p className="mt-5 rounded-xl bg-white/5 p-4 text-xs text-slate-300 leading-relaxed">
          <strong className="text-white">AI Explanation: </strong>
          {match.aiExplanation}
        </p>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy || match.status === 'rejected'}
            onClick={startVerification}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-40"
          >
            <ShieldCheck className="h-4 w-4" />
            {verification ? 'Open Ownership Verification' : 'Start Ownership Verification'}
          </button>
          <button
            type="button"
            disabled={busy || match.status === 'rejected'}
            onClick={rejectMatch}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-200 hover:bg-rose-500/20 disabled:opacity-40"
          >
            <XCircle className="h-4 w-4" /> Reject Match
          </button>
        </div>
      </div>
    </div>
  );
}
