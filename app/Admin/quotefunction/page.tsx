'use client';

import { FormEvent, useEffect, useState } from 'react';

type QuoteFunctionStatus = {
  enabled: boolean;
  updatedAt: string;
  quoteCount: number;
};

type ApiResponse = Partial<QuoteFunctionStatus> & { error?: string };

export default function QuoteFunctionAdminPage() {
  const [token, setToken] = useState('');
  const [status, setStatus] = useState<QuoteFunctionStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('wn-theme');
      if (savedTheme === 'light' || savedTheme === 'dark') {
        document.documentElement.dataset.theme = savedTheme;
      }
    } catch (themeError) {
      console.error('Could not read the saved theme.', themeError);
    }
  }, []);

  async function sendRequest(method: 'GET' | 'POST', enabled?: boolean) {
    if (!token.trim()) {
      setError('Enter the admin token to continue.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/quote-function', {
        method,
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${token}`,
          ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(method === 'POST' ? { body: JSON.stringify({ enabled }) } : {}),
      });
      const result = await response.json() as ApiResponse;
      if (!response.ok) throw new Error(result.error || 'The request could not be completed.');
      if (typeof result.enabled !== 'boolean'
        || typeof result.updatedAt !== 'string'
        || typeof result.quoteCount !== 'number') {
        throw new Error('The server returned an invalid status.');
      }
      setStatus({
        enabled: result.enabled,
        updatedAt: result.updatedAt,
        quoteCount: result.quoteCount,
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The request could not be completed.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendRequest('GET');
  }

  return (
    <main className="min-h-screen px-5 py-12 sm:px-8">
      <section className="mx-auto max-w-xl">
        <a href="/" className="mb-8 inline-block text-sm text-sky-400 hover:underline">
          &larr; Back to calendar
        </a>
        <h1 className="mb-2 text-3xl font-bold">Quote generation control</h1>
        <p className="mb-8 text-sm text-[#a3a3a3]">
          Manage the scheduled quote generator and check the total number of quotes stored.
        </p>

        {!status ? (
          <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-[#404040] bg-[#2a2a2a] p-6" data-surface="card">
            <label htmlFor="admin-token" className="block text-sm font-medium">
              Admin token
            </label>
            <input
              id="admin-token"
              type="password"
              autoComplete="current-password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              className="w-full rounded-md border border-[#718297] bg-transparent px-3 py-2 text-inherit"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-sky-700 px-4 py-2 font-semibold text-white hover:bg-sky-600 disabled:opacity-60"
            >
              {loading ? 'Checking…' : 'Open controls'}
            </button>
          </form>
        ) : (
          <section className="rounded-xl border border-[#404040] bg-[#2a2a2a] p-6" data-surface="card">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-[#a3a3a3]">Quote generation</p>
                <p className={`mt-1 text-xl font-bold ${status.enabled ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {status.enabled ? 'Running' : 'Paused'}
                </p>
              </div>
              <button
                type="button"
                aria-pressed={status.enabled}
                disabled={loading}
                onClick={() => void sendRequest('POST', !status.enabled)}
                className="rounded-md bg-sky-700 px-4 py-2 font-semibold text-white hover:bg-sky-600 disabled:opacity-60"
              >
                {loading ? 'Saving…' : status.enabled ? 'Pause generation' : 'Resume generation'}
              </button>
            </div>
            <div className="border-t border-[#404040] pt-5">
              <p className="text-sm text-[#a3a3a3]">Total quotes in database</p>
              <p className="mt-1 text-3xl font-bold tabular-nums">{status.quoteCount.toLocaleString()}</p>
              <p className="mt-3 text-xs text-[#a3a3a3]">
                Setting last changed: {new Date(status.updatedAt).toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatus(null);
                setToken('');
                setError('');
              }}
              className="mt-5 text-sm text-sky-400 hover:underline"
            >
              Lock admin controls
            </button>
          </section>
        )}

        {error && <p role="alert" className="mt-4 rounded-md border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">{error}</p>}
      </section>
    </main>
  );
}
