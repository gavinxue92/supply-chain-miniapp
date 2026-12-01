"use strict";
Component({
    data: {
        active: 0,
        list: [
            {
                pagePath: '/pages/index/index',
                text: '首页',
                icon: '/assets/icons/tab/home.png',
                iconActive: '/assets/icons/tab/home-active.png',
            },
            {
                pagePath: '/pages/category/category',
                text: '分类',
                icon: '/assets/icons/tab/grid.png',
                iconActive: '/assets/icons/tab/grid-active.png',
            },
            {
                pagePath: '/pages/about/about',
                text: '关于我们',
                icon: '/assets/icons/tab/about.png',
                iconActive: '/assets/icons/tab/about-active.png',
            },
            {
                pagePath: '/pages/mine/mine',
                text: '我的',
                icon: '/assets/icons/tab/user.png',
                iconActive: '/assets/icons/tab/user-active.png',
            },
        ],
    },
    methods: {
        onTap(event) {
            // 不依据 active 拦截：active 由各页面 onShow 写入，同步滞后会误吞点击。
            wx.switchTab({ url: event.currentTarget.dataset.path });
        },
    },
});
