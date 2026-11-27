"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveImageUrl = resolveImageUrl;
exports.withImageWidth = withImageWidth;
const ABSOLUTE_URL = /^https?:\/\//i;
const MEDIA_PATH = '/api/v1/media/';
/**
 * 把后端相对图片路径拼成当前环境可访问的图片地址；缺省路径返回空串。
 *
 * 传入 width 时会追加 `?w=` 让后端返回缩略图。只对媒体接口生效，
 * 本地 `assets/` 图片和外部绝对地址都不加参数。
 */
function resolveImageUrl(path, baseUrl, width) {
    if (!path) {
        return '';
    }
    const url = ABSOLUTE_URL.test(path)
        ? path
        : `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
    return withImageWidth(url, width);
}
/** 给媒体接口地址追加尺寸档位；非媒体地址原样返回。 */
function withImageWidth(url, width) {
    if (!url || !width || width <= 0 || !url.includes(MEDIA_PATH)) {
        return url;
    }
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}w=${width}`;
}
