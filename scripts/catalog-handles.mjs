// Writes the catalog's product and collection handles to src/generated/handles.json
// before each build, so src/proxy.ts can pass known pages through with no network
// work. If the catalog can't be reached, it keeps the previous list; Proxy asks the
// Storefront API about any handle not in it.
import { mkdir, writeFile } from "node:fs/promises";

const domain = (process.env.SHOPIFY_STORE_DOMAIN || "furniture.mock.shop")
  .replace(/^https?:\/\//, "")
  .replace(/\/.*$/, "");
const version = process.env.SHOPIFY_API_VERSION || "2026-10";
const mock = domain.endsWith("mock.shop");
const endpoint = mock ? `https://${domain}/api` : `https://${domain}/api/${version}/graphql.json`;
const headers = { "Content-Type": "application/json" };
if (!mock && process.env.SHOPIFY_STOREFRONT_TOKEN)
  headers["X-Shopify-Storefront-Access-Token"] = process.env.SHOPIFY_STOREFRONT_TOKEN;

const query = "{ products(first: 250) { nodes { handle } } collections(first: 250) { nodes { handle } } }";
let products = [];
let collections = [];
try {
  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(15_000),
  });
  const json = await res.json();
  products = json.data.products.nodes.map((n) => n.handle);
  collections = json.data.collections.nodes.map((n) => n.handle);
} catch (error) {
  // Keep the last good list (committed to git) rather than writing an empty one.
  console.warn(`catalog-handles: catalog unreachable (${error.message}); keeping the previous list`);
  process.exit(0);
}
await mkdir(new URL("../src/generated/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../src/generated/handles.json", import.meta.url),
  `${JSON.stringify({ products, collections }, null, 2)}\n`,
);
console.log(`catalog-handles: ${products.length} products, ${collections.length} collections`);
