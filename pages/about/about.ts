import { catalogApi } from '../../api/catalog';
import { shopInfo } from '../../config/shop';
import { copyContactValue, dialContactPhone } from '../../utils/contact-actions';
import type { ShopInfo } from '../../types/catalog';

function maskPhone(phone: string): string {
  return /^(\d{3})\d{4}(\d{4})$/.test(phone)
    ? phone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1 **** $2')
    : phone;
}

Page({
  data: {
    shop: {
      name: shopInfo.name,
      slogan: shopInfo.slogan,
      logoText: shopInfo.name.charAt(0),
      address: shopInfo.address,
      hours: shopInfo.hours,
      phoneText: maskPhone(shopInfo.phone),
      wechat: shopInfo.wechat,
      ctaTitle: shopInfo.ctaTitle,
      ctaDescription: shopInfo.ctaDescription,
      version: shopInfo.version,
    },
    explanations: shopInfo.explanations,
  },

  shopContact: { phone: shopInfo.phone, wechat: shopInfo.wechat } as ShopInfo,

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ active: 3 });
    }
    void this.loadShop();
  },

  /** 店铺信息由后端下发；失败时保留 config 兜底，不影响页面可用。 */
  async loadShop(): Promise<void> {
    const result = await catalogApi.getShopInfo();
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

  onCall(): void {
    void dialContactPhone(this.shopContact.phone).then((feedback) => {
      wx.showToast({ title: feedback.message, icon: feedback.ok ? 'success' : 'none' });
    });
  },

  onCopyWechat(): void {
    void copyContactValue(this.shopContact.wechat, '微信号').then((feedback) => {
      wx.showToast({ title: feedback.message, icon: feedback.ok ? 'success' : 'none' });
    });
  },

  onExplain(event: { currentTarget: { dataset: { key: string } } }): void {
    const key = event.currentTarget.dataset.key;
    const item = shopInfo.explanations.find((entry) => entry.key === key);
    if (!item) {
      return;
    }
    wx.showModal({ title: item.title, content: item.content, showCancel: false, confirmText: '知道了' });
  },
});
