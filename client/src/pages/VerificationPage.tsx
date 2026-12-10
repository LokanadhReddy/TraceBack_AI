import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { VerificationRecord } from '../../../shared/types';

export function VerificationPage() {
  const { user } = useAuth();
  const [verifications, setVerifications] = useState<VerificationRecord[]>([]);
  const [answers, setAnswers] = useState<Record<string, Record<string, string>>>({});
  const [message, setMessage] = useState('');

  const load = () => {
    apiRequest<{ verifications: VerificationRecord[] }>('/verifications')
      .then((res) => setVerifications(res.verifications))
      .catch((err) => setMessage(err instanceof Error ? err.message : 'Unable to load verifications'));
  };

  useEffect(load, []);

  const handleSubmit = async (e: FormEvent, v: VerificationRecord) => {
    e.preventDefault();
    const vAnswers = v.questions.map((q) => ({
      questionId: q.id,
      answer: answers[v.id]?.[q.id] || '',
    }));
    try {
      await apiRequest(`/verifications/${v.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers: vAnswers }),
      });
      setMessage('Verification answers submitted for AI & human review.');
      load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Submission failed');
    }
  };

  const handleReview = async (id: string, decision: 'approve' | 'reject') => {
    await apiRequest(`/verifications/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-purple-400" /> Ownership Verification
        </h1>
        <p className="text-sm text-slate-400">
          Dynamic questions generated from protected finder notes. Expected answers are never revealed.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-sm text-cyan-200">
          {message}
        </div>
      )}

      {verifications.length === 0 ? (
        <div className="tb-card rounded-2xl p-8 text-center text-sm text-slate-400">
          No active verification requests. Inspect a Potential Match to start ownership verification.
        </div>
      ) : (
        <div className="space-y-5">
          {verifications.map((v) => {
            const isClaimant = v.claimantId === user?.uid;
            const isFinderOrAdmin = v.finderId === user?.uid || user?.role === 'admin';
            return (
              <div key={v.id} className="tb-card rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="text-sm font-bold text-white">Verification Case #{v.id}</div>
                  <span className="rounded-full bg-purple-500/20 px-3 py-0.5 text-xs font-semibold uppercase text-purple-200">
                    {v.status.replace(/_/g, ' ')}
                  </span>
                </div>

                {isClaimant && v.status === 'pending_answers' && (
                  <form onSubmit={(e) => handleSubmit(e, v)} className="space-y-4">
                    {v.questions.map((q) => {
                      const inputId = `verif-q-${v.id}-${q.id}`;
                      return (
                        <div key={q.id}>
                          <label htmlFor={inputId} className="block text-sm font-medium text-white mb-1">
                            {q.question}
                          </label>
                          <input
                            id={inputId}
                            type="text"
                            required
                            value={answers[v.id]?.[q.id] || ''}
                            onChange={(e) =>
                              setAnswers((prev) => ({
                                ...prev,
                                [v.id]: { ...(prev[v.id] || {}), [q.id]: e.target.value },
                              }))
                            }
                            className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
                            placeholder="Enter your answer..."
                          />
                        </div>
                      );
                    })}
                    <button
                      type="submit"
                      className="rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white"
                    >
                      Submit Verification Answers
                    </button>
                  </form>
                )}

                {v.aiAssessment && (
                  <div className="rounded-xl bg-[#060918]/80 border border-white/10 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase text-cyan-300">
                      {v.aiAssessment.outcome === 'passed' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-amber-400" />
                      )}
                      AI Consistency Score: {v.aiAssessment.consistencyScore}%
                    </div>
                    <p className="text-xs text-slate-300">{v.aiAssessment.reasoning}</p>
                    {v.aiAssessment.flaggedInconsistencies.length > 0 && (
                      <ul className="list-disc pl-4 text-xs text-amber-300 space-y-0.5">
                        {v.aiAssessment.flaggedInconsistencies.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    )}
                    {v.status === 'passed' && (
                      <Link
                        to="/dashboard/recoveries"
                        className="inline-block mt-2 text-xs font-semibold text-emerald-300 hover:underline"
                      >
                        Proceed to Recovery Center →
                      </Link>
                    )}
                  </div>
                )}

                {isFinderOrAdmin && v.answers.length > 0 && v.status !== 'passed' && (
                  <div className="space-y-3 border-t border-white/10 pt-3">
                    <div className="text-xs font-semibold uppercase text-slate-400">Claimant Responses</div>
                    {v.answers.map((a) => (
                      <div key={a.questionId} className="text-xs">
                        <span className="text-slate-400">{a.question}: </span>
                        <span className="text-white font-medium">{a.answer}</span>
                      </div>
                    ))}
                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => handleReview(v.id, 'approve')}
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        Approve Ownership
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReview(v.id, 'reject')}
                        className="rounded-xl bg-rose-600/80 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                      >
                        Reject Claim
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
