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
  },
  data: {
    amount: '',
    unit: '',
  },
  observers: {
    'product.priceDisplay'(value: string) {
      const separator = typeof value === 'string' ? value.indexOf('/') : -1;
      this.setData({
        amount: separator >= 0 ? value.slice(0, separator) : value ?? '',
        unit: separator >= 0 ? value.slice(separator) : '',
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
