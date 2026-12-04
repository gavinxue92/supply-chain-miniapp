"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authInitialData = authInitialData;
exports.statusBarHeight = statusBarHeight;
exports.loadServicePhone = loadServicePhone;
exports.goBack = goBack;
exports.backAfterLogin = backAfterLogin;
exports.showUnavailable = showUnavailable;
exports.submitLogin = submitLogin;
exports.submitRegister = submitRegister;
const catalog_1 = require("../api/catalog");
const member_1 = require("../api/member");
const member_session_1 = require("./member-session");
function authInitialData(statusBarHeight) {
    return {
        statusBarHeight,
        phone: '',
        password: '',
        confirmPassword: '',
        submitting: false,
        errorMessage: '',
        servicePhone: '',
    };
}
function statusBarHeight() {
    try {
        return wx.getSystemInfoSync().statusBarHeight || 0;
    }
    catch {
        return 0;
    }
}
async function loadServicePhone() {
    const result = await catalog_1.catalogApi.getShopInfo();
    return result.kind === 'success' && result.data.phone ? result.data.phone : '';
}
function goBack() {
    if (getCurrentPages().length > 1) {
        wx.navigateBack();
    }
    else {
        wx.switchTab({ url: '/pages/index/index' });
    }
}
/** 登录后回原页面并立即显价：详情页带 id 返回，其余回到上一页。 */
function backAfterLogin(from, productId) {
    const pages = getCurrentPages();
    if (pages.length > 1) {
        wx.navigateBack();
        return;
    }
    if (from === 'detail' && productId) {
        wx.redirectTo({ url: `/pages/detail/detail?id=${productId}` });
        return;
    }
    wx.switchTab({ url: '/pages/index/index' });
}
function showUnavailable() {
    wx.showToast({ title: '暂未开放，敬请期待', icon: 'none' });
}
async function submitLogin(phone, password, from, productId) {
    const result = await member_1.memberApi.login(phone, password);
    if (result.kind === 'failure') {
        wx.showToast({ title: result.message, icon: 'none' });
        return false;
    }
    (0, member_session_1.saveMemberSession)(result.data.info.phone, result.data.cookie, result.data.info.registeredAt, result.data.info.lastLoginAt);
    wx.showToast({ title: '登录成功', icon: 'success' });
    backAfterLogin(from, productId);
    return true;
}
function fillPreviousPagePhone(phone) {
    const pages = getCurrentPages();
    const previous = pages[pages.length - 2];
    previous?.setData?.({ phone });
}
async function submitRegister(phone, password, from) {
    const result = await member_1.memberApi.register(phone, password);
    if (result.kind === 'failure') {
        wx.showToast({ title: result.message, icon: 'none' });
        return false;
    }
    fillPreviousPagePhone(phone);
    wx.showToast({ title: '注册成功，请登录', icon: 'success' });
    wx.navigateBack();
    return true;
}
