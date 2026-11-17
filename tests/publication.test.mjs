import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";

test("the article collection contains the real launch article, not seeded demo content", async () => {
  const directory = new URL("../src/content/posts/", import.meta.url);
  const files = await readdir(directory, { recursive: true });
  assert.ok(files.includes("2026/11/introducing-app-service-builder/index.md"));
  for (const name of files.filter(name => /\.mdx?$/.test(name))) {
    const source = await readFile(new URL(name, directory), "utf8");
    const frontmatter = source.match(/^---\n([\s\S]*?)\n---\n/)?.[1];
    assert.ok(frontmatter);
    assert.doesNotMatch(frontmatter, /^demo:\s*true$|^author:\s*demo-editor$/m);
  }
  for (const name of [
    "a-small-manifest.mdx", "a-better-local-loop.md", "build-is-not-deploy.md",
    "static-does-not-mean-simple.md", "links-that-are-not-ready.md", "unpublished-example.md",
  ]) assert.ok(!files.includes(name), `Seeded article remains: ${name}`);
});

test("the launch publication change retains release metadata and explicit pre-merge editorial blockers", async () => {
  const source = await readFile(new URL("../src/content/posts/2026/11/introducing-app-service-builder/index.md", import.meta.url), "utf8");
  assert.match(source, /^summary: "Announcing the public preview of App Service Builder:/m);
  assert.doesNotMatch(source, /planned public preview/i);
  for (const field of [
    "date: 2026-11-17", "author: jordan-selig", "draft: false", "demo: false",
    "featured: true", "src: ./media/announcement-cover.svg",
  ]) assert.ok(source.includes(field), `Missing launch metadata: ${field}`);
  assert.doesNotMatch(source, /EARLY-ACCESS CUSTOMER QUOTE|OPTIONAL SECOND CUSTOMER QUOTE/);
  const checklist = await readFile(new URL("../README.md", import.meta.url), "utf8");
  assert.ok(checklist.includes("Launch editorial checklist before merging the publication PR"));
  assert.match(checklist, /Hold the publication PR until launch approval and the remaining editorial items are\s+resolved\./);
  assert.ok(checklist.includes("not an automatic publication schedule"));
  assert.doesNotMatch(source, /Editorial checklist|Ensure the separate documentation PR/);
  assert.ok(source.includes("[public roadmap](/roadmap.html)"));
  assert.ok(source.includes("[submit feature requests and vote on existing ones](/feature-requests.html)"));
  assert.doesNotMatch(source, /\]\(#\)|^# /m);
});

test("the early-user section includes both supplied testimonials and attributions", async () => {
  const source = await readFile(new URL("../src/content/posts/2026/11/introducing-app-service-builder/index.md", import.meta.url), "utf8");
  const section = source.split("## What we are hearing from early users\n")[1]?.split("\n## ")[0];
  assert.ok(section, "The testimonial section must be present.");
  assert.ok(section.includes('> "I built a weather app with a backend and authentication using App Service Builder,'));
  assert.ok(section.includes("Looking ahead, I'd love to see even deeper integration with Microsoft Entra"));
  assert.ok(section.includes("Peter Paul Kirschner, Software Architect & Founder @ KYANIS"));
  assert.ok(section.includes('> "Having been a huge fan of Static Web Apps over the last few years, App Service Builder provides even more options for deploying your applications! Being able to create, build, and deploy all from the command line with an AI agent makes it so much easier to prototype a new application - and the integration with GitHub means that it\'s always up to date! I can\'t wait to see where the team go with this!"'));
  assert.ok(section.includes("**Stacy Cashmore, Omniplan Development B.V.**"));
});

test("the launch walkthrough links the deployed example and uses real colocated screenshots", async () => {
  const directory = new URL("../src/content/posts/2026/11/introducing-app-service-builder/", import.meta.url);
  const source = await readFile(new URL("index.md", directory), "utf8");
  assert.doesNotMatch(source, /VISUAL PLACEHOLDER/);
  assert.ok(source.includes("<!-- Source and deployment screenshots captured November 3, 2026, from an existing preview workflow. Review against the launch UI before publication. -->"));
  assert.doesNotMatch(source, /^\*Screenshots captured|Launch-region availability is described below/m);
  assert.ok(source.includes("[Vite app](https://github.com/AzureAppService/app-service-builder-vite) deployed with App Service Builder"));
  assert.doesNotMatch(source, /github\.com\/seligj95\/app-service-builder-vite|media\/running-app\.webp/);
  assert.ok(source.includes("](./media/vite-sample.png)"));
  const screenshot = await readFile(new URL("media/vite-sample.png", directory));
  assert.equal(screenshot.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  for (const name of ["github-source.webp", "deployment-steps.webp"]) {
    assert.ok(source.includes(`](./media/${name})`));
    const image = await readFile(new URL(`media/${name}`, directory));
    assert.equal(image.subarray(0, 4).toString(), "RIFF");
    assert.equal(image.subarray(8, 12).toString(), "WEBP");
  }
});

test("the launch article uses confirmed availability, documentation, portal and feedback guidance", async () => {
  const source = await readFile(new URL("../src/content/posts/2026/11/introducing-app-service-builder/index.md", import.meta.url), "utf8");
  assert.ok(source.includes("available in **West US 2** and open to **all Azure subscriptions**"));
  assert.ok(source.includes("[supported regions](https://builder.appservice.azure.com/docs/resources/regions/)"));
  assert.ok(source.includes("[App Service Builder documentation](https://builder.appservice.azure.com/docs/)"));
  assert.ok(source.includes("[Builder portal](https://builder.appservice.azure.com/)"));
  assert.ok(source.includes("Use the feedback button in the Builder portal's navigation bar."));
  assert.doesNotMatch(source, /AVAILABILITY PLACEHOLDER|Public quickstart and Preview availability\/limits|Approved launch portal URL|Confirm the launch feedback destination/);
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
  assert.ok(readme.includes("Ensure the separate documentation PR has landed before publication."));
});

test("publication pages no longer default to demo noindex metadata", async () => {
  const layout = await readFile(new URL("../src/layouts/SiteLayout.astro", import.meta.url), "utf8");
  assert.match(layout, /demo = false/);
  assert.match(layout, /\(demo \|\| previewDrafts\)/);
  for (const path of ["roadmap.astro", "roadmap/completed.astro"]) {
    const page = await readFile(new URL(`../src/pages/${path}`, import.meta.url), "utf8");
    assert.doesNotMatch(page, /<SiteLayout[^>]*\bdemo(?:\s|>)/);
  }
  const home = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
  assert.doesNotMatch(home, /original demo articles|Real stories and resource links/);
  assert.ok(home.includes("No articles have been published yet."));
});

test("the launch cover uses the approved self-contained SVG palette and colocated metadata", async () => {
  const directory = new URL("../src/content/posts/2026/11/introducing-app-service-builder/", import.meta.url);
  const svg = await readFile(new URL("media/announcement-cover.svg", directory), "utf8");
  assert.match(svg, /width="960" height="680" viewBox="0 0 960 680"/);
  assert.match(svg, /<title>[^<]+<\/title>/);
  const logo = svg.match(/<svg[^>]*data-brand-logo=""[^>]*>([\s\S]*?)<\/svg>/)?.[1];
  assert.ok(logo, "The announcement must include the approved Builder logo.");
  const brand = await readFile(new URL("../public/assets/brand/app-service-builder.svg", import.meta.url), "utf8");
  assert.equal(logo.trim(), brand.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").trim(), "Preserve the original logo artwork and colors.");
  const surroundingArt = svg.replace(logo, "");
  const colors = new Set(["#F0ECF8", "#E7DDF4", "#DACBEE", "#947CB8", "#442679", "#FFFFFF", "#202636"]);
  for (const [color] of surroundingArt.matchAll(/#[0-9A-Fa-f]{3,8}\b/g)) assert.ok(colors.has(color), `Unapproved cover color: ${color}`);
  assert.doesNotMatch(svg, /<script|<foreignObject|<image|<animate|\bon\w+=|\bhref=/i);
  const ids = new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  for (const [, reference] of svg.matchAll(/url\(([^)]+)\)/g)) {
    assert.match(reference, /^#[a-zA-Z][\w-]*$/);
    assert.ok(ids.has(reference.slice(1)), `Missing local SVG definition: ${reference}`);
  }
  const post = await readFile(new URL("index.md", directory), "utf8");
  const article = await readFile(new URL("../src/pages/posts/[slug].astro", import.meta.url), "utf8");
  assert.match(post, /src: \.\/media\/announcement-cover\.svg/);
  assert.match(post, /alt: "Introducing Azure App Service Builder/);
  assert.match(article, /<Image src=\{image\.src\} alt=\{image\.alt\}/);
});
