"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.wxTransport = void 0;
const wxTransport = (options) => new Promise((resolve, reject) => {
    wx.request({
        url: options.url,
        method: options.method,
        data: options.body,
        header: options.header,
        success: (response) => {
            resolve({
                statusCode: response.statusCode,
                data: response.data,
                header: response.header,
            });
        },
        fail: (error) => {
            reject(error);
        },
    });
});
exports.wxTransport = wxTransport;
