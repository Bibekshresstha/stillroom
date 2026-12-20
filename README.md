# Stillroom

A fast, accessible headless Shopify storefront for a calm furniture brand, built with Next.js 16 and the Storefront API.

**Live demo:** [stillroom-sthbibek.vercel.app](https://stillroom-sthbibek.vercel.app) · **Author:** [Bibek Shrestha](https://sthbibek.com.np)

![Stillroom home page: editorial hero with a walnut dining table set for dinner](docs/home.jpg)

| Product page on a phone                                                            | Predictive search                                              | Cart drawer                                                                |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------- |
| ![Product page on iPhone with the sticky add-to-cart bar](docs/product-mobile.jpg) | ![Predictive search results for "oak"](docs/search-mobile.jpg) | ![Cart drawer with one line and the checkout button](docs/cart-drawer.jpg) |

> Portfolio demo. The catalog is Shopify's public [mock.shop](https://mock.shop) furniture store, and checkout is mock.shop's placeholder page: no payment is taken. The same code runs against a real store by changing three environment variables.

## What it does

- **Home:** editorial hero, shop-by-room tiles, featured pieces drawn from every room, a finish-sample band (White Oak, Walnut, Ebonized Ash) that links to the dining room filtered by finish, and delivery/trial/warranty promises.
- **Collections** (`/collections/[handle]`, `/collections/all`): filters for availability, price range, type and every product option, plus five sorts and "show more" pagination. Everything lives in the URL (`?sort=price-asc&available=1&min=200&wood-finish=walnut&page=2`), so any view can be shared. Filters apply instantly inside a transition, and quick successive changes build on each other instead of racing. Price is a two-thumb slider on a log scale with a price histogram: the price rides under each thumb while dragging, the labels merge when the thumbs meet, and the filter applies on release.
- **Search:** a results page with the same filters, and predictive search in the header, built as an ARIA 1.2 combobox in a modal dialog. Press `/` anywhere to open it.
- **Product:** gallery with thumbnails and a full-screen lightbox (arrow keys, Escape), a variant picker synced to the URL (`?wood-finish=walnut`, and Shopify-style `?variant=<id>` also resolves), quantity, add to cart, a sticky add-to-cart bar on phones, details/delivery/returns disclosures, recommendations from `productRecommendations`, recently viewed (localStorage), and Product + BreadcrumbList JSON-LD.
- **Cart:** slide-over drawer and a `/cart` page, Shopify Cart API through Server Actions, cart id in an httpOnly cookie, optimistic updates with `useOptimistic`, quantity, remove, subtotal and checkout via `cart.checkoutUrl`.
- **Everything else:** 404, `loading.tsx` skeletons that match the real layouts, `error.tsx` boundaries with retry, per-page metadata and canonicals, Open Graph images, `sitemap.xml`, `robots.txt`, and a Shopify webhook endpoint that revalidates the cache.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    HTML["Static shell: HTML + RSC payload"]
    Islands["Client islands: cart drawer, search combobox, buy box, gallery, filter form"]
  end

  subgraph Next["Next.js 16 (App Router, Cache Components)"]
    Pages["Server Components: home, collection, product, search, cart"]
    Cache[("'use cache' + cacheLife('hours') + cacheTag")]
    Actions["Server Actions: addToCart, updateCartLine, removeCartLine"]
    Predictive["GET /api/predictive-search"]
    Webhook["POST /api/revalidate (HMAC-verified)"]
  end

  Storefront[("Shopify Storefront API: furniture.mock.shop or your store")]
  CDN[("cdn.shopify.com: ?width= resizing, AVIF/WebP")]

  HTML --> Pages
  Islands -- "Server Action" --> Actions
  Islands -- "fetch, debounced and abortable" --> Predictive
  Pages --> Cache --> Storefront
  Predictive --> Cache
  Actions -- "cart mutations, cookie" --> Storefront
  Webhook -- "revalidateTag" --> Cache
  Islands -- "next/image custom loader" --> CDN
```

Server Components render everything by default. Client JavaScript is limited to the pieces people interact with: the cart, the search combobox, the buy box, the gallery, the filter form and recently viewed. Every storefront route builds as a Partial Prerender: the static shell (header, product content, collection header) is served at once, and the visitor's cart streams in behind a Suspense boundary.

## Decisions and trade-offs

**A thin, typed Storefront client instead of Apollo or urql.** `src/lib/shopify/client.ts` is about 40 lines of `fetch` with a timeout and error handling. GraphQL documents are plain strings with fragments. Raw responses are normalized into small domain types in one place (`normalize.ts`), which is also where catalog quirks are handled. The browser never downloads a GraphQL client.

**Caching strategy.**

- Catalog reads (`src/lib/shopify/catalog.ts`) are `'use cache'` functions with `cacheLife('hours')` and tags (`products`, `product:<handle>`, `collections`, `collection:<handle>`). Pages built from them prerender at build time, and `generateStaticParams` covers all 30 products and 5 collection URLs.
- Product pages stay fully static. The variant picker reads the URL on the client through `useSearchParams` inside a Suspense boundary whose fallback is the same buy box with the default variant, so there is no layout shift and no server render per variant. Choosing a finish calls `history.replaceState`, which Next.js syncs into `useSearchParams` with no round trip.
- Collection grids read `searchParams`, so they stream in at request time behind a skeleton, but the data they read is the same cached, sorted collection fetch.
- The cart is never cached. It belongs to one visitor, so it is read per request from the cookie, outside the static shell.
- `POST /api/revalidate` accepts Shopify `products/*` and `collections/*` webhooks, verifies the HMAC, and calls `revalidateTag(tag, "max")`. The next visitor gets the old page while the fresh one renders. It is disabled unless `SHOPIFY_WEBHOOK_SECRET` is set.
- Predictive search is a GET route handler rather than a Server Action, so responses carry CDN cache headers and a fast typist's stale requests can be aborted.

**Images: a custom `next/image` loader instead of the Vercel optimizer.** `src/lib/image-loader.ts` adds `?width=` to Shopify CDN URLs. The CDN resizes, picks AVIF or WebP from the `Accept` header, and never upscales past the 768 px source, so `deviceSizes` stop at 1536. This keeps responsive `srcset`, lazy loading and `preload` for the LCP image, without spending image optimization quota on photos Shopify already optimizes. Card hover images sit in a `<picture>` whose source only matches `(hover: hover) and (pointer: fine)`, so phones never download them.

**Fonts.** Geist comes from `next/font/google`. Fraunces is self-hosted with `next/font/local` as a 32 KB instance: the SOFT axis is pinned at 100 and the weight at 360 (the only weight the design uses), optical size stays variable, and the font is subset to Latin with fontTools. The Google Fonts build with `opsz` + `SOFT` is 120 KB. The OFL license ships beside the file in `src/app/fonts/`.

**Cart: Server Actions that return the cart.** Each action returns the updated cart instead of revalidating the page, so a quantity change costs one Storefront round trip and no catalog re-render. The client shows `applyCartOps(latestCart, pendingOps)`. The pending operations live in `useOptimistic`, so the header count, the drawer and the cart page all update together, and React drops the pending list when the action settles. If the stored cart has expired, adding a piece starts a new one. The drawer, the filter sheet, the search and the lightbox are native `<dialog>` elements, which gives focus trapping, Escape and focus return without a library.

**Filtering when the API can't (see the next section).** mock.shop ignores Storefront `filters`, so listings fetch the sorted collection once (cached, up to 100 products), then filter, count facets and paginate on the server. Facets are always computed from the unfiltered list, so counts stay stable while you filter. For real stores with larger catalogs, `SHOPIFY_SERVER_FILTERS=1` sends the same choices as Storefront `ProductFilter` input (`available`, `price`, `productType`, `variantOption`). The mapping is unit tested.

**Measured, then rejected: `experimental.inlineCss`.** It removes the render-blocking stylesheet request, but with Partial Prerendering on 16.5.3 it also repeated the 45 KB stylesheet three times inside the RSC payload. The HTML went from 26 KB to 64 KB gzipped and LCP got worse, so the setting is off.

## What mock.shop supports, and the fallbacks

Checked against `https://furniture.mock.shop/api` on 2026-12-18.

| Storefront feature                                                             | mock.shop                                                                                        | What Stillroom does                                                                                          |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `collection.products(sortKey, reverse)`                                        | Works                                                                                            | Sorting is done by the API                                                                                   |
| `collection.products(filters:)` and the `filters` facet list                   | Ignored / empty                                                                                  | Filters on the server over the cached fetch. `SHOPIFY_SERVER_FILTERS=1` sends `ProductFilter` to real stores |
| `products(query:)`                                                             | Ignores the query, returns every product                                                         | Uses `search()` instead, which works on both                                                                 |
| `search(query, sortKey: RELEVANCE \| PRICE)`                                   | Works (`productFilters` ignored)                                                                 | Results page; filters as above                                                                               |
| `predictiveSearch`                                                             | Products and collections work, `queries` is empty                                                | Combobox shows pieces, rooms and "see all results"                                                           |
| `productRecommendations`                                                       | Works                                                                                            | "Pairs well with" on the product page                                                                        |
| `cartCreate`, `cartLinesAdd`, `cartLinesUpdate`, `cartLinesRemove`, `cart(id)` | All work                                                                                         | Server Actions                                                                                               |
| `collection(handle: "all")`                                                    | Returns `null` (real stores have it)                                                             | Falls back to root `products()`                                                                              |
| `checkoutUrl`                                                                  | A placeholder checkout page                                                                      | Labelled "simulated" in the banner and the cart                                                              |
| Image `altText`                                                                | Photography prompts                                                                              | Alt text built from the title and position ("view 2 of 3")                                                   |
| `productType`                                                                  | Repeats the collection title                                                                     | On mock.shop the "Type" facet uses the descriptive tag ("Dining chairs")                                     |
| Options                                                                        | Only dining has "Wood Finish"; other rooms use Fabric Texture, Configuration, Size or Leg Finish | The picker and facets are generic; known materials get swatches                                              |

## Motion

The concept is "a quiet room, revealed slowly": long, weighted eases, a few art-directed moments, quiet everywhere else.

- **Hero:** the headline lines rise out of masks and the photo, caption and type move at different speeds as you scroll. The LCP photo paints at once; only transforms animate.
- **Material study (three.js):** White Oak, Walnut and Ebonized Ash as bevelled sample boards with a procedural wood-grain shader, soft studio light and contact shadows. They turn as the band scrolls through and lift on hover or focus. The canvas is `aria-hidden` behind real links, the scene is a lazy chunk loaded near the viewport, rendering pauses off screen, and there is a static fallback for reduced motion, no WebGL or Save-Data.
- **Rooms and product cards:** staggered clip reveals, inner-image parallax, and a small pointer-driven depth shift on desktop.
- **Card to product page:** the product photo morphs into the gallery with the View Transitions API.
- **Add to cart:** the photo flies into the header cart (a FLIP animation with the Web Animations API), the count ticks, then the drawer slides in. The line is added first, so the cart is right even if the shopper leaves mid-flight.
- **Smooth scroll:** Lenis, wired to ScrollTrigger, paused while any dialog is open.
- GSAP, ScrollTrigger, SplitText and Lenis load as their own chunk once the page is idle, so they never compete with the LCP image. With `prefers-reduced-motion: reduce` none of it loads and every dialog opens without a fade.

## Lighthouse

Mobile, Lighthouse CLI against the live site (https://stillroom-sthbibek.vercel.app), December 2026, with the motion layer on.

| Page       | Performance | Accessibility | Best practices | SEO | LCP   | CLS | TBT   |
| ---------- | ----------- | ------------- | -------------- | --- | ----- | --- | ----- |
| Home       | 97          | 100           | 100            | 100 | 2.4 s | 0   | 10 ms |
| Product    | 99          | 100           | 100            | 100 | 2.0 s | 0   | 0 ms  |
| Collection | 97          | 100           | 100            | 100 | 2.5 s | 0   | 0 ms  |

Search results and the cart are `noindex` on purpose (thin and private pages), so Lighthouse lowers their SEO score. They score 100 for accessibility. Pinning the Fraunces axes (−88 KB of fonts) and keeping CSS external (−38 KB of HTML) were the biggest wins.

## Real 404s with Partial Prerendering

With Cache Components the prerendered shell (and a `200`) goes out before `notFound()` can run, so a missing product would be a soft 404. `src/proxy.ts` checks product and room handles before rendering starts: handles known at build time (`scripts/catalog-handles.mjs`, run as `prebuild`) pass straight through, and an unknown one costs one tiny Storefront query, so pieces added after a build still open. Missing ones get a real `404`.

## Run it locally

Requires Node 24.

```bash
npm install
npm run dev          # http://localhost:3101
```

| Script                                        | What it does                                                                                                                                                                                                                        |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev` / `npm run build` / `npm start` | Develop, build, serve the build (port 3101)                                                                                                                                                                                         |
| `npm run lint`                                | ESLint (Next.js core-web-vitals + TypeScript rules)                                                                                                                                                                                 |
| `npm run typecheck`                           | Generates route types, then `tsc --noEmit` (strict)                                                                                                                                                                                 |
| `npm test`                                    | Vitest unit tests (59): price formatting, URL and filter parsing, facets, sorting, variant resolution, endpoint selection, the optimistic cart reducer, normalization, webhook signatures                                           |
| `npm run test:e2e`                            | Playwright, against the production build (`npm run build` first), on desktop Chrome and a Pixel 7: home, room, product, choose Walnut, add to cart, change quantity, check the subtotal and the checkout link, Escape returns focus |
| `npm run format`                              | Prettier with the Tailwind class sorter                                                                                                                                                                                             |

CI (`.github/workflows/ci.yml`, Node 24) runs install, lint, typecheck, unit tests and build on every push and pull request.

## Point it at a real Shopify store

1. In Shopify admin, add the **Headless** sales channel (or a custom app) and create a Storefront API access token with product, collection and cart scopes.
2. Copy `.env.example` to `.env.local` and set:

   ```bash
   SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
   SHOPIFY_STOREFRONT_TOKEN=your-public-storefront-token
   SHOPIFY_API_VERSION=2026-10
   ```

   When the domain ends in `mock.shop`, the endpoint is `https://<domain>/api` and no token is needed. Otherwise it is `https://<domain>/api/<version>/graphql.json` with the token header. `src/lib/shopify/config.ts` owns this logic and is unit tested.

3. Optional: set `SHOPIFY_SERVER_FILTERS=1` to let Shopify do the filtering (configure filters in the Search & Discovery app), `SHOPIFY_WEBHOOK_SECRET` with webhooks pointed at `/api/revalidate`, and `NEXT_PUBLIC_SITE_URL` for canonical URLs.
4. Map your collection handles to room names in `src/lib/rooms.ts`, or leave it empty to use collection titles.

On Vercel, set the same variables under Project, then Settings, then Environment Variables. `NEXT_PUBLIC_SITE_URL` is optional there, because the site falls back to `VERCEL_PROJECT_PRODUCTION_URL`.

## Project map

```
src/
  app/                      routes: home, collections/[handle], products/[handle], search, cart,
                            api/predictive-search, api/revalidate, sitemap, robots, OG image, fonts
  components/
    cart/                   provider (optimistic layer), drawer, lines, summary, cart page
    listing/                listing view, filter form + phone sheet, sort, transition nav
    product/                card, grid, gallery + lightbox, buy box, recently viewed
    search/                 predictive search combobox dialog
    home/, layout/, ui/     page sections, header/footer/banner, shared primitives
  lib/
    shopify/                config (endpoint), client (fetch), queries, normalize, catalog (cached), cart
    listing.ts              URL params, facets, filtering, sorting, Storefront filter mapping
    variants.ts             variant <-> URL resolution
    cart-ops.ts             optimistic cart reducer
    cart-actions.ts         Server Actions
e2e/                        Playwright journey
```

## What I'd do next

- Customer accounts with the Customer Account API (order history, saved addresses).
- Markets and localization: currency and language from `@inContext`, with localized routes.
- Shopify-side filtering on by default for real stores, with facet counts from the `filters` field and cursor pagination beyond 100 products.
- `'use cache: remote'` with a KV store, so runtime cache entries survive between serverless instances.
- Visual regression snapshots in CI, and the Playwright journey on Safari and Firefox.

## Credits

Catalog and product photography: Shopify's [mock.shop](https://mock.shop). Fonts: [Fraunces](https://github.com/undercasetype/Fraunces) (SIL OFL 1.1) and [Geist](https://vercel.com/font) (SIL OFL 1.1). Code: MIT, see [LICENSE](LICENSE).
