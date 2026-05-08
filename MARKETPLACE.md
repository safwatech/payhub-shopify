# Shopify App Store submission — pre-filled

Form: https://partners.shopify.com/ → Apps → "Submit app for review"

| Field | Value |
| --- | --- |
| App Name | PayHub for Shopify |
| Tagline | Accept Sadad, Moamalat, Mobicash, T-Lync via PayHub Pay-Links |
| App Type | Off-site payment app (Pay by redirect) |
| Categories | Payments → Off-site payments |
| Tags | libya, sadad, moamalat, payments, off-site |
| Pricing | Free to install (PayHub charges per transaction) |

## Long description

> PayHub for Shopify lets Libyan merchants accept payment from Sadad
> (Almadar OTP), Moamalat (3DS-style), Mobicash (QR), T-Lync, and
> Adfali — all behind a single off-site checkout. Install, paste
> your PayHub `phk_…` API key + webhook secret, and your customers
> see PayHub as a payment option at checkout. Orders auto-mark paid
> via webhook.

## Required for app review (Shopify checklist)

- **Working test account** — Shopify reviewer creates a development
  store, installs the app, places a test order. We need the demo
  PayHub credentials documented for them.
- **Privacy policy URL** — `https://payhub.ly/privacy`
- **GDPR webhooks** — `customers/data_request`, `customers/redact`,
  `shop/redact` must be implemented. **NOT YET IMPLEMENTED — v0.3
  blocker before submission.**
- **Mandatory webhooks** — `app/uninstalled` (✅ implemented at
  `app/routes/webhooks.app.uninstalled.tsx`).
- **Embedded UX** — admin must use App Bridge + Polaris (✅).
- **Online Store 2.0 compatibility** — checkout integration (off-site
  redirect) is OS2.0-compatible by design.
- **PCI** — off-site flow means we are PCI SAQ-A scope; PayHub
  handles card data on the redirected page.

## Submission timeline

Shopify App Store reviews are 4–6 weeks for first-time submissions.
A pre-submission consultation with a Partners Program manager can
shave 1–2 weeks; request via the Partners Dashboard once GDPR
webhooks are implemented.
