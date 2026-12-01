# 小程序用户端 V1 产品规格

> 本文界定**做什么**（范围、用户故事、验收接缝），不界定长什么样。
> 视觉与页面结构以 `design/DESIGN.md` 为准；两者冲突时，视觉细节听 DESIGN.md，
> 范围与业务规则听本文。首页形态已由设计板替换（原「分类首页 + 温度卡」方案作废）。
> 会员范围以「轻量会员」为界：只做身份与价格可见性，不做会员价/积分/订单。

## Problem Statement

客户需要一个无需登录即可浏览食材目录的微信小程序。当前后端已经提供公开目录接口，但小程序端尚未确定页面范围、交互方式、工程规约与验收接缝；仓库中已有的对接文档与新讨论出的交互范围存在冲突，继续开发前需要单一、可验收的基线。

## Solution

交付一个原生微信小程序：首页展示一级分类、顶部搜索入口与分类产品预览；点击一级分类进入该分类下所有启用二级分类的产品列表，并可在列表内按二级分类本地筛选；搜索进入独立结果页；产品详情页展示图文、规格、参考价与可用客服联系方式。初版外观以当前原型为准，后期可只换展示层重设计。所有数据来自现有公开接口，不引入后端改动，不接触后台会话与 CSRF。

## User Stories

1. As a customer, I want to open the mini program and see the first-level categories, so that I can choose what to browse.
2. As a customer, I want categories to keep the operator's backend ordering, so that I see the intended priority.
3. As a customer, I want to tap a first-level category and see all products under its enabled second-level categories, so that I do not have to choose a subcategory first.
4. As a customer, I want to filter the product list by second-level category, so that I can narrow down quickly.
5. As a customer, I want the list to render a small batch first and append more when I scroll, so that a large backend array does not make the page sluggish.
6. As a customer, I want an empty state when a category has no products, so that I know it is not a failure.
7. As a customer, I want each product card to show the main image, name, specifications and reference price notice, so that I can decide whether to open details.
8. As a customer, I want specification prices shown exactly as the backend provides, so that I never see a reformatted or wrong price.
9. As a customer, I want to tap a product to open its detail, so that I can read the full description.
10. As a customer, I want the detail page to show the main image, gallery, name, specifications, reference price notice and rich text, so that I get complete information.
11. As a customer, I want rich text images to load with the correct environment base address, so that details are readable in every environment.
12. As a customer, I want a missing or hidden product to show a friendly message and a way back, so that I never see a blank page.
13. As a customer, I want to search from the homepage top search box and land on a dedicated result page, so that my browsing homepage is not overwritten.
14. As a customer, I want my search term trimmed and length-limited, so that invalid input is never sent to the backend.
15. As a customer, I want only the latest response to be used when I type quickly, so that an older result never replaces a newer one.
16. As a customer, I want search results to use the same product card as category lists, so that prices and notices stay consistent.
17. As a customer, I want an empty search result state, so that I know no products matched.
18. As a customer, I want contact services under a product detail shown in backend order, so that the operator's intended priority is respected.
19. As a customer, I want absent contact fields omitted and the contact card hidden when contact is absent, so that no fake or blank contact information appears.
20. As a customer, I want to copy a WeChat ID or phone number with clear feedback and dial the phone, so that I can contact the operator.
21. As a customer, I want to preview a QR image and save it by long press, so that I can use it later.
22. As a customer, I want network failures and non-success responses to show a Chinese message with a retry action, so that I can recover.
23. As a customer, I want failed images to show a placeholder, so that a single broken image does not break the page.
24. As a customer, I want switching environments to require no code changes, so that the same package works in development and production.
25. As an operator, I want the mini program to never call admin endpoints, so that public browsing stays separated from management operations.
26. As a customer, I want to see a small product preview on the homepage, so that I can discover products without entering a category first.
27. As a visitor, I want all prices hidden until I log in, so that prices are only shown to registered members.
28. As a visitor, I want to tap "登录查看价格" on the detail page and land on the login page, so that I can sign in to see prices.
29. As a visitor, I want to switch between login and registration, so that I can create an account with my phone number and a 6-digit numeric password.
30. As a member, I want to be taken back to the page I came from with prices visible right after login, so that I do not lose my place.
31. As a member, I want my login session kept for 7 days and to log out from the "我的" tab, so that I control my session.
32. As an operator, I want to search and disable members in the admin console, so that I can manage access.

