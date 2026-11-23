import { getApiBaseUrl } from '../config/environment';
import type {
  BootstrapCategory,
  ProductPage,
  ProductPageRequest,
  PublicCategory,
  PublicProductDetail,
  PublicProductSummary,
  ShopInfo,
} from '../types/catalog';
import { mergeCategoryPreview } from '../utils/preview';
import type { ApiResult } from '../utils/result';
import { createRequestClient, type RequestClient } from './request';
import { wxTransport } from './wx-transport';

export const PREVIEW_CATEGORY_LIMIT = 3;
export const PREVIEW_PRODUCT_LIMIT = 4;
export const PREVIEW_LOAD_FAILED_MESSAGE = '分类产品预览加载失败，请稍后重试';
export const SEARCH_LOAD_FAILED_MESSAGE = '搜索失败，请稍后重试';

export interface CatalogApi {
  getCategoryTree(): Promise<ApiResult<PublicCategory[]>>;
  getCategoryProducts(categoryId: number, page?: ProductPageRequest): Promise<ApiResult<ProductPage>>;
  listProducts(page?: ProductPageRequest): Promise<ApiResult<ProductPage>>;
  getCategoryPreview(categoryIds: number[]): Promise<ApiResult<PublicProductSummary[]>>;
  searchProducts(keyword: string, page?: ProductPageRequest): Promise<ApiResult<ProductPage>>;
  getProductDetail(productId: number): Promise<ApiResult<PublicProductDetail>>;
  getHotKeywords(): Promise<ApiResult<string[]>>;
  getRecommendedProducts(limit: number): Promise<ApiResult<PublicProductSummary[]>>;
  getBootstrap(): Promise<ApiResult<BootstrapCategory[]>>;
  getShopInfo(): Promise<ApiResult<ShopInfo>>;
}

function pageQuery(page?: ProductPageRequest, separator = '?'): string {
  if (!page) return '';
  const parts: string[] = [];
  if (page.page !== undefined) parts.push(`page=${page.page}`);
  if (page.pageSize !== undefined) parts.push(`pageSize=${page.pageSize}`);
  if (page.sort !== undefined) parts.push(`sort=${page.sort}`);
  return parts.length > 0 ? `${separator}${parts.join('&')}` : '';
}

export function createCatalogApi(request: RequestClient): CatalogApi {
  function categoryProductsPath(categoryId: number): string {
    return `/api/v1/categories/${categoryId}/products`;
  }

  return {
    getCategoryTree: () => request<PublicCategory[]>('/api/v1/categories'),

    getCategoryProducts: (categoryId: number, page?: ProductPageRequest) =>
      request<ProductPage>(`${categoryProductsPath(categoryId)}${pageQuery(page)}`),

    listProducts: (page?: ProductPageRequest) =>
      request<ProductPage>(`/api/v1/products${pageQuery(page)}`),

    searchProducts: (keyword: string, page?: ProductPageRequest) =>
      request<ProductPage>(
        `/api/v1/products/search?q=${encodeURIComponent(keyword)}${pageQuery(page, '&')}`,
      ),

    getProductDetail: (productId: number) => request<PublicProductDetail>(`/api/v1/products/${productId}`),

    getHotKeywords: () => request<string[]>('/api/v1/search/hot-keywords'),

    getRecommendedProducts: (limit: number) =>
      request<PublicProductSummary[]>(`/api/v1/products/recommended?limit=${limit}`),

    getBootstrap: () => request<BootstrapCategory[]>('/api/v1/catalog/bootstrap'),

    getShopInfo: () => request<ShopInfo>('/api/v1/shop'),

    async getCategoryPreview(categoryIds: number[]): Promise<ApiResult<PublicProductSummary[]>> {
      const sourceIds = categoryIds.slice(0, PREVIEW_CATEGORY_LIMIT);
      if (sourceIds.length === 0) {
        return { kind: 'empty' };
      }

      const results = await Promise.all(
        sourceIds.map((id) => request<ProductPage>(`${categoryProductsPath(id)}?pageSize=${PREVIEW_PRODUCT_LIMIT}`)),
      );
      const usable = results.filter(
        (result): result is Extract<ApiResult<ProductPage>, { kind: 'success' }> =>
          result.kind === 'success',
      );
      const hasFailure = results.some((result) => result.kind === 'failure' || result.kind === 'notFound');
      const batches = usable.map((result) => result.data.items);
      const preview = mergeCategoryPreview(batches, PREVIEW_PRODUCT_LIMIT);

      if (preview.length > 0) {
        return { kind: 'success', data: preview };
      }
      if (hasFailure) {
        return { kind: 'failure', message: PREVIEW_LOAD_FAILED_MESSAGE };
      }
      return { kind: 'empty' };
    },
  };
}

export const catalogApi: CatalogApi = createCatalogApi(createRequestClient(wxTransport, getApiBaseUrl()));
