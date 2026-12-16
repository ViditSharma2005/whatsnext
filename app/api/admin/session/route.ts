import { dbConfigured } from '../../../../lib/db';
import {
  adminAuthorizationError,
  clearAdminSessionCookie,
  createAdminSessionCookie,
  isAdminAuthorized,
  recordAdminLog,
  verifyAdminToken,
} from '../../../../lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!process.env.ADMIN_TOKEN) {
    return Response.json({ error: 'Admin access is not configured. Set ADMIN_TOKEN.' }, { status: 503 });
  }
  return Response.json(
    { authenticated: isAdminAuthorized(request) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: Request) {
  if (!process.env.ADMIN_TOKEN) {
    return Response.json({ error: 'Admin access is not configured. Set ADMIN_TOKEN.' }, { status: 503 });
  }
  if (!dbConfigured()) {
    return Response.json({ error: 'Database is not configured. Admin login logging requires Supabase.' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  if (typeof body !== 'object' || body === null || !('token' in body) || typeof body.token !== 'string') {
    return Response.json({ error: 'An admin token is required.' }, { status: 400 });
  }
  if (!verifyAdminToken(body.token)) {
    return Response.json({ error: 'Invalid admin token.' }, { status: 401 });
  }

  try {
    await recordAdminLog(request, 'login');
    return Response.json(
      { authenticated: true },
      { headers: { 'Cache-Control': 'no-store', 'Set-Cookie': createAdminSessionCookie() } },
    );
  } catch (error) {
    console.error('Could not record admin login:', error);
    return Response.json({ error: 'Could not record the admin login. Check the Supabase admin_logs table.' }, { status: 502 });
  }
}

export async function DELETE() {
  return Response.json(
    { authenticated: false },
    { headers: { 'Cache-Control': 'no-store', 'Set-Cookie': clearAdminSessionCookie() } },
  );
}
