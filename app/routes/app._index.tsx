import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { Form, useActionData, useLoaderData } from "@remix-run/react";
import {
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  FormLayout,
  Layout,
  Page,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";

import prisma from "~/db.server";
import { createPayLink } from "~/lib/payhub.server";
import { authenticate } from "~/shopify.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);
  const config = await prisma.payhubConfig.findUnique({
    where: { shop: session.shop },
  });
  const recent = await prisma.payLink.findMany({
    where: { shop: session.shop },
    orderBy: { createdAt: "desc" },
    take: 10,
  });
  return { shop: session.shop, config, recent };
}

export async function action({ request }: ActionFunctionArgs) {
  const { session } = await authenticate.admin(request);
  const form = await request.formData();
  const intent = form.get("intent");

  if (intent === "save-config") {
    const apiKey = String(form.get("apiKey") ?? "").trim();
    const webhookSecretHex = String(form.get("webhookSecretHex") ?? "").trim();
    const baseUrl = String(form.get("baseUrl") ?? "https://app.payhub.ly").trim();
    const expirySeconds = Number(form.get("expirySeconds") ?? 86400);
    if (!apiKey.startsWith("phk_")) {
      return { error: "API key must start with 'phk_'" };
    }
    await prisma.payhubConfig.upsert({
      where: { shop: session.shop },
      update: { apiKey, webhookSecretHex, baseUrl, expirySeconds },
      create: { shop: session.shop, apiKey, webhookSecretHex, baseUrl, expirySeconds },
    });
    return { success: "Configuration saved." };
  }

  if (intent === "create-paylink") {
    const orderId = String(form.get("orderId") ?? "").trim();
    const amount = Number(form.get("amount") ?? 0);
    const currency = String(form.get("currency") ?? "LYD");
    const description = String(form.get("description") ?? "").trim() || undefined;
    if (!orderId || amount <= 0) {
      return { error: "Order ID and a positive amount are required." };
    }
    const amountMinor = currency.toUpperCase() === "LYD" ? Math.round(amount * 1000) : Math.round(amount * 100);
    try {
      const paylink = await createPayLink(session.shop, {
        amountMinor,
        currency,
        merchantOrderRef: orderId,
        description,
      });
      await prisma.payLink.create({
        data: {
          id: paylink.id,
          shop: session.shop,
          shopifyOrder: orderId,
          amountMinor: paylink.amount_minor,
          currency: paylink.currency,
          url: paylink.url,
          shortToken: paylink.short_token,
          status: paylink.status,
        },
      });
      return { paylink };
    } catch (err) {
      const msg = err instanceof Response ? await err.text() : (err as Error).message;
      return { error: `Pay-link creation failed: ${msg}` };
    }
  }

  return { error: "Unknown intent" };
}

export default function Index() {
  const { config, recent } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  return (
    <Page title="PayHub">
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingMd">Configuration</Text>
              {actionData?.success ? <Banner tone="success">{actionData.success}</Banner> : null}
              {actionData?.error ? <Banner tone="critical">{actionData.error}</Banner> : null}
              <Form method="post">
                <input type="hidden" name="intent" value="save-config" />
                <FormLayout>
                  <TextField
                    label="API key (phk_…)"
                    name="apiKey"
                    type="password"
                    autoComplete="off"
                    defaultValue={config?.apiKey ?? ""}
                  />
                  <TextField
                    label="Webhook secret (hex)"
                    name="webhookSecretHex"
                    type="password"
                    autoComplete="off"
                    defaultValue={config?.webhookSecretHex ?? ""}
                  />
                  <TextField
                    label="Base URL"
                    name="baseUrl"
                    autoComplete="off"
                    defaultValue={config?.baseUrl ?? "https://app.payhub.ly"}
                  />
                  <TextField
                    label="Pay-link expiry (seconds)"
                    name="expirySeconds"
                    type="number"
                    min={60}
                    max={2592000}
                    autoComplete="off"
                    defaultValue={String(config?.expirySeconds ?? 86400)}
                  />
                  <Button submit variant="primary">Save configuration</Button>
                </FormLayout>
              </Form>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingMd">Generate a pay-link</Text>
              <Text as="p" tone="subdued">
                Paste a Shopify order ID and an amount. Share the resulting
                URL with your customer; the order auto-marks paid when the
                customer completes payment.
              </Text>
              <Form method="post">
                <input type="hidden" name="intent" value="create-paylink" />
                <FormLayout>
                  <FormLayout.Group>
                    <TextField label="Shopify order ID" name="orderId" autoComplete="off" />
                    <TextField label="Amount" name="amount" type="number" step="0.001" autoComplete="off" />
                    <Select
                      label="Currency"
                      name="currency"
                      options={[
                        { label: "LYD", value: "LYD" },
                        { label: "USD", value: "USD" },
                        { label: "EUR", value: "EUR" },
                      ]}
                    />
                  </FormLayout.Group>
                  <TextField label="Description (optional)" name="description" autoComplete="off" />
                  <Button submit variant="primary">Create pay-link</Button>
                </FormLayout>
              </Form>
              {actionData && "paylink" in actionData && actionData.paylink ? (
                <Banner tone="success">
                  Pay-link created:{" "}
                  <a href={actionData.paylink.url} target="_blank" rel="noreferrer">
                    {actionData.paylink.url}
                  </a>
                </Banner>
              ) : null}
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingMd">Recent pay-links</Text>
              {recent.length === 0 ? (
                <Text as="p" tone="subdued">No pay-links yet.</Text>
              ) : (
                <Box>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9em" }}>
                    <thead>
                      <tr>
                        <th align="left">Order</th>
                        <th align="left">Amount</th>
                        <th align="left">Status</th>
                        <th align="left">URL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recent.map((p) => (
                        <tr key={p.id}>
                          <td>{p.shopifyOrder}</td>
                          <td>{(p.amountMinor / 1000).toFixed(3)} {p.currency}</td>
                          <td>{p.status}</td>
                          <td>
                            <a href={p.url} target="_blank" rel="noreferrer">{p.shortToken}</a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Box>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
