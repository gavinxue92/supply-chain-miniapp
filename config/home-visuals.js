"use strict";
/**
 * 首页固定视觉资源。
 *
 * 首页只有「本周精选」使用后端真实数据；顶部横幅与品类缩略图一律使用设计稿固定图，
 * 避免后台图片质量参差把首屏质感拉低。新增品类时按名称关键词匹配，匹配不到按顺序兜底。
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.HOME_HERO_CAPTION = exports.HOME_HERO_IMAGE = void 0;
exports.categoryPhoto = categoryPhoto;
exports.HOME_HERO_IMAGE = '/assets/photos/hero.jpg';
exports.HOME_HERO_CAPTION = '今日到货 · 鲜毛肚';
const FALLBACK_PHOTOS = [
    '/assets/photos/cat-beef.jpg',
    '/assets/photos/cat-pork.jpg',
    '/assets/photos/cat-tripe.jpg',
    '/assets/photos/cat-chicken.jpg',
];
const KEYWORD_PHOTOS = [
    { keys: ['毛肚', '肚', '百叶', '黄喉'], photo: '/assets/photos/cat-tripe.jpg' },
    { keys: ['鸡', '爪', '翅', '禽'], photo: '/assets/photos/cat-chicken.jpg' },
    { keys: ['猪', '五花', '排骨', '里脊', '肘'], photo: '/assets/photos/cat-pork.jpg' },
    { keys: ['牛', '羊', '肉', '卷'], photo: '/assets/photos/cat-beef.jpg' },
];
/** 按分类名取固定图；同类关键词优先，其余按列表顺序兜底，保证永不缺图。 */
function categoryPhoto(name, index) {
    const hit = KEYWORD_PHOTOS.find((entry) => entry.keys.some((key) => name.includes(key)));
    if (hit) {
        return hit.photo;
    }
    return FALLBACK_PHOTOS[index % FALLBACK_PHOTOS.length];
}
