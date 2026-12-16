import { getScheduledEvents } from '../../../lib/scheduled-events';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json({ events: await getScheduledEvents() }, { headers: { 'Cache-Control': 'no-store' } });
}
