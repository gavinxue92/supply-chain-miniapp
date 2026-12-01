import { LOGIN_TO_VIEW_PRICE, priceText } from '../../utils/price-visibility';

interface ProductRowData {
  id: number;
  imageUrl: string;
  name: string;
  specSummary: string;
  priceDisplay: string;
  showCurrency: boolean;
}

Component({
  properties: {
    product: {
      type: Object,
      value: {},
    },
    loggedIn: {
      type: Boolean,
      value: false,
    },
  },
  data: {
    amount: '',
    unit: '',
    maskedPrice: LOGIN_TO_VIEW_PRICE,
  },
  observers: {
    'product.priceDisplay, loggedIn'(value: string, loggedIn: boolean) {
      const display = typeof value === 'string' ? value : '';
      const separator = display.indexOf('/');
      this.setData({
        amount: separator >= 0 ? display.slice(0, separator) : display,
        unit: separator >= 0 ? display.slice(separator) : '',
        maskedPrice: priceText(display, loggedIn),
      });
    },
  },
  methods: {
    onTap() {
      const product = this.data.product as ProductRowData | null;
      if (product && product.id) {
        this.triggerEvent('select', { id: product.id });
      }
    },
  },
});
