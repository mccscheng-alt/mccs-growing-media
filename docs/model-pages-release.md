# Model-page and quotation-link release

## Scope

- CF-2735 is owner-confirmed as an additional model on 2026-12-03. Retain all original 28 models; the catalog now contains 29.
- The owner confirmed that the CF-2735 photograph in the supplied quotation represents this model and may be published.
- Dimensions from the approved quotation: hydrated top/bottom/height 27/23/35 mm; dry supplied; 180-cell tray is a reference, not a fit guarantee.
- The English functional product name follows the existing catalog naming convention; it is not a new certification or performance claim.
- Existing model names, dimensions, MOQ and carton quantities are unchanged.
- CF-128/128B copy distinguishes workflows without asserting an unverified split or opening difference.
- CF-3038/3038B comparison distinguishes cuttings and hydroponic/controlled-environment workflows.

## Generated buyer pages

Four languages (EN, CN, ES, AR), 14 selected models per language: 56 detail pages.
Source product facts remain in data/products.json. Spanish and Arabic copy is in
data/model-page-locales.json; Chinese names remain in assets/products-cn.js.

Run after changing approved product data:

1. node scripts/sync-cf-product-models.mjs
2. node scripts/generate-static-product-catalogs.mjs
3. node scripts/normalize-site-content.mjs
4. node scripts/generate-model-pages.mjs
5. node scripts/generate-sitemap.mjs
6. node scripts/test-model-pages.cjs
7. python scripts/audit-site.py
8. node scripts/audit-json-ld.mjs --strict

The catalog and existing matching application pages link to model details. Languages
without a matching application page receive the same comparison in their catalog.
The language menu stays on the same model and all four alternates are reciprocal.

## Inquiry handling and privacy

- Model CTAs use the existing canonical contact route with a model fragment.
- The fragment is validated against the 14-model allowlist before adding a hidden
  requested_model field and an editable message starter. Existing buyer text is not overwritten.
- The Formspree endpoint, verification configuration, analytics ID and consent behavior are unchanged.
- No public price, Offer, review or rating is introduced. Base Product markup is
  descriptive and does not claim Google product rich-result eligibility.

## Private quotation

The linked quotation and its price-bearing build source stay outside this repository.
It retains the original seven pages and prices, adds model/image hyperlinks, contact
links and two QR codes, and describes the selection as 14 selected models.
Links target production: distribute it only after the PR is merged and those routes
are confirmed live. Do not upload the private quotation or screenshots of its prices.

## Release verification

Before merge: verify four-language mobile/desktop layout, image loading, menu routing,
catalog-to-detail-to-inquiry model transfer, protected-data diff and generated-file idempotence.
After user merge: verify production responses, canonical/alternates, images and inquiry
prefill. Public availability and search indexing must be reported separately.
