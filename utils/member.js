"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MEMBER_STATE_KEY = exports.MEMBER_SESSION_TTL_MS = void 0;
exports.isMemberLoggedIn = isMemberLoggedIn;
exports.maskPhone = maskPhone;
exports.extractSessionCookie = extractSessionCookie;
exports.readMemberState = readMemberState;
exports.makeMemberState = makeMemberState;
exports.MEMBER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
exports.MEMBER_STATE_KEY = 'memberState';
function isMemberLoggedIn(state, now) {
    if (!state || !state.sessionCookie) {
        return false;
    }
    return now - state.savedAt < exports.MEMBER_SESSION_TTL_MS;
}
function maskPhone(phone) {
    if (!/^1[3-9][0-9]{9}$/.test(phone)) {
        return phone;
    }
    return `${phone.slice(0, 3)} **** ${phone.slice(7)}`;
}
function extractSessionCookie(setCookie) {
    if (!setCookie) {
        return '';
    }
    const raw = setCookie.find((value) => value && value.startsWith('MEMBER_SESSION='));
    if (!raw) {
        return '';
    }
    return raw.split(';', 1)[0];
}
function readMemberState(read) {
    const raw = read(exports.MEMBER_STATE_KEY);
    if (!raw) {
        return null;
    }
    try {
        const parsed = JSON.parse(raw);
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
    }
    catch {
        return null;
    }
}
function makeMemberState(phone, sessionCookie, registeredAt, lastLoginAt, now) {
    return { phone, sessionCookie, registeredAt, lastLoginAt, savedAt: now };
}
