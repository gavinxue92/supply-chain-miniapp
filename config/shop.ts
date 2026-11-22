export interface ShopExplanation {
  key: string;
  title: string;
  content: string;
}

export interface ShopInfo {
  name: string;
  slogan: string;
  address: string;
  hours: string;
  phone: string;
  wechat: string;
  ctaTitle: string;
  ctaDescription: string;
  version: string;
  explanations: ShopExplanation[];
}

// TODO: 换成真实门店信息
export const shopInfo: ShopInfo = {
  name: '小陈食品',
  slogan: '火锅食材供应 · 成都',
  address: '成都市青白江区 冷链物流园 B 区 12 号',
  hours: '每天 06:00 – 20:00',
  phone: '13800006688',
  wechat: 'xiaochen-food',
  ctaTitle: '直接问价，最快',
  ctaDescription: '发品名和数量到微信，五分钟内回价。\n大批量可安排看货。',
  version: '1.0.0',
  explanations: [
    {
      key: 'about',
      title: '关于小陈食品',
      content: '2016 年至今，专注火锅食材供应，服务成都及周边餐饮门店与家庭用户。',
    },
    {
      key: 'price',
      title: '参考价说明',
      content: '页面展示的是参考价，实际价格随行情与采购量浮动，以客服回复为准；规格为咨询选项，非可购买 SKU。',
    },
    {
      key: 'afterSales',
      title: '售后与退换',
      content: '生鲜食材到货如有问题，请在 24 小时内联系客服并提供照片，我们将及时核实处理。',
    },
  ],
};
