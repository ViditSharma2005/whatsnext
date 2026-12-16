import Board from '@/components/Board';
import { getContests } from '@/lib/contests';
import { getQuotes } from '@/lib/quotes';
import { getScheduledEvents } from '@/lib/scheduled-events';
export const dynamic = 'force-dynamic';
export default async function Home() { const [contests, quotes, events] = await Promise.all([getContests(),getQuotes(),getScheduledEvents()]); return <Board initialContests={contests} initialQuotes={quotes} initialEvents={events}/>; }
