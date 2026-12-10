import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { NotificationRecord } from '../../../shared/types';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  const load = () => {
    apiRequest<{ notifications: NotificationRecord[] }>('/notifications')
      .then((res) => setNotifications(res.notifications))
      .catch(() => {});
  };

  useEffect(load, []);

  const markRead = async (id: string) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'POST' });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Bell className="h-6 w-6 text-purple-400" /> Notification Center
        </h1>
        <p className="text-sm text-slate-400">Real-time deduplicated updates across matches, verifications, and recoveries.</p>
      </div>

      {notifications.length === 0 ? (
        <div className="tb-card rounded-2xl p-8 text-center text-sm text-slate-400">
          No notifications yet.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`tb-card rounded-2xl p-5 flex items-start justify-between gap-4 ${
                !n.read ? 'border-purple-500/40' : 'opacity-75'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-cyan-300">
                    {n.category.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <h2 className="mt-1.5 text-sm font-bold text-white">{n.title}</h2>
                <p className="mt-0.5 text-xs text-slate-300">{n.message}</p>
                {n.relatedMatchId && (
                  <Link
                    to={`/dashboard/matches/${n.relatedMatchId}`}
                    className="mt-2 inline-block text-xs font-semibold text-purple-300 hover:underline"
                  >
                    Open Match Details →
                  </Link>
                )}
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/5 shrink-0"
                >
                  <Check className="h-3.5 w-3.5" /> Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
