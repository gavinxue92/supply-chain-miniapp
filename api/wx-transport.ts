import type { HttpRequestOptions, HttpResponse, RequestTransport } from './request';

export const wxTransport: RequestTransport = (options: HttpRequestOptions): Promise<HttpResponse> =>
  new Promise((resolve, reject) => {
    wx.request({
      url: options.url,
      method: options.method,
      data: options.body as Record<string, unknown> | undefined,
      header: options.header,
      success: (response) => {
        resolve({
          statusCode: response.statusCode,
          data: response.data as unknown,
          header: response.header as Record<string, string | string[] | undefined>,
        });
      },
      fail: (error) => {
        reject(error);
      },
    });
  });
