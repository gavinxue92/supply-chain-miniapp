import {
  authInitialData,
  goBack,
  loadServicePhone,
  showUnavailable,
  statusBarHeight,
  submitLogin,
} from '../../utils/auth-page';

interface LoginData {
  statusBarHeight: number;
  phone: string;
  password: string;
  submitting: boolean;
  servicePhone: string;
  from: string;
  productId: string;
}

Page({
  data: {
    ...authInitialData(statusBarHeight()),
    from: '',
    productId: '',
  } as LoginData,

  onLoad(options: Record<string, string | undefined>) {
    this.setData({
      from: options.from ?? '',
      productId: options.id ?? '',
    });
    void this.loadPhone();
  },

  async loadPhone(): Promise<void> {
    const servicePhone = await loadServicePhone();
    this.setData({ servicePhone });
  },

  onBack(): void {
    goBack();
  },

  onPhoneInput(event: { detail: { value: string } }): void {
    this.setData({ phone: event.detail.value });
  },

  onPasswordInput(event: { detail: { value: string } }): void {
    this.setData({ password: event.detail.value });
  },

  async onSubmit(): Promise<void> {
    if (this.data.submitting) {
      return;
    }
    const phone = this.data.phone.trim();
    if (!/^1[3-9][0-9]{9}$/.test(phone)) {
      wx.showToast({ title: '请输入有效的手机号', icon: 'none' });
      return;
    }
    if (this.data.password.length < 6) {
      wx.showToast({ title: '密码至少 6 位', icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    await submitLogin(phone, this.data.password, this.data.from || undefined, this.data.productId || undefined);
    this.setData({ submitting: false });
  },

  onRegisterTap(): void {
    const params: string[] = [];
    if (this.data.from) {
      params.push(`from=${encodeURIComponent(this.data.from)}`);
    }
    const phone = this.data.phone.trim();
    if (phone) {
      params.push(`phone=${encodeURIComponent(phone)}`);
    }
    const query = params.length ? `?${params.join('&')}` : '';
    wx.navigateTo({ url: `/pages/register/register${query}` });
  },

  onAgreementTap(): void {
    showUnavailable();
  },

  onVerifyCodeTap(): void {
    showUnavailable();
  },

  onOneTapLogin(): void {
    showUnavailable();
  },

  onCallService(): void {
    if (!this.data.servicePhone) {
      return;
    }
    wx.makePhoneCall({ phoneNumber: this.data.servicePhone });
  },
});
