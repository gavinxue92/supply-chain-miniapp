"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const member_session_1 = require("../../utils/member-session");
const catalog_1 = require("../../api/catalog");
const environment_1 = require("../../config/environment");
const home_visuals_1 = require("../../config/home-visuals");
const shop_1 = require("../../config/shop");
const contact_actions_1 = require("../../utils/contact-actions");
const product_1 = require("../../utils/product");
const race_1 = require("../../utils/race");
const HOME_CATEGORY_LIMIT = 4;
const FEATURED_LIMIT = 3;
Page({
    requestGuard: (0, race_1.createLatestRequestGuard)(),
    data: {
        loggedIn: false,
        statusBarHeight: 0,
        state: 'loading',
        errorMessage: '',
        heroImage: home_visuals_1.HOME_HERO_IMAGE,
        heroCaption: home_visuals_1.HOME_HERO_CAPTION,
        categories: [],
        featured: [],
        totalCount: 0,
        wechat: shop_1.shopInfo.wechat,
        phone: shop_1.shopInfo.phone,
        ctaDescription: '微信同号，每天早上 6 点到晚上 8 点在线。\n发品名和数量，五分钟内回价。',
    },
    onLoad() {
        let statusBarHeight = 0;
        if (typeof wx !== 'undefined') {
            try {
                statusBarHeight = wx.getSystemInfoSync().statusBarHeight || 0;
            }
            catch {
                statusBarHeight = 0;
            }
        }
        this.setData({ statusBarHeight });
        void this.loadHome();
        void this.loadShop();
    },
    /** 店铺微信号由后端下发；失败时保留 config 兜底，不影响目录浏览。 */
    async loadShop() {
        const result = await catalog_1.catalogApi.getShopInfo();
        if (result.kind === 'success') {
            this.setData({ wechat: result.data.wechat, phone: result.data.phone });
        }
    },
    onShow() {
        this.setData({ loggedIn: (0, member_session_1.isLoggedIn)() });
        if (typeof this.getTabBar === 'function' && this.getTabBar()) {
            this.getTabBar().setData({ active: 0 });
        }
    },
    async loadHome() {
        const token = this.requestGuard.begin();
        this.setData({ state: 'loading', errorMessage: '', categories: [], featured: [], totalCount: 0 });
        const result = await catalog_1.catalogApi.getBootstrap();
        if (!this.requestGuard.isLatest(token)) {
            return;
        }
        if (result.kind !== 'success' || result.data.length === 0) {
            this.setData({
                state: result.kind === 'failure' ? 'error' : 'empty',
                errorMessage: result.kind === 'failure' ? result.message : '',
            });
            return;
        }
        const tree = result.data.slice(0, HOME_CATEGORY_LIMIT);
        const categories = tree.map((item, index) => ({
            id: item.id,
            name: item.name,
            photo: (0, home_visuals_1.categoryPhoto)(item.name, index),
            count: item.products.length,
        }));
        const totalCount = tree.reduce((sum, item) => sum + item.products.length, 0);
        const featured = (0, product_1.toProductRows)(tree[0].products, (0, environment_1.getApiBaseUrl)()).slice(0, FEATURED_LIMIT);
        this.setData({
            categories,
            totalCount,
            featured,
            state: featured.length === 0 && totalCount === 0 ? 'empty' : 'ready',
        });
    },
    onRetry() {
        void this.loadHome();
    },
    onSearchTap() {
        wx.navigateTo({ url: '/pages/search/search' });
    },
    onCategoryTap() {
        wx.switchTab({ url: '/pages/category/category' });
    },
    onProductSelect(event) {
        wx.navigateTo({ url: `/pages/detail/detail?id=${event.detail.id}` });
    },
    onCall() {
        void (0, contact_actions_1.dialContactPhone)(this.data.phone).then((feedback) => {
            wx.showToast({ title: feedback.message, icon: feedback.ok ? 'success' : 'none' });
        });
    },
    onCopyWechat() {
        void (0, contact_actions_1.copyContactValue)(shop_1.shopInfo.wechat, '微信号').then((feedback) => {
            wx.showToast({ title: feedback.message, icon: feedback.ok ? 'success' : 'none' });
        });
    },
});
