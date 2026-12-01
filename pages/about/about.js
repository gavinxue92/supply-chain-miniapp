"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const catalog_1 = require("../../api/catalog");
const shop_1 = require("../../config/shop");
const contact_actions_1 = require("../../utils/contact-actions");
function maskPhone(phone) {
    return /^(\d{3})\d{4}(\d{4})$/.test(phone)
        ? phone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1 **** $2')
        : phone;
}
Page({
    data: {
        shop: {
            name: shop_1.shopInfo.name,
            slogan: shop_1.shopInfo.slogan,
            logoText: shop_1.shopInfo.name.charAt(0),
            address: shop_1.shopInfo.address,
            hours: shop_1.shopInfo.hours,
            phoneText: maskPhone(shop_1.shopInfo.phone),
            wechat: shop_1.shopInfo.wechat,
            ctaTitle: shop_1.shopInfo.ctaTitle,
            ctaDescription: shop_1.shopInfo.ctaDescription,
            version: shop_1.shopInfo.version,
        },
        explanations: shop_1.shopInfo.explanations,
    },
    shopContact: { phone: shop_1.shopInfo.phone, wechat: shop_1.shopInfo.wechat },
    onShow() {
        if (typeof this.getTabBar === 'function' && this.getTabBar()) {
            this.getTabBar().setData({ active: 3 });
        }
        void this.loadShop();
    },
    /** 店铺信息由后端下发；失败时保留 config 兜底，不影响页面可用。 */
    async loadShop() {
        const result = await catalog_1.catalogApi.getShopInfo();
        if (result.kind !== 'success') {
            return;
        }
        const info = result.data;
        this.shopContact = info;
        this.setData({
            'shop.name': info.name,
            'shop.slogan': info.slogan,
            'shop.logoText': info.name.charAt(0),
            'shop.address': info.address,
            'shop.hours': info.hours,
            'shop.phoneText': maskPhone(info.phone),
            'shop.wechat': info.wechat,
        });
    },
    onCall() {
        void (0, contact_actions_1.dialContactPhone)(this.shopContact.phone).then((feedback) => {
            wx.showToast({ title: feedback.message, icon: feedback.ok ? 'success' : 'none' });
        });
    },
    onCopyWechat() {
        void (0, contact_actions_1.copyContactValue)(this.shopContact.wechat, '微信号').then((feedback) => {
            wx.showToast({ title: feedback.message, icon: feedback.ok ? 'success' : 'none' });
        });
    },
    onExplain(event) {
        const key = event.currentTarget.dataset.key;
        const item = shop_1.shopInfo.explanations.find((entry) => entry.key === key);
        if (!item) {
            return;
        }
        wx.showModal({ title: item.title, content: item.content, showCancel: false, confirmText: '知道了' });
    },
});
