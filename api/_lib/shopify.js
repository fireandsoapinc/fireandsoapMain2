const SITE_URL = "https://www.fireandsoap.com";

async function shopifyQuery(query, variables = {}) {
  const domain = process.env.VITE_SHOPIFY_STORE_DOMAIN;
  const token = process.env.VITE_SHOPIFY_STOREFRONT_TOKEN;
  if (!domain) throw new Error("Shopify is not configured.");

  const response = await fetch(`https://${domain}/api/2024-10/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "X-Shopify-Storefront-Access-Token": token } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) throw new Error(`Shopify request failed (${response.status}).`);

  const json = await response.json();
  if (json.errors?.length) throw new Error(json.errors.map((error) => error.message).join(" | "));
  return json.data;
}

export async function fetchProductByHandle(handle) {
  const data = await shopifyQuery(
    `query ProductPage($handle: String!) {
      product(handle: $handle) {
        handle
        title
        description
        availableForSale
        featuredImage { url }
        priceRange {
          minVariantPrice { amount currencyCode }
          maxVariantPrice { amount currencyCode }
        }
      }
    }`,
    { handle },
  );
  return data?.product ?? null;
}

export async function fetchProductHandles() {
  const data = await shopifyQuery(
    `query ProductHandles { products(first: 250) { edges { node { handle updatedAt } } } }`,
  );
  return (data?.products?.edges ?? []).map((edge) => edge.node);
}

export { SITE_URL };
