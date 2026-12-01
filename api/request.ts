import { normalizeApiResult, type ApiResult } from '../utils/result';

export type HttpMethod = 'GET' | 'POST';

export interface HttpRequestOptions {
  url: string;
  method: HttpMethod;
  body?: unknown;
  header?: Record<string, string>;
}

export interface HttpResponse {
  statusCode: number;
  data: unknown;
  header?: Record<string, string | string[] | undefined>;
}

export type RequestTransport = (options: HttpRequestOptions) => Promise<HttpResponse>;
export type RequestClient = <T>(path: string) => Promise<ApiResult<T>>;

/** 传输层可注入；页面只拿到归一化后的结果，不接触状态码与原始响应。 */
export function createRequestClient(transport: RequestTransport, baseUrl: string): RequestClient {
  return async function request<T>(path: string): Promise<ApiResult<T>> {
    try {
      const response = await transport({ url: `${baseUrl}${path}`, method: 'GET' });
      return normalizeApiResult<T>(response.statusCode, response.data);
    } catch {
      return { kind: 'failure', message: '网络异常，请检查网络后重试' };
    }
  };
}

export interface WriteRequestOptions {
  body: unknown;
  cookie?: string;
  baseUrl: string;
  transport: RequestTransport;
}

export interface WriteResponse {
  statusCode: number;
  body: unknown;
  setCookie: string[];
}

/** 写请求统一走这里：带可选 Cookie，并把 Set-Cookie 原样回传，不吞状态码。 */
export async function writeRequest(path: string, options: WriteRequestOptions): Promise<WriteResponse> {
  const header: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.cookie) {
    header.Cookie = options.cookie;
  }
  const response = await options.transport({
    url: `${options.baseUrl}${path}`,
    method: 'POST',
    body: options.body,
    header,
  });
  const raw = response.header?.['Set-Cookie'] ?? response.header?.['set-cookie'];
  const values = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return {
    statusCode: response.statusCode,
    body: response.data,
    setCookie: values.filter((value): value is string => typeof value === 'string'),
  };
}
