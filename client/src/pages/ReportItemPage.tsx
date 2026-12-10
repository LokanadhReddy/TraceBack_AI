import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { Upload, CheckCircle2, Sparkles, AlertCircle, Lock, ArrowRight } from 'lucide-react';
import { ITEM_CATEGORIES, type ItemReport, type MatchRecord } from '../../../shared/types';
import { apiRequest } from '../lib/api';

export function ReportItemPage({ type }: { type: 'lost' | 'found' }) {
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [dateOccurred, setDateOccurred] = useState(new Date().toISOString().slice(0, 10));
  const [timeOccurred, setTimeOccurred] = useState('12:00');
  const [location, setLocation] = useState('');
  const [identifyingCharacteristics, setIdentifyingCharacteristics] = useState('');
  const [privateVerificationInfo, setPrivateVerificationInfo] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    report: ItemReport;
    matchesFound: number;
    topMatches: MatchRecord[];
  } | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5MB.');
      return;
    }
    setError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('itemName', itemName);
      formData.append('category', category);
      formData.append('description', description);
      formData.append('dateOccurred', dateOccurred);
      formData.append('timeOccurred', timeOccurred);
      formData.append('location', location);
      formData.append('identifyingCharacteristics', identifyingCharacteristics);
      if (type === 'found') {
        formData.append('privateVerificationInfo', privateVerificationInfo);
      }
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const res = await apiRequest<{
        report: ItemReport;
        matchesFound: number;
        topMatches: MatchRecord[];
      }>(`/reports/${type}`, {
        method: 'POST',
        body: formData,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="max-w-2xl mx-auto tb-card rounded-2xl p-7 space-y-6">
        <div className="flex items-center gap-3 text-emerald-300">
          <CheckCircle2 className="h-7 w-7" />
          <div>
            <h1 className="text-xl font-bold text-white">
              {type === 'lost' ? 'Lost Item Report Submitted' : 'Found Item Report Submitted'}
            </h1>
            <p className="text-xs text-slate-400">Report ID: {result.report.id}</p>
          </div>
        </div>

        {result.report.aiAnalysis && (
          <div className="rounded-xl border border-purple-500/25 bg-[#060918]/80 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
              <Sparkles className="h-3.5 w-3.5" /> Image Analysis Agent Output ({result.report.aiAnalysis.analyzedBy})
            </div>
            <p className="text-sm text-slate-200">{result.report.aiAnalysis.structuredDescription}</p>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-lg bg-white/5 px-2.5 py-1 text-slate-300">
                Color: {result.report.aiAnalysis.mainColor}
              </span>
              {result.report.aiAnalysis.brand && (
                <span className="rounded-lg bg-white/5 px-2.5 py-1 text-slate-300">
                  Brand: {result.report.aiAnalysis.brand}
                </span>
              )}
              <span className="rounded-lg bg-white/5 px-2.5 py-1 text-slate-300">
                Shape: {result.report.aiAnalysis.shape}
              </span>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-4">
          <h2 className="text-sm font-semibold text-white">
            Matching Agent Results: {result.matchesFound} Potential Match(es) Found
          </h2>
          {result.topMatches.length > 0 ? (
            <div className="mt-3 space-y-2">
              {result.topMatches.map((m) => (
                <Link
                  key={m.id}
                  to={`/dashboard/matches/${m.id}`}
                  className="flex items-center justify-between rounded-lg bg-[#060918] px-3.5 py-2.5 text-sm hover:bg-white/5"
                >
                  <span className="font-semibold text-emerald-300">
                    {m.overallScore}% {m.classification}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-cyan-300">
                    View Match <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs text-slate-400">
              No immediate matches above 50%. TraceBack AI will notify you automatically when a matching report arrives.
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setItemName('');
              setDescription('');
              setIdentifyingCharacteristics('');
              setPrivateVerificationInfo('');
              setImageFile(null);
              setPreviewUrl(null);
            }}
            className="rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/5"
          >
            Submit Another Report
          </button>
          <Link
            to="/dashboard"
            className="rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-500"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">
          {type === 'lost' ? 'Report a Lost Item' : 'Report a Found Item'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {type === 'lost'
            ? 'Provide clear details and an image if available. Our AI Matching Agent will scan found reports immediately.'
            : 'Provide visible details and private verification notes. Private notes are never exposed publicly.'}
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-5 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="tb-card rounded-2xl p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="itemName" className="block text-xs font-medium text-slate-300 mb-1.5">
              {type === 'lost' ? 'Item Name *' : 'Item Name / Estimated Type *'}
            </label>
            <input
              id="itemName"
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder={type === 'lost' ? 'e.g., Sony Wireless Headphones' : 'e.g., Dark Bluetooth Headset'}
              className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="category" className="block text-xs font-medium text-slate-300 mb-1.5">
              Category *
            </label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
            >
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="description" className="block text-xs font-medium text-slate-300 mb-1.5">
            Detailed Description *
          </label>
          <textarea
            id="description"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe color, brand, size, material, and condition..."
            className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="dateOccurred" className="block text-xs font-medium text-slate-300 mb-1.5">
              {type === 'lost' ? 'Date Lost *' : 'Date Found *'}
            </label>
            <input
              id="dateOccurred"
              type="date"
              required
              value={dateOccurred}
              onChange={(e) => setDateOccurred(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="timeOccurred" className="block text-xs font-medium text-slate-300 mb-1.5">
              Approximate Time *
            </label>
            <input
              id="timeOccurred"
              type="time"
              required
              value={timeOccurred}
              onChange={(e) => setTimeOccurred(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="location" className="block text-xs font-medium text-slate-300 mb-1.5">
              {type === 'lost' ? 'Location Lost *' : 'Location Found *'}
            </label>
            <input
              id="location"
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Central Library 2nd Floor"
              className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="characteristics" className="block text-xs font-medium text-slate-300 mb-1.5">
            {type === 'lost' ? 'Additional Identifying Characteristics *' : 'Visible Identifying Characteristics *'}
          </label>
          <input
            id="characteristics"
            type="text"
            required
            value={identifyingCharacteristics}
            onChange={(e) => setIdentifyingCharacteristics(e.target.value)}
            placeholder="e.g., Small red mark on the charging case, silver keychain..."
            className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
          />
        </div>

        {type === 'found' && (
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4">
            <label htmlFor="privateInfo" className="flex items-center gap-2 text-xs font-semibold text-cyan-300 mb-1.5">
              <Lock className="h-3.5 w-3.5" /> Private Verification Information (Hidden from Public) *
            </label>
            <textarea
              id="privateInfo"
              required
              rows={2}
              value={privateVerificationInfo}
              onChange={(e) => setPrivateVerificationInfo(e.target.value)}
              placeholder="e.g., Initials inside lid, wallpaper image, or specific contents inside the bag..."
              className="w-full rounded-xl border border-white/10 bg-[#060918] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Upload Photo (JPEG, PNG, WebP — max 5MB)
          </label>
          <label className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-purple-500/40 bg-[#060918]/70 px-4 py-6 text-sm text-slate-300 hover:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400 transition-colors">
            <Upload className="h-5 w-5 text-purple-400" />
            <span>{imageFile ? imageFile.name : 'Click to select an item photo'}</span>
            <input
              type="file"
              aria-label="Upload item photo"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
          {previewUrl && (
            <img src={previewUrl} alt="Item preview" className="mt-3 h-36 rounded-xl object-cover border border-white/10" />
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          {submitting ? 'Analyzing with TraceBack Detective...' : `Submit ${type === 'lost' ? 'Lost' : 'Found'} Report`}
        </button>
      </form>
    </div>
  );
}
