import { z } from "astro/zod";

export const publicationManifest = z.object({
  version: z.literal(1),
  cutoff: z.iso.datetime({ offset: true }),
  posts: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/))
    .refine((posts) => new Set(posts).size === posts.length, "Duplicate publication slugs."),
});

export function missingPublishedPosts(candidate, live) {
  candidate = publicationManifest.parse(candidate);
  live = publicationManifest.parse(live);
  if (Date.parse(live.cutoff) > Date.parse(candidate.cutoff)) {
    throw new Error("The live publication cutoff is newer; do not deploy an older cutoff.");
  }
  return candidate.posts.filter((slug) => !live.posts.includes(slug));
}

export function publicationUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash
    || !url.pathname.endsWith("/")) {
    throw new Error("BLOG_PUBLIC_SITE_URL must be an HTTPS site URL ending in /, without credentials, query, or fragment.");
  }
  return new URL("publication.json", url);
}

export async function fetchPublication(value, fetchImpl = fetch) {
  const url = publicationUrl(value);
  url.searchParams.set("publication-check", Date.now().toString());
  const response = await fetchImpl(url, {
    redirect: "error", cache: "no-store", signal: AbortSignal.timeout(30_000),
    headers: { "Cache-Control": "no-cache" },
  });
  if (!response.ok) throw new Error(`Publication manifest request failed: HTTP ${response.status}.`);
  const manifest = publicationManifest.parse(await response.json());
  if (Date.parse(manifest.cutoff) > Date.now()) throw new Error("Live publication cutoff is in the future.");
  return manifest;
}
