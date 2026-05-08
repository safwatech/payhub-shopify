import type { LoaderFunctionArgs } from "@remix-run/node";
import { redirect } from "@remix-run/node";
import { Form, useLoaderData } from "@remix-run/react";

import { login } from "~/shopify.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }
  return { showForm: Boolean(login) };
}

export default function App() {
  const { showForm } = useLoaderData<typeof loader>();
  return (
    <main style={{ padding: "3rem", fontFamily: "Inter, system-ui, sans-serif" }}>
      <h1>PayHub for Shopify</h1>
      <p>
        Accept Sadad, Moamalat, Mobicash, T-Lync, and Adfali payments via
        PayHub Pay-Links. Customers complete checkout on a hosted PayHub
        page; orders are auto-marked paid via webhook.
      </p>
      {showForm ? (
        <Form method="post" action="/auth/login" style={{ marginTop: "1.5rem" }}>
          <label>
            <span>Shop domain</span>{" "}
            <input
              type="text"
              name="shop"
              placeholder="my-shop.myshopify.com"
              required
              style={{ padding: "0.4rem 0.6rem", minWidth: "20rem" }}
            />
          </label>{" "}
          <button type="submit">Install</button>
        </Form>
      ) : null}
    </main>
  );
}
