# 接口契约参考

> 页面范围见 `docs/product-spec.md`，视觉见 `design/DESIGN.md`。本文只讲**接口字段与后端规则**。
> 接口以当前后端实现为准；不要按想象补充后端尚未提供的能力。

## 1. 环境与联调

- API 基址按环境配置，不写死在代码里。三套基址的单一出口是 `config/environment.ts`。
  当前：`development` / `trial` = `http://212.64.84.45:8080`，`production` 仍是占位符。
- 小程序上线必须 HTTPS + 已备案域名，并在公众平台配置 request / download 合法域名。
  图片同样走 `/api/v1/media/{id}`，需要同样的域名。
- 非生产环境可开 Swagger UI：`http://{host}:8080/swagger-ui/index.html`；OpenAPI JSON 为 `/api/v1/openapi`。
- 公开 GET 不需要登录、不需要后台会话、不需要 CSRF。**禁止调用 `/api/v1/admin/**`**。

## 2. 统一响应约定

JSON 接口统一包 `Result<T>`：

```json
{ "success": true, "data": { "...": "..." } }
```

- `success: true` 业务成功，`data` 是数据；`message` 恒为 `null`。
- `success: false` 业务失败，`data` 为 `null`，`message` 是诊断文案。
- 后端开启 `non_null` 序列化：**值为 `null` 的字段在 JSON 里直接缺失**。所以可空的
  `referencePrice`、`wechatId`、`qrImageUrl`、`phone`、`contact` 都可能整个键不存在，一律按"可能没有"处理。
- 必须同时判断 HTTP 状态码与 `success`，不能只看 200。
- 错误响应体并不统一：
  - 业务 404/400（资源不存在、参数非法）返回 Spring 默认错误体，形如
    `{"timestamp":"...","status":404,"error":"Not Found","path":"...","message":"Catalog resource not found"}`，
    **不是** `Result`。
  - 只有安全层 401/403 才返回 `Result.failure`，公开接口正常不会遇到。
  - `message` 是诊断文案不是错误码；前端展示通用人话即可，不要按英文文案分支。

## 3. 接口清单

| 方法 | 路径 | 参数 | 用途 | `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/categories` | 无 | 可见分类树 | `PublicCategory[]` |
| `GET` | `/api/v1/categories/{id}/products` | 正整数 + `page/pageSize/sort` | 该分类下产品（分页） | `ProductPage` |
| `GET` | `/api/v1/products` | `page/pageSize/sort` | 全部可见产品（分页） | `ProductPage` |
| `GET` | `/api/v1/products/{id}` | 正整数 | 产品详情 | `PublicProductDetail` |
| `GET` | `/api/v1/products/search` | `q` + `page/pageSize/sort` | 搜索（分页） | `ProductPage` |
| `GET` | `/api/v1/search/hot-keywords` | 无 | 搜索页「常搜」标签 | `string[]` |
| `GET` | `/api/v1/products/recommended` | `limit`（默认 2，夹到 1–12） | 搜索页「为你推荐」 | `PublicProductSummary[]` |
| `GET` | `/api/v1/catalog/bootstrap` | 无 | 首屏聚合：分类 + 内嵌产品 | `BootstrapCategory[]` |
| `GET` | `/api/v1/shop` | 无 | 店铺信息 | `ShopInfo` |
| `GET` | `/api/v1/media/{id}` | 正整数 + 可选 `w` | 图片二进制 | **不是 `Result`** |

- 路径参数必须数字，否则 `400`。
- 分页参数：`page` 从 1 起（非法值按 1），`pageSize` 默认 20、上限 50（超出夹到 50），`sort` 取 `default`（sortOrder/id 升序）、`price`（首个规格参考价升序，无价在后）、`latest`（id 降序）；响应 `{items,total,page,pageSize}`，前端不得本地重排。搜索的 `default` 保持匹配度顺序。
- 分类/产品/媒体不存在、停用或不可见时返回 `404`；不要把 `404` 当空列表或空详情。
- 图片接口返回真实 `Content-Type`（jpeg/png/webp），可直接作为 `image` 组件源。
- **图片必须带 `w` 参数取合适档位**，不要每次都拿原图。`w` 取 `160/240/320/480/640/750/1080/1440`，其它值会吸附到最近的档位；不传则返回原图。
  - 落库的原图已在服务端压到最长边 1440 的 JPEG，因此 `w` 只在需要缩略时才有意义。
  - 响应带 `ETag`，客户端携带 `If-None-Match` 可拿到 `304`（0 字节），缓存命中时二次打开不再走网络传输。
  - 小程序侧统一用 `resolveImageUrl(path, baseUrl, width)`，档位常量见 `config/image-sizes.ts`。
