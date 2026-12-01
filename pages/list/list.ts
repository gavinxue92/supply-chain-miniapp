import { isLoggedIn } from '../../utils/member-session';
import { catalogApi } from '../../api/catalog';
import { getApiBaseUrl } from '../../config/environment';
import { shopInfo } from '../../config/shop';
import type { ProductPage, PublicProductSummary, SortKey } from '../../types/catalog';
import { toFirstLevelCategories } from '../../utils/category';
import { copyContactValue } from '../../utils/contact-actions';
import { toProductRows, type ProductRowData } from '../../utils/product';
import { createLatestRequestGuard } from '../../utils/race';
import type { ApiResult } from '../../utils/result';

type ListState = 'loading' | 'ready' | 'empty' | 'error';

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: 'default', label: '综合' },
  { key: 'price', label: '价格' },
  { key: 'latest', label: '最新' },
];
const PAGE_SIZE = 20;

Page({
  requestGuard: createLatestRequestGuard(),
  categoryId: 0,
  page: 1,
  total: 0,
  loadingMore: false,

  data: {
    loggedIn: false,
    statusBarHeight: 0,
    categoryName: '',
    state: 'loading' as ListState,
    errorMessage: '',
    sortOptions: SORT_OPTIONS,
    activeSort: 'default' as SortKey,
    totalCount: 0,
    hasMore: false,
    visibleProducts: [] as ProductRowData[],
  },

  onShow() {
    this.setData({ loggedIn: isLoggedIn() });
  },

  onLoad(options: Record<string, string | undefined>) {
    let statusBarHeight = 0;
    if (typeof wx !== 'undefined') {
      try {
        statusBarHeight = wx.getSystemInfoSync().statusBarHeight || 0;
      } catch {
        statusBarHeight = 0;
      }
    }
    this.categoryId = Number(options.categoryId ?? options.id ?? 0);
    this.setData({ statusBarHeight });
    void this.loadCategoryName();
    void this.loadProducts();
  },

  async loadCategoryName(): Promise<void> {
    const result = await catalogApi.getCategoryTree();
    if (result.kind !== 'success') {
      return;
    }
    const match = toFirstLevelCategories(result.data).find((item) => item.id === this.categoryId);
    if (match) {
      this.setData({ categoryName: match.name });
    }
  },

  async loadProducts(): Promise<void> {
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

    const result = await catalogApi.getCategoryProducts(this.categoryId, {
      page: 1,
      pageSize: PAGE_SIZE,
      sort: this.data.activeSort,
    });
    if (!this.requestGuard.isLatest(token)) {
      return;
    }
    this.applyPage(result, false);
  },

  applyPage(result: ApiResult<ProductPage>, append: boolean): void {
    if (result.kind === 'failure' || result.kind === 'notFound') {
      this.setData({
        state: 'error',
        errorMessage: result.kind === 'failure' ? result.message : '分类不存在或已下架',
      });
      return;
    }
    if (result.kind === 'empty') {
      if (!append) this.setData({ state: 'empty', totalCount: 0, hasMore: false, visibleProducts: [] });
      return;
    }
    const items = toProductRows(result.data.items, getApiBaseUrl());
    this.total = result.data.total;
    const visible = append ? [...this.data.visibleProducts, ...items] : items;
    this.setData({
      state: visible.length === 0 ? 'empty' : 'ready',
      totalCount: this.total,
      visibleProducts: visible,
      hasMore: visible.length < this.total,
    });
  },

  onRetry(): void {
    void this.loadProducts();
  },

  onSortSelect(event: { currentTarget: { dataset: { key: SortKey } } }): void {
    const mode = event.currentTarget.dataset.key;
    if (mode === this.data.activeSort) {
      return;
    }
    this.setData({ activeSort: mode });
    void this.loadProducts();
  },

  async onReachBottom(): Promise<void> {
    if (this.data.state !== 'ready' || !this.data.hasMore || this.loadingMore) {
      return;
    }
    this.loadingMore = true;
    const token = this.requestGuard.begin();
    const nextPage = this.page + 1;
    const result = await catalogApi.getCategoryProducts(this.categoryId, {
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

  onBack(): void {
    wx.navigateBack();
  },

  onProductSelect(event: { detail: { id: number } }): void {
    wx.navigateTo({ url: `/pages/detail/detail?id=${event.detail.id}` });
  },

  onAskTap(): void {
    void copyContactValue(shopInfo.wechat, '微信号').then((feedback) => {
      wx.showToast({ title: feedback.message, icon: 'none' });
    });
  },
});
