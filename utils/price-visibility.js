"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LOGIN_TO_VIEW_PRICE = void 0;
exports.priceText = priceText;
exports.LOGIN_TO_VIEW_PRICE = '登录查看价格';
/** 未登录时所有价格位置只显示这一句，不显示任何真实价格片段。 */
function priceText(priceDisplay, loggedIn) {
    return loggedIn ? priceDisplay : exports.LOGIN_TO_VIEW_PRICE;
}
