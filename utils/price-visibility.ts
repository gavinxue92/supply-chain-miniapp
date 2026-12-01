export const LOGIN_TO_VIEW_PRICE = '登录查看价格';

/** 未登录时所有价格位置只显示这一句，不显示任何真实价格片段。 */
export function priceText(priceDisplay: string, loggedIn: boolean): string {
  return loggedIn ? priceDisplay : LOGIN_TO_VIEW_PRICE;
}
