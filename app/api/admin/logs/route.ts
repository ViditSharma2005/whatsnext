import { dbConfigured, dbFetch } from '../../../../lib/db';
import { adminAuthorizationError } from '../../../../lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const authError = adminAuthorizationError(request);
  if (authError) return authError;
  if (!dbConfigured()) return Response.json({ error: 'Database is not configured.' }, { status: 503 });
  const rawOffset = new URL(request.url).searchParams.get('offset') ?? '0';
  const offset = Number(rawOffset);
  if (!Number.isSafeInteger(offset) || offset < 0) {
    return Response.json({ error: 'Log offset must be a non-negative integer.' }, { status: 400 });
  }

  try {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const logs: unknown = await dbFetch(
      `admin_logs?select=id,created_at,action,ip_address,details&created_at=gte.${encodeURIComponent(since)}&order=created_at.desc&limit=100&offset=${offset}`,
    );
    if (!Array.isArray(logs)) throw new Error('Supabase returned invalid admin log data.');
    return Response.json({ logs, hasMore: logs.length === 100 }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Could not load admin logs:', error);
    return Response.json({ error: 'Could not load admin logs. Check the Supabase setup.' }, { status: 502 });
  }
}
