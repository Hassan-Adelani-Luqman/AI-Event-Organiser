import { expect, test } from "@playwright/test";

test("event pages are rendered on the server with link-preview tags", async ({ page, request }) => {
  await page.goto("/explore/musanze");
  await page.getByRole("heading", { level: 3 }).first().click();
  await expect(page).toHaveURL(/\/events\//);
  const path = new URL(page.url()).pathname;
  const title = await page.getByRole("heading", { level: 1 }).innerText();

  // The raw HTML (no JavaScript) already has the event
  const html = await (await request.get(path)).text();
  expect(html).toContain(`<title>${title} · Spott</title>`);
  expect(html).toContain(`<meta property="og:title" content="${title}"/>`);
  expect(html).toMatch(/<meta property="og:image" content="[^"]+opengraph-image/);
  expect(html).toContain(`<h1 class="text-4xl md:text-5xl font-bold mb-4">${title}</h1>`);

  const ogImage = html.match(/<meta property="og:image" content="([^"]+)"/)![1];
  const image = await request.get(new URL(ogImage).pathname + new URL(ogImage).search);
  expect(image.headers()["content-type"]).toBe("image/png");
});

test("unknown events are a 404", async ({ request }) => {
  expect((await request.get("/events/no-such-event")).status()).toBe(404);
});

test("the sitemap lists events and robots.txt hides private pages", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/explore/kigali</loc>");
  expect(sitemap).toMatch(/\/events\/[a-z0-9-]+<\/loc>/);

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /tickets/");
  expect(robots).toContain("Sitemap:");
});

test("explore's public sections are in the server-rendered page", async ({ request }) => {
  const html = await (await request.get("/explore")).text();
  expect(html).toContain("Browse by Category");
  expect(html).toContain("Popular Across Rwanda");
  expect(html).toMatch(/\/events\/|href="\/explore\/tech"|Technology/);
});
