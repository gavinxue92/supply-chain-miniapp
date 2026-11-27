"use strict";
Component({
    properties: {
        src: {
            type: String,
            value: '',
        },
        hint: {
            type: String,
            value: '图片加载失败',
        },
        /**
         * 列表场景开启懒加载，屏幕外的图不发起请求。
         * 首屏主图（详情页 hero）保持 false，否则会在滑动时才开始加载。
         */
        lazyLoad: {
            type: Boolean,
            value: false,
        },
    },
    data: {
        failed: false,
    },
    observers: {
        src() {
            this.setData({ failed: false });
        },
    },
    methods: {
        onError() {
            this.setData({ failed: true });
        },
        onTap() {
            this.triggerEvent('imagetap');
        },
        onLongPress() {
            this.triggerEvent('imagelongpress');
        },
    },
});
