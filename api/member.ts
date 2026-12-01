import { getApiBaseUrl } from '../config/environment';
import { extractSessionCookie } from '../utils/member';
import { writeRequest, type RequestTransport } from './request';
import { wxTransport } from './wx-transport';

interface Envelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface MemberInfo {
  id?: number;
  phone: string;
  active?: boolean;
  registeredAt: string;
  lastLoginAt: string | null;
}

export type MemberResult<T> =
  | { kind: 'success'; data: T }
  | { kind: 'failure'; message: string };

export interface MemberApi {
  register(phone: string, password: string): Promise<MemberResult<MemberInfo>>;
  login(phone: string, password: string): Promise<MemberResult<{ info: MemberInfo; cookie: string }>>;
  logout(cookie: string): Promise<void>;
}

function messageOf(body: unknown, fallback: string): string {
  if (body && typeof body === 'object' && 'message' in body) {
    const message = (body as { message?: unknown }).message;
    if (typeof message === 'string' && message) {
      return message;
    }
  }
  return fallback;
}

export function createMemberApi(transport: RequestTransport, baseUrl: string): MemberApi {
  async function post(path: string, body: unknown) {
    return writeRequest(path, { body, baseUrl, transport });
  }

  return {
    async register(phone, password) {
      try {
        const response = await post('/api/v1/members/register', {
          phone,
          password,
          confirmPassword: password,
        });
        if (response.statusCode !== 201) {
          return { kind: 'failure', message: messageOf(response.body, '注册失败，请稍后重试') };
        }
        const envelope = response.body as Envelope<MemberInfo>;
        if (!envelope.success || !envelope.data) {
          return { kind: 'failure', message: messageOf(response.body, '注册失败，请稍后重试') };
        }
        return { kind: 'success', data: envelope.data };
      } catch {
        return { kind: 'failure', message: '网络异常，请检查网络后重试' };
      }
    },

    async login(phone, password) {
      try {
        const response = await post('/api/v1/members/login', { phone, password });
        if (response.statusCode !== 200) {
          return { kind: 'failure', message: messageOf(response.body, '登录失败，请稍后重试') };
        }
        const envelope = response.body as Envelope<MemberInfo>;
        if (!envelope.success || !envelope.data) {
          return { kind: 'failure', message: messageOf(response.body, '登录失败，请稍后重试') };
        }
        const cookie = extractSessionCookie(response.setCookie);
        if (!cookie) {
          return { kind: 'failure', message: '登录状态未建立，请重试' };
        }
        return { kind: 'success', data: { info: envelope.data, cookie } };
      } catch {
        return { kind: 'failure', message: '网络异常，请检查网络后重试' };
      }
    },

    async logout(cookie) {
      if (!cookie) {
        return;
      }
      try {
        await writeRequest('/api/v1/members/logout', {
          body: {},
          cookie,
          baseUrl,
          transport,
        });
      } catch {
        // 退出以本地清理为准：网络失败不阻断用户退出。
      }
    },
  };
}

export const memberApi: MemberApi = createMemberApi(wxTransport, getApiBaseUrl());
