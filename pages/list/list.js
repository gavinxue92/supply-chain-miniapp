"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const catalog_1 = require("../../api/catalog");
const environment_1 = require("../../config/environment");
const shop_1 = require("../../config/shop");
const category_1 = require("../../utils/category");
const contact_actions_1 = require("../../utils/contact-actions");
const product_1 = require("../../utils/product");
const race_1 = require("../../utils/race");
const url_1 = require("../../utils/url");
const SORT_OPTIONS = [
    { key: 'default', label: '综合' },
    { key: 'price', label: '价格' },
    { key: 'latest', label: '最新' },
];
const PAGE_SIZE = 20;
function toRowViews(products) {
    const baseUrl = (0, environment_1.getApiBaseUrl)();
    return products.map((product) => {
        const specs = product.specifications ?? [];
        const priceDisplay = specs.length > 0 ? specs[0].priceDisplay : '';
        return {
            id: product.id,
            imageUrl: (0, url_1.resolveImageUrl)(product.mainImageUrl, baseUrl),
            name: product.name,
            specSummary: specs.map((spec) => spec.name).join('/'),
            priceDisplay,
            showCurrency: priceDisplay !== '' && priceDisplay !== product_1.NEGOTIABLE_PRICE,
        };
    });
}
Page({
    requestGuard: (0, race_1.createLatestRequestGuard)(),
    categoryId: 0,
    page: 1,
    total: 0,
    loadingMore: false,
    data: {
        statusBarHeight: 0,
        categoryName: '',
        state: 'loading',
        errorMessage: '',
        sortOptions: SORT_OPTIONS,
        activeSort: 'default',
        totalCount: 0,
        hasMore: false,
        visibleProducts: [],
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
        this.categoryId = Number(options.categoryId ?? options.id ?? 0);
        this.setData({ statusBarHeight });
        void this.loadCategoryName();
        void this.loadProducts();
    },
    async loadCategoryName() {
        const result = await catalog_1.catalogApi.getCategoryTree();
        if (result.kind !== 'success') {
            return;
        }
        const match = (0, category_1.toFirstLevelCategories)(result.data).find((item) => item.id === this.categoryId);
        if (match) {
            this.setData({ categoryName: match.name });
        }
    },
    async loadProducts() {
        const token = this.requestGuard.begin();
        this.page = 1;
        this.total = 0;
        this.loadingMore = false;
        this.setData({
            state: 'loading',
            errorMessage: '',
            totalCount: 0,
            hasMore: false,
            visibleProducts: [],
        });
        const result = await catalog_1.catalogApi.getCategoryProducts(this.categoryId, {
            page: 1,
            pageSize: PAGE_SIZE,
            sort: this.data.activeSort,
        });
        if (!this.requestGuard.isLatest(token)) {
            return;
        }
        this.applyPage(result, false);
    },
    applyPage(result, append) {
        if (result.kind === 'failure' || result.kind === 'notFound') {
            this.setData({
                state: 'error',
                errorMessage: result.kind === 'failure' ? result.message : '分类不存在或已下架',
            });
            return;
        }
        if (result.kind === 'empty') {
            if (!append)
                this.setData({ state: 'empty', totalCount: 0, hasMore: false, visibleProducts: [] });
            return;
        }
        const items = toRowViews(result.data.items);
        this.total = result.data.total;
        const visible = append ? [...this.data.visibleProducts, ...items] : items;
        this.setData({
            state: visible.length === 0 ? 'empty' : 'ready',
            totalCount: this.total,
            visibleProducts: visible,
            hasMore: visible.length < this.total,
        });
    },
    onRetry() {
        void this.loadProducts();
    },
    onSortSelect(event) {
        const mode = event.currentTarget.dataset.key;
        if (mode === this.data.activeSort) {
            return;
        }
        this.setData({ activeSort: mode });
        void this.loadProducts();
    },
    async onReachBottom() {
        if (this.data.state !== 'ready' || !this.data.hasMore || this.loadingMore) {
            return;
        }
        this.loadingMore = true;
        const token = this.requestGuard.begin();
        const nextPage = this.page + 1;
        const result = await catalog_1.catalogApi.getCategoryProducts(this.categoryId, {
            page: nextPage,
            pageSize: PAGE_SIZE,
            sort: this.data.activeSort,
        });
        this.loadingMore = false;
        if (!this.requestGuard.isLatest(token)) {
            return;
        }
        this.page = nextPage;
        this.applyPage(result, true);
    },
    onBack() {
        wx.navigateBack();
    },
    onProductSelect(event) {
        wx.navigateTo({ url: `/pages/detail/detail?id=${event.detail.id}` });
    },
    onAskTap() {
        void (0, contact_actions_1.copyContactValue)(shop_1.shopInfo.wechat, '微信号').then((feedback) => {
            wx.showToast({ title: feedback.message, icon: 'none' });
        });
    },
});
