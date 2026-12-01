import { catalogApi } from '../../api/catalog';
import { getApiBaseUrl } from '../../config/environment';
import { toProductDetailView, type ProductDetailView } from '../../utils/detail';
import { isLoggedIn } from '../../utils/member-session';
import { NEGOTIABLE_PRICE } from '../../utils/product';
import { LOGIN_TO_VIEW_PRICE } from '../../utils/price-visibility';
import { createLatestRequestGuard } from '../../utils/race';

type DetailState = 'loading' | 'ready' | 'notFound' | 'error';

interface DetailData {
  productId: number;
  state: DetailState;
  errorMessage: string;
  detail: ProductDetailView | null;
  backTop: number;
  selectedSpecIndex: number;
  priceAmount: string;
  priceUnit: string;
  showCurrency: boolean;
  loggedIn: boolean;
  priceMask: string;
}

function splitPrice(priceDisplay: string): { amount: string; unit: string; showCurrency: boolean } {
  const separator = priceDisplay.indexOf('/');
  return {
    amount: separator >= 0 ? priceDisplay.slice(0, separator) : priceDisplay,
    unit: separator >= 0 ? priceDisplay.slice(separator) : '',
    showCurrency: priceDisplay !== '' && priceDisplay !== NEGOTIABLE_PRICE,
  };
}

Page({
  requestGuard: createLatestRequestGuard(),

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
    priceMask: LOGIN_TO_VIEW_PRICE,
  } as DetailData,

  onLoad(options: Record<string, string | undefined>) {
    let statusBarHeight = 0;
    if (typeof wx !== 'undefined') {
      try {
        statusBarHeight = wx.getSystemInfoSync().statusBarHeight || 0;
      } catch {
        statusBarHeight = 0;
      }
    }
    this.setData({ productId: Number(options.id ?? 0), backTop: statusBarHeight + 12 });
    void this.loadDetail();
  },

  async loadDetail(): Promise<void> {
    const token = this.requestGuard.begin();
    this.setData({ state: 'loading', errorMessage: '', detail: null });

    const result = await catalogApi.getProductDetail(this.data.productId);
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

    const detail = toProductDetailView(result.data, getApiBaseUrl());
    const firstSpec = detail.specifications[0];
    const price = splitPrice(firstSpec ? firstSpec.priceDisplay : '');
    this.setData({
      state: 'ready',
      detail,
      selectedSpecIndex: 0,
      priceAmount: price.amount,
      priceUnit: price.unit,
      showCurrency: price.showCurrency,
      loggedIn: isLoggedIn(),
      priceMask: LOGIN_TO_VIEW_PRICE,
    });
  },

  onShow(): void {
    if (this.data.detail) {
      this.setData({ loggedIn: isLoggedIn() });
    }
  },

  onRetry(): void {
    void this.loadDetail();
  },

  onBack(): void {
    wx.navigateBack();
  },

  onSpecSelect(event: { currentTarget: { dataset: { index: number } } }): void {
    const index = Number(event.currentTarget.dataset.index);
    this.setData({ selectedSpecIndex: index });
  },

  onPriceTap(): void {
    if (this.data.loggedIn) {
      return;
    }
    wx.navigateTo({ url: '/pages/login/login?from=detail&id=' + this.data.productId });
  },

  onContactTap(): void {
    if (!this.data.detail || !this.data.detail.contact) {
      wx.showToast({ title: '暂无客服信息', icon: 'none' });
      return;
    }
    wx.pageScrollTo({ selector: '#contact-card', offsetTop: -24, duration: 300 });
  },
});
