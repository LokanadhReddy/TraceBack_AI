import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { ITEM_CATEGORIES, type ItemReport } from '../../../shared/types';

export function MyReportsPage() {
  const [items, setItems] = useState<ItemReport[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>('all');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'status'>('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const params = new URLSearchParams({ scope: 'mine', page: String(page), limit: '10', sort });
    if (typeFilter !== 'all') params.set('type', typeFilter);
    if (category !== 'All') params.set('category', category);
    if (query.trim()) params.set('q', query.trim());

    apiRequest<{ items: ItemReport[]; total: number }>(`/reports?${params.toString()}`)
      .then((res) => {
        setItems(res.items);
        setTotal(res.total);
      })
      .catch(() => {});
  }, [query, typeFilter, category, sort, page]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">My Reports</h1>
        <p className="text-sm text-slate-400">Search, filter, and track status across your lost and found submissions.</p>
      </div>

      <div className="tb-card rounded-2xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            aria-label="Search reports"
            value={query}
            onChange={(e) => {
              setPage(1);
              setQuery(e.target.value);
            }}
            placeholder="Search by item name, description, or location..."
            className="w-full rounded-xl border border-white/10 bg-[#060918] pl-9 pr-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by report type"
          value={typeFilter}
          onChange={(e) => {
            setPage(1);
            setTypeFilter(e.target.value as 'all' | 'lost' | 'found');
          }}
          className="rounded-xl border border-white/10 bg-[#060918] px-3 py-2 text-sm text-white"
        >
          <option value="all">All Types</option>
          <option value="lost">Lost Only</option>
          <option value="found">Found Only</option>
        </select>
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
          className="rounded-xl border border-white/10 bg-[#060918] px-3 py-2 text-sm text-white"
        >
          <option value="All">All Categories</option>
          {ITEM_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Sort reports"
          value={sort}
          onChange={(e) => {
            setPage(1);
            setSort(e.target.value as 'newest' | 'oldest' | 'status');
          }}
          className="rounded-xl border border-white/10 bg-[#060918] px-3 py-2 text-sm text-white"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="status">By Status</option>
        </select>
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="tb-card rounded-2xl p-8 text-center text-sm text-slate-400">
            No matching reports found.
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="tb-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                {item.imageUrl && (
                  <img src={item.imageUrl} alt={item.itemName} className="h-16 w-16 rounded-xl object-cover border border-white/10" />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        item.type === 'lost' ? 'bg-purple-500/20 text-purple-300' : 'bg-cyan-500/20 text-cyan-300'
                      }`}
                    >
                      {item.type}
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-slate-300">
                      {item.category}
                    </span>
                    {item.isDemoData && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300">
                        Demo Sample
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-base font-bold text-white">{item.itemName}</h2>
                  <p className="mt-0.5 text-xs text-slate-400">{item.description}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {item.location} • {item.dateOccurred} {item.timeOccurred}
                  </p>
                </div>
              </div>
              <span className="rounded-xl border border-purple-500/30 bg-purple-500/10 px-3 py-1.5 text-xs font-semibold text-purple-200 shrink-0">
                {item.status}
              </span>
            </div>
          ))
        )}
      </div>

      {total > 10 && (
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Showing page {page} of {Math.ceil(total / 10)}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page * 10 >= total}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
