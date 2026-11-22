# 食材目录小程序（用户端）

火锅食材供应商的展示型目录小程序：客户无需登录即可浏览分类、产品、参考价与客服联系方式。
后端是 `supply-chain-backend` 的公开 `/api/v1` 接口，运营在 `supply-chain-admin` 后台录数据。

原生微信小程序 + TypeScript，不引入跨端框架。

## 快速开始

```bash
npm install
npm run build       # tsc 在 .ts 旁生成小程序实际加载的 .js
npm run dev         # 开发时持续编译
npm test            # vitest（纯逻辑与接缝测试）
npm run typecheck   # tsc --noEmit
npm run lint:layout # 横向溢出检查
npm run verify      # 上面三项一起跑，提交前必须全绿
```

用微信开发者工具「导入项目」选择本目录。开发者工具的 AppID 必须是**正式注册的小程序 AppID**
（测试号只能预览，不能上传、不能设体验版）。

## 环境基址

三套基址的单一出口是 `config/environment.ts`（运行时读同名 `.js`）：

| 环境 | 触发 | 当前值 |
|---|---|---|
| `development` | 开发者工具 / 预览 / 真机调试 | `http://212.64.84.45:8080` |
| `trial` | 体验版 | `http://212.64.84.45:8080` |
| `production` | 正式版 | `https://api.example.invalid`（占位符，未接入） |

因为后端是 HTTP + 裸 IP，真机必须在胶囊菜单「··· → 打开调试」后才能请求成功。
正式发布前需要：已备案域名 + HTTPS + 公众平台配置 request/download 合法域名 + 改 `production` 基址。

## 目录职责

| 目录 | 职责 |
|---|---|
| `pages/` | 页面：index / category / search / list / detail / mine |
| `components/` | 可复用组件，展示层唯一组装单位 |
| `api/` | 公开接口封装，只暴露业务语义方法 |
| `types/` | 后端响应类型，禁止 `any`；可空字段用 `?:` |
| `utils/` | 基址拼接、错误归一化、本地分批、竞态守卫等纯逻辑 |
| `config/` | 三套环境基址 |
| `assets/` | 静态资源；只用线性图标这一套风格 |
| `design/` | 设计板与设计系统说明（不是运行时代码） |
| `scripts/` | 校验脚本（`check-layout.mjs`） |
| `tests/` | vitest 用例 |

> `design/` 与 `scripts/` 不参与小程序打包（见 `project.config.json` 的 `packOptions.ignore`）。

## 文档

| 文件 | 作用 |
|---|---|
| `AGENTS.md` | AI 协作硬约束，改代码前必读 |
| `design/DESIGN.md` | 设计令牌、组件规格、六页必含项 |
| `design/ui-board.html` | 高保真设计板，浏览器直接打开 |
| `docs/product-spec.md` | 产品范围、用户故事、范围外清单 |
| `docs/api-contract.md` | 接口字段、错误约定、联调自查 |
| `D:\project\supply-chain\docs\GLOSSARY.md` | 领域术语，测试命名以此为准 |
| `D:\project\supply-chain\docs\FLOW.md` | 开发流程、阶段门、验收命令 |

## 部署与发布

后端与后台部署在腾讯云 `212.64.84.45`。当前只有体验版路径：小程序直连 `:8080`，不装 nginx、不备案、不发正式版。
正式版需要：已备案域名 + HTTPS + nginx 反代 + 公众平台配置合法域名，配置模板在 `D:\project\deploy\nginx\`。

发布路径：开发者工具「上传」→ 公众平台「版本管理」选为体验版 → 加体验成员 → 扫码并「打开调试」。
正式发布还需要小程序备案与已备案域名。
