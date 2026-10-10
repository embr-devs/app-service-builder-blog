export function createEngagementStore({ config, slugs, pathPrefix = "/posts", fetcher = fetch, now = Date.now }) {
  if (!/^[a-z0-9-]+\/[a-z0-9-]+$/i.test(config.repository) || !config.category) {
    throw new Error("Invalid comments configuration.");
  }
  const published = new Set(slugs);
  if (!["/posts", "/roadmap"].includes(pathPrefix)) throw new Error("Invalid discussion path.");
  const cache = new Map();
  const load = async (slug) => {
    const url = new URL("https://giscus.app/api/discussions");
    url.search = new URLSearchParams({
      repo: config.repository, category: config.category,
      term: `${pathPrefix}/${slug}.html`, strict: "true", first: "1",
    }).toString();
    const response = await fetcher(url, {
      signal: AbortSignal.timeout(4_000), redirect: "error",
      headers: { Accept: "application/json" },
    });
    let text = "";
    let bytes = 0;
    const decoder = new TextDecoder();
    for await (const chunk of response.body) {
      bytes += chunk.byteLength;
      if (bytes > 128 * 1024) throw new Error("Discussion response is too large.");
      text += decoder.decode(chunk, { stream: true });
    }
    text += decoder.decode();
    const data = JSON.parse(text);
    if (response.status === 404 && data.error === "Discussion not found") {
      return { comments: 0, reactions: 0 };
    }
    if (!response.ok) throw new Error(`Discussion service returned HTTP ${response.status}.`);
    const discussion = data.discussion;
    if (discussion?.repository?.nameWithOwner !== config.repository
      || !Number.isSafeInteger(discussion.totalCommentCount) || discussion.totalCommentCount < 0
      || !Number.isSafeInteger(discussion.reactionCount) || discussion.reactionCount < 0) {
      throw new Error("Discussion service returned invalid counts.");
    }
    return { comments: discussion.totalCommentCount, reactions: discussion.reactionCount };
  };
  return {
    read(slug) {
      if (!published.has(slug)) throw new Error("Unknown published article.");
      const prior = cache.get(slug);
      if (prior && prior.expiresAt > now()) return prior.promise;
      const entry = { expiresAt: now() + 120_000, promise: null };
      entry.promise = load(slug).catch((error) => {
        entry.expiresAt = now() + 30_000;
        throw error;
      });
      cache.set(slug, entry);
      return entry.promise;
    },
  };
}
