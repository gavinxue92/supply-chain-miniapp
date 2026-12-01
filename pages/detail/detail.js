"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const catalog_1 = require("../../api/catalog");
const environment_1 = require("../../config/environment");
const detail_1 = require("../../utils/detail");
const member_session_1 = require("../../utils/member-session");
const product_1 = require("../../utils/product");
const price_visibility_1 = require("../../utils/price-visibility");
const race_1 = require("../../utils/race");
function splitPrice(priceDisplay) {
    const separator = priceDisplay.indexOf('/');
    return {
        amount: separator >= 0 ? priceDisplay.slice(0, separator) : priceDisplay,
        unit: separator >= 0 ? priceDisplay.slice(separator) : '',
        showCurrency: priceDisplay !== '' && priceDisplay !== product_1.NEGOTIABLE_PRICE,
    };
}
Page({
    requestGuard: (0, race_1.createLatestRequestGuard)(),
    data: {
        productId: 0,
        state: 'loading',
        errorMessage: '',
        detail: null,
        backTop: 24,
        selectedSpecIndex: 0,
        priceAmount: '',
        priceUnit: '',
        showCurrency: true,
        loggedIn: false,
        priceMask: price_visibility_1.LOGIN_TO_VIEW_PRICE,
    },
    onLoad(options) {
        let statusBarHeight = 0;
        if (typeof wx !== 'undefined') {
            try {
                statusBarHeight = wx.getSystemInfoSync().statusBarHeight || 0;
            }
            catch {
                statusBarHeight = 0;
            }
        }
        this.setData({ productId: Number(options.id ?? 0), backTop: statusBarHeight + 12 });
        void this.loadDetail();
    },
    async loadDetail() {
        const token = this.requestGuard.begin();
        this.setData({ state: 'loading', errorMessage: '', detail: null });
        const result = await catalog_1.catalogApi.getProductDetail(this.data.productId);
        if (!this.requestGuard.isLatest(token)) {
            return;
        }
        if (result.kind === 'notFound' || result.kind === 'empty') {
            this.setData({ state: 'notFound', detail: null });
            return;
        }
        if (result.kind === 'failure') {
            this.setData({ state: 'error', errorMessage: result.message, detail: null });
            return;
        }
        const detail = (0, detail_1.toProductDetailView)(result.data, (0, environment_1.getApiBaseUrl)());
        const firstSpec = detail.specifications[0];
        const price = splitPrice(firstSpec ? firstSpec.priceDisplay : '');
        this.setData({
            state: 'ready',
            detail,
            selectedSpecIndex: 0,
            priceAmount: price.amount,
            priceUnit: price.unit,
            showCurrency: price.showCurrency,
            loggedIn: (0, member_session_1.isLoggedIn)(),
            priceMask: price_visibility_1.LOGIN_TO_VIEW_PRICE,
        });
    },
    onShow() {
        if (this.data.detail) {
            this.setData({ loggedIn: (0, member_session_1.isLoggedIn)() });
        }
    },
    onRetry() {
        void this.loadDetail();
    },
    onBack() {
        wx.navigateBack();
    },
    onSpecSelect(event) {
        const index = Number(event.currentTarget.dataset.index);
        this.setData({ selectedSpecIndex: index });
    },
    onPriceTap() {
        if (this.data.loggedIn) {
            return;
        }
        wx.navigateTo({ url: '/pages/login/login?from=detail&id=' + this.data.productId });
    },
    onContactTap() {
        if (!this.data.detail || !this.data.detail.contact) {
            wx.showToast({ title: '暂无客服信息', icon: 'none' });
            return;
        }
        wx.pageScrollTo({ selector: '#contact-card', offsetTop: -24, duration: 300 });
    },
});
