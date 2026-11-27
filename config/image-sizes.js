"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IMAGE_WIDTH = void 0;
/**
 * 图片请求档位。
 *
 * 后端 `/api/v1/media/{id}?w=` 只接受固定档位（160/240/320/480/640/750/1080/1440），
 * 这里用到的值都必须在其白名单内，否则会被吸附到最近的档位，白白多一份缓存。
 *
 * 场景对应关系：
 * - thumb   商品行缩略图，显示宽度约 160rpx（≈ 80px，二倍屏 160px）
 * - detail  详情页主图，显示宽度 750rpx（@3x 约 714px）
 * - contact 客服二维码，需要肉眼可扫但不必原图
 */
exports.IMAGE_WIDTH = {
    thumb: 320,
    detail: 1080,
    contact: 480,
};
