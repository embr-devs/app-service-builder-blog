import { sitePath } from "../lib/urls";

for (const counter of document.querySelectorAll<HTMLElement>("[data-article-views]")) {
  if (counter.dataset.enabled !== "true"
    || ["localhost", "127.0.0.1", "::1", "[::1]"].includes(location.hostname)) continue;
  const slug = counter.dataset.slug;
  if (slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    const show = (value: number) => {
      counter.textContent = `${value.toLocaleString()} ${value === 1 ? "view" : "views"}`;
      counter.title = "Approximate views: one per browser session per article per UTC day.";
      counter.hidden = false;
    };
    const load = async () => {
      let session: string | null = null;
      if (counter.dataset.readOnly !== "true") {
        try {
          const key = "builder-blog-view-session";
          session = sessionStorage.getItem(key);
          if (!session || !/^[0-9a-f-]{36}$/i.test(session)) {
            session = crypto.randomUUID();
            sessionStorage.setItem(key, session);
          }
        } catch {
          console.warn("View-session storage is unavailable; displaying the count without recording a view.");
          session = null;
        }
      }
      const url = sitePath(`/api/views/${slug}`);
      const response = await fetch(url, {
        method: session ? "POST" : "GET",
        headers: session ? { "Content-Type": "application/json" } : {},
        body: session ? JSON.stringify({ session }) : undefined,
        signal: AbortSignal.timeout(6_000),
        credentials: "omit",
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`View API returned HTTP ${response.status}.`);
      const data: { views?: unknown } = await response.json();
      if (typeof data.views !== "number" || !Number.isSafeInteger(data.views) || data.views < 0) {
        throw new Error("View API returned an invalid count.");
      }
      show(data.views);
    };
    load().catch((error: unknown) => {
      console.warn("Article view count is unavailable.", error instanceof Error ? error.message : "Unknown error");
      counter.textContent = "Views unavailable";
      counter.hidden = false;
    });
  }
}
