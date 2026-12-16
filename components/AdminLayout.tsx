'use client';

import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type AdminLayoutProps = {
  children: ReactNode;
  title: string;
};

type ApiError = { error?: string };

export default function AdminLayout({ children, title }: AdminLayoutProps) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('wn-theme');
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setTheme(savedTheme);
        document.documentElement.dataset.theme = savedTheme;
      }
    } catch (themeError) {
      console.error('Could not read the saved theme.', themeError);
    }

    fetch('/api/admin/session', { cache: 'no-store' })
      .then(async response => {
        const result = await response.json() as ApiError;
        if (!response.ok) {
          setError(result.error || 'Could not verify the admin session.');
          return;
        }
        if ('authenticated' in result && result.authenticated === true) setAuthenticated(true);
      })
      .catch(() => setError('Could not connect to the admin service. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('wn-theme', next);
    } catch (themeError) {
      console.error('Could not save the selected theme.', themeError);
    }
  }

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const result = await response.json() as ApiError;
      if (!response.ok) throw new Error(result.error || 'Could not sign in.');
      setToken('');
      setAuthenticated(true);
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : 'Could not sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  async function signOut() {
    setError('');
    try {
      const response = await fetch('/api/admin/session', { method: 'DELETE' });
      if (!response.ok) throw new Error('Could not end the admin session.');
      setAuthenticated(false);
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : 'Could not end the admin session.');
    }
  }

  const themeButton = (
    <button
      type="button"
      onClick={toggleTheme}
      className="admin-nav-control rounded-md border border-[#41474f] p-2 text-[#c8d0d8] transition-colors hover:border-[#569cd6]"
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
    </button>
  );

  if (loading) {
    return <main data-admin-panel className="min-h-screen bg-[rgb(30,30,30)] px-4 py-10 text-[#e5e5e5]"><p className="mx-auto max-w-3xl text-sm">Checking admin access…</p></main>;
  }

  if (!authenticated) {
    return (
      <main data-admin-panel className="min-h-screen bg-[rgb(30,30,30)] px-4 py-10 text-[#e5e5e5] sm:px-8">
        <section className="mx-auto max-w-md">
          <div className="mb-8 flex items-center justify-between">
            <a href="/" className="text-sm text-sky-400 hover:underline">&larr; Back to calendar</a>
            {themeButton}
          </div>
          <h1 className="text-3xl font-semibold">Admin access</h1>
          <p className="mt-2 text-sm text-[#a3a3a3]">Enter the admin token to continue. Your session expires after two hours.</p>
          <form onSubmit={signIn} className="mt-6 space-y-4 rounded-xl border border-[#404040] bg-[#252526] p-5 sm:p-6" data-surface="card">
            <label htmlFor="admin-token" className="block text-sm font-medium">Admin token</label>
            <input
              id="admin-token"
              type="password"
              autoComplete="current-password"
              value={token}
              onChange={event => setToken(event.target.value)}
              className="w-full rounded-md border border-[#718297] bg-transparent px-3 py-2 text-inherit"
              required
            />
            <button type="submit" disabled={submitting} className="w-full rounded-md bg-sky-700 px-4 py-2.5 font-semibold text-white hover:bg-sky-600 disabled:opacity-60">
              {submitting ? 'Checking…' : 'Open admin panel'}
            </button>
          </form>
          {error && <p role="alert" className="mt-4 rounded-md border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">{error}</p>}
        </section>
      </main>
    );
  }

  return (
    <main data-admin-panel className="min-h-screen bg-[rgb(30,30,30)] px-4 py-6 text-[#e5e5e5] sm:px-8 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <header className="admin-header mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#34383d] pb-5">
          <div>
            <a href="/Admin" className="text-xs font-medium uppercase tracking-[0.14em] text-sky-400 hover:underline">Whats Next · Admin</a>
            <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <a href="/" className="admin-nav-control rounded-md border border-[#41474f] px-3 py-2 text-sm text-[#c8d0d8] hover:border-[#569cd6]">Calendar</a>
            {themeButton}
            <button type="button" onClick={() => void signOut()} className="admin-nav-control rounded-md border border-[#41474f] px-3 py-2 text-sm text-[#c8d0d8] hover:border-[#569cd6]">Lock</button>
          </div>
        </header>
        {error && <p role="alert" className="mb-5 rounded-md border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">{error}</p>}
        {children}
      </div>
    </main>
  );
}
