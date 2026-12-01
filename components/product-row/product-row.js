"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const price_visibility_1 = require("../../utils/price-visibility");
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
        maskedPrice: price_visibility_1.LOGIN_TO_VIEW_PRICE,
    },
    observers: {
        'product.priceDisplay, loggedIn'(value, loggedIn) {
            const display = typeof value === 'string' ? value : '';
            const separator = display.indexOf('/');
            this.setData({
                amount: separator >= 0 ? display.slice(0, separator) : display,
                unit: separator >= 0 ? display.slice(separator) : '',
                maskedPrice: (0, price_visibility_1.priceText)(display, loggedIn),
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
