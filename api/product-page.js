import { fetchProductByHandle, SITE_URL } from "./_lib/shopify.js";

const HANDLE = /^[\p{L}\p{N}_-]{1,255}$/u;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function summarize(text, limit = 155) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  return `${clean.slice(0, limit).replace(/\s+\S*$/, "")}…`;
}

function setMeta(html, attribute, name, content) {
  const pattern = new RegExp(`<meta\\s+${attribute}="${name}"\\s+content="[^"]*"\\s*/?>`);
  const tag = `<meta ${attribute}="${name}" content="${escapeHtml(content)}" />`;
  return pattern.test(html)
    ? html.replace(pattern, () => tag)
    : html.replace("</head>", () => `${tag}\n</head>`);
}

export function renderProductHtml(shell, product) {
  const url = `${SITE_URL}/products/${encodeURIComponent(product.handle)}`;
  const title = `${product.title} | Fire and Soap`;
  const description =
    summarize(product.description ?? "") || `${product.title}, handcrafted by Fire and Soap.`;
  const image = product.featuredImage?.url;
  const min = product.priceRange.minVariantPrice;
  const max = product.priceRange.maxVariantPrice;
  const availability = `https://schema.org/${product.availableForSale ? "InStock" : "OutOfStock"}`;
  const offers =
    Number(min.amount) === Number(max.amount)
      ? { "@type": "Offer", price: min.amount, priceCurrency: min.currencyCode, availability, url }
      : {
          "@type": "AggregateOffer",
          lowPrice: min.amount,
          highPrice: max.amount,
          priceCurrency: min.currencyCode,
          availability,
          url,
        };
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description,
    ...(image ? { image: [image] } : {}),
    brand: { "@type": "Brand", name: "Fire and Soap" },
    offers,
  };

  let html = shell
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(title)}</title>`)
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      () => `<link rel="canonical" href="${escapeHtml(url)}" />`,
    );
  html = setMeta(html, "name", "description", description);
  html = setMeta(html, "property", "og:type", "product");
  html = setMeta(html, "property", "og:url", url);
  html = setMeta(html, "name", "twitter:title", title);
  html = setMeta(html, "property", "og:title", title);
  html = setMeta(html, "property", "og:description", description);
  html = setMeta(html, "name", "twitter:description", description);
  if (image) {
    html = setMeta(html, "property", "og:image", image);
    html = setMeta(html, "property", "og:image:alt", product.title);
    html = setMeta(html, "name", "twitter:image", image);
  }
  return html.replace(
    "</head>",
    () =>
      `<script type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, "\\u003c")}</script>\n</head>`,
  );
}

/**
 * Serves /products/<handle>: the normal app page, with this product's title, description and
 * preview image filled in, because Google previews and social apps read those before any script runs.
 */
export default async function handler(req, res) {
  const raw = req.query?.handle;
  const handle = String(Array.isArray(raw) ? raw[0] : raw ?? "").toLowerCase();
  if (!HANDLE.test(handle)) {
    res.statusCode = 302;
    res.setHeader("Location", "/#shop");
    res.end();
    return;
  }

  const [shellResult, productResult] = await Promise.allSettled([
    fetch(`https://${req.headers["x-forwarded-host"] ?? req.headers.host}/index.html`).then((response) => {
      if (!response.ok) throw new Error(`Page shell failed (${response.status}).`);
      return response.text();
    }),
    fetchProductByHandle(handle),
  ]);

  // Without the page shell, fall back to the in-page route, which needs no server.
  if (shellResult.status === "rejected" || !shellResult.value.includes('id="root"')) {
    res.statusCode = 302;
    res.setHeader("Location", `/#product-${encodeURIComponent(handle)}`);
    res.setHeader("Cache-Control", "no-store");
    res.end();
    return;
  }

  let html = shellResult.value;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  if (productResult.status === "rejected") {
    // Shopify is unreachable: the app still loads and shows its own error.
    res.statusCode = 200;
    res.setHeader("Cache-Control", "no-store");
  } else if (!productResult.value) {
    res.statusCode = 404;
    res.setHeader("Cache-Control", "no-store");
    html = setMeta(html, "name", "robots", "noindex");
  } else {
    res.statusCode = 200;
    // Short, because the page names the current build's script files.
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60");
    html = renderProductHtml(html, productResult.value);
  }
  res.end(html);
}
