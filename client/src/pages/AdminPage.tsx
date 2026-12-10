import { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { apiRequest } from '../lib/api';

interface AdminOverview {
  stats: {
    totalUsers: number;
    lostReports: number;
    foundReports: number;
    potentialMatches: number;
    completedRecoveries: number;
    disputedClaims: number;
  };
  disputedVerifications: Array<{ id: string; matchId: string; status: string }>;
}

export function AdminPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<AdminOverview>('/admin/overview')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Admin access denied'));
  }, []);

  if (error) {
    return <div className="tb-card rounded-2xl p-6 text-rose-300 text-sm">{error}</div>;
  }
  if (!data) {
    return <div className="text-slate-400 text-sm">Loading Admin Console...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 text-amber-400" /> Administrator Console
        </h1>
        <p className="text-sm text-slate-400">Protected platform oversight, disputed claims, and audit logs.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          ['Total Users', data.stats.totalUsers],
          ['Lost Reports', data.stats.lostReports],
          ['Found Reports', data.stats.foundReports],
          ['Matches', data.stats.potentialMatches],
          ['Recoveries', data.stats.completedRecoveries],
          ['Disputed Claims', data.stats.disputedClaims],
        ].map(([label, val]) => (
          <div key={String(label)} className="tb-card rounded-2xl p-4">
            <div className="text-xs text-slate-400">{label}</div>
            <div className="mt-1 text-2xl font-bold text-white">{val}</div>
          </div>
        ))}
      </div>

      <div className="tb-card rounded-2xl p-6">
        <h2 className="text-base font-bold text-white mb-3">Disputed / Manual Review Claims</h2>
        {data.disputedVerifications.length === 0 ? (
          <p className="text-sm text-slate-400">No disputed ownership claims at this time.</p>
        ) : (
          <div className="space-y-2">
            {data.disputedVerifications.map((v) => (
              <div key={v.id} className="rounded-xl bg-[#060918] p-3 text-xs flex justify-between">
                <span className="text-white font-medium">Verification #{v.id} (Match {v.matchId})</span>
                <span className="text-amber-300 uppercase">{v.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
