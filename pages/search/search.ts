import { isLoggedIn } from '../../utils/member-session';
import { catalogApi, SEARCH_LOAD_FAILED_MESSAGE } from '../../api/catalog';
import { getApiBaseUrl } from '../../config/environment';
import { RECOMMENDED_LIMIT } from '../../config/search';
import { getAppGlobalData, setSearchKeyword } from '../../utils/app-state';
import { toProductRows, type ProductRowData } from '../../utils/product';
import { createLatestRequestGuard } from '../../utils/race';
import { debounce, normalizeSearchKeyword, SEARCH_DEBOUNCE_MS, type DebouncedAction } from '../../utils/search';

type SearchState = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

const HISTORY_STORAGE_KEY = 'miniapp_search_history';
const HISTORY_LIMIT = 10;

interface SearchData {
  keyword: string;
  submittedKeyword: string;
  state: SearchState;
  products: ProductRowData[];
  errorMessage: string;
  history: string[];
  hotKeywords: string[];
  recommended: ProductRowData[];
}

Page({
  requestGuard: createLatestRequestGuard(),
  debouncedSearch: undefined as DebouncedAction<string> | undefined,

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
  } as SearchData,

  onLoad(options: Record<string, string | undefined>) {
    this.debouncedSearch = debounce<string>((value) => {
      void this.runSearch(value);
    }, SEARCH_DEBOUNCE_MS);

    let history: string[] = [];
    try {
      const stored = wx.getStorageSync(HISTORY_STORAGE_KEY);
      if (Array.isArray(stored)) {
        history = stored.filter((item): item is string => typeof item === 'string');
      }
    } catch {
      history = [];
    }
    this.setData({ history });

    const keyword = options.keyword ?? getAppGlobalData().searchKeyword ?? '';
    this.setData({ keyword });
    this.loadHotKeywords();
    if (normalizeSearchKeyword(keyword)) {
      void this.runSearch(keyword);
    } else {
      this.loadRecommended();
    }
  },

  onShow() {
    this.setData({ loggedIn: isLoggedIn() });
    const incoming = normalizeSearchKeyword(getAppGlobalData().searchKeyword);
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

  async runSearch(rawKeyword: string): Promise<void> {
    const keyword = normalizeSearchKeyword(rawKeyword);
    if (!keyword) {
      this.setData({ submittedKeyword: '', products: [], state: 'empty', errorMessage: '' });
      return;
    }

    const token = this.requestGuard.begin();
    this.setData({ keyword, submittedKeyword: keyword, state: 'loading', products: [], errorMessage: '' });
    setSearchKeyword(keyword);

    const result = await catalogApi.searchProducts(keyword, { page: 1, pageSize: 20 });
    if (!this.requestGuard.isLatest(token)) {
      return;
    }
    this.saveHistory(keyword);

    if (result.kind === 'success') {
      this.setData({ products: toProductRows(result.data.items, getApiBaseUrl()), state: 'ready' });
      return;
    }
    if (result.kind === 'empty') {
      this.setData({ products: [], state: 'empty' });
      return;
    }
    this.setData({
      products: [],
      state: 'error',
      errorMessage: result.kind === 'failure' ? result.message : SEARCH_LOAD_FAILED_MESSAGE,
    });
  },

  /** 热词由公开接口下发；失败或空表时不显示「常搜」区，不伪造数据。 */
  loadHotKeywords(): void {
    void catalogApi.getHotKeywords().then((result) => {
      if (result.kind === 'success') {
        this.setData({ hotKeywords: result.data });
      }
    });
  },

  /** 「为你推荐」按后端 sortOrder 取前 N 个已上架产品；失败或空表时不显示该区。 */
  loadRecommended(): void {
    void catalogApi.getRecommendedProducts(RECOMMENDED_LIMIT).then((result) => {
      if (result.kind === 'success') {
        this.setData({ recommended: toProductRows(result.data, getApiBaseUrl()) });
      }
    });
  },

  onHotTap(event: { currentTarget: { dataset: { value: string } } }): void {
    this.debouncedSearch?.cancel();
    this.setData({ keyword: event.currentTarget.dataset.value });
    void this.runSearch(event.currentTarget.dataset.value);
  },

  onHistoryRemove(event: { currentTarget: { dataset: { value: string } } }): void {
    const target = event.currentTarget.dataset.value;
    const history = this.data.history.filter((item) => item !== target);
    this.setData({ history });
    try {
      wx.setStorageSync(HISTORY_STORAGE_KEY, history);
    } catch {
      wx.showToast({ title: '搜索历史保存失败', icon: 'none' });
    }
  },

  onKeywordInput(event: { detail: { value: string } }): void {
    this.setData({ keyword: event.detail.value });
    this.debouncedSearch?.(event.detail.value);
  },

  onSearchSubmit(event: { detail: { keyword: string } }): void {
    this.debouncedSearch?.cancel();
    void this.runSearch(event.detail.keyword);
  },

  onClear(): void {
    this.debouncedSearch?.cancel();
    setSearchKeyword('');
    this.setData({ keyword: '', submittedKeyword: '', products: [], state: 'idle', errorMessage: '' });
  },

  saveHistory(keyword: string): void {
    const history = [keyword, ...this.data.history.filter((item) => item !== keyword)].slice(0, HISTORY_LIMIT);
    this.setData({ history });
    try {
      wx.setStorageSync(HISTORY_STORAGE_KEY, history);
    } catch {
      wx.showToast({ title: '搜索历史保存失败', icon: 'none' });
    }
  },

  onHistorySelect(event: { currentTarget: { dataset: { value: string } } }): void {
    this.debouncedSearch?.cancel();
    void this.runSearch(event.currentTarget.dataset.value);
  },

  onClearHistory(): void {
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
        } catch {
          wx.showToast({ title: '搜索历史清除失败', icon: 'none' });
        }
        wx.showToast({ title: '搜索历史已清除', icon: 'none' });
      },
    });
  },

  onRetry(): void {
    void this.runSearch(this.data.submittedKeyword);
  },

  /** 空态/错误态的「返回」：回到初始搜索页（常搜、历史、推荐），不跳首页。 */
  onBackToIdle(): void {
    this.debouncedSearch?.cancel();
    setSearchKeyword('');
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

  onProductSelect(event: { detail: { id: number } }): void {
    wx.navigateTo({ url: `/pages/detail/detail?id=${event.detail.id}` });
  },
});
