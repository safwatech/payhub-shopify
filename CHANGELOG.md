# Changelog

## 0.2.0 (2026-05-08)

First functional release. Off-site payment app via PayHub Pay-Links.

### Features

- Shopify-CLI-compatible Remix app with embedded Polaris admin.
- OAuth-protected admin home that lets the merchant:
  - Save PayHub API key, webhook secret, base URL, expiry default.
  - Generate a pay-link for any Shopify order ID + amount, copy the
    URL, share with customer.
  - View the 10 most recent pay-links and their status.
- `POST /webhooks/payhub?shop=<shop>` receives `paylink.paid` /
  `.expired` / `.cancelled` / `.refunded`, verifies via
  `WebhookEvent.verify` from `@payhub/node`, and on `paylink.paid`
  calls `orderMarkAsPaid` via Shopify Admin GraphQL.
- Per-shop persistence in SQLite via Prisma — sessions, PayHub
  config, and pay-link↔order mappings.

### Known limitations

- **No automatic pay-link creation on `orders/create`** — merchant
  manually issues from the admin in v0.2; auto-trigger lands in v0.3.
- **No SMS / WhatsApp send** — admin gets the URL to share manually.
- **Custom Distribution only** — App Store submission deferred to
  v0.5 after partner-program review.
- **Currency conversion** — LYD treated as 3-decimal millidinors;
  USD/EUR as 2-decimal cents. Add others in
  `app/routes/app._index.tsx` action.

## 0.1.0 (2026-05-08)

Initial scaffolding. App manifest only.
