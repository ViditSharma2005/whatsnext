export type Platform = 'leetcode' | 'codechef' | 'codeforces' | 'atcoder';
export type Contest = { id:string; platform:Platform; name:string; url:string; startTime:string; endTime:string; durationMin:number };
export type ContestResponse = { contests:Contest[]; failed:Platform[]; fetchedAt:string; stale:boolean; notes:string[] };
export type Quote = { id:string; text:string; upvotes:number; downvotes:number };
export type EventCategory = 'assessment' | 'hackathon' | 'other';
export type ScheduledEvent = {
  id: string;
  name: string;
  category: EventCategory;
  startAt: string;
  endAt: string;
  link: string | null;
  description: string | null;
  venue: string | null;
  organizer: string | null;
  banner: boolean;
};
