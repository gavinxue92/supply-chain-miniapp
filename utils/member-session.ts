import { MEMBER_STATE_KEY, isMemberLoggedIn, makeMemberState, readMemberState, type MemberState } from './member';

function storageRead(key: string): string | undefined {
  if (typeof wx === 'undefined') {
    return undefined;
  }
  try {
    return wx.getStorageSync(key) as string | undefined;
  } catch {
    return undefined;
  }
}

function storageWrite(key: string, value: string): void {
  if (typeof wx === 'undefined') {
    return;
  }
  try {
    wx.setStorageSync(key, value);
  } catch {
    // 存储不可用时降级为本次会话未登录，不抛错到页面。
  }
}

export function currentMemberState(now: number = Date.now()): MemberState | null {
  const state = readMemberState(storageRead);
  return isMemberLoggedIn(state, now) ? state : null;
}

export function isLoggedIn(now: number = Date.now()): boolean {
  return currentMemberState(now) !== null;
}

export function saveMemberSession(
  phone: string,
  cookie: string,
  registeredAt: string,
  lastLoginAt: string | null,
): void {
  const state = makeMemberState(phone, cookie, registeredAt, lastLoginAt, Date.now());
  storageWrite(MEMBER_STATE_KEY, JSON.stringify(state));
}

export function clearMemberSession(): void {
  if (typeof wx === 'undefined') {
    return;
  }
  try {
    wx.removeStorageSync(MEMBER_STATE_KEY);
  } catch {
    // 忽略清理失败，页面仍按未登录展示。
  }
}

export function memberCookie(): string {
  return currentMemberState()?.sessionCookie ?? '';
}
