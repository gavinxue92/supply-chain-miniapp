"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.memberApi = void 0;
exports.createMemberApi = createMemberApi;
const environment_1 = require("../config/environment");
const member_1 = require("../utils/member");
const request_1 = require("./request");
const wx_transport_1 = require("./wx-transport");
function messageOf(body, fallback) {
    if (body && typeof body === 'object' && 'message' in body) {
        const message = body.message;
        if (typeof message === 'string' && message) {
            return message;
        }
    }
    return fallback;
}
function createMemberApi(transport, baseUrl) {
    async function post(path, body) {
        return (0, request_1.writeRequest)(path, { body, baseUrl, transport });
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
                const envelope = response.body;
                if (!envelope.success || !envelope.data) {
                    return { kind: 'failure', message: messageOf(response.body, '注册失败，请稍后重试') };
                }
                return { kind: 'success', data: envelope.data };
            }
            catch {
                return { kind: 'failure', message: '网络异常，请检查网络后重试' };
            }
        },
        async login(phone, password) {
            try {
                const response = await post('/api/v1/members/login', { phone, password });
                if (response.statusCode !== 200) {
                    return { kind: 'failure', message: messageOf(response.body, '登录失败，请稍后重试') };
                }
                const envelope = response.body;
                if (!envelope.success || !envelope.data) {
                    return { kind: 'failure', message: messageOf(response.body, '登录失败，请稍后重试') };
                }
                const cookie = (0, member_1.extractSessionCookie)(response.setCookie);
                if (!cookie) {
                    return { kind: 'failure', message: '登录状态未建立，请重试' };
                }
                return { kind: 'success', data: { info: envelope.data, cookie } };
            }
            catch {
                return { kind: 'failure', message: '网络异常，请检查网络后重试' };
            }
        },
        async logout(cookie) {
            if (!cookie) {
                return;
            }
            try {
                await (0, request_1.writeRequest)('/api/v1/members/logout', {
                    body: {},
                    cookie,
                    baseUrl,
                    transport,
                });
            }
            catch {
                // 退出以本地清理为准：网络失败不阻断用户退出。
            }
        },
    };
}
exports.memberApi = createMemberApi(wx_transport_1.wxTransport, (0, environment_1.getApiBaseUrl)());
