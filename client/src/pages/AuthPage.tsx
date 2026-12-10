import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Shield, Sparkles, UserCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TraceBackLogo } from '../components/Logo';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const { signIn, register, signInDemo, sendPasswordReset, demoMode } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
        navigate('/dashboard');
      } else if (mode === 'register') {
        await register({ fullName, email, password, phoneNumber });
        navigate('/dashboard');
      } else {
        await sendPasswordReset(email);
        setInfo('Password reset email sent. Check your inbox.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async (uid: string) => {
    setError('');
    setBusy(true);
    try {
      await signInDemo(uid);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060918] flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Link to="/">
            <TraceBackLogo size={42} />
          </Link>
        </div>

        <div className="tb-card rounded-2xl p-7">
          <h1 className="text-2xl font-bold text-white">
            {mode === 'login'
              ? 'Sign in to TraceBack AI'
              : mode === 'register'
                ? 'Create your account'
                : 'Reset your password'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {mode === 'login'
              ? 'Access your lost & found reports, matches, and recovery workflow.'
              : mode === 'register'
                ? 'Join TraceBack AI to report and recover belongings securely.'
                : 'Enter your email to receive a Firebase password reset link.'}
          </p>

          {error && (
            <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {info && (
            <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="fullName" className="block text-xs font-medium text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
                  placeholder="Aarav Sharma"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-xs font-medium text-slate-300 mb-1">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
                placeholder="you@example.com"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <label htmlFor="password" className="block text-xs font-medium text-slate-300 mb-1">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
                  placeholder="••••••••"
                />
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label htmlFor="phone" className="block text-xs font-medium text-slate-300 mb-1">
                  Phone Number (Optional)
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
                  placeholder="+91 98765 43210"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50 transition-opacity"
            >
              {busy
                ? 'Processing...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : 'Send Reset Link'}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            {mode === 'login' ? (
              <>
                <button type="button" onClick={() => setMode('register')} className="hover:text-cyan-300">
                  Need an account? Register
                </button>
                <button type="button" onClick={() => setMode('reset')} className="hover:text-cyan-300">
                  Forgot password?
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setMode('login')} className="hover:text-cyan-300">
                Back to Sign In
              </button>
            )}
          </div>

          {demoMode && (
            <div className="mt-6 border-t border-white/10 pt-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-3">
                <Sparkles className="h-3.5 w-3.5" /> Demo Mode Quick Access
              </div>
              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={() => handleDemoLogin('demo-user-1')}
                  className="flex items-center justify-between rounded-xl border border-purple-500/25 bg-purple-500/10 px-3.5 py-2.5 text-left text-xs hover:bg-purple-500/20 transition-colors"
                >
                  <div>
                    <div className="font-semibold text-white">Aarav Sharma (Lost Item Owner)</div>
                    <div className="text-slate-400">Has Sony Headphones match ready</div>
                  </div>
                  <UserCheck className="h-4 w-4 text-purple-300" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('demo-user-2')}
                  className="flex items-center justify-between rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-3.5 py-2.5 text-left text-xs hover:bg-cyan-500/20 transition-colors"
                >
                  <div>
                    <div className="font-semibold text-white">Maya Lin (Finder)</div>
                    <div className="text-slate-400">Reported found headset &amp; bottle</div>
                  </div>
                  <UserCheck className="h-4 w-4 text-cyan-300" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('demo-admin-1')}
                  className="flex items-center justify-between rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-left text-xs hover:bg-amber-500/20 transition-colors"
                >
                  <div>
                    <div className="font-semibold text-white">TraceBack Admin</div>
                    <div className="text-slate-400">Full admin &amp; dispute review console</div>
                  </div>
                  <Shield className="h-4 w-4 text-amber-300" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
