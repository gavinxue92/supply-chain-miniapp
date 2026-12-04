import {
  authInitialData,
  goBack,
  loadServicePhone,
  showUnavailable,
  statusBarHeight,
  submitRegister,
} from '../../utils/auth-page';

interface RegisterData {
  statusBarHeight: number;
  phone: string;
  password: string;
  confirmPassword: string;
  submitting: boolean;
  servicePhone: string;
  from: string;
}

Page({
  data: {
    ...authInitialData(statusBarHeight()),
    from: '',
  } as RegisterData,

  onLoad(options: Record<string, string | undefined>) {
    this.setData({
      from: options.from ?? '',
      phone: options.phone ?? '',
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

  onConfirmInput(event: { detail: { value: string } }): void {
    this.setData({ confirmPassword: event.detail.value });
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
    if (!/^[0-9]{6,}$/.test(this.data.password)) {
      wx.showToast({ title: '密码需 6 位以上数字', icon: 'none' });
      return;
    }
    if (this.data.password !== this.data.confirmPassword) {
      wx.showToast({ title: '两次输入的密码不一致', icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    await submitRegister(phone, this.data.password, this.data.from || undefined);
    this.setData({ submitting: false });
  },

  onLoginTap(): void {
    wx.navigateBack();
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
