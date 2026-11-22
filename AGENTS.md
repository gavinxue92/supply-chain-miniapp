# 小程序端架构与协作规约

本项目是原生微信小程序，接入 `supply-chain-backend` 的公开目录接口。客户无需登录即可浏览分类、产品与客服信息。

## 技术栈与目录

- 使用原生微信小程序 + TypeScript；不引入 uni-app、Taro 等跨端框架。
- 目录职责：
  - `types/`：所有后端响应与请求结构定义严格 TypeScript 类型，禁止 `any`；后端 `non_null` 序列化导致可空字段缺失，对应字段用 `?:`。
  - `api/`：公开接口的请求封装，只暴露业务语义方法。
  - `utils/`：请求基址拼接、错误归一化、本地分批渲染、竞态控制等纯逻辑。
  - `config/`：开发/体验/生产三套 API 基址，单一出口。
  - `pages/`、`components/`、`assets/`：页面、可复用组件与静态资源。
- 页面与交互范围以 `docs/product-spec.md` 为准；**视觉唯一基线是 `design/ui-board.html`（设计板）与 `design/DESIGN.md`（落地说明）**，两者冲突时以 `DESIGN.md` 的数值为准。`docs/api-contract.md` 是接口字段与后端规则的唯一参考。
- 展示层与数据逻辑分离：页面只组合组件，UI 改造只改 `pages/`、`components/`、`assets/`、`app.wxss`，不改 `types/`、`api/`、`utils/`、`config/` 的契约。依据见 `D:\project\supply-chain\docs\DECISIONS.md` 的 M5（设计系统先于实现）。

## 接口与数据边界

- 只调用 `/api/v1` 公开接口：分类树、分类下产品、产品详情、搜索、图片。禁止调用 `/api/v1/admin/**`。
- 禁止持有或发送后台会话 Cookie、CSRF Token 等管理端凭证；小程序不接触客户登录体系。
- 图片地址是相对路径，必须在请求/展示层统一与当前环境 `baseURL` 拼接；禁止硬编码域名、客服微信号、手机号或二维码。
- 成功判断必须同时检查 HTTP 状态码与响应 `success` 字段；`404` 必须与客户可见的“无数据”区分处理。
- 规格是咨询选项，不是可购买 SKU；价格只按后端 `priceDisplay` 与 `referencePriceNotice` 展示，不得表述为售价、成交价或购买承诺。

## 测试接缝

- 唯一最高接缝：`/api/v1` 公开 REST 契约 + 页面可观察行为。
- 纯逻辑（类型映射、URL 拼接、本地分批渲染、竞态控制）用 vitest 验证；不测后端内部实现，不测小程序框架内部。
- 测试名称使用 `D:\project\supply-chain\docs\GLOSSARY.md` 的术语。

## 视觉与 UI 约束（硬性）

UI 改造前必须先读 `design/DESIGN.md`，它规定了 12 个色彩令牌、7 档字阶、4 档间距、组件规格与六个页面的必含/禁止项。

1. **只用令牌**：页面 `.wxss` 里不出现 `#` 色值字面量，一律 `var(--x)`；字号只取 DESIGN.md 的 7 档。
2. **只有一套图标**：线性图标（`assets/icons/line/` 风格）。禁止实心彩色与线性混排。
3. **不加装饰**：禁止渐变、投影、玻璃拟态、发光。层次靠间距与 1rpx 发丝线。
4. **一个强调色**：`--accent` 只用于价格与最终动作按钮。
5. **每个入口必须是真的**：不允许 `onUnavailable`、"暂未开放"这类死按钮；做不了就删掉入口。
6. **状态齐全**：加载 / 空 / 错误三态缺一返工，错误文案必须是人话。
7. **不做电商**：不引入购物车、下单、支付、库存、会员、积分、优惠券、订单。

## 布局约束（硬性，违反即返工）

小程序只有一块固定宽度（750rpx）的画布。任何横向溢出都会让页面整体可拖动、结构错位，属于不可接受的缺陷。

1. **禁止横向滚动**。页面内容必须在一屏宽度内完整呈现，不允许出现横向滚动条或整页可左右拖动。
2. **宽度只用 rpx / 百分比 / flex**。禁止给任何块写超过 `750rpx` 的固定宽度；禁止写超过 `375px` 的固定像素宽度；禁止 `width: 100vw` 搭配 padding。
3. **横向滚动只能由 `<scroll-view scroll-x>` 实现**，禁止用 CSS `overflow-x: scroll` / `auto`。容器与子项都要写 `flex-shrink: 0` 才能正常横滑。
4. **文本必须能收**：单行用 `overflow: hidden; text-overflow: ellipsis; white-space: nowrap`，多行用 `-webkit-line-clamp`，长英文/数字/URL 必须加 `word-break: break-word`。禁止让文本靠撑宽容器来换行。
5. **图片必须约束在容器内**：固定容器尺寸 + `mode="aspectFill"` 或 `mode="widthFix"`，禁止让图片按原始尺寸撑开父级。
6. **flex 子元素默认允许收缩**，禁止无条件写 `flex-shrink: 0`；确需固定宽度的必须同时给 `max-width`。
7. **禁止水平负偏移**（`margin-left/right: -N`、`left/right: -N`）。装饰性悬浮元素如需贴边半隐，必须 `position: fixed` 并在该规则行标注 `/* layout-ok: 理由 */`。
8. **必须自检**：新增或修改 `.wxss` 后运行 `npm run lint:layout`，0 error 才算完成。脚本会拦截超宽固定宽度、网格列宽超屏、CSS 横向滚动、水平负偏移。

### 完成定义（改完 UI 必须逐条回答，不许跳过）

- [ ] 375pt 与 320pt 两种模拟器宽度下均无横向滚动、无内容被裁切
- [ ] 最长商品名 / 最长规格名 / 无主图 / 极长英文 四种数据下卡片不撑破
- [ ] `npm run verify`（typecheck + lint:layout + test）三绿
- [ ] `git diff --stat` 只包含本次约定范围内的文件，无顺手"优化"的额外改动

## 文档索引

| 文件 | 作用 | 谁改 |
|---|---|---|
| `AGENTS.md` | AI 协作硬约束（本文件） | 人工确认后改 |
| `design/DESIGN.md` | 设计系统与页面规格 | 设计变更时同步改 |
| `design/ui-board.html` | 6 页高保真设计板 | 同上，先改板再改码 |
| `docs/product-spec.md` | 产品范围与用户故事 | 范围变更时改 |
| `docs/api-contract.md` | 接口契约、字段、错误约定 | 后端变更时改 |
| `D:\project\supply-chain\docs\GLOSSARY.md` | 领域术语，测试命名以此为准 | 术语新增时改 |
| `D:\project\supply-chain\docs\DECISIONS.md` | 21 条决策与已作废结论 | 推翻旧结论时加一行 |
| `D:\project\supply-chain\docs\FLOW.md` | 开发流程与阶段门 | 流程调整时改 |

历史文档（旧 ADR、旧版对接文档）已归档到 `D:\project\supply-chain\.archive\miniapp\`，不要参考。

