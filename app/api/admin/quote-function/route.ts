import { dbConfigured, dbExactCount, dbFetch } from '../../../../lib/db';
import { adminAuthorizationError, recordAdminLog } from '../../../../lib/admin-auth';

export const dynamic = 'force-dynamic';

type QuoteGenerationControl = {
  enabled: boolean;
  updated_at: string;
};

function isControlRow(value: unknown): value is QuoteGenerationControl {
  return typeof value === 'object'
    && value !== null
    && 'enabled' in value
    && typeof value.enabled === 'boolean'
    && 'updated_at' in value
    && typeof value.updated_at === 'string';
}

function isToggleBody(value: unknown): value is { enabled: boolean } {
  return typeof value === 'object'
    && value !== null
    && 'enabled' in value
    && typeof value.enabled === 'boolean';
}

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function getStatus() {
  const controls: unknown = await dbFetch('quote_generation_control?id=eq.1&select=enabled,updated_at');
  if (!Array.isArray(controls) || controls.length !== 1 || !isControlRow(controls[0])) {
    throw new Error('Quote generation control row is missing or invalid.');
  }
  const quoteCount = await dbExactCount('quotes?select=id&limit=1');
  return {
    enabled: controls[0].enabled,
    updatedAt: controls[0].updated_at,
    quoteCount,
  };
}

export async function GET(request: Request) {
  const authError = adminAuthorizationError(request);
  if (authError) return authError;
  if (!dbConfigured()) return json({ error: 'Database is not configured.' }, 503);

  try {
    return json(await getStatus());
  } catch (error) {
    console.error('Could not load quote generation settings:', error);
    return json({ error: 'Could not load quote settings and count. Check the Supabase setup.' }, 502);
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
  if (!isToggleBody(body)) return json({ error: 'A boolean enabled value is required.' }, 400);

  try {
    const updated: unknown = await dbFetch('quote_generation_control?id=eq.1&select=enabled,updated_at', {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ enabled: body.enabled, updated_at: new Date().toISOString() }),
    });
    if (!Array.isArray(updated) || updated.length !== 1 || !isControlRow(updated[0])) {
      throw new Error('Quote generation control row is missing or was not updated.');
    }
    const quoteCount = await dbExactCount('quotes?select=id&limit=1');
    let warning: string | undefined;
    try {
      await recordAdminLog(request, body.enabled ? 'quote_engine.enabled' : 'quote_engine.disabled');
    } catch (error) {
      console.error('Quote engine setting changed but the audit log could not be recorded:', error);
      warning = 'The quote setting changed, but its audit log could not be recorded.';
    }
    return json({
      enabled: updated[0].enabled,
      updatedAt: updated[0].updated_at,
      quoteCount,
      warning,
    });
  } catch (error) {
    console.error('Could not update quote generation settings:', error);
    return json({ error: 'Could not update or verify quote settings. Check the Supabase setup.' }, 502);
  }
}
