"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const member_1 = require("../../api/member");
const member_session_1 = require("../../utils/member-session");
const member_2 = require("../../utils/member");
function formatDate(value) {
    if (!value) {
        return '—';
    }
    return value.slice(0, 10);
}
Page({
    data: {
        loggedIn: false,
        member: null,
    },
    onShow() {
        if (typeof this.getTabBar === 'function' && this.getTabBar()) {
            this.getTabBar().setData({ active: 3 });
        }
        const state = (0, member_session_1.currentMemberState)();
        this.setData({
            loggedIn: state !== null,
            member: state ? {
                phone: (0, member_2.maskPhone)(state.phone),
                registeredAt: formatDate(state.registeredAt),
                lastLoginAt: formatDate(state.lastLoginAt),
            } : null,
        });
    },
    onLoginTap() {
        wx.navigateTo({ url: '/pages/login/login?from=mine' });
    },
    onRegisterTap() {
        wx.navigateTo({ url: '/pages/register/register?from=mine' });
    },
    onLogout() {
        wx.showModal({
            title: '退出登录',
            content: '退出后将无法查看价格，确认退出吗？',
            confirmText: '退出',
            success: (result) => {
                if (!result.confirm) {
                    return;
                }
                void member_1.memberApi.logout((0, member_session_1.memberCookie)());
                (0, member_session_1.clearMemberSession)();
                this.setData({ loggedIn: false, member: null });
                wx.showToast({ title: '已退出登录', icon: 'success' });
            },
        });
    },
});
