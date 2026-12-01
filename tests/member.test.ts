import { describe, expect, it } from 'vitest';
import { extractSessionCookie, isMemberLoggedIn, makeMemberState, maskPhone, MEMBER_SESSION_TTL_MS } from '../utils/member';
import { LOGIN_TO_VIEW_PRICE, priceText } from '../utils/price-visibility';

describe('会员本地状态', () => {
  it('手机号按大陆 11 位脱敏', () => {
    expect(maskPhone('13800006688')).toBe('138 **** 6688');
    expect(maskPhone('123')).toBe('123');
  });

  it('从 Set-Cookie 中提取会员会话', () => {
    const cookies = [
      'XSRF-TOKEN=abc; Path=/api/v1',
      'MEMBER_SESSION=token123; Path=/api/v1; HttpOnly; Max-Age=604800',
    ];
    expect(extractSessionCookie(cookies)).toBe('MEMBER_SESSION=token123');
    expect(extractSessionCookie(undefined)).toBe('');
  });

  it('登录态 7 天内有效，超过则失效', () => {
    const now = 1_700_000_000_000;
    const state = makeMemberState('13800006688', 'MEMBER_SESSION=t', '2026-11-30', null, now);
    expect(isMemberLoggedIn(state, now + MEMBER_SESSION_TTL_MS - 1)).toBe(true);
    expect(isMemberLoggedIn(state, now + MEMBER_SESSION_TTL_MS)).toBe(false);
    expect(isMemberLoggedIn(null, now)).toBe(false);
    expect(isMemberLoggedIn({ ...state, sessionCookie: '' }, now)).toBe(false);
  });
});

describe('价格遮罩', () => {
  it('未登录一律显示登录查看价格，登录后原样显示', () => {
    expect(priceText('¥20.00', false)).toBe(LOGIN_TO_VIEW_PRICE);
    expect(priceText('面议', false)).toBe(LOGIN_TO_VIEW_PRICE);
    expect(priceText('¥20.00', true)).toBe('¥20.00');
    expect(priceText('面议', true)).toBe('面议');
  });
});
