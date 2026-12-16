'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { EventCategory, ScheduledEvent } from '@/lib/types';

type AdminEventFormProps = { eventId?: string };
type EventFormValues = {
  name: string;
  category: EventCategory;
  startAt: string;
  endAt: string;
  link: string;
  description: string;
  venue: string;
  organizer: string;
  banner: boolean;
};
type ApiResult = { event?: ScheduledEvent; error?: string; warning?: string };

const emptyValues: EventFormValues = {
  name: '',
  category: 'assessment',
  startAt: '',
  endAt: '',
  link: '',
  description: '',
  venue: '',
  organizer: '',
  banner: false,
};

const fieldClass = 'mt-1.5 w-full rounded-md border border-[#525c67] bg-[#1e1e1e] px-3 py-2.5 text-sm text-[#e5e5e5] outline-none focus:border-sky-500';

function toLocalInputValue(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function AdminEventForm({ eventId }: AdminEventFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<EventFormValues>(emptyValues);
  const [loading, setLoading] = useState(Boolean(eventId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!eventId) return;
    fetch(`/api/admin/events/${eventId}`, { cache: 'no-store' })
      .then(async response => {
        const result = await response.json() as ApiResult;
        if (!response.ok || !result.event) throw new Error(result.error || 'Could not load the event.');
        setValues({
          name: result.event.name,
          category: result.event.category,
          startAt: toLocalInputValue(result.event.startAt),
          endAt: toLocalInputValue(result.event.endAt),
          link: result.event.link || '',
          description: result.event.description || '',
          venue: result.event.venue || '',
          organizer: result.event.organizer || '',
          banner: result.event.banner,
        });
      })
      .catch(loadError => setError(loadError instanceof Error ? loadError.message : 'Could not load the event.'))
      .finally(() => setLoading(false));
  }, [eventId]);

  function update<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setValues(current => ({ ...current, [key]: value }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    try {
      const response = await fetch(eventId ? `/api/admin/events/${eventId}` : '/api/admin/events', {
        method: eventId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          startAt: new Date(values.startAt).toISOString(),
          endAt: new Date(values.endAt).toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        }),
      });
      const result = await response.json() as ApiResult;
      if (!response.ok) throw new Error(result.error || 'Could not save the event.');
      if (result.warning) setNotice(result.warning);
      else router.push('/Admin');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save the event.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-[#a3a3a3]">Loading event…</p>;

  return (
    <form onSubmit={save} className="space-y-5 rounded-xl border border-[#404040] bg-[#252526] p-4 sm:p-6" data-surface="card">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium sm:col-span-2">
          Event name
          <input className={fieldClass} value={values.name} onChange={event => update('name', event.target.value)} maxLength={120} required />
        </label>
        <label className="text-sm font-medium">
          Category
          <select className={fieldClass} value={values.category} onChange={event => update('category', event.target.value as EventCategory)}>
            <option value="assessment">Assessment</option>
            <option value="hackathon">Hackathon</option>
            <option value="other">Other</option>
          </select>
        </label>
        <div className="flex items-end">
          <label className="flex items-center gap-3 rounded-md border border-[#525c67] px-3 py-2.5 text-sm">
            <input type="checkbox" checked={values.banner} onChange={event => update('banner', event.target.checked)} className="h-4 w-4 accent-sky-600" />
            Show this event in the homepage banner
          </label>
        </div>
        <label className="text-sm font-medium">
          Start date and time
          <input type="datetime-local" className={fieldClass} value={values.startAt} onChange={event => update('startAt', event.target.value)} required />
        </label>
        <label className="text-sm font-medium">
          End date and time
          <input type="datetime-local" className={fieldClass} value={values.endAt} onChange={event => update('endAt', event.target.value)} required />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          Event link <span className="font-normal text-[#9ba5af]">(optional)</span>
          <input type="url" className={fieldClass} value={values.link} onChange={event => update('link', event.target.value)} placeholder="https://…" />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          Description <span className="font-normal text-[#9ba5af]">(optional)</span>
          <textarea className={`${fieldClass} min-h-24 resize-y`} value={values.description} onChange={event => update('description', event.target.value)} maxLength={2000} />
        </label>
        <label className="text-sm font-medium">
          Venue or location <span className="font-normal text-[#9ba5af]">(optional)</span>
          <input className={fieldClass} value={values.venue} onChange={event => update('venue', event.target.value)} maxLength={200} />
        </label>
        <label className="text-sm font-medium">
          Organizer <span className="font-normal text-[#9ba5af]">(optional)</span>
          <input className={fieldClass} value={values.organizer} onChange={event => update('organizer', event.target.value)} maxLength={200} />
        </label>
      </div>
      <p className="text-xs text-[#9ba5af]">
        Enter times in your current time zone ({Intl.DateTimeFormat().resolvedOptions().timeZone || 'local time'}). Visitors see them in their own time zone.
      </p>
      {error && <p role="alert" className="rounded-md border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">{error}</p>}
      {notice && <p role="status" className="rounded-md border border-amber-700 bg-amber-950/30 p-3 text-sm text-amber-200">{notice} <a href="/Admin" className="underline">Return to dashboard</a></p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={saving} className="rounded-md bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-600 disabled:opacity-60">
          {saving ? 'Saving…' : eventId ? 'Save changes' : 'Create event'}
        </button>
        <a href="/Admin" className="rounded-md border border-[#525c67] px-5 py-2.5 text-sm text-[#c8d0d8] hover:border-sky-500">Cancel</a>
      </div>
    </form>
  );
}
