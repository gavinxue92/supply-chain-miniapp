export const MEMBER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const MEMBER_STATE_KEY = 'memberState';

export interface MemberState {
  phone: string;
  sessionCookie: string;
  registeredAt: string;
  lastLoginAt: string | null;
  savedAt: number;
}

export type StoredValue = string | undefined;

export function isMemberLoggedIn(state: MemberState | null, now: number): boolean {
  if (!state || !state.sessionCookie) {
    return false;
  }
  return now - state.savedAt < MEMBER_SESSION_TTL_MS;
}

export function maskPhone(phone: string): string {
  if (!/^1[3-9][0-9]{9}$/.test(phone)) {
    return phone;
  }
  return `${phone.slice(0, 3)} **** ${phone.slice(7)}`;
}

export function extractSessionCookie(setCookie: StoredValue[] | undefined): string {
  if (!setCookie) {
    return '';
  }
  const raw = setCookie.find((value) => value && value.startsWith('MEMBER_SESSION='));
  if (!raw) {
    return '';
  }
  return raw.split(';', 1)[0];
}

export function readMemberState(read: (key: string) => StoredValue): MemberState | null {
  const raw = read(MEMBER_STATE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<MemberState>;
    if (typeof parsed.phone !== 'string' || typeof parsed.sessionCookie !== 'string'
        || typeof parsed.savedAt !== 'number') {
      return null;
    }
    return {
      phone: parsed.phone,
      sessionCookie: parsed.sessionCookie,
      registeredAt: typeof parsed.registeredAt === 'string' ? parsed.registeredAt : '',
      lastLoginAt: typeof parsed.lastLoginAt === 'string' ? parsed.lastLoginAt : null,
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function makeMemberState(
  phone: string,
  sessionCookie: string,
  registeredAt: string,
  lastLoginAt: string | null,
  now: number,
): MemberState {
  return { phone, sessionCookie, registeredAt, lastLoginAt, savedAt: now };
}
