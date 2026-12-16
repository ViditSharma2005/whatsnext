import { dbConfigured, dbFetch } from './db';
import { ScheduledEvent } from './types';

type EventRow = {
  id: string;
  name: string;
  category: ScheduledEvent['category'];
  start_at: string;
  end_at: string;
  link: string | null;
  description: string | null;
  venue: string | null;
  organizer: string | null;
  banner: boolean;
};

function isEventRow(value: unknown): value is EventRow {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === 'string'
    && typeof row.name === 'string'
    && (row.category === 'assessment' || row.category === 'hackathon' || row.category === 'other')
    && typeof row.start_at === 'string'
    && typeof row.end_at === 'string'
    && (typeof row.link === 'string' || row.link === null)
    && (typeof row.description === 'string' || row.description === null)
    && (typeof row.venue === 'string' || row.venue === null)
    && (typeof row.organizer === 'string' || row.organizer === null)
    && typeof row.banner === 'boolean';
}

export function toScheduledEvent(row: EventRow): ScheduledEvent {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    startAt: row.start_at,
    endAt: row.end_at,
    link: row.link,
    description: row.description,
    venue: row.venue,
    organizer: row.organizer,
    banner: row.banner,
  };
}

export async function getScheduledEvents() {
  if (!dbConfigured()) return [];

  const now = new Date();
  const limit = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  try {
    const rows: unknown = await dbFetch(
      `scheduled_events?select=id,name,category,start_at,end_at,link,description,venue,organizer,banner&start_at=lte.${encodeURIComponent(limit.toISOString())}&end_at=gt.${encodeURIComponent(now.toISOString())}&order=start_at.asc`,
    );
    if (!Array.isArray(rows) || !rows.every(isEventRow)) {
      throw new Error('Supabase returned invalid scheduled-event data.');
    }
    return rows.map(toScheduledEvent);
  } catch (error) {
    console.error('Could not load scheduled events:', error);
    return [];
  }
}

export function isStoredEvent(value: unknown): value is EventRow {
  return isEventRow(value);
}
