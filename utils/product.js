"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NEGOTIABLE_PRICE = void 0;
exports.toSpecViews = toSpecViews;
exports.toProductRowData = toProductRowData;
exports.toProductRows = toProductRows;
const image_sizes_1 = require("../config/image-sizes");
const url_1 = require("./url");
exports.NEGOTIABLE_PRICE = '面议';
function toSpecViews(specifications) {
    return specifications.map((spec) => ({
        name: spec.name,
        priceDisplay: spec.priceDisplay,
        isNegotiable: spec.priceDisplay === exports.NEGOTIABLE_PRICE,
    }));
}
function toProductRowData(product, baseUrl) {
    const specs = product.specifications ?? [];
    const priceDisplay = specs.length > 0 ? specs[0].priceDisplay : '';
    return {
        id: product.id,
        imageUrl: (0, url_1.resolveImageUrl)(product.mainImageUrl, baseUrl, image_sizes_1.IMAGE_WIDTH.thumb),
        name: product.name,
        specSummary: specs.map((spec) => spec.name).join('/'),
        priceDisplay,
        showCurrency: priceDisplay !== '' && priceDisplay !== exports.NEGOTIABLE_PRICE,
    };
}
function toProductRows(products, baseUrl) {
    return products.map((product) => toProductRowData(product, baseUrl));
}
