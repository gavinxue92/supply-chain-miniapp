"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const member_session_1 = require("../../utils/member-session");
const catalog_1 = require("../../api/catalog");
const environment_1 = require("../../config/environment");
const search_1 = require("../../config/search");
const app_state_1 = require("../../utils/app-state");
const product_1 = require("../../utils/product");
const race_1 = require("../../utils/race");
const search_2 = require("../../utils/search");
const HISTORY_STORAGE_KEY = 'miniapp_search_history';
const HISTORY_LIMIT = 10;
Page({
    requestGuard: (0, race_1.createLatestRequestGuard)(),
    debouncedSearch: undefined,
    data: {
        loggedIn: false,
        keyword: '',
        submittedKeyword: '',
        state: 'idle',
        products: [],
        errorMessage: '',
        history: [],
        hotKeywords: [],
        recommended: [],
    },
    onLoad(options) {
        this.debouncedSearch = (0, search_2.debounce)((value) => {
            void this.runSearch(value);
        }, search_2.SEARCH_DEBOUNCE_MS);
        let history = [];
        try {
            const stored = wx.getStorageSync(HISTORY_STORAGE_KEY);
            if (Array.isArray(stored)) {
                history = stored.filter((item) => typeof item === 'string');
            }
        }
        catch {
            history = [];
        }
        this.setData({ history });
        const keyword = options.keyword ?? (0, app_state_1.getAppGlobalData)().searchKeyword ?? '';
        this.setData({ keyword });
        this.loadHotKeywords();
        if ((0, search_2.normalizeSearchKeyword)(keyword)) {
            void this.runSearch(keyword);
        }
        else {
            this.loadRecommended();
        }
    },
    onShow() {
        this.setData({ loggedIn: (0, member_session_1.isLoggedIn)() });
        const incoming = (0, search_2.normalizeSearchKeyword)((0, app_state_1.getAppGlobalData)().searchKeyword);
        if (incoming && incoming !== this.data.submittedKeyword) {
            this.setData({ keyword: incoming });
            void this.runSearch(incoming);
        }
    },
    onHide() {
        this.debouncedSearch?.cancel();
    },
    onUnload() {
        this.debouncedSearch?.cancel();
    },
    async runSearch(rawKeyword) {
        const keyword = (0, search_2.normalizeSearchKeyword)(rawKeyword);
        if (!keyword) {
            this.setData({ submittedKeyword: '', products: [], state: 'empty', errorMessage: '' });
            return;
        }
        const token = this.requestGuard.begin();
        this.setData({ keyword, submittedKeyword: keyword, state: 'loading', products: [], errorMessage: '' });
        (0, app_state_1.setSearchKeyword)(keyword);
        const result = await catalog_1.catalogApi.searchProducts(keyword, { page: 1, pageSize: 20 });
        if (!this.requestGuard.isLatest(token)) {
            return;
        }
        this.saveHistory(keyword);
        if (result.kind === 'success') {
            this.setData({ products: (0, product_1.toProductRows)(result.data.items, (0, environment_1.getApiBaseUrl)()), state: 'ready' });
            return;
        }
        if (result.kind === 'empty') {
            this.setData({ products: [], state: 'empty' });
            return;
        }
        this.setData({
            products: [],
            state: 'error',
            errorMessage: result.kind === 'failure' ? result.message : catalog_1.SEARCH_LOAD_FAILED_MESSAGE,
        });
    },
    /** 热词由公开接口下发；失败或空表时不显示「常搜」区，不伪造数据。 */
    loadHotKeywords() {
        void catalog_1.catalogApi.getHotKeywords().then((result) => {
            if (result.kind === 'success') {
                this.setData({ hotKeywords: result.data });
            }
        });
    },
    /** 「为你推荐」按后端 sortOrder 取前 N 个已上架产品；失败或空表时不显示该区。 */
    loadRecommended() {
        void catalog_1.catalogApi.getRecommendedProducts(search_1.RECOMMENDED_LIMIT).then((result) => {
            if (result.kind === 'success') {
                this.setData({ recommended: (0, product_1.toProductRows)(result.data, (0, environment_1.getApiBaseUrl)()) });
            }
        });
    },
    onHotTap(event) {
        this.debouncedSearch?.cancel();
        this.setData({ keyword: event.currentTarget.dataset.value });
        void this.runSearch(event.currentTarget.dataset.value);
    },
    onHistoryRemove(event) {
        const target = event.currentTarget.dataset.value;
        const history = this.data.history.filter((item) => item !== target);
        this.setData({ history });
        try {
            wx.setStorageSync(HISTORY_STORAGE_KEY, history);
        }
        catch {
            wx.showToast({ title: '搜索历史保存失败', icon: 'none' });
        }
    },
    onKeywordInput(event) {
        this.setData({ keyword: event.detail.value });
        this.debouncedSearch?.(event.detail.value);
    },
    onSearchSubmit(event) {
        this.debouncedSearch?.cancel();
        void this.runSearch(event.detail.keyword);
    },
    onClear() {
        this.debouncedSearch?.cancel();
        (0, app_state_1.setSearchKeyword)('');
        this.setData({ keyword: '', submittedKeyword: '', products: [], state: 'idle', errorMessage: '' });
    },
    saveHistory(keyword) {
        const history = [keyword, ...this.data.history.filter((item) => item !== keyword)].slice(0, HISTORY_LIMIT);
        this.setData({ history });
        try {
            wx.setStorageSync(HISTORY_STORAGE_KEY, history);
        }
        catch {
            wx.showToast({ title: '搜索历史保存失败', icon: 'none' });
        }
    },
    onHistorySelect(event) {
        this.debouncedSearch?.cancel();
        void this.runSearch(event.currentTarget.dataset.value);
    },
    onClearHistory() {
        wx.showModal({
            title: '清除搜索历史',
            content: '确定要清除全部搜索历史吗？',
            success: (result) => {
                if (!result.confirm) {
                    return;
                }
                this.setData({ history: [] });
                try {
                    wx.removeStorageSync(HISTORY_STORAGE_KEY);
                }
                catch {
                    wx.showToast({ title: '搜索历史清除失败', icon: 'none' });
                }
                wx.showToast({ title: '搜索历史已清除', icon: 'none' });
            },
        });
    },
    onRetry() {
        void this.runSearch(this.data.submittedKeyword);
    },
    /** 空态/错误态的「返回」：回到初始搜索页（常搜、历史、推荐），不跳首页。 */
    onBackToIdle() {
        this.debouncedSearch?.cancel();
        (0, app_state_1.setSearchKeyword)('');
        this.setData({
            keyword: '',
            submittedKeyword: '',
            products: [],
            state: 'idle',
            errorMessage: '',
        });
        this.loadHotKeywords();
        this.loadRecommended();
    },
    onProductSelect(event) {
        wx.navigateTo({ url: `/pages/detail/detail?id=${event.detail.id}` });
    },
});
