"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_page_1 = require("../../utils/auth-page");
Page({
    data: {
        ...(0, auth_page_1.authInitialData)((0, auth_page_1.statusBarHeight)()),
        from: '',
    },
    onLoad(options) {
        this.setData({
            from: options.from ?? '',
            phone: options.phone ?? '',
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
    onConfirmInput(event) {
        this.setData({ confirmPassword: event.detail.value });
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
        if (!/^[0-9]{6,}$/.test(this.data.password)) {
            wx.showToast({ title: '密码需 6 位以上数字', icon: 'none' });
            return;
        }
        if (this.data.password !== this.data.confirmPassword) {
            wx.showToast({ title: '两次输入的密码不一致', icon: 'none' });
            return;
        }
        this.setData({ submitting: true });
        await (0, auth_page_1.submitRegister)(phone, this.data.password, this.data.from || undefined);
        this.setData({ submitting: false });
    },
    onLoginTap() {
        wx.navigateBack();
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
