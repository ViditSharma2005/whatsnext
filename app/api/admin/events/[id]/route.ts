import { dbConfigured, dbFetch } from '../../../../../lib/db';
import { adminAuthorizationError } from '../../../../../lib/admin-auth';
import { databaseEvent, logWithWarning, parseEventInput } from '../../../../../lib/event-input';
import { isStoredEvent, toScheduledEvent } from '../../../../../lib/scheduled-events';

export const dynamic = 'force-dynamic';

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function validId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const authError = adminAuthorizationError(request);
  if (authError) return authError;
  const { id } = await context.params;
  if (!validId(id)) return json({ error: 'Invalid event ID.' }, 400);
  if (!dbConfigured()) return json({ error: 'Database is not configured.' }, 503);

  try {
    const rows: unknown = await dbFetch(`scheduled_events?id=eq.${id}&select=*`);
    if (!Array.isArray(rows) || rows.length === 0) return json({ error: 'Event not found.' }, 404);
    if (rows.length !== 1 || !isStoredEvent(rows[0])) throw new Error('Supabase returned invalid event data.');
    return json({ event: toScheduledEvent(rows[0]) });
  } catch (error) {
    console.error('Could not load scheduled event:', error);
    return json({ error: 'Could not load the event. Check the Supabase setup.' }, 502);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const authError = adminAuthorizationError(request);
  if (authError) return authError;
  const { id } = await context.params;
  if (!validId(id)) return json({ error: 'Invalid event ID.' }, 400);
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
    const rows: unknown = await dbFetch(`scheduled_events?id=eq.${id}&select=*`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(databaseEvent(parsed.input)),
    });
    if (!Array.isArray(rows) || rows.length === 0) return json({ error: 'Event not found.' }, 404);
    if (rows.length !== 1 || !isStoredEvent(rows[0])) throw new Error('Supabase did not return the updated event.');
    const event = toScheduledEvent(rows[0]);
    const warning = await logWithWarning(request, 'event.updated', event.name, event.id);
    return json({ event, warning });
  } catch (error) {
    console.error('Could not update scheduled event:', error);
    return json({ error: 'Could not update the event. Check the Supabase setup.' }, 502);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const authError = adminAuthorizationError(request);
  if (authError) return authError;
  const { id } = await context.params;
  if (!validId(id)) return json({ error: 'Invalid event ID.' }, 400);
  if (!dbConfigured()) return json({ error: 'Database is not configured.' }, 503);

  try {
    const rows: unknown = await dbFetch(`scheduled_events?id=eq.${id}&select=id,name`, {
      method: 'DELETE',
      headers: { Prefer: 'return=representation' },
    });
    if (!Array.isArray(rows) || rows.length === 0) return json({ error: 'Event not found.' }, 404);
    if (rows.length !== 1 || typeof rows[0].id !== 'string' || typeof rows[0].name !== 'string') {
      throw new Error('Supabase returned invalid deleted-event data.');
    }
    const warning = await logWithWarning(request, 'event.deleted', rows[0].name, rows[0].id);
    return json({ deleted: true, warning });
  } catch (error) {
    console.error('Could not delete scheduled event:', error);
    return json({ error: 'Could not delete the event. Check the Supabase setup.' }, 502);
  }
}
