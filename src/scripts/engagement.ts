import { sitePath } from "../lib/urls";

const pending: Array<() => Promise<void>> = [];
for (const counter of document.querySelectorAll<HTMLElement>("[data-article-engagement]")) {
  if (counter.dataset.enabled !== "true"
    || ["localhost", "127.0.0.1", "::1", "[::1]"].includes(location.hostname)) continue;
  const slug = counter.dataset.slug;
  const comments = counter.querySelector<HTMLElement>("[data-comment-count]");
  const reactions = counter.querySelector<HTMLElement>("[data-reaction-count]");
  const status = counter.querySelector<HTMLElement>("[data-engagement-status]");
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !comments || !reactions || !status) continue;
  const load = async () => {
    const endpoint = counter.dataset.kind === "roadmap" ? "roadmap-engagement" : "engagement";
    const response = await fetch(sitePath(`/api/${endpoint}/${slug}`), {
      signal: AbortSignal.timeout(6_000), credentials: "omit", cache: "no-store",
    });
    if (!response.ok) throw new Error(`Discussion count API returned HTTP ${response.status}.`);
    const data: { comments?: unknown; reactions?: unknown } = await response.json();
    if (typeof data.comments !== "number" || !Number.isSafeInteger(data.comments) || data.comments < 0
      || typeof data.reactions !== "number" || !Number.isSafeInteger(data.reactions) || data.reactions < 0) {
      throw new Error("Discussion count API returned invalid counts.");
    }
    comments.textContent = `${data.comments.toLocaleString()} ${data.comments === 1 ? "comment" : "comments"}`;
    reactions.textContent = `${data.reactions.toLocaleString()} ${data.reactions === 1 ? "reaction" : "reactions"}`;
    counter.hidden = false;
  };
  pending.push(() => load().catch((error: unknown) => {
    console.warn("Discussion counts are unavailable.", error instanceof Error ? error.message : "Unknown error");
    comments.hidden = true;
    reactions.hidden = true;
    status.textContent = "Comments & reactions unavailable";
    status.hidden = false;
    counter.hidden = false;
  }));
}

const drain = async () => {
  let next: (() => Promise<void>) | undefined;
  while ((next = pending.shift())) await next();
};
void drain();
void drain();
