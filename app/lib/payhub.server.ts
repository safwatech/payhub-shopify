/**
 * PayHub helpers — pay-link creation + webhook signature verification.
 *
 * The @payhub/node SDK ships payments + webhooks; pay-links is a thin
 * wrapper around `POST /v1/pay-links` that we call directly because it
 * is not in the canonical SDK surface.
 */
import { WebhookEvent } from "@payhub/node";

import prisma from "~/db.server";

export type PayLinkRequest = {
  amountMinor: number;
  currency: string;
  merchantOrderRef: string;
  description?: string;
  customerMsisdnHint?: string;
  expiresInSeconds?: number;
  language?: "en" | "ar" | "both";
  metadata?: Record<string, string>;
};

export type PayLinkResponse = {
  id: string;
  short_token: string;
  url: string;
  status: "active" | "paid" | "expired" | "cancelled";
  amount_minor: number;
  currency: string;
  expires_at: string | null;
  message_en?: { sms_text?: string; whatsapp_text?: string; wa_me_url?: string };
  message_ar?: { sms_text?: string; whatsapp_text?: string; wa_me_url?: string };
};

export async function getConfigOrThrow(shop: string) {
  const cfg = await prisma.payhubConfig.findUnique({ where: { shop } });
  if (!cfg) {
    throw new Response("PayHub is not configured for this shop", { status: 503 });
  }
  return cfg;
}

export async function createPayLink(
  shop: string,
  req: PayLinkRequest,
): Promise<PayLinkResponse> {
  const cfg = await getConfigOrThrow(shop);
  const url = `${cfg.baseUrl.replace(/\/$/, "")}/v1/pay-links`;
  const body = {
    amount_minor: req.amountMinor,
    currency: req.currency,
    merchant_order_ref: req.merchantOrderRef,
    description: req.description,
    customer_msisdn_hint: req.customerMsisdnHint,
    expires_in_seconds: req.expiresInSeconds ?? cfg.expirySeconds,
    language: req.language ?? "both",
    metadata: req.metadata,
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${cfg.apiKey}`,
      "user-agent": "payhub-shopify/0.2.0",
      "idempotency-key": `shopify-${shop}-${req.merchantOrderRef}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Response(`PayHub create-paylink ${res.status}: ${text.slice(0, 500)}`, {
      status: 502,
    });
  }
  return (await res.json()) as PayLinkResponse;
}

/**
 * Verify a PayHub webhook against the per-shop secret. Returns the
 * decoded event or throws a Response with 401.
 */
export async function verifyWebhook(
  shop: string,
  rawBody: string,
  header: string,
) {
  const cfg = await getConfigOrThrow(shop);
  const secret = Buffer.from(cfg.webhookSecretHex, "hex");
  try {
    return WebhookEvent.verify(secret, rawBody, header);
  } catch (err) {
    throw new Response(`webhook verify failed: ${(err as Error).message}`, {
      status: 401,
    });
  }
}
