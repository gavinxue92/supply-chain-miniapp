"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_page_1 = require("../../utils/auth-page");
Page({
    data: {
        ...(0, auth_page_1.authInitialData)((0, auth_page_1.statusBarHeight)()),
        from: '',
        productId: '',
    },
    onLoad(options) {
        this.setData({
            from: options.from ?? '',
            productId: options.id ?? '',
        });
        void this.loadPhone();
    },
    async loadPhone() {
        const servicePhone = await (0, auth_page_1.loadServicePhone)();
        this.setData({ servicePhone });
    },
    onBack() {
        (0, auth_page_1.goBack)();
    },
    onPhoneInput(event) {
        this.setData({ phone: event.detail.value });
    },
    onPasswordInput(event) {
        this.setData({ password: event.detail.value });
    },
    async onSubmit() {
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
        await (0, auth_page_1.submitLogin)(phone, this.data.password, this.data.from || undefined, this.data.productId || undefined);
        this.setData({ submitting: false });
    },
    onRegisterTap() {
        const params = [];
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
    onAgreementTap() {
        (0, auth_page_1.showUnavailable)();
    },
    onVerifyCodeTap() {
        (0, auth_page_1.showUnavailable)();
    },
    onOneTapLogin() {
        (0, auth_page_1.showUnavailable)();
    },
    onCallService() {
        if (!this.data.servicePhone) {
            return;
        }
        wx.makePhoneCall({ phoneNumber: this.data.servicePhone });
    },
});
