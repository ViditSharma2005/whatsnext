'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';

type QuoteFunctionStatus = {
  enabled: boolean;
  updatedAt: string;
  quoteCount: number;
};
type ApiResponse = Partial<QuoteFunctionStatus> & { error?: string; warning?: string };

function QuoteFunctionContent() {
  const [status, setStatus] = useState<QuoteFunctionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');

  async function loadStatus() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/quote-function', { cache: 'no-store' });
      const result = await response.json() as ApiResponse;
      if (!response.ok) throw new Error(result.error || 'Could not load quote settings.');
      if (typeof result.enabled !== 'boolean' || typeof result.updatedAt !== 'string' || typeof result.quoteCount !== 'number') {
        throw new Error('The server returned an invalid status.');
      }
      setStatus({ enabled: result.enabled, updatedAt: result.updatedAt, quoteCount: result.quoteCount });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load quote settings.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadStatus(); }, []);

  async function toggle() {
    if (!status || saving) return;
    setSaving(true);
    setError('');
    setWarning('');
    try {
      const response = await fetch('/api/admin/quote-function', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !status.enabled }),
      });
      const result = await response.json() as ApiResponse;
      if (!response.ok) throw new Error(result.error || 'Could not update quote settings.');
      if (typeof result.enabled !== 'boolean' || typeof result.updatedAt !== 'string' || typeof result.quoteCount !== 'number') {
        throw new Error('The server returned an invalid status.');
      }
      setStatus({ enabled: result.enabled, updatedAt: result.updatedAt, quoteCount: result.quoteCount });
      setWarning(result.warning || '');
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : 'Could not update quote settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <a href="/Admin" className="mb-5 inline-block text-sm text-sky-400 hover:underline">&larr; Back to dashboard</a>
      <section className="max-w-2xl rounded-xl border border-[#404040] bg-[#252526] p-5 sm:p-7" data-surface="card">
        <p className="text-sm text-[#9ba5af]">Scheduled quote engine</p>
        {loading ? <p className="mt-3 text-sm text-[#b8c2cc]">Loading controls…</p> : status && (
          <>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
              <p className={`text-xl font-semibold ${status.enabled ? 'text-emerald-400' : 'text-amber-400'}`}>
                {status.enabled ? 'Running' : 'Paused'}
              </p>
              <button type="button" onClick={() => void toggle()} disabled={saving} aria-pressed={status.enabled} className="rounded-md bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-600 disabled:opacity-60">
                {saving ? 'Saving…' : status.enabled ? 'Stop quote engine' : 'Start quote engine'}
              </button>
            </div>
            <div className="mt-6 border-t border-[#41464c] pt-5">
              <p className="text-sm text-[#9ba5af]">Quotes stored</p>
              <p className="mt-1 text-3xl font-semibold tabular-nums">{status.quoteCount.toLocaleString()}</p>
              <p className="mt-3 text-xs text-[#9ba5af]">Last changed: {new Date(status.updatedAt).toLocaleString()}</p>
            </div>
          </>
        )}
        {error && <p role="alert" className="mt-4 rounded-md border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">{error}</p>}
        {warning && <p role="status" className="mt-4 rounded-md border border-amber-700 bg-amber-950/30 p-3 text-sm text-amber-200">{warning}</p>}
      </section>
    </>
  );
}

export default function QuoteFunctionAdminPage() {
  return <AdminLayout title="Quote generation"><QuoteFunctionContent /></AdminLayout>;
}
