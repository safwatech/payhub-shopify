# PayHub for Shopify

Off-site payment app that wires [PayHub](https://payhub.ly) as a
Shopify payment method via Pay-Links redirect.

> **v0.1.0** is the scaffolding release — app manifest only. The
> Pay-Links redirect flow lands in **v0.2.0** (Phase 3 of the
> [plugin plan](../README.md#status)).

## Why redirect, not native?

Native (in-checkout) Shopify payment apps require approval through
the Shopify Payments Apps program: 4–6 weeks of partner review, NDA,
PCI Level 1 attestation, and per-payment-method certifications. The
Pay-Links redirect path is the only architecture that ships in v1
without that gate. Native upgrade is on the roadmap once partner
review completes (Phase 6).

## Install (when v0.2.0 ships)

Custom Distribution: paste the install URL from Safwa Tech into your
Shopify admin's URL bar; approve the OAuth consent; configure with
your `phk_…` API key.

App Store distribution: pending Shopify review (Phase 6).

## Compatibility

- Shopify Plus + Shopify Standard
- Currency: LYD (Libyan dinar — added as a "non-standard" currency on
  the merchant's store; the redirect target handles real settlement).

## Roadmap

- v0.2.0 — Pay-Links redirect, webhook receipt, order paid/refunded
  state propagation.
- v0.3.0 — Bilingual checkout extension (post-purchase notice).
- v0.4.0 — Shopify App Store submission.
- v0.5.0 — Native Payments App (after partner review).
