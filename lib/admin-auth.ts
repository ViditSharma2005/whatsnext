import { createHmac, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { dbFetch } from './db';

const SESSION_COOKIE = 'wn_admin_session';
const SESSION_SECONDS = 2 * 60 * 60;

function safeEqual(left: string, right: string) {
  const leftBytes = Buffer.from(left, 'utf8');
  const rightBytes = Buffer.from(right, 'utf8');
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

function cookieValue(request: Request) {
  const cookie = request.headers.get('cookie');
  const entry = cookie?.split(';').map(value => value.trim()).find(value => value.startsWith(`${SESSION_COOKIE}=`));
  return entry?.slice(SESSION_COOKIE.length + 1) ?? '';
}

function sessionSignature(expiresAt: string, secret: string) {
  return createHmac('sha256', secret).update(`whatsnext-admin:${expiresAt}`).digest('base64url');
}

function validSession(request: Request, secret: string) {
  const [expiresAt, signature, extra] = cookieValue(request).split('.');
  if (!expiresAt || !signature || extra || !/^\d+$/.test(expiresAt) || Number(expiresAt) <= Math.floor(Date.now() / 1000)) {
    return false;
  }
  return safeEqual(signature, sessionSignature(expiresAt, secret));
}

export function verifyAdminToken(supplied: string) {
  const expected = process.env.ADMIN_TOKEN;
  return Boolean(expected && safeEqual(supplied, expected));
}

export function isAdminAuthorized(request: Request) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return false;

  const authorization = request.headers.get('authorization');
  const supplied = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
  return verifyAdminToken(supplied) || validSession(request, expected);
}

export function adminAuthorizationError(request: Request) {
  if (!process.env.ADMIN_TOKEN) {
    return Response.json({ error: 'Admin access is not configured. Set ADMIN_TOKEN.' }, { status: 503 });
  }
  if (!isAdminAuthorized(request)) {
    return Response.json({ error: 'Admin session expired. Enter the admin token to continue.' }, { status: 401 });
  }
  return null;
}

export function createAdminSessionCookie() {
  const secret = process.env.ADMIN_TOKEN;
  if (!secret) throw new Error('ADMIN_TOKEN is not configured.');
  const expiresAt = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  const value = `${expiresAt}.${sessionSignature(expiresAt, secret)}`;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_SECONDS}${secure}`;
}

export function clearAdminSessionCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`;
}

function maskedIp(request: Request) {
  const vercelAddress = request.headers.get('x-vercel-forwarded-for');
  const forwarded = request.headers.get('x-forwarded-for') ?? '';
  const address = (vercelAddress || forwarded.split(',').pop() || '').trim();

  if (isIP(address) === 4) {
    const parts = address.split('.');
    parts[3] = '0';
    return `${parts.join('.')}/24`;
  }
  if (isIP(address) === 6) {
    const halves = address.split('::');
    const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
    const right = halves[1] ? halves[1].split(':').filter(Boolean) : [];
    const groups = [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
    return `${groups.slice(0, 4).join(':')}::/64`;
  }
  return 'unavailable';
}

export async function recordAdminLog(request: Request, action: string, details: Record<string, string> = {}) {
  await dbFetch('admin_logs', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ action, ip_address: maskedIp(request), details }),
  });
}
