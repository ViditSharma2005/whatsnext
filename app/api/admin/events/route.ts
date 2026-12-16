import { dbConfigured, dbFetch } from '../../../../lib/db';
import { adminAuthorizationError } from '../../../../lib/admin-auth';
import { databaseEvent, logWithWarning, parseEventInput } from '../../../../lib/event-input';
import { isStoredEvent, toScheduledEvent } from '../../../../lib/scheduled-events';

export const dynamic = 'force-dynamic';

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const authError = adminAuthorizationError(request);
  if (authError) return authError;
  if (!dbConfigured()) return json({ error: 'Database is not configured.' }, 503);

  try {
    const rows: unknown = await dbFetch(
      `scheduled_events?select=id,name,category,start_at,end_at,link,description,venue,organizer,banner,purge_after,created_at,updated_at&purge_after=gt.${encodeURIComponent(new Date().toISOString())}&order=start_at.asc`,
    );
    if (!Array.isArray(rows) || !rows.every(isStoredEvent)) throw new Error('Supabase returned invalid scheduled-event data.');
    return json({ events: rows.map(toScheduledEvent) });
  } catch (error) {
    console.error('Could not load scheduled events for admin:', error);
    return json({ error: 'Could not load scheduled events. Check the Supabase setup.' }, 502);
  }
}

export async function POST(request: Request) {
  const authError = adminAuthorizationError(request);
  if (authError) return authError;
  if (!dbConfigured()) return json({ error: 'Database is not configured.' }, 503);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request body.' }, 400);
  }
  const parsed = parseEventInput(body);
  if (!parsed.input) return json({ error: parsed.error }, 400);

  try {
    const rows: unknown = await dbFetch('scheduled_events?select=*', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(databaseEvent(parsed.input)),
    });
    if (!Array.isArray(rows) || rows.length !== 1 || !isStoredEvent(rows[0])) {
      throw new Error('Supabase did not return the created event.');
    }
    const event = toScheduledEvent(rows[0]);
    const warning = await logWithWarning(request, 'event.created', event.name, event.id);
    return json({ event, warning });
  } catch (error) {
    console.error('Could not create scheduled event:', error);
    return json({ error: 'Could not create the event. Check the Supabase setup.' }, 502);
  }
}
