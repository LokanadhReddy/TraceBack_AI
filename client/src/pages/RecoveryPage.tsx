import { useEffect, useState } from 'react';
import { PackageCheck, MapPin, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { RecoveryRecord } from '../../../shared/types';

export function RecoveryPage() {
  const { user } = useAuth();
  const [recoveries, setRecoveries] = useState<RecoveryRecord[]>([]);
  const [safeLocations, setSafeLocations] = useState<string[]>([]);
  const [selectedLoc, setSelectedLoc] = useState<Record<string, string>>({});
  const [scheduledTime, setScheduledTime] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const load = () => {
    apiRequest<{ recoveries: RecoveryRecord[]; safeHandoverLocations: string[] }>('/recoveries')
      .then((res) => {
        setRecoveries(res.recoveries);
        setSafeLocations(res.safeHandoverLocations);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load recoveries'));
  };

  useEffect(load, []);

  const transition = async (
    rec: RecoveryRecord,
    nextStatus: RecoveryRecord['status'],
    confirmHandover = false,
  ) => {
    setError('');
    try {
      await apiRequest(`/recoveries/${rec.id}/transition`, {
        method: 'POST',
        body: JSON.stringify({
          nextStatus,
          suggestedHandoverLocation: selectedLoc[rec.id] || rec.suggestedHandoverLocation,
          scheduledTime: scheduledTime[rec.id] || rec.scheduledTime,
          confirmHandover,
        }),
      });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transition failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <PackageCheck className="h-6 w-6 text-cyan-400" /> Recovery Management
        </h1>
        <p className="text-sm text-slate-400">
          Server-validated recovery state machine with safe handover zones and dual human confirmation.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {recoveries.length === 0 ? (
        <div className="tb-card rounded-2xl p-8 text-center text-sm text-slate-400">
          No active recoveries yet. Recoveries begin once ownership verification passes.
        </div>
      ) : (
        <div className="space-y-5">
          {recoveries.map((rec) => {
            const isOwner = rec.ownerId === user?.uid;
            const myConfirmed = isOwner ? rec.ownerConfirmed : rec.finderConfirmed;

            return (
              <div key={rec.id} className="tb-card rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <div className="text-sm font-bold text-white">Recovery #{rec.id}</div>
                    <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <MapPin className="h-3.5 w-3.5 text-cyan-400" /> {rec.suggestedHandoverLocation}
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                    {rec.status}
                  </span>
                </div>

                {rec.status === 'Ownership Verified' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`rec-loc-${rec.id}`} className="block text-xs text-slate-300 mb-1">
                        Safe Handover Location
                      </label>
                      <select
                        id={`rec-loc-${rec.id}`}
                        value={selectedLoc[rec.id] || rec.suggestedHandoverLocation}
                        onChange={(e) => setSelectedLoc((p) => ({ ...p, [rec.id]: e.target.value }))}
                        className="w-full rounded-xl border border-white/10 bg-[#060918] px-3 py-2 text-xs text-white focus:border-purple-500 focus:outline-none"
                      >
                        {safeLocations.map((loc) => (
                          <option key={loc} value={loc}>{loc}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`rec-time-${rec.id}`} className="block text-xs text-slate-300 mb-1">
                        Proposed Handover Time
                      </label>
                      <input
                        id={`rec-time-${rec.id}`}
                        type="text"
                        placeholder="e.g., Tomorrow at 2:00 PM"
                        value={scheduledTime[rec.id] || ''}
                        onChange={(e) => setScheduledTime((p) => ({ ...p, [rec.id]: e.target.value }))}
                        className="w-full rounded-xl border border-white/10 bg-[#060918] px-3 py-2 text-xs text-white focus:border-purple-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => transition(rec, 'Recovery Arranged')}
                      className="sm:col-span-2 rounded-xl bg-purple-600 py-2.5 text-xs font-semibold text-white hover:bg-purple-500"
                    >
                      Arrange Safe Handover
                    </button>
                  </div>
                )}

                {rec.status === 'Recovery Arranged' && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#060918]/70 p-4">
                    <div className="text-xs text-slate-300 space-y-1">
                      <div>Owner Confirmed: {rec.ownerConfirmed ? 'Yes' : 'Pending'}</div>
                      <div>Finder Confirmed: {rec.finderConfirmed ? 'Yes' : 'Pending'}</div>
                    </div>
                    <div className="flex gap-2">
                      {!myConfirmed && (
                        <button
                          type="button"
                          onClick={() => transition(rec, 'Recovery Arranged', true)}
                          className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
                        >
                          Confirm My Handover
                        </button>
                      )}
                      {rec.ownerConfirmed && rec.finderConfirmed && (
                        <button
                          type="button"
                          onClick={() => transition(rec, 'Successfully Returned')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                        >
                          <CheckCircle2 className="h-4 w-4" /> Mark Successfully Returned
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5 border-t border-white/10 pt-3">
                  <div className="text-[11px] font-semibold uppercase text-slate-400">Audit Timeline</div>
                  {rec.history.map((h, i) => (
                    <div key={i} className="text-xs text-slate-300">
                      <span className="text-cyan-300 font-semibold">{h.status}</span> — {h.note}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
