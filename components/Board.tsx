'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, CalendarDays, Clock3, Moon, Radio, Sun } from 'lucide-react';
import { Lottie } from 'lottie-react';
import { Contest, ContestResponse, Platform, Quote, ScheduledEvent } from '@/lib/types';
import { platformList, platforms } from '@/lib/platforms';
import liveWaveAnimation from './live-wave.json';
import loadingAnimation from './loading.json';

type QuoteData = { quotes: Quote[]; votingEnabled: boolean };
const fmt = (d: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(undefined, options).format(d);
const time = (d: Date) => fmt(d, { hour: 'numeric', minute: '2-digit', hour12: true });
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
function countdown(ms: number) { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(s % 60).padStart(2, '0')}s`; }
function duration(min: number) { if (min % 60 === 0) return `${min / 60} ${min === 60 ? 'hr' : 'hrs'}`; if (min > 60) return `${Math.floor(min / 60)}h ${min % 60}m`; return `${min} min`; }
function dateRange(a: Date, b: Date) { const monthA = fmt(a, { month: 'short' }), monthB = fmt(b, { month: 'short' }); return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? `${a.getDate()} – ${b.getDate()} ${monthB}` : `${a.getDate()} ${monthA} – ${b.getDate()} ${monthB}${a.getFullYear() !== b.getFullYear() ? ` ${b.getFullYear()}` : ''}`; }
function relative(s: string, now: Date) { const min = Math.max(0, Math.floor((now.getTime() - Date.parse(s)) / 60000)); return min < 1 ? 'just now' : min < 60 ? `${min} min ago` : min < 1440 ? `${Math.floor(min / 60)} hr ago` : `${Math.floor(min / 1440)}d ago`; }
function weekDays(now: Date) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return x; }); }
const label = 'text-[10px] font-medium uppercase tracking-[0.14em] text-[#929aa4]';
function contestLink(contest: Contest, now: Date) {
  if (contest.platform !== 'codeforces') return contest.url;
  try {
    const url = new URL(contest.url);
    const match = url.pathname.match(/^\/contests?\/(\d+)\/?$/);
    if (!['codeforces.com', 'www.codeforces.com'].includes(url.hostname) || !match) return contest.url;
    // Codeforces redirects /contest/<id> to its homepage before the round starts.
    // Its public /contests/<id> detail page is available in advance.
    return `https://codeforces.com/${Date.parse(contest.startTime) > now.getTime() ? 'contests' : 'contest'}/${match[1]}`;
  } catch { return contest.url; }
}
function Chip({ contest, now, mobile = false }: { contest: Contest; now: Date; mobile?: boolean }) {
  const p = platforms[contest.platform];
  const suffix = contest.platform === 'leetcode' ? (/biweekly/i.test(contest.name) ? ' Biweekly' : /weekly/i.test(contest.name) ? ' Weekly' : '') : '';
  const division = contest.platform === 'codeforces' ? contest.name.match(/Div\.?\s*\d+(?:\s*\+\s*Div\.?\s*\d+)*/i)?.[0] : undefined;
  return <a data-platform={contest.platform} title={contest.name} aria-label={`${contest.name}, ${time(new Date(contest.startTime))}`} href={contestLink(contest, now)} target="_blank" rel="noopener noreferrer" className={`contest-link group flex min-w-0 ${mobile ? 'items-center gap-2' : 'flex-col gap-1'} rounded-md border px-2.5 py-2 text-xs leading-tight transition-colors hover:brightness-125 ${p.color}`}><span className="min-w-0 font-medium">{p.name}{division ? ` ${division}` : mobile ? suffix : ''}</span><span className={`${mobile ? 'ml-auto whitespace-nowrap' : 'whitespace-nowrap'} opacity-90`}>{time(new Date(contest.startTime))}</span></a>;
}
function EventChip({ event, mobile = false }: { event: ScheduledEvent; mobile?: boolean }) {
  const content = <><span className="event-name min-w-0 font-medium">{event.name}</span><span className={`${mobile ? 'ml-auto whitespace-nowrap' : 'whitespace-nowrap'} opacity-90`}>{time(new Date(event.startAt))}</span></>;
  const className = `event-chip flex min-w-0 ${mobile ? 'items-center gap-2' : 'flex-col gap-1'} rounded-md border px-2.5 py-2 text-xs leading-tight transition-colors`;
  return event.link
    ? <a href={event.link} target="_blank" rel="noopener noreferrer" title={`${event.name} · ${event.category}`} className={className}>{content}</a>
    : <div title={`${event.name} · ${event.category}`} className={className}>{content}</div>;
}
function Skeleton() {
  return <div aria-label="Loading contest calendar" className="mx-auto max-w-[1280px] px-4 py-5 sm:px-8 lg:px-12"><div className="h-14 animate-pulse rounded-lg bg-[#252526]" /><div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3"><div className="h-48 animate-pulse rounded-xl bg-[#252526]" /><div className="h-48 animate-pulse rounded-xl bg-[#252526]" /></div><div className="mt-3 h-24 animate-pulse rounded-xl bg-[#252526]" /><div className="mt-8 h-64 animate-pulse rounded-xl bg-[#252526]" /></div>;
}
function useMotionAllowed() {
  const [motionAllowed, setMotionAllowed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotionPreference = () => setMotionAllowed(!preference.matches);
    updateMotionPreference();
    preference.addEventListener('change', updateMotionPreference);
    return () => preference.removeEventListener('change', updateMotionPreference);
  }, []);

  return motionAllowed;
}
function LiveStatusIndicator() {
  const motionAllowed = useMotionAllowed();

  return motionAllowed
    ? <Lottie aria-hidden="true" src={liveWaveAnimation} loop autoplay className="h-6 w-6 shrink-0" />
    : <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#55baff]" />;
}
function FooterLoadingAnimation() {
  const motionAllowed = useMotionAllowed();

  return motionAllowed
    ? <div className="mt-4 flex justify-center pb-4"><Lottie aria-hidden="true" src={loadingAnimation} loop autoplay className="h-24 w-32 sm:h-[120px] sm:w-[160px]" /></div>
    : null;
}
export default function Board({ initialContests, initialQuotes, initialEvents }: { initialContests: ContestResponse; initialQuotes: QuoteData; initialEvents: ScheduledEvent[] }) {
  const [now, setNow] = useState<Date | null>(null);
  const [data, setData] = useState(initialContests);
  const [quoteData, setQuoteData] = useState(initialQuotes);
  const [events, setEvents] = useState(initialEvents);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);
  const motionAllowed = useMotionAllowed();
  const [quoteId, setQuoteId] = useState('');
  const [filter, setFilter] = useState<Platform | 'all'>('all');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [showCreator, setShowCreator] = useState(false);
  const [creatorHovered, setCreatorHovered] = useState(false);
  const [suppressCreatorHover, setSuppressCreatorHover] = useState(false);
  const creatorPopoverRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<1 | -1 | 0>(0);
  const [saving, setSaving] = useState(false);
  const [voteError, setVoteError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    function dismissCreator(event: PointerEvent) {
      if (event.target instanceof Node && !creatorPopoverRef.current?.contains(event.target)) {
        setShowCreator(false);
        setSuppressCreatorHover(false);
      }
    }
    function closeCreator(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setShowCreator(false);
        setSuppressCreatorHover(false);
      }
    }
    document.addEventListener('pointerdown', dismissCreator);
    document.addEventListener('keydown', closeCreator);
    return () => {
      document.removeEventListener('pointerdown', dismissCreator);
      document.removeEventListener('keydown', closeCreator);
    };
  }, []);
  useEffect(() => {
    setNow(new Date());
    try {
      const savedTheme = localStorage.getItem('wn-theme');
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme);
        document.documentElement.dataset.theme = savedTheme;
      }
    } catch (error) {
      console.error('Could not read the saved theme.', error);
    }
    const p = new URLSearchParams(window.location.search).get('platform');
    if (platformList.includes(p as Platform)) setFilter(p as Platform);
    if (initialQuotes.quotes.length) setQuoteId(initialQuotes.quotes[Math.floor(Math.random() * initialQuotes.quotes.length)].id);
    const clock = setInterval(() => setNow(new Date()), 1000);
    const refresh = setInterval(async () => { try { const r = await fetch('/api/contests'); if (r.ok) setData(await r.json()); } catch { } }, 300000);
    const qr = setInterval(async () => { try { const r = await fetch('/api/quotes'); if (r.ok) setQuoteData(await r.json()); } catch { } }, 60000);
    const er = setInterval(async () => {
      try {
        const response = await fetch('/api/events', { cache: 'no-store' });
        if (!response.ok) throw new Error('The event service returned an error.');
        const result = await response.json() as { events: ScheduledEvent[] };
        if (!Array.isArray(result.events)) throw new Error('The event service returned invalid data.');
        setEvents(result.events);
      } catch (error) {
        console.error('Could not refresh scheduled events:', error);
      }
    }, 60000);
    const pop = () => { const x = new URLSearchParams(window.location.search).get('platform'); setFilter(platformList.includes(x as Platform) ? x as Platform : 'all'); };
    window.addEventListener('popstate', pop);
    return () => { clearInterval(clock); clearInterval(refresh); clearInterval(qr); clearInterval(er); window.removeEventListener('popstate', pop); };
  }, [initialQuotes]);
  useEffect(() => { if (quoteId) { try { const n = Number(localStorage.getItem(`wn-vote-${quoteId}`)); setSelected(n === 1 ? 1 : n === -1 ? -1 : 0); } catch { } } }, [quoteId]);
  const filtered = useMemo(() => data.contests.filter(c => filter === 'all' || c.platform === filter), [data.contests, filter]);
  const currentEvents = useMemo(
    () => events.filter(event => now && Date.parse(event.endAt) > now.getTime()),
    [events, now],
  );
  const bannerEvents = useMemo(
    () => currentEvents
      .filter(event => now && event.banner && Date.parse(event.startAt) <= now.getTime() + 7 * 24 * 60 * 60 * 1000)
      .sort((a, b) => a.startAt.localeCompare(b.startAt)),
    [currentEvents, now],
  );
  useEffect(() => {
    if (bannerIndex >= bannerEvents.length) setBannerIndex(0);
  }, [bannerIndex, bannerEvents.length]);
  useEffect(() => {
    if (bannerEvents.length < 2 || bannerPaused || !motionAllowed) return;
    const rotation = setInterval(() => setBannerIndex(index => (index + 1) % bannerEvents.length), 5000);
    return () => clearInterval(rotation);
  }, [bannerEvents.length, bannerPaused, motionAllowed]);
  if (!now) return <Skeleton />;
  const days = weekDays(now);
  const eventCount = currentEvents.filter(event => days.some(day => sameDay(day, new Date(event.startAt)))).length;
  const activeBanner = bannerEvents[bannerIndex] || bannerEvents[0];
  const todayCount = filtered.filter(c => sameDay(new Date(c.startTime), now)).length;
  const live = filtered.filter(c => Date.parse(c.startTime) <= now.getTime() && now.getTime() < Date.parse(c.endTime)).sort((a, b) => a.endTime.localeCompare(b.endTime))[0];
  const laterToday = filtered.find(c => Date.parse(c.startTime) > now.getTime() && sameDay(new Date(c.startTime), now));
  const todayContest = live || laterToday;
  const next = filtered.find(c => Date.parse(c.startTime) > now.getTime());
  const quote = quoteData.quotes.find(q => q.id === quoteId) || quoteData.quotes[0];
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zoneShort = fmt(now, { timeZoneName: 'short' }).split(' ').pop() || zone;
  const weekCount = filtered.filter(c => days.some(d => sameDay(d, new Date(c.startTime)))).length;
  const totalFailure = data.failed.includes('leetcode') && data.failed.includes('codechef') && data.failed.includes('codeforces') && !data.contests.length;
  const filteredUnavailable = filter !== 'all' && data.failed.includes(filter);
  const otherFailures = data.failed.filter(p => p !== 'atcoder');
  function changeFilter(p: Platform | 'all') { setFilter(p); const url = new URL(window.location.href); if (p === 'all') url.searchParams.delete('platform'); else url.searchParams.set('platform', p); window.history.replaceState({}, '', url); }
  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    try {
      localStorage.setItem('wn-theme', nextTheme);
    } catch (error) {
      console.error('Could not save the selected theme.', error);
    }
  }
  const creatorVisible = showCreator || (creatorHovered && !suppressCreatorHover);
  function toggleCreator() {
    if (showCreator) {
      setShowCreator(false);
      setSuppressCreatorHover(true);
    } else {
      setShowCreator(true);
      setSuppressCreatorHover(false);
    }
  }
  async function refreshNow() { setRefreshing(true); try { const r = await fetch('/api/contests', { cache: 'no-store' }); if (r.ok) setData(await r.json()); } catch { } finally { setRefreshing(false); } }
  async function vote(v: 1 | -1) {
    if (!quote || saving || !quoteData.votingEnabled) return;
    const target = selected === v ? 0 : v;
    setSaving(true); setVoteError('');
    try {
      const r = await fetch('/api/vote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quoteId: quote.id, vote: target }) });
      const result = await r.json(); if (!r.ok) throw new Error(result.error);
      setSelected(target); try { localStorage.setItem(`wn-vote-${quote.id}`, String(target)); } catch { }
      setQuoteData(q => ({ ...q, quotes: q.quotes.map(item => item.id === quote.id ? { ...item, upvotes: result.upvotes, downvotes: result.downvotes } : item) }));
    } catch (e) { setVoteError(e instanceof Error ? e.message : 'Could not save your vote.'); } finally { setSaving(false); }
  }
  return <main className="min-h-screen bg-[rgb(30,30,30)] text-[#e5e5e5]">
    <div className="mx-auto max-w-[1280px] px-4 pb-6 pt-5 sm:px-8 sm:pt-8 lg:px-12">
      <header className="site-header flex flex-wrap items-center justify-start gap-x-4 gap-y-2 border-b border-[#34383d] pb-4 sm:pb-5 md:justify-between md:gap-x-3">
        <a href="/" aria-label="Whats Next home" className="order-1 shrink-0 md:order-none">
          <h1 className="flex items-center">
            <span className="sr-only">Whats Next</span>
            <img
              src="/logo.png"
              alt=""
              width={400}
              height={100}
              className="h-10 w-auto object-contain sm:h-[50px]"
              decoding="async"
            />
            <span className="brand-dots ml-1 inline-flex items-center gap-0.5 text-[24px] leading-none text-[#67b9ff] sm:text-[28px]" aria-hidden="true">
              <span className="brand-dot ">.</span>
              <span className="brand-dot">.</span>
              <span className="brand-dot">.</span>
            </span>
          </h1>
        </a>
        <div className="order-2 ml-auto flex items-center gap-2 md:ml-0 md:contents">
          <button type="button" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} className="theme-toggle flex items-center gap-1.5 px-2.5 py-2 text-[11px] transition-colors hover:border-[#569cd6] sm:text-xs md:order-4">
            {theme === 'dark' ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
          </button>
          <div className="flex items-center gap-2 rounded-md border border-[#3c424a] px-2.5 py-2 text-[11px] text-[#b3bdc8] md:order-3"><CalendarDays size={13} aria-hidden="true" />Today: {todayCount}</div>
        </div>
        <nav aria-label="Filter by platform" className="order-3 flex w-full flex-wrap items-center justify-between gap-1 sm:gap-1.5 md:order-2 md:ml-auto md:w-auto md:justify-start">{(['all', ...platformList] as const).map(p => <button key={p} onClick={() => changeFilter(p)} aria-pressed={filter === p} className={`flex-auto rounded-md border px-2 py-2 text-center text-[11px] transition-colors md:flex-none md:text-left sm:px-3.5 sm:text-xs ${filter === p ? 'border-[#3794dc] bg-[#0e639c] text-white' : 'border-none text-[#b9bec6] hover:border-[#569cd6] hover:text-white'}`}>{p === 'all' ? 'All' : platforms[p].name}</button>)}</nav>
      </header>
      {totalFailure && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#6d4232] bg-[#2a1e18] p-4 text-sm text-[#edc4aa]">Couldn&apos;t load contests. Please try again. <button onClick={refreshNow} disabled={refreshing} className="rounded-lg border border-[#8a624c] px-3 py-2 text-xs hover:bg-[#413024]">{refreshing ? 'Trying…' : 'Try again'}</button></div>}
      {activeBanner && <section
        aria-label="Important events"
        className="mt-4"
        onPointerEnter={() => setBannerPaused(true)}
        onPointerLeave={() => setBannerPaused(false)}
        onFocusCapture={() => setBannerPaused(true)}
        onBlurCapture={event => {
          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setBannerPaused(false);
        }}
      >
        <div className="event-banner rounded-xl border p-3 sm:p-4" data-surface="card" aria-live="off">
          <div className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-x-3 gap-y-3 md:grid-cols-[58px_minmax(170px,1fr)_minmax(250px,1.45fr)_auto] md:gap-x-5">
            <div className="event-date row-span-1 grid min-h-[54px] place-content-center rounded-lg border text-center md:row-span-2">
              <span className="event-date-month text-[10px] font-bold uppercase tracking-[0.08em]">{fmt(new Date(activeBanner.startAt), { month: 'short' })}</span>
              <span className="event-date-day text-[24px] font-bold leading-none">{new Date(activeBanner.startAt).getDate()}</span>
            </div>

            <div className="min-w-0 md:col-start-2 md:row-start-1">
              <h2 className="event-name break-words text-base font-semibold leading-snug sm:text-lg">{activeBanner.name}</h2>
              <span className="event-category mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold">
                {activeBanner.category === 'assessment' ? 'Assessment' : activeBanner.category === 'hackathon' ? 'Hackathon' : 'Other'}
              </span>
            </div>

            <div className="event-details col-span-2 grid grid-cols-2 gap-x-3 gap-y-2 border-t pt-3 text-xs sm:grid-cols-3 md:col-span-1 md:col-start-3 md:row-span-2 md:border-l md:border-t-0 md:pl-5 md:pt-0">
              <div className="min-w-0">
                <p className="event-detail-label text-[10px] font-semibold uppercase tracking-wide">Starts</p>
                <p className="event-detail-value mt-1 leading-snug">{fmt(new Date(activeBanner.startAt), { month: 'short', day: 'numeric' })} · {time(new Date(activeBanner.startAt))}</p>
                <p className="event-muted mt-0.5">{Date.parse(activeBanner.startAt) > now.getTime() ? `in ${countdown(Date.parse(activeBanner.startAt) - now.getTime())}` : 'Started'}</p>
              </div>
              <div className="min-w-0">
                <p className="event-detail-label text-[10px] font-semibold uppercase tracking-wide">Ends</p>
                <p className="event-detail-value mt-1 leading-snug">{fmt(new Date(activeBanner.endAt), { month: 'short', day: 'numeric' })} · {time(new Date(activeBanner.endAt))}</p>
                <p className="event-muted mt-0.5">in {countdown(Date.parse(activeBanner.endAt) - now.getTime())}</p>
              </div>
              <div className="min-w-0">
                <p className="event-detail-label text-[10px] font-semibold uppercase tracking-wide">Duration</p>
                <p className="event-detail-value mt-1 leading-snug">{duration(Math.max(0, Math.round((Date.parse(activeBanner.endAt) - Date.parse(activeBanner.startAt)) / 60000)))}</p>
                {(activeBanner.venue || activeBanner.organizer) && <p className="event-muted mt-0.5 truncate">{[activeBanner.venue, activeBanner.organizer].filter(Boolean).join(' · ')}</p>}
              </div>
            </div>

            <div className="col-span-2 flex items-center justify-between gap-3 md:col-span-1 md:col-start-4 md:row-span-2 md:flex-col md:items-end md:justify-center">
              {activeBanner.link && <a href={activeBanner.link} target="_blank" rel="noopener noreferrer" className="event-detail-link inline-flex items-center gap-1 rounded-md px-3 py-2 text-xs font-semibold">Open <ArrowUpRight size={13} aria-hidden="true" /></a>}
              {bannerEvents.length > 1 && <div className="flex items-center gap-2">
                <button type="button" aria-label="Previous event" onClick={() => setBannerIndex(index => (index - 1 + bannerEvents.length) % bannerEvents.length)} className="event-control rounded-md border p-1.5"><ArrowLeft size={14} aria-hidden="true" /></button>
                <span className="event-muted min-w-8 text-center text-xs tabular-nums">{bannerIndex + 1} / {bannerEvents.length}</span>
                <button type="button" aria-label="Next event" onClick={() => setBannerIndex(index => (index + 1) % bannerEvents.length)} className="event-control rounded-md border p-1.5"><ArrowRight size={14} aria-hidden="true" /></button>
                <div className="ml-1 flex items-center gap-1" aria-label={`Event ${bannerIndex + 1} of ${bannerEvents.length}`}>
                  {bannerEvents.map((event, index) => <button key={event.id} type="button" onClick={() => setBannerIndex(index)} aria-label={`Show event ${index + 1}: ${event.name}`} aria-current={index === bannerIndex ? 'true' : undefined} className={`event-indicator h-1.5 rounded-full transition-all ${index === bannerIndex ? 'event-indicator-active w-4' : 'w-1.5'}`} />)}
                </div>
              </div>}
            </div>
          </div>
        </div>
      </section>}
      <section aria-label="Contest overview" className="mt-4 grid grid-cols-2 items-stretch gap-2 sm:mt-5 sm:gap-3">
        <div data-surface="card" className="flex min-w-0 flex-col justify-between rounded-xl border border-[#353a40] bg-[#252526] p-3 sm:min-h-[185px] sm:p-6">
          <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className={label}>Today&apos;s status</p><p className="mt-2 text-[11px] leading-snug text-[#aeb7c1] sm:text-sm">{fmt(now, { weekday: 'short', day: 'numeric', month: 'short' })}</p></div><span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#41474f] text-[#a2adb8] sm:flex"><Radio size={16} aria-hidden="true" /></span></div>
          <div className="mt-5 min-w-0 sm:mt-7" role="status" aria-live="polite">{live ? <><div className="flex flex-wrap items-center gap-2"><span className="live-status-badge inline-flex items-center gap-1.5 rounded-md bg-[#18394a] px-2 py-1 text-[10px] font-medium text-[#83cdf5]"><LiveStatusIndicator />Live now</span><span className="break-words text-[14px] font-medium leading-snug sm:text-[18px]">{live.name}</span></div><p className="mt-2 text-[11px] leading-relaxed text-[#aab4bf] sm:text-xs">{platforms[live.platform].name} · Started {time(new Date(live.startTime))} · Ends in {Math.ceil((Date.parse(live.endTime) - now.getTime()) / 60000)}m</p></> : laterToday ? <><div className="flex flex-wrap items-center gap-2"><span className="rounded-md bg-[#18394a] px-2 py-1 text-[10px] text-[#8dccfa]">Coming today</span><span className="break-words text-[14px] font-medium leading-snug sm:text-[18px]">{laterToday.name}</span></div><p className="mt-2 text-[11px] leading-relaxed text-[#aab4bf] sm:text-xs">{platforms[laterToday.platform].name} · Starts at {time(new Date(laterToday.startTime))}</p></> : <><p className="text-[14px] font-medium leading-snug sm:text-[17px]">{filteredUnavailable ? 'Schedule unavailable' : 'No contests today'}</p><p className="mt-2 text-[11px] leading-relaxed text-[#939ca6] sm:text-xs">{filteredUnavailable ? 'Check back shortly.' : 'A little room to practice, perhaps?'}</p></>}</div>
          {todayContest && <a href={contestLink(todayContest, now)} target="_blank" rel="noopener noreferrer" className="today-contest-link mt-4 flex w-fit items-center gap-1.5 rounded-md border border-[#37566d] px-3 py-2 text-[11px] font-medium text-[#d8edff] transition-colors hover:border-[#569cd6]">Open contest <ArrowUpRight size={13} aria-hidden="true" /></a>}
        </div>
        <div data-surface="card" className="flex min-w-0 flex-col justify-between rounded-xl border border-[#353a40] bg-[#252526] p-3 sm:min-h-[185px] sm:p-6">
          <div className="flex min-w-0 items-start justify-between gap-2"><div className="min-w-0"><p className={label}>Next up</p>{next ? <><div className="mt-2 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 sm:mt-3"><h2 className="break-words text-[14px] font-medium leading-snug tracking-[-0.02em] sm:text-[19px]">{next.name}</h2><span data-platform={next.platform} className={`text-[11px] font-medium ${platforms[next.platform].text}`}>{platforms[next.platform].name}</span></div><p className="mt-2 text-[11px] leading-relaxed text-[#aab4bf] sm:text-xs">{fmt(new Date(next.startTime), { weekday: 'short', month: 'short', day: 'numeric' })} · {time(new Date(next.startTime))} · {duration(next.durationMin)}</p></> : <p className="mt-3 break-words text-[14px] leading-snug sm:text-[17px]">{filteredUnavailable ? 'Schedule unavailable' : 'No upcoming contests found'}</p>}</div><span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#41474f] text-[#a2adb8] sm:flex"><Clock3 size={16} aria-hidden="true" /></span></div>
          {next && <div className="mt-4 flex flex-wrap items-end justify-between gap-3"><div className="min-w-0"><span className="block text-[10px] uppercase tracking-[0.14em] text-[#8b959f]">Starts in</span><span aria-live="off" className="mt-1 block whitespace-nowrap text-[21px] font-medium leading-none tabular-nums tracking-[-0.04em] text-[#e7edf4] sm:text-[28px]">{countdown(Date.parse(next.startTime) - now.getTime())}</span></div><a href={contestLink(next, now)} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#4d5965] px-2 py-2 text-[11px] text-[#e5edf5] transition-colors hover:border-[#569cd6] hover:text-[#83c7ff] sm:w-auto sm:px-4 sm:py-2.5 sm:text-xs">Open contest <ArrowUpRight size={13} aria-hidden="true" /></a></div>}
        </div>
      </section>
      {quote && <section aria-label="Motivation quote" className="flex flex-col rounded-xl border border-none bg-transparent p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6"><div className="min-w-0"><p className="quote-highlight mt-2 max-w-3xl text-[14px] leading-relaxed sm:text-[16px]">“{quote.text}”</p></div><div className="flex shrink-0 items-center gap-1 self-end sm:self-center"><button onClick={() => vote(1)} disabled={!quoteData.votingEnabled || saving} aria-label="Upvote quote" aria-pressed={selected === 1} title={quoteData.votingEnabled ? 'Upvote quote' : 'Voting available after database setup'} className={`flex items-center gap-1.5 rounded-md px-2.5 py-2 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${selected === 1 ? 'bg-[#174d70] text-[#9bd5ff]' : 'text-[#aab6c0] hover:bg-[#303b45]'}`}><ArrowUp size={16} aria-hidden="true" /><span className="tabular-nums">{quote.upvotes}</span></button><span className="h-4 w-px bg-[#414a52]" /><button onClick={() => vote(-1)} disabled={!quoteData.votingEnabled || saving} aria-label="Downvote quote" aria-pressed={selected === -1} title={quoteData.votingEnabled ? 'Downvote quote' : 'Voting available after database setup'} className={`flex items-center gap-1.5 rounded-md px-2.5 py-2 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${selected === -1 ? 'bg-[#174d70] text-[#9bd5ff]' : 'text-[#aab6c0] hover:bg-[#303b45]'}`}><ArrowDown size={16} aria-hidden="true" /><span className="tabular-nums">{quote.downvotes}</span></button></div>{voteError && <p role="alert" className="text-xs text-[#ffb8a6]">{voteError}</p>}</section>}
        <div className="week-count-summary flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#929ba5]"><span className="week-count-number font-bold text-[#569cd6]">{weekCount}</span> {weekCount === 1 ? 'contest' : 'contests'}<span aria-hidden="true">·</span><span className="week-count-number font-bold text-[#c99442]">{eventCount}</span> {eventCount === 1 ? 'event' : 'events'} on the calendar this week</div>
      <section aria-label="This week's contests" className="mt-2 sm:mt-10"><div className="mb-4 flex items-end justify-between gap-3">
        <div><p className={label}>Plan your next move</p><h2 className="mt-2 text-[20px] font-medium tracking-[-0.035em] sm:text-[23px]">This week <span className="ml-1 hidden text-[12px] font-normal tracking-normal text-[#929aa4] sm:inline">/ Monday to Sunday</span></h2></div><div className="flex items-center gap-2 whitespace-nowrap text-xs text-[#b2bbc5]"><CalendarDays size={15} aria-hidden="true" className="text-[#8e9eac]" />{dateRange(days[0], days[6])}</div></div>
        <div className="hidden grid-cols-7 gap-2 md:grid">{days.map(day => { const contests = filtered.filter(c => sameDay(new Date(c.startTime), day)); const dayEvents = currentEvents.filter(event => sameDay(new Date(event.startAt), day)); const today = sameDay(day, now); return <div key={day.toISOString()} data-surface="day" data-today={today || undefined} className={`min-h-[180px] min-w-0 rounded-xl border p-3 lg:min-h-[200px] ${today ? 'border-[#3794dc] bg-[#1c2934]' : 'border-[#363b42] bg-[#222426]'}`}><div className="flex items-start justify-between"><div><p className={`text-xs ${today ? 'text-[#83c7ff]' : 'text-[#a1abb5]'}`}>{fmt(day, { weekday: 'short' })}</p><p className="mt-1 text-[20px] font-medium leading-none">{day.getDate()}</p></div>{today && <span className="h-1.5 w-1.5 rounded-full bg-[#63b8f2]" />}</div><div className="mt-5 flex flex-col gap-1.5">{dayEvents.map(event => <EventChip key={event.id} event={event} />)}{contests.length ? contests.map(c => <Chip key={c.id} contest={c} now={now} />) : !dayEvents.length && <span className="text-xs text-[#89939e]">{filteredUnavailable ? 'Unavailable' : 'None'}</span>}</div></div>; })}</div>
        <div className="md:hidden">{days.map(day => { const contests = filtered.filter(c => sameDay(new Date(c.startTime), day)); const dayEvents = currentEvents.filter(event => sameDay(new Date(event.startAt), day)); const today = sameDay(day, now); return <div key={day.toISOString()} data-surface="day" data-today={today || undefined} className={`grid grid-cols-[48px_minmax(0,1fr)] items-center gap-3 border-b border-[#363b42] px-2 py-3 ${today ? 'my-1 rounded-xl border border-[#3794dc] bg-[#1c2934]' : ''}`}><div><p className={`text-[11px] ${today ? 'text-[#83c7ff]' : 'text-[#a1abb5]'}`}>{fmt(day, { weekday: 'short' })}</p><p className="mt-0.5 text-[18px] font-medium leading-none">{day.getDate()}</p></div><div className="flex min-w-0 flex-col gap-1.5">{dayEvents.map(event => <EventChip key={event.id} event={event} mobile />)}{contests.length ? contests.map(c => <Chip key={c.id} contest={c} now={now} mobile />) : !dayEvents.length && <span className="text-xs text-[#939ca6]">{filteredUnavailable ? 'Schedule unavailable' : 'No contests'}</span>}</div></div>; })}</div>
      </section>
      <footer className="mt-8 text-[11px] leading-relaxed text-[#929ba5]">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div>
            <p>Times shown in {zoneShort} <span className="px-1.5 text-[#626c76]">·</span> Updated {relative(data.fetchedAt, now)}{data.stale ? ' · Showing saved data' : ''}</p>
            {otherFailures.length > 0 && <p className="mt-1 text-[#d5b68e]">{otherFailures.map(p => platforms[p].name).join(', ')} {otherFailures.length === 1 ? 'is' : 'are'} unavailable right now.</p>}
            {!quoteData.votingEnabled && <p className="mt-1">Quote voting will be available when the database is connected.</p>}
          </div>
          <span className="flex items-center gap-3"><a href="/Admin" className="underline decoration-[#68737e] underline-offset-2 hover:text-[#83c7ff]">Admin</a><span>data: <a href="https://clist.by/" target="_blank" rel="noopener noreferrer" className="underline decoration-[#68737e] underline-offset-2 hover:text-[#83c7ff]">CLIST</a></span></span>
        </div>
        <div className="mt-6 border-t border-[#41464c] pt-5 text-center text-xs text-[#9ca6b0]">
        <FooterLoadingAnimation />
          <p className="mx-auto max-w-3xl text-justify leading-relaxed">Whats Next brings upcoming contests from LeetCode, CodeChef, Codeforces, and AtCoder into one calendar. Check what&apos;s happening today, see what starts next, and scan the week ahead. Filter by platform, view start times in your local timezone, and open contest pages directly to plan practice and avoid missing a round. Use the daily overview to spot live events and countdowns, then use the weekly calendar to find quieter days for focused practice. Keeping schedules together makes it easier to plan ahead, follow the platforms you care about, and spend less time checking multiple sites. Registration and participation take place on each contest platform.</p>
          <p className="mt-4">By BackSpaces</p>
        </div>
      </footer>
    </div>
    
    <div ref={creatorPopoverRef} className="group fixed bottom-4 right-4 z-50" onPointerEnter={event => { if (event.pointerType === 'mouse') setCreatorHovered(true); }} onPointerLeave={event => { if (event.pointerType === 'mouse') { setCreatorHovered(false); setSuppressCreatorHover(false); } }}>
      <button type="button" aria-label="About this website" aria-expanded={creatorVisible} aria-controls="creator-credit" aria-describedby="creator-credit" onClick={toggleCreator} className="site-info-button flex h-9 w-9 items-center justify-center rounded-full border border-[#41474f] bg-[#252526] text-sm font-bold text-[#e5e5e5] shadow-lg transition-colors hover:bg-[#303b45]">i</button>
      <div id="creator-credit" role="group" aria-label="About this website" className={`site-info-tooltip absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-lg border border-[#41464c] bg-[#252526] px-3 py-2 text-xs text-[#e5e5e5] shadow-lg transition-opacity ${creatorVisible ? 'visible opacity-100' : 'invisible opacity-0'}`}>
        <span>Created by Vidit Sharma</span>
        <span className="mx-1.5 text-[#929ba5]" aria-hidden="true">·</span>
        <a href="/Admin" className="site-admin-link font-medium hover:underline">Admin panel</a>
      </div>
    </div>
  </main>;
}
