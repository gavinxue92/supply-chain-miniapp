import type { PublicProductSummary } from '../types/catalog';
import { IMAGE_WIDTH } from '../config/image-sizes';
import { resolveImageUrl } from './url';

export const NEGOTIABLE_PRICE = '面议';

/** 规格是咨询选项；priceDisplay 必须原样展示，不做价格格式化。 */
export interface ProductSpecView {
  name: string;
  priceDisplay: string;
  isNegotiable: boolean;
}

export function toSpecViews(specifications: PublicProductSummary['specifications']): ProductSpecView[] {
  return specifications.map((spec) => ({
    name: spec.name,
    priceDisplay: spec.priceDisplay,
    isNegotiable: spec.priceDisplay === NEGOTIABLE_PRICE,
  }));
}

/** 横向商品行（product-row）展示数据；图片地址已与当前环境基址拼接，价格仍原样取自 priceDisplay。 */
export interface ProductRowData {
  id: number;
  imageUrl: string;
  name: string;
  specSummary: string;
  priceDisplay: string;
  showCurrency: boolean;
}

export function toProductRowData(product: PublicProductSummary, baseUrl: string): ProductRowData {
  const specs = product.specifications ?? [];
  const priceDisplay = specs.length > 0 ? specs[0].priceDisplay : '';
  return {
    id: product.id,
    imageUrl: resolveImageUrl(product.mainImageUrl, baseUrl, IMAGE_WIDTH.thumb),
    name: product.name,
    specSummary: specs.map((spec) => spec.name).join('/'),
    priceDisplay,
    showCurrency: priceDisplay !== '' && priceDisplay !== NEGOTIABLE_PRICE,
  };
}

export function toProductRows(products: PublicProductSummary[], baseUrl: string): ProductRowData[] {
  return products.map((product) => toProductRowData(product, baseUrl));
}