- **点击一级分类**返回其下所有启用二级分类的产品；直接挂在一级分类上的产品不会返回。
- 热词由运营在管理端维护，公开接口只返回有序关键词数组；空表返回 `[]`，不伪造兜底词。
- 推荐按 `sortOrder` 升序、同值按 `id` 升序取已上架且分类可见的产品；`limit` 不传时为 2，超出 1–12 会被夹到边界；空结果返回 `[]`。

## 4. 数据结构

`?:` 表示该字段在 JSON 中可能缺失（后端值为 `null` 时被省略）。

```ts
type PublicCategory = {
  id: number;
  name: string;
  sortOrder: number;
  children: PublicCategory[]; // 二级节点的 children 恒为 []
};

type PublicProductSpec = {
  name: string;
  referencePrice?: number; // 为 null 时字段缺失
  priceDisplay: string;    // 形如 "¥12.30"；无参考价时为 "面议"
};

type PublicProductSummary = {
  id: number;
  name: string;
  categoryId: number;      // 产品所属的末级分类 ID
  mainImageUrl: string;    // 相对路径，如 "/api/v1/media/6"
  specifications: PublicProductSpec[];
  referencePriceNotice: string;
};

type PublicContactService = {
  displayName: string;
  wechatId?: string;
  qrImageUrl?: string;
  phone?: string;
};

type ContactDisplay = { services: PublicContactService[] }; // 按运营挂载顺序

type PublicProductDetail = {
  id: number;
  name: string;
  categoryId: number;
  mainImageUrl: string;
  galleryImageUrls: string[];
  detailHtml: string;         // 后端已清洗的受限 HTML
  specifications: PublicProductSpec[];
  referencePriceNotice: string;
  contact?: ContactDisplay;   // 关闭或无客服时整字段缺失
};

type SortKey = 'default' | 'price' | 'latest';

type ProductPage = {
  items: PublicProductSummary[];
  total: number;
  page: number;
  pageSize: number;
};

type BootstrapCategory = {
  id: number;
  name: string;
  sortOrder: number;
  products: PublicProductSummary[];
};

type ShopInfo = {
  name: string;
  slogan: string;
  address: string;
  hours: string;
  phone: string;
  wechat: string;
};
```

### 4.1 响应示例

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "肉类",
      "sortOrder": 0,
      "children": [
        { "id": 2, "name": "牛肉", "sortOrder": 0, "children": [] },
        { "id": 3, "name": "猪肉", "sortOrder": 0, "children": [] }
      ]
    }
  ]
}
```

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "雪花牛肉",
      "categoryId": 2,
      "mainImageUrl": "/api/v1/media/6",
      "specifications": [
        { "name": "500g", "referencePrice": 20.0, "priceDisplay": "¥20.00" }
      ],
      "referencePriceNotice": "参考价仅供参考，实际价格以客服沟通为准"
    }
  ]
}
```

注意：成功响应里没有 `message`，无参考价的规格没有 `referencePrice`，这都是 `non_null` 正常现象。

## 5. 展示规则

### 5.1 列表与价格
- `mainImageUrl` 是相对路径，必须与当前环境基址拼接后使用；不要把开发域名写进代码或数据。
- 规格逐条展示 `name` 与 `priceDisplay`，**不要自行格式化 `referencePrice`**；空价格后端已给"面议"。
- 必须同时展示 `referencePriceNotice`，措辞不得改成"售价""成交价""立即购买"。

