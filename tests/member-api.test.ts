import { describe, expect, it } from 'vitest';
import { createMemberApi } from '../api/member';
import type { HttpRequestOptions, HttpResponse, RequestTransport } from '../api/request';

function transport(statusCode: number, body: unknown, setCookie?: string[]): RequestTransport {
  return (options: HttpRequestOptions): Promise<HttpResponse> =>
    Promise.resolve({
      statusCode,
      data: body,
      header: setCookie ? { 'Set-Cookie': setCookie } : undefined,
    });
}

const info = {
  id: 1,
  phone: '13800001111',
  active: true,
  registeredAt: '2026-11-30T00:00:00',
  lastLoginAt: null,
};

describe('会员 API', () => {
  it('注册把后端的已注册提示透传给页面', async () => {
    const api = createMemberApi(
      transport(409, { success: false, message: '该手机号已注册，请直接登录' }),
      'http://localhost:8080',
    );
    const result = await api.register('13800001111', '123456');
    expect(result.kind).toBe('failure');
    if (result.kind === 'failure') {
      expect(result.message).toBe('该手机号已注册，请直接登录');
    }
  });

  it('注册成功返回会员信息', async () => {
    const api = createMemberApi(
      transport(201, { success: true, data: info }),
      'http://localhost:8080',
    );
    const result = await api.register('13800001111', '123456');
    expect(result.kind).toBe('success');
  });

  it('登录取回会话 Cookie', async () => {
    const api = createMemberApi(
      transport(200, { success: true, data: info }, ['MEMBER_SESSION=abc; Path=/api/v1; HttpOnly']),
      'http://localhost:8080',
    );
    const result = await api.login('13800001111', '123456');
    expect(result.kind).toBe('success');
    if (result.kind === 'success') {
      expect(result.data.cookie).toBe('MEMBER_SESSION=abc');
    }
  });

  it('登录缺少 Cookie 不视为成功', async () => {
    const api = createMemberApi(
      transport(200, { success: true, data: info }),
      'http://localhost:8080',
    );
    const result = await api.login('13800001111', '123456');
    expect(result.kind).toBe('failure');
  });

  it('未注册登录提示透传', async () => {
    const api = createMemberApi(
      transport(401, { success: false, message: '账户不存在，请注册' }),
      'http://localhost:8080',
    );
    const result = await api.login('13900001111', '123456');
    expect(result.kind).toBe('failure');
    if (result.kind === 'failure') {
      expect(result.message).toBe('账户不存在，请注册');
    }
  });

  it('密码错误提示透传', async () => {
    const api = createMemberApi(
      transport(401, { success: false, message: '密码错误' }),
      'http://localhost:8080',
    );
    const result = await api.login('13800001111', '999999');
    expect(result.kind).toBe('failure');
    if (result.kind === 'failure') {
      expect(result.message).toBe('密码错误');
    }
  });

  it('退出登录网络失败不抛错', async () => {
    const failing: RequestTransport = () => Promise.reject(new Error('offline'));
    const api = createMemberApi(failing, 'http://localhost:8080');
    await expect(api.logout('MEMBER_SESSION=abc')).resolves.toBeUndefined();
  });
});
