# Find Exactly — staged live catalog integration

Status: storefront running with 17 independently sourced starter records; the live Amazon Creators API adapter and browser integration are **not activated or deployed as a public service**. No new projects, storage tables, paid subscriptions, or live Amazon calls were created. The source is intentionally secret-free.

## What the offer does

A shopper enters a product name/type and optionally exact brand, part/model/identifier and comma-separated required details. The live function uses SearchItems with the US marketplace, applies strict structured brand and model matching and conservative product-title/specification checks, and sends only accepted listings back to the storefront. A result is evidence from a listing, not a manufacturer compatibility guarantee. Known category confusions are rejected; keyword matching cannot prove every possible product type. Missing required structured data is excluded. The UI reports how many candidates were checked and excluded, rather than claiming that the entire Amazon catalog was exhaustively searched. Up to five Amazon candidates per page, at most ten API pages, one page per explicit action. No automatic searches while typing, retries, scraping, downloaded images, durable product catalog, or customer accounts.

When supplied, the API's existing tagged detail-page URL is preserved, including its variant/tracking parameters. Only HTTPS Amazon product links for the matching ASIN and store tag are accepted. Only official media host image URLs are loaded. Prices are shown only when a featured offer supplies USD price data and does not flag a restricted display. Availability is shown as reported by Amazon. The time retrieved and required notices accompany offers; no fake values or independent inventory claims. Live product data remains transient and responses are marked no-store.

## Activation checklist — do not do until access is actually approved

1. Confirm current Amazon Creators API approval, assigned credential version, rate limits and Associates account eligibility. The provider is the official US Creators API, not the old PA-API. Verify current docs (below); ensure API use and site content meet the license.
2. Confirm the existing Supabase project has free capacity and spending controls. Do not add a paid project or change plan/billing. Review existing schema and function inventory; use only a new isolated findexactly_private schema and the uniquely named RPC/function. Apply quota.sql after review; confirm role grants, RLS, and atomic quota behavior with real database tests. The function is security invoker, not definer. The private budget table contains a date/count/time only, no personal information.
3. Deploy index.ts as findexactly-search in the existing project with the live gate off. Supabase Edge Function secrets (server-side ONLY; do not paste secrets in GitHub, public HTML, chat, or browser JS):
   - FIND_EXACTLY_CLIENT_ID
   - FIND_EXACTLY_CLIENT_SECRET
   - FIND_EXACTLY_CREDENTIAL_VERSION (3.1, 3.2 or 3.3 according to the issued credential)
   - FIND_EXACTLY_DAILY_LIMIT (start with the smaller of the approved API quota and a conservative tested free-capacity budget; no default)
   - FIND_EXACTLY_LIVE=false
   - SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are Supabase runtime secrets; never expose them.
4. Confirm caller abuse protections and platform hard spending controls. CORS is browser-only and cannot authenticate callers; the database counter enforces a global Amazon-call budget and at least one second between reservations, but it does **not** cap platform invocations or database egress. Use a gateway traffic limit / free-plan hard cap before exposing an anonymous endpoint. Keep function private/off until those safeguards and the plan are verified.
5. In a controlled private test, enable the gate temporarily, check the actual token exchange, SearchItems response shape, tagged URLs, price & availability policy, result accuracy, empty response, rate limit, errors, latency and actual attribution. Adjust resource names or versions if Amazon changed the API. Keep the live gate off again until ready. A valid simulated response is not proof of real access.
6. Only after testing, allow public anonymous POST searches via the guarded endpoint (JWT gateway setting must allow public storefront traffic; backend uses its server-side secrets and mandatory quota reservation; no secrets in browser). Set the existing LIVE_SEARCH_ENDPOINT constant in shop/index.html to the deployed HTTPS URL. Turn FIND_EXACTLY_LIVE=true once safe to activate. Check a real search on the website and use Associates Central reports to verify qualifying sales; no test purchases by the associate.
7. Rollback: switch FIND_EXACTLY_LIVE=false and clear LIVE_SEARCH_ENDPOINT. Starter products remain functional and tagged. No destructive changes to other GR8SKUL apps.

## Offline verification

From repository root:
- node shop/backend/test.cjs — synthetic API response and transport tests (OAuth, request budget, filters, safe links, paging/failures).
- node shop/backend/frontend-test.cjs — browser DOM mock, real storefront source with mock connection, illustrates behavior without actual Amazon traffic.
- node shop/test.cjs — starter catalog/links tests.

Synthetic records in tests are never presented as genuine Amazon product results. The real deployed endpoint, database migration, visual layout on the public site and live Amazon entitlement have not yet been tested.

## Official documentation

https://affiliate-program.amazon.com/creatorsapi/docs/en-us/get-started/using-curl
https://affiliate-program.amazon.com/creatorsapi/docs/en-us/api-reference/operations/search-items
https://affiliate-program.amazon.com/creatorsapi/docs/en-us/api-reference/resources/item-info
https://affiliate-program.amazon.com/creatorsapi/docs/en-us/api-reference/resources/offersV2
https://affiliate-program.amazon.com/help/operating/policies
