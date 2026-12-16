'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CirclePlus, ExternalLink, Pencil, Quote, Trash2 } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import { ScheduledEvent } from '@/lib/types';

type AdminLog = {
  id: number;
  created_at: string;
  action: string;
  ip_address: string;
  details: Record<string, string>;
};
type ApiResult = { events?: ScheduledEvent[]; logs?: AdminLog[]; hasMore?: boolean; error?: string; warning?: string };

const categoryName: Record<ScheduledEvent['category'], string> = {
  assessment: 'Assessment',
  hackathon: 'Hackathon',
  other: 'Other',
};

function dateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function logAction(action: string) {
  if (action === 'login') return 'Admin login';
  if (action === 'event.created') return 'Event added';
  if (action === 'event.updated') return 'Event edited';
  if (action === 'event.deleted') return 'Event deleted';
  if (action === 'quote_engine.enabled') return 'Quote engine started';
  if (action === 'quote_engine.disabled') return 'Quote engine stopped';
  return action;
}

function DashboardContent() {
  const [events, setEvents] = useState<ScheduledEvent[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ScheduledEvent['category']>('all');
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [logsHasMore, setLogsHasMore] = useState(false);
  const [eventsError, setEventsError] = useState('');
  const [logsError, setLogsError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState('');
  const filteredEvents = categoryFilter === 'all'
    ? events
    : events.filter(event => event.category === categoryFilter);

  const loadEvents = useCallback(async () => {
    const response = await fetch('/api/admin/events', { cache: 'no-store' });
    const result = await response.json() as ApiResult;
    if (!response.ok || !result.events) throw new Error(result.error || 'Could not load events.');
    setEvents(result.events);
    setEventsError('');
  }, []);

  const loadLogs = useCallback(async (offset = 0) => {
    const response = await fetch(`/api/admin/logs?offset=${offset}`, { cache: 'no-store' });
    const result = await response.json() as ApiResult;
    const page = result.logs;
    if (!response.ok || !page) throw new Error(result.error || 'Could not load admin logs.');
    setLogs(current => offset === 0 ? page : [...current, ...page]);
    setLogsHasMore(result.hasMore === true);
    setLogsError('');
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setEventsError('');
    setLogsError('');
    const results = await Promise.allSettled([loadEvents(), loadLogs()]);
    if (results[0].status === 'rejected') {
      setEventsError(results[0].reason instanceof Error ? results[0].reason.message : 'Could not load events.');
    }
    if (results[1].status === 'rejected') {
      setLogsError(results[1].reason instanceof Error ? results[1].reason.message : 'Could not load admin logs.');
    }
    setLoading(false);
  }, [loadEvents, loadLogs]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function loadMoreLogs() {
    setLoading(true);
    setLogsError('');
    try {
      await loadLogs(logs.length);
    } catch (loadError) {
      setLogsError(loadError instanceof Error ? loadError.message : 'Could not load more admin logs.');
    } finally {
      setLoading(false);
    }
  }

  async function deleteEvent(event: ScheduledEvent) {
    if (!window.confirm(`Permanently delete "${event.name}"?`)) return;
    setDeleting(event.id);
    setMessage('');
    try {
      const response = await fetch(`/api/admin/events/${event.id}`, { method: 'DELETE' });
      const result = await response.json() as ApiResult;
      if (!response.ok) throw new Error(result.error || 'Could not delete the event.');
      setMessage(result.warning || 'Event deleted.');
      await refresh();
    } catch (deleteError) {
      setMessage(deleteError instanceof Error ? deleteError.message : 'Could not delete the event.');
    } finally {
      setDeleting('');
    }
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:gap-4">
        <section className="rounded-xl border border-[#404040] bg-[#252526] p-3 sm:p-6" data-surface="card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-[#9ba5af]">Scheduled events</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums">{loading ? '…' : events.length}</p>
            </div>
            <CalendarDays className="text-sky-400" aria-hidden="true" />
          </div>
          <a href="/Admin/events/new" className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-2.5 py-2 text-xs font-semibold text-white hover:bg-sky-600 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm">
            <CirclePlus size={16} aria-hidden="true" /> Add event
          </a>
        </section>
        <section className="rounded-xl border border-[#404040] bg-[#252526] p-3 sm:p-6" data-surface="card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-[#9ba5af]">Quote engine</p>
              <p className="mt-2 text-lg font-semibold">Generation controls</p>
            </div>
            <Quote className="text-sky-400" aria-hidden="true" />
          </div>
          <a href="/Admin/quotefunction" className="mt-5 inline-flex items-center gap-1 rounded-md border border-[#525c67] px-2.5 py-2 text-xs font-semibold text-[#d6e0e9] hover:border-sky-500 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm">
            <span className="sm:hidden">Quote controls</span><span className="hidden sm:inline">Open quote controls</span> <ExternalLink size={14} aria-hidden="true" />
          </a>
        </section>
      </div>

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#929aa4]">Manage calendar events</p>
            <h2 className="mt-1 text-xl font-semibold">Scheduled events</h2>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="event-category-filter" className="sr-only">Filter scheduled events by category</label>
            <select id="event-category-filter" value={categoryFilter} onChange={event => setCategoryFilter(event.target.value as typeof categoryFilter)} className="admin-field rounded-md border px-3 py-2 text-sm focus:border-sky-500 focus:outline-none">
              <option value="all">All categories</option>
              <option value="assessment">Assessment</option>
              <option value="hackathon">Hackathon</option>
              <option value="other">Other</option>
            </select>
            <button type="button" onClick={() => void refresh()} disabled={loading} className="rounded-md border border-[#525c67] px-3 py-2 text-sm text-[#c8d0d8] hover:border-sky-500 disabled:opacity-60">
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </div>
        {eventsError && <p role="alert" className="mb-4 rounded-md border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">{eventsError}</p>}
        {message && <p role="status" className="mb-4 rounded-md border border-[#3b6b4c] bg-[#14291c] p-3 text-sm text-emerald-200">{message}</p>}
        {!loading && !eventsError && events.length === 0 && (
          <div className="rounded-xl border border-[#404040] bg-[#252526] p-6 text-sm text-[#9ba5af]" data-surface="card">
            No scheduled events yet. Add one to show it on the calendar.
          </div>
        )}
        {!loading && !eventsError && events.length > 0 && filteredEvents.length === 0 && (
          <div className="rounded-xl border border-[#404040] bg-[#252526] p-6 text-sm text-[#9ba5af]" data-surface="card">
            {categoryFilter === 'all' ? 'No events found.' : `No ${categoryName[categoryFilter].toLowerCase()} events found.`}
          </div>
        )}
        <div className="space-y-3">
          {filteredEvents.map(event => {
            const ended = Date.parse(event.endAt) <= Date.now();
            return (
              <article key={event.id} className="rounded-xl border border-[#404040] bg-[#252526] p-4 sm:p-5" data-surface="card">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words font-semibold"><a href={`/Admin/events/${event.id}`} className="event-name hover:text-sky-300 hover:underline">{event.name}</a></h3>
                      <span className="admin-category-tag" data-category={event.category}>{categoryName[event.category]}</span>
                      {event.banner && <span className="admin-banner-tag">Banner</span>}
                      {ended && <span className="admin-ended-tag">Ended · pending weekly cleanup</span>}
                    </div>
                    <p className="mt-1.5 text-sm text-[#a3aeb8]">{dateTime(event.startAt)} – {dateTime(event.endAt)}</p>
                    {event.description && <p className="mt-2 line-clamp-2 text-sm text-[#bac5cf]">{event.description}</p>}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <a href={`/Admin/events/${event.id}`} className="inline-flex items-center gap-1.5 rounded-md border border-[#525c67] px-3 py-2 text-sm hover:border-sky-500"><Pencil size={14} aria-hidden="true" /> Edit</a>
                    <button type="button" disabled={deleting === event.id} onClick={() => void deleteEvent(event)} className="inline-flex items-center gap-1.5 rounded-md border border-[#754646] px-3 py-2 text-sm text-[#ffc3bc] hover:bg-red-950/40 disabled:opacity-60">
                      <Trash2 size={14} aria-hidden="true" /> {deleting === event.id ? 'Deleting…' : 'Delete'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mt-9">
        <div className="mb-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#929aa4]">Last 30 days</p>
          <h2 className="mt-1 text-xl font-semibold">Admin activity</h2>
        </div>
        {logsError && <p role="alert" className="mb-4 rounded-md border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">{logsError}</p>}
        {!logsError && !logs.length && !loading && <p className="rounded-xl border border-[#404040] bg-[#252526] p-5 text-sm text-[#9ba5af]" data-surface="card">No admin activity recorded in the last 30 days.</p>}
        {logs.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-[#404040] bg-[#252526]" data-surface="card">
            <table className="w-full min-w-[620px] border-collapse text-left text-sm">
              <thead className="border-b border-[#41464c] text-xs uppercase tracking-wide text-[#9ba5af]">
                <tr><th className="px-4 py-3 font-medium">Date and time</th><th className="px-4 py-3 font-medium">Masked IP</th><th className="px-4 py-3 font-medium">Activity</th><th className="px-4 py-3 font-medium">Details</th></tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log.id} className="border-b border-[#34383d] last:border-0">
                    <td className="whitespace-nowrap px-4 py-3">{dateTime(log.created_at)}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{log.ip_address}</td>
                    <td className="px-4 py-3">{logAction(log.action)}</td>
                    <td className="max-w-[260px] truncate px-4 py-3 text-[#9ba5af]">{log.details?.eventName || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {logsHasMore && <button type="button" onClick={() => void loadMoreLogs()} disabled={loading} className="mt-3 rounded-md border border-[#525c67] px-3 py-2 text-sm text-[#c8d0d8] hover:border-sky-500 disabled:opacity-60">{loading ? 'Loading…' : 'Load older activity'}</button>}
      </section>
    </>
  );
}

export default function AdminDashboard() {
  return <AdminLayout title="Dashboard"><DashboardContent /></AdminLayout>;
}
