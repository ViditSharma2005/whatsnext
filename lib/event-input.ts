import { EventCategory } from './types';
import { recordAdminLog } from './admin-auth';

export type EventInput = {
  name: string;
  category: EventCategory;
  startAt: string;
  endAt: string;
  link: string | null;
  description: string | null;
  venue: string | null;
  organizer: string | null;
  banner: boolean;
  timeZone: string;
};

export function parseEventInput(value: unknown): { input?: EventInput; error?: string } {
  if (typeof value !== 'object' || value === null) return { error: 'Event details are required.' };
  const body = value as Record<string, unknown>;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const category = body.category;
  const startAt = body.startAt;
  const endAt = body.endAt;
  const timeZone = body.timeZone;

  if (!name || name.length > 120) return { error: 'Event name is required and must be 120 characters or fewer.' };
  if (category !== 'assessment' && category !== 'hackathon' && category !== 'other') {
    return { error: 'Choose Assessment, Hackathon, or Other as the event category.' };
  }
  if (typeof startAt !== 'string' || !Number.isFinite(Date.parse(startAt))) {
    return { error: 'A valid event start date and time are required.' };
  }
  if (typeof endAt !== 'string' || !Number.isFinite(Date.parse(endAt)) || Date.parse(endAt) <= Date.parse(startAt)) {
    return { error: 'The event end must be later than its start.' };
  }
  if (Date.parse(endAt) <= Date.now()) return { error: 'The event end must be in the future.' };
  if (typeof timeZone !== 'string' || !timeZone) return { error: 'The event time zone is required.' };
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
  } catch {
    return { error: 'Choose a valid time zone.' };
  }

  const link = typeof body.link === 'string' ? body.link.trim() : '';
  if (link) {
    try {
      const url = new URL(link);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return { error: 'Event links must use http or https.' };
    } catch {
      return { error: 'Enter a valid event URL or leave the link blank.' };
    }
  }

  const optionalText = (key: string, maxLength: number) => {
    const text = typeof body[key] === 'string' ? body[key].trim() : '';
    return text ? text.slice(0, maxLength) : null;
  };

  return {
    input: {
      name,
      category,
      startAt: new Date(startAt).toISOString(),
      endAt: new Date(endAt).toISOString(),
      link: link || null,
      description: optionalText('description', 2000),
      venue: optionalText('venue', 200),
      organizer: optionalText('organizer', 200),
      banner: body.banner === true,
      timeZone,
    },
  };
}

export function weekEndInTimeZone(value: string, timeZone: string) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(new Date(value));
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find(item => item.type === type)?.value);
  const year = part('year');
  const month = part('month');
  const day = part('day');
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const sunday = new Date(Date.UTC(year, month - 1, day + ((7 - dayOfWeek) % 7)));
  const target = {
    year: sunday.getUTCFullYear(),
    month: sunday.getUTCMonth() + 1,
    day: sunday.getUTCDate(),
    hour: 23,
    minute: 59,
    second: 59,
  };
  let guess = Date.UTC(target.year, target.month - 1, target.day, target.hour, target.minute, target.second, 999);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const localParts = formatter.formatToParts(new Date(guess));
    const local = (type: Intl.DateTimeFormatPartTypes) => Number(localParts.find(item => item.type === type)?.value);
    const representedAsUtc = Date.UTC(local('year'), local('month') - 1, local('day'), local('hour'), local('minute'), local('second'), 999);
    const difference = Date.UTC(target.year, target.month - 1, target.day, target.hour, target.minute, target.second, 999) - representedAsUtc;
    if (difference === 0) break;
    guess += difference;
  }
  return new Date(guess).toISOString();
}

export function databaseEvent(input: EventInput) {
  return {
    name: input.name,
    category: input.category,
    start_at: input.startAt,
    end_at: input.endAt,
    link: input.link,
    description: input.description,
    venue: input.venue,
    organizer: input.organizer,
    banner: input.banner,
    purge_after: weekEndInTimeZone(input.endAt, input.timeZone),
    updated_at: new Date().toISOString(),
  };
}

export async function logWithWarning(request: Request, action: string, name: string, id: string) {
  try {
    await recordAdminLog(request, action, { eventId: id, eventName: name });
    return undefined;
  } catch (error) {
    console.error(`Event was saved but the ${action} audit log could not be recorded:`, error);
    return 'The event was saved, but its audit log could not be recorded.';
  }
}
