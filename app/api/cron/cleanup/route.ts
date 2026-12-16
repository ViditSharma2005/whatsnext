import { timingSafeEqual } from 'node:crypto';
import { dbConfigured, dbFetch } from '../../../../lib/db';

export const dynamic = 'force-dynamic';

function authorized(request: Request) {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  const authorization = request.headers.get('authorization') ?? '';
  const supplied = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  const expectedBytes = Buffer.from(expected, 'utf8');
  const suppliedBytes = Buffer.from(supplied, 'utf8');
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes);
}

export async function GET(request: Request) {
  if (!process.env.CRON_SECRET) {
    return Response.json({ error: 'Cleanup is not configured. Set CRON_SECRET.' }, { status: 503 });
  }
  if (!authorized(request)) return Response.json({ error: 'Unauthorized.' }, { status: 401 });
  if (!dbConfigured()) return Response.json({ error: 'Database is not configured.' }, { status: 503 });

  try {
    const now = new Date().toISOString();
    const logCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    await dbFetch(`scheduled_events?purge_after=lte.${encodeURIComponent(now)}`, { method: 'DELETE' });
    await dbFetch(`admin_logs?created_at=lt.${encodeURIComponent(logCutoff)}`, { method: 'DELETE' });
    return Response.json({ cleaned: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Could not clean up expired events and admin logs:', error);
    return Response.json({ error: 'Cleanup failed. Check the Supabase setup.' }, { status: 502 });
  }
}
