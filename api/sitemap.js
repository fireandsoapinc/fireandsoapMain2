import { fetchProductHandles, SITE_URL } from "./_lib/shopify.js";

/** Serves /sitemap.xml, so products added in Shopify are listed without a deploy. */
export default async function handler(_req, res) {
  let products = [];
  let complete = true;
  try {
    products = await fetchProductHandles();
  } catch {
    complete = false;
  }

  const urls = [
    `  <url>\n    <loc>${SITE_URL}/</loc>\n  </url>`,
    `  <url>\n    <loc>${SITE_URL}/myaura</loc>\n  </url>`,
    ...products.map(
      (product) =>
        `  <url>\n    <loc>${SITE_URL}/products/${encodeURIComponent(product.handle)}</loc>\n    <lastmod>${product.updatedAt}</lastmod>\n  </url>`,
    ),
  ];

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", complete ? "public, max-age=3600, s-maxage=3600" : "no-store");
  res.end(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
  );
}
