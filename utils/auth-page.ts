import { catalogApi } from '../api/catalog';
import { memberApi } from '../api/member';
import { saveMemberSession } from './member-session';

export interface AuthFormData {
  statusBarHeight: number;
  phone: string;
  password: string;
  confirmPassword: string;
  submitting: boolean;
  errorMessage: string;
  servicePhone: string;
}

export function authInitialData(statusBarHeight: number): AuthFormData {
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

export function statusBarHeight(): number {
  try {
    return wx.getSystemInfoSync().statusBarHeight || 0;
  } catch {
    return 0;
  }
}

export async function loadServicePhone(): Promise<string> {
  const result = await catalogApi.getShopInfo();
  return result.kind === 'success' && result.data.phone ? result.data.phone : '';
}

export function goBack(): void {
  if (getCurrentPages().length > 1) {
    wx.navigateBack();
  } else {
    wx.switchTab({ url: '/pages/index/index' });
  }
}

/** 登录后回原页面并立即显价：详情页带 id 返回，其余回到上一页。 */
export function backAfterLogin(from: string | undefined, productId: string | undefined): void {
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

export function showUnavailable(): void {
  wx.showToast({ title: '暂未开放，敬请期待', icon: 'none' });
}

export async function submitLogin(phone: string, password: string, from?: string, productId?: string): Promise<boolean> {
  const result = await memberApi.login(phone, password);
  if (result.kind === 'failure') {
    wx.showToast({ title: result.message, icon: 'none' });
    return false;
  }
  saveMemberSession(
    result.data.info.phone,
    result.data.cookie,
    result.data.info.registeredAt,
    result.data.info.lastLoginAt,
  );
  wx.showToast({ title: '登录成功', icon: 'success' });
  backAfterLogin(from, productId);
  return true;
}

function fillPreviousPagePhone(phone: string): void {
  const pages = getCurrentPages();
  const previous = pages[pages.length - 2] as
    | { setData?: (data: Record<string, string>) => void }
    | undefined;
  previous?.setData?.({ phone });
}

export async function submitRegister(phone: string, password: string, from?: string): Promise<boolean> {
  const result = await memberApi.register(phone, password);
  if (result.kind === 'failure') {
    wx.showToast({ title: result.message, icon: 'none' });
    return false;
  }
  fillPreviousPagePhone(phone);
  wx.showToast({ title: '注册成功，请登录', icon: 'success' });
  wx.navigateBack();
  return true;
}
