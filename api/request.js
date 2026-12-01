"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRequestClient = createRequestClient;
exports.writeRequest = writeRequest;
const result_1 = require("../utils/result");
/** 传输层可注入；页面只拿到归一化后的结果，不接触状态码与原始响应。 */
function createRequestClient(transport, baseUrl) {
    return async function request(path) {
        try {
            const response = await transport({ url: `${baseUrl}${path}`, method: 'GET' });
            return (0, result_1.normalizeApiResult)(response.statusCode, response.data);
        }
        catch {
            return { kind: 'failure', message: '网络异常，请检查网络后重试' };
        }
    };
}
/** 写请求统一走这里：带可选 Cookie，并把 Set-Cookie 原样回传，不吞状态码。 */
async function writeRequest(path, options) {
    const header = { 'Content-Type': 'application/json' };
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
        setCookie: values.filter((value) => typeof value === 'string'),
    };
}
