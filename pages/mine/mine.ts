import { memberApi } from '../../api/member';
import { clearMemberSession, currentMemberState, memberCookie } from '../../utils/member-session';
import { maskPhone } from '../../utils/member';

interface MemberView {
  phone: string;
  registeredAt: string;
  lastLoginAt: string;
}

interface MineData {
  loggedIn: boolean;
  member: MemberView | null;
}

function formatDate(value: string | null): string {
  if (!value) {
    return '—';
  }
  return value.slice(0, 10);
}

Page({
  data: {
    loggedIn: false,
    member: null,
  } as MineData,

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ active: 3 });
    }
    const state = currentMemberState();
    this.setData({
      loggedIn: state !== null,
      member: state ? {
        phone: maskPhone(state.phone),
        registeredAt: formatDate(state.registeredAt),
        lastLoginAt: formatDate(state.lastLoginAt),
      } : null,
    });
  },

  onLoginTap(): void {
    wx.navigateTo({ url: '/pages/login/login?from=mine' });
  },

  onRegisterTap(): void {
    wx.navigateTo({ url: '/pages/register/register?from=mine' });
  },

  onLogout(): void {
    wx.showModal({
      title: '退出登录',
      content: '退出后将无法查看价格，确认退出吗？',
      confirmText: '退出',
      success: (result) => {
        if (!result.confirm) {
          return;
        }
        void memberApi.logout(memberCookie());
        clearMemberSession();
        this.setData({ loggedIn: false, member: null });
        wx.showToast({ title: '已退出登录', icon: 'success' });
      },
    });
  },
});
