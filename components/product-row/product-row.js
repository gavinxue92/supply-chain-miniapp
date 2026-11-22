"use strict";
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
        'product.priceDisplay'(value) {
            const separator = typeof value === 'string' ? value.indexOf('/') : -1;
            this.setData({
                amount: separator >= 0 ? value.slice(0, separator) : value ?? '',
                unit: separator >= 0 ? value.slice(separator) : '',
            });
        },
    },
    methods: {
        onTap() {
            const product = this.data.product;
            if (product && product.id) {
                this.triggerEvent('select', { id: product.id });
            }
        },
    },
});
