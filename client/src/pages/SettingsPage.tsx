import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

export function SettingsPage() {
  const { user, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    setError('');
    try {
      await apiRequest('/auth/profile', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email: user?.email || '',
          phoneNumber,
        }),
      });
      await refreshProfile();
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update profile');
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Account Settings</h1>
        <p className="text-sm text-slate-400">Manage your TraceBack AI profile and contact details.</p>
      </div>

      <form onSubmit={handleSave} className="tb-card rounded-2xl p-6 space-y-4">
        <div>
          <label htmlFor="settings-fullName" className="block text-xs font-medium text-slate-300 mb-1">
            Full Name
          </label>
          <input
            id="settings-fullName"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="settings-email" className="block text-xs font-medium text-slate-300 mb-1">
            Email
          </label>
          <input
            id="settings-email"
            type="email"
            disabled
            value={user?.email || ''}
            className="w-full rounded-xl border border-white/10 bg-[#060918]/50 px-3.5 py-2.5 text-sm text-slate-400"
          />
        </div>
        <div>
          <label htmlFor="settings-phone" className="block text-xs font-medium text-slate-300 mb-1">
            Phone Number
          </label>
          <input
            id="settings-phone"
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-500"
        >
          Save Profile
        </button>
        {saved && <p className="text-xs text-emerald-300">Profile updated successfully.</p>}
        {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
      </form>
    </div>
  );
}
