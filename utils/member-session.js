"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.currentMemberState = currentMemberState;
exports.isLoggedIn = isLoggedIn;
exports.saveMemberSession = saveMemberSession;
exports.clearMemberSession = clearMemberSession;
exports.memberCookie = memberCookie;
const member_1 = require("./member");
function storageRead(key) {
    if (typeof wx === 'undefined') {
        return undefined;
    }
    try {
        return wx.getStorageSync(key);
    }
    catch {
        return undefined;
    }
}
function storageWrite(key, value) {
    if (typeof wx === 'undefined') {
        return;
    }
    try {
        wx.setStorageSync(key, value);
    }
    catch {
        // 存储不可用时降级为本次会话未登录，不抛错到页面。
    }
}
function currentMemberState(now = Date.now()) {
    const state = (0, member_1.readMemberState)(storageRead);
    return (0, member_1.isMemberLoggedIn)(state, now) ? state : null;
}
function isLoggedIn(now = Date.now()) {
    return currentMemberState(now) !== null;
}
function saveMemberSession(phone, cookie, registeredAt, lastLoginAt) {
    const state = (0, member_1.makeMemberState)(phone, cookie, registeredAt, lastLoginAt, Date.now());
    storageWrite(member_1.MEMBER_STATE_KEY, JSON.stringify(state));
}
function clearMemberSession() {
    if (typeof wx === 'undefined') {
        return;
    }
    try {
        wx.removeStorageSync(member_1.MEMBER_STATE_KEY);
    }
    catch {
        // 忽略清理失败，页面仍按未登录展示。
    }
}
function memberCookie() {
    return currentMemberState()?.sessionCookie ?? '';
}