### 5.2 图文详情
- `detailHtml` 是后端写入时清洗过的受限 HTML，只含 `p/br/h1~h6/ul/ol/li/strong/b/em/i/img`。
- 用小程序 `rich-text` 渲染；不要用 web-view，不要注入脚本或外链图片。
- 内部图片同样是 `/api/v1/media/{id}` 相对路径，需拼基址。

### 5.3 客服信息
- `contact` 缺失表示客服入口关闭或无可用客服：**不显示空卡片，不伪造客服信息**。
- 有则按 `services` 顺序展示，不重排；每项先 `displayName`，再只展示存在的字段：
  - `wechatId`：展示 + 复制 + 成功/失败反馈
  - `qrImageUrl`：拼基址展示 + 点击预览大图
  - `phone`：展示 + 复制 + 拨打，均给反馈
- 三个字段都可能缺失，必须逐项判空。

## 6. 错误与联调

- 必须处理：网络失败、非 2xx、`success:false`、空列表、`404`、图片加载失败（走占位图）。
- 分类切换或快速进出详情时，只接受最新一次请求的响应（`createLatestRequestGuard`）。
- 接口无分页，列表采用**前端本地分批渲染**，不是网络分页。
- 图片接口返回二进制，不要按 JSON 解析。

### 联调自查

- [ ] 分类树只有两级，二级的 `children` 为空数组
- [ ] 点一级分类能看到其下所有产品；点二级只看到该分类产品
- [ ] 空列表显示空态而不是报错
- [ ] 主图、名称、规格、`priceDisplay`、`referencePriceNotice` 展示正确，排序未被前端打乱
- [ ] 详情页 `404` 显示"已下架/不存在"并能返回，不白屏
- [ ] `contact` 缺失时详情底部不出现空白客服区
- [ ] 复制/拨打/预览二维码均有明确反馈
- [ ] 图片相对地址已拼当前环境基址，切环境无需改代码

## 7. 契约边界

- 当前没有分享参数、客户端身份接口；不要按未实现契约开发。
- 分页/排序为服务端能力，前端不得本地重排或本地伪造分页。
- 路径与字段若有调整，以同版本后端 OpenAPI 3 契约为准：`/api/v1/openapi`。

## 8. 原先待补接口（全部已补齐并接入）

| # | 接口 | 用途 | 接入情况 | 响应 |
|---|---|---|---|---|
| ~~1~~ | `GET /api/v1/search/hot-keywords` | 搜索页「常搜」标签 | 已接入，`config/search.ts` 写死兜底已移除 | `string[]` |
| ~~2~~ | `GET /api/v1/products/recommended?limit=2` | 搜索页「为你推荐」 | 已接入，分类预览兜底已移除 | `PublicProductSummary[]` |
| ~~3~~ | `GET /api/v1/products?page=&pageSize=&sort=` | 通用产品列表 / 排序分页 | 已接入 | `ProductPage` |
| ~~4~~ | `GET /api/v1/categories/{id}/products?page=&pageSize=&sort=` | 分类内分页与排序 | 已接入，列表页服务端翻页；分类页取 `pageSize=50` | `ProductPage` |
| ~~5~~ | `GET /api/v1/products/search?q=&page=&pageSize=` | 搜索结果分页 | 已接入（搜索页取第一页） | `ProductPage` |
| ~~6~~ | `GET /api/v1/shop` | 「我的」/首页店铺信息 | 已接入，`config/shop.ts` 保留为失败兜底 | `ShopInfo` |
| ~~7~~ | `GET /api/v1/catalog/bootstrap` | 首屏聚合：分类树 + 各组产品 | 已接入，首页由 `1+N` 请求降为 1 次 | `BootstrapCategory[]` |

**已知限制**：分类页每组按 `pageSize=50` 取数（后端上限），单分类下产品超过 50 个时只显示前 50 个；如需完整展示，后续要给分类页加触底加载。

另有两处**数据问题**（不是接口缺失）：

- 二级分类名「35鸡爪」疑似把规格数字录进了名称，建议在后台改成「鸡爪」。
- 「小胖牌毛肚 / 小胖牌鸡爪」的品名前缀像内部叫法，对外展示建议去掉品牌前缀或统一命名规范。
