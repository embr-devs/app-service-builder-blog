const section = document.querySelector<HTMLElement>(".article-comments");
const loadButton = section?.querySelector<HTMLButtonElement>("[data-load-comments]");
const commentsStatus = section?.querySelector<HTMLElement>("[data-comments-status]");
const container = section?.querySelector<HTMLElement>(".giscus");

if (section && loadButton && commentsStatus && container) {
  const origin = "https://giscus.app";
  const root = document.documentElement;
  let script: HTMLScriptElement | undefined;
  let timeout: number | undefined;
  const iframe = () => container.querySelector<HTMLIFrameElement>("iframe.giscus-frame");
  const theme = () => root.dataset.theme === "dark" ? "dark_dimmed" : "light";
  const syncTheme = () => {
    iframe()?.contentWindow?.postMessage({ giscus: { setConfig: { theme: theme() } } }, origin);
  };
  const fail = () => {
    window.clearTimeout(timeout);
    console.warn("GitHub comments could not be loaded. Retry or use the GitHub discussion link.");
    commentsStatus.textContent = "Comments are unavailable right now. Try again, or view discussions on GitHub.";
    commentsStatus.hidden = false;
    loadButton.textContent = "Retry comments";
    loadButton.disabled = false;
    loadButton.hidden = false;
  };
  const load = () => {
    loadButton.disabled = true;
    loadButton.hidden = false;
    commentsStatus.textContent = "Loading GitHub comments...";
    commentsStatus.hidden = false;
    script?.remove();
    container.replaceChildren();
    script = document.createElement("script");
    script.src = `${origin}/client.js`;
    script.async = true;
    script.crossOrigin = "anonymous";
    Object.assign(script.dataset, {
      repo: section.dataset.repo,
      repoId: section.dataset.repoId,
      category: section.dataset.category,
      categoryId: section.dataset.categoryId,
      mapping: "specific",
      term: section.dataset.term,
      strict: "1",
      reactionsEnabled: "1",
      emitMetadata: "0",
      inputPosition: "top",
      theme: theme(),
      lang: "en",
      loading: "eager",
    });
    script.addEventListener("error", fail);
    script.addEventListener("load", () => {
      const frame = iframe();
      if (!frame) {
        fail();
        return;
      }
      frame.title = "Article comments powered by GitHub Discussions";
    });
    timeout = window.setTimeout(fail, 20_000);
    section.append(script);
  };

  loadButton.hidden = false;
  loadButton.addEventListener("click", load);
  container.addEventListener("load", (event) => {
    if (event.target !== iframe()) return;
    window.clearTimeout(timeout);
    commentsStatus.textContent = "";
    commentsStatus.hidden = true;
    loadButton.hidden = true;
    syncTheme();
  }, true);
  new MutationObserver(syncTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener("message", (event: MessageEvent<unknown>) => {
    const frame = iframe();
    if (!frame || event.origin !== origin || event.source !== frame.contentWindow) return;
    if (!event.data || typeof event.data !== "object" || !("giscus" in event.data)) return;
    const message = event.data.giscus;
    if (!message || typeof message !== "object" || !("error" in message) || typeof message.error !== "string") return;
    if (!message.error.includes("Discussion not found")) fail();
  });

  // Complete a sign-in the reader already initiated without leaving its session in the URL.
  if (new URL(window.location.href).searchParams.has("giscus")) load();
}
