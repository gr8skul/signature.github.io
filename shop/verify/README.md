# Find Exactly verification lab

A static offline-capable frontend and pure JavaScript evaluator. There are no new server dependencies, API calls, credentials, customer tracking, or paid services. The storefront's existing live API gate is untouched. Open `index.html` with the adjacent scripts.

## Try it

Choose one of seven example searches, alter any exact required attribute, and check the results. All 32 example listings and their reference sheets are synthetic (including any examples using real brand names). They are not retail listings and should not be purchased or presented as researched product records. Paste a listing and optional reference specification to try your own authorized text.

## Data model

`engine.js` defines a versioned common schema (category, brand, model, manufacturer) and category-specific fields. A suggestion can be represented as a candidate with two arrays of facts:
- listing evidence: `{field, value, source:"listing", quote, method}`
- reference evidence: `{field, value, source:"reference", quote, method}`

Field values are normalized only by explicitly defined rules. Required values are exact, not fuzzy. A reference can be linked only by unique matching category, brand, and exact model. `createReferenceIndex(records)` and `lookupReference(index, listingFacts)` implement independent identity-based retrieval. Multiple conflicting reference values are retained rather than silently overwritten. Never join a variant to its parent model simply because the title looks similar.

`evaluate(candidate, requirements)` returns checks and original evidence, warnings, unparsed text, supplementary values and overall result:
- **Reference match:** all mandatory fields agree with the linked reference.
- **Listing claim only:** mandatory values agree but at least one is seller-provided only.
- **Uncertain:** a required field is missing or conflicting.
- **Excluded:** affirmative listing/reference evidence contradicts a required value.

Reference match does not authenticate a real seller, the source supplied by a user, or the product delivered. It is not a physical audit. The pasted text extractor recognizes explicit labels and a small set of guarded phrases; it is intentionally conservative and does not attempt general natural-language understanding, arbitrary unit conversions, or full technical compatibility. In particular, sensor and output resolution are different from native capture resolution, and unqualified frame rate is not frame rate at the native resolution. The categories and rules are extensible. Real reference sources should be registered with source URL, provenance, exact variant, retrieval/review date and rights; the sample reference index is not a research database.

## Integration boundary

A future authorized retailer adapter supplies structured listing facts and links; a separate permitted manufacturer source supplies reference facts. Add data provenance, source licensing constraints, product variant identifiers, freshness policies, structured retailer-specific normalization, and audited evidence review. A retailer's own brand/feature fields are not independent evidence. Do not build a persistent copy of restricted Amazon offer/content data. Never rank listing-only or uncertain products as independently confirmed. Do not attach product links to rejected demo records.

The current lab is separate from `../backend/` and `../index.html` (except for navigation). No production Amazon data is requested. The future backend must apply the verification rules to actual source data; it is not yet connected.

## Tests

- `node shop/verify/test.cjs` (run from repository root): all 32 synthetic listings plus edge cases.
- `node shop/verify/dom-test.cjs`: dependency-free DOM harness covering the primary interface actions.
- `node shop/verify/browser-test.cjs`: real Chromium test; needs Playwright and installed Chromium (set CHROMIUM_PATH if needed).
- `node shop/test.cjs`, `node shop/backend/test.cjs`, `node shop/backend/frontend-test.cjs`: older storefront / backend regressions.
