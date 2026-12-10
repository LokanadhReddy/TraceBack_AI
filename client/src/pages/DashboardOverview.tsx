import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  SearchCheck,
  GitCompareArrows,
  ShieldCheck,
  PackageCheck,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { ItemReport, MatchRecord, RecoveryRecord, VerificationRecord } from '../../../shared/types';

interface EnrichedMatch extends MatchRecord {
  lostItem?: ItemReport;
  foundItem?: ItemReport;
}

export function DashboardOverview() {
  const { user } = useAuth();
  const [lost, setLost] = useState<ItemReport[]>([]);
  const [found, setFound] = useState<ItemReport[]>([]);
  const [matches, setMatches] = useState<EnrichedMatch[]>([]);
  const [verifs, setVerifs] = useState<VerificationRecord[]>([]);
  const [recoveries, setRecoveries] = useState<RecoveryRecord[]>([]);

  useEffect(() => {
    Promise.all([
      apiRequest<{ items: ItemReport[] }>('/reports?scope=mine&type=lost'),
      apiRequest<{ items: ItemReport[] }>('/reports?scope=mine&type=found'),
      apiRequest<{ matches: EnrichedMatch[] }>('/matches'),
      apiRequest<{ verifications: VerificationRecord[] }>('/verifications'),
      apiRequest<{ recoveries: RecoveryRecord[] }>('/recoveries'),
    ])
      .then(([l, f, m, v, r]) => {
        setLost(l.items);
        setFound(f.items);
        setMatches(m.matches);
        setVerifs(v.verifications);
        setRecoveries(r.recoveries);
      })
      .catch(() => {});
  }, []);

  const stats = [
    { label: 'Lost Items Reported', value: lost.length, icon: PlusCircle, color: 'text-purple-400' },
    { label: 'Found Items Reported', value: found.length, icon: SearchCheck, color: 'text-cyan-400' },
    { label: 'Potential Matches', value: matches.length, icon: GitCompareArrows, color: 'text-emerald-400' },
    {
      label: 'Pending Verification',
      value: verifs.filter((v) => v.status === 'pending_answers' || v.status === 'needs_manual_review').length,
      icon: ShieldCheck,
      color: 'text-amber-400',
    },
    {
      label: 'Successfully Recovered',
      value: recoveries.filter((r) => r.status === 'Successfully Returned').length,
      icon: PackageCheck,
      color: 'text-cyan-300',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Welcome back, {user?.fullName?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Monitor your reports, inspect AI match confidence, and coordinate safe recoveries.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/dashboard/report-lost"
            className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-500"
          >
            <PlusCircle className="h-4 w-4" /> Report Lost Item
          </Link>
          <Link
            to="/dashboard/report-found"
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/20"
          >
            <SearchCheck className="h-4 w-4" /> Report Found Item
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="tb-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">{s.label}</span>
              <s.icon className={`h-4 w-4 ${s.color}`} />
            </div>
            <div className="mt-2 text-3xl font-bold text-white">{s.value}</div>
          </div>
        ))}
      </div>

      {/* Recent Potential Matches */}
      <div className="tb-card rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-400" /> Recent Potential Matches
          </h2>
          <Link to="/dashboard/matches" className="text-xs font-semibold text-cyan-300 hover:underline">
            View all matches
          </Link>
        </div>

        {matches.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">
            No potential matches yet. Submit a lost or found report to trigger the TraceBack Detective Engine.
          </p>
        ) : (
          <div className="space-y-3">
            {matches.slice(0, 4).map((m) => (
              <div
                key={m.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#060918]/70 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                      {m.overallScore}% {m.classification}
                    </span>
                    {m.isDemoData && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                        Sample Demo Data
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-white">
                    {m.lostItem?.itemName || 'Lost Item'} ↔ {m.foundItem?.itemName || 'Found Item'}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">{m.aiExplanation}</p>
                </div>
                <Link
                  to={`/dashboard/matches/${m.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15 shrink-0"
                >
                  Inspect Match <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
