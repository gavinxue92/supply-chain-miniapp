import { isLoggedIn } from '../../utils/member-session';
import { catalogApi } from '../../api/catalog';
import { getApiBaseUrl } from '../../config/environment';
import { categoryPhoto, HOME_HERO_CAPTION, HOME_HERO_IMAGE } from '../../config/home-visuals';
import { shopInfo } from '../../config/shop';
import { copyContactValue, dialContactPhone } from '../../utils/contact-actions';
import { toProductRows, type ProductRowData } from '../../utils/product';
import { createLatestRequestGuard } from '../../utils/race';

const HOME_CATEGORY_LIMIT = 4;
const FEATURED_LIMIT = 3;

interface CategoryView {
  id: number;
  name: string;
  photo: string;
  count: number;
}

Page({
  requestGuard: createLatestRequestGuard(),

  data: {
    loggedIn: false,
    statusBarHeight: 0,
    state: 'loading',
    errorMessage: '',
    heroImage: HOME_HERO_IMAGE,
    heroCaption: HOME_HERO_CAPTION,
    categories: [] as CategoryView[],
    featured: [] as ProductRowData[],
    totalCount: 0,
    wechat: shopInfo.wechat,
    phone: shopInfo.phone,
    ctaDescription: '微信同号，每天早上 6 点到晚上 8 点在线。\n发品名和数量，五分钟内回价。',
  },

  onLoad() {
    let statusBarHeight = 0;
    if (typeof wx !== 'undefined') {
      try {
        statusBarHeight = wx.getSystemInfoSync().statusBarHeight || 0;
      } catch {
        statusBarHeight = 0;
      }
    }
    this.setData({ statusBarHeight });
    void this.loadHome();
    void this.loadShop();
  },

  /** 店铺微信号由后端下发；失败时保留 config 兜底，不影响目录浏览。 */
  async loadShop(): Promise<void> {
    const result = await catalogApi.getShopInfo();
    if (result.kind === 'success') {
      this.setData({ wechat: result.data.wechat, phone: result.data.phone });
    }
  },

  onShow() {
    this.setData({ loggedIn: isLoggedIn() });
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ active: 0 });
    }
  },

  async loadHome(): Promise<void> {
    const token = this.requestGuard.begin();
    this.setData({ state: 'loading', errorMessage: '', categories: [], featured: [], totalCount: 0 });

    const result = await catalogApi.getBootstrap();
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
    const categories: CategoryView[] = tree.map((item, index) => ({
      id: item.id,
      name: item.name,
      photo: categoryPhoto(item.name, index),
      count: item.products.length,
    }));
    const totalCount = tree.reduce((sum, item) => sum + item.products.length, 0);
    const featured = toProductRows(tree[0].products, getApiBaseUrl()).slice(0, FEATURED_LIMIT);
    this.setData({
      categories,
      totalCount,
      featured,
      state: featured.length === 0 && totalCount === 0 ? 'empty' : 'ready',
    });
  },

  onRetry(): void {
    void this.loadHome();
  },

  onSearchTap(): void {
    wx.navigateTo({ url: '/pages/search/search' });
  },

  onCategoryTap(): void {
    wx.switchTab({ url: '/pages/category/category' });
  },

  onProductSelect(event: { detail: { id: number } }): void {
    wx.navigateTo({ url: `/pages/detail/detail?id=${event.detail.id}` });
  },

  onCall(): void {
    void dialContactPhone(this.data.phone).then((feedback) => {
      wx.showToast({ title: feedback.message, icon: feedback.ok ? 'success' : 'none' });
    });
  },

  onCopyWechat(): void {
    void copyContactValue(shopInfo.wechat, '微信号').then((feedback) => {
      wx.showToast({ title: feedback.message, icon: feedback.ok ? 'success' : 'none' });
    });
  },
});