## Implementation Decisions

- Modules to build: a configuration module for environment base addresses; a strict type module for backend responses; an API module with one method per public endpoint; utility modules for request normalization, image URL composition, local batch rendering and race control; pages for the category homepage, category product list, search result and product detail; components for category entry, product card, specification list, contact card and common state views.
- The API module interface exposes typed methods for: visible category tree, products under a category, product detail, product search and image bytes. Each method returns a structured result instead of scattering exceptions through pages, and the result distinguishes success, empty data, not found and failure.
- The homepage reads the category tree and displays first-level nodes in backend order, with a top search entry that navigates to the search result page. It also shows a small product preview assembled from existing category-product requests, without adding a backend endpoint. Visual details follow the initial prototype.
- Initial visual appearance follows `prototype/index.html` as the single baseline. Presentation lives in pages, components and assets; data, types, request logic and configuration stay behind their own modules so a later UI redesign changes only the presentation layer.
- Tapping a first-level category requests products for that category id. Because the backend includes products of all enabled second-level categories under that id, the list page offers a local second-level filter based on the `categoryId` already present in each product summary. No extra backend request is made for filtering.
- The product list renders the full backend array in batches of twenty, appending twenty more on reaching the bottom. This is a local rendering strategy only; the list never re-sorts backend results and never pretends to use a paginated API.
- The search result page reads the trimmed term from the homepage search entry, applies the backend length limit, debounces input, sends no request for an empty term, and discards stale responses when a newer request has started. It does not send a category filter.
- The product detail page renders `detailHtml` with the mini program rich text component, shows the main image and gallery, lists specifications using the backend `priceDisplay`, shows `referencePriceNotice` verbatim, and treats a not-found response as a friendly state with a way back.
- The contact card is rendered only when `contact` exists. Services keep backend order; missing WeChat ID, QR image or phone are omitted. Copy and dial actions give explicit feedback; the QR image supports preview and long-press save. No contact information is hard-coded.
- All image paths returned by the backend are composed with the current environment base address in one place before being passed to image components or rich text content.
- Environment base addresses for development, trial and production live in one configuration module. No page or component contains a hard-coded domain.
- Engineering rules are recorded in `AGENTS.md`: native TypeScript layering, strict types with no `any`, no admin endpoints or management credentials, no hard-coded domains or contact data, and a single test seam.

## Testing Decisions

A good test verifies externally observable behavior through a public interface, not implementation details. Expected values come from the backend contract, a worked example or the specification, never from re-implementing the same logic inside the assertion.

- The single agreed highest seam is the public REST contract plus page-observable behavior. Tests at this seam check that typed requests are built correctly, responses are normalized correctly, and pages show the expected content, empty state, error state and navigation result.
- Pure logic modules for URL composition, local batch rendering and stale-response control are tested through their own small interfaces. These are internal seams of the implementation and do not add a second external seam.
- Prior art: the operations console already uses vitest with component-level tests for observable behavior. This project uses the same discipline with native mini program pages and components.
- Tests use the terms in `GLOSSARY.md`, especially 分类首页, 分类产品预览, 一级分类, 产品列表, 搜索结果页, 产品详情, 本地分批渲染, 客服卡片 and 环境基址.

## Out of Scope

- Any change to the backend contract, new public endpoints or new pagination parameters.
- Admin endpoints, backend admin sessions, CSRF tokens; member identity is limited to phone+password login and price visibility (no member-only pricing, points or orders).
- Cart, ordering, payment, inventory deduction or treating specifications as purchasable SKUs.
- WeChat customer service sessions, online chat or message pushing; SMS codes and WeChat one-tap login are not integrated — their entries on the login page only show a "暂未开放" hint.
- Product sharing parameters, client identity tracking, price range or sort switching.
- Cross-end frameworks, mock data as a long-term contract, or hard-coded contact information.
- The two-level category homepage and "no search in V1" scope in the older `mini-program.md`; that document remains authoritative only for interface fields and backend rules.
- A full UI redesign in V1; the current prototype is the initial baseline, and redesign is a later, separate effort.

## Further Notes

- The decision to override the older document's page scope and to include the homepage product preview is recorded in ADR-0002.
- The prototype-first visual approach and the presentation-layer boundary are recorded in ADR-0004.
- Technology choice, homepage scope and environment configuration are recorded in ADR-0001 through ADR-0003.
- No performance or availability SLO has been confirmed; none is claimed here.
