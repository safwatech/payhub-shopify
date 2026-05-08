import type { ActionFunctionArgs } from "@remix-run/node";

import prisma from "~/db.server";
import { verifyWebhook } from "~/lib/payhub.server";
import { unauthenticated } from "~/shopify.server";

/**
 * PayHub → Shopify: handle paylink lifecycle events.
 *
 * URL: POST /webhooks/payhub?shop=<shop.myshopify.com>
 *
 * The shop is passed as a query param because PayHub doesn't know
 * which shop a paylink belongs to from the body — we register one
 * webhook endpoint per shop with a shop-scoped URL.
 */
export async function action({ request }: ActionFunctionArgs) {
  const url = new URL(request.url);
  const shop = url.searchParams.get("shop");
  if (!shop) {
    return new Response("missing shop", { status: 400 });
  }

  const rawBody = await request.text();
  const sig = request.headers.get("hub-signature") ?? "";
  const event = await verifyWebhook(shop, rawBody, sig);

  // paylink_id arrives in payload — fall back to event.payment_id (the
  // PayHub backend uses payment_id for paylink events too).
  const paylinkId =
    (event.payload?.paylink_id as string | undefined) ?? event.paymentId;
  const paylink = await prisma.payLink.findUnique({ where: { id: paylinkId } });
  if (!paylink || paylink.shop !== shop) {
    return new Response(JSON.stringify({ received: true, ignored: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }

  if (event.type === "paylink.paid") {
    await prisma.payLink.update({
      where: { id: paylinkId },
      data: { status: "paid", paidAt: new Date() },
    });
    await markShopifyOrderPaid(shop, paylink.shopifyOrder);
  } else if (event.type === "paylink.expired") {
    await prisma.payLink.update({
      where: { id: paylinkId },
      data: { status: "expired" },
    });
  } else if (event.type === "paylink.cancelled") {
    await prisma.payLink.update({
      where: { id: paylinkId },
      data: { status: "cancelled" },
    });
  } else if (event.type === "paylink.refunded") {
    // Mark as refunded; admin must reconcile inventory.
    await prisma.payLink.update({
      where: { id: paylinkId },
      data: { status: "paid" },
    });
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

async function markShopifyOrderPaid(shop: string, orderId: string): Promise<void> {
  // orderId may be a numeric Shopify order ID or a GID. Coerce.
  const gid = orderId.startsWith("gid://shopify/Order/")
    ? orderId
    : `gid://shopify/Order/${orderId}`;

  const { admin } = await unauthenticated.admin(shop);
  const mutation = /* GraphQL */ `
    mutation OrderMarkAsPaid($input: OrderMarkAsPaidInput!) {
      orderMarkAsPaid(input: $input) {
        order { id displayFinancialStatus }
        userErrors { field message }
      }
    }
  `;
  const res = await admin.graphql(mutation, { variables: { input: { id: gid } } });
  const body = (await res.json()) as {
    data?: {
      orderMarkAsPaid?: {
        userErrors?: Array<{ message: string }>;
      };
    };
  };
  const errors = body.data?.orderMarkAsPaid?.userErrors ?? [];
  if (errors.length > 0) {
    // Likely "order is already paid" — fine to swallow on idempotent replays.
    console.warn("orderMarkAsPaid:", errors.map((e) => e.message).join("; "));
  }
}
