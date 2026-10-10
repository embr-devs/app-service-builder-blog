export function mountComments(section: HTMLElement) {
const loadButton = section?.querySelector<HTMLButtonElement>("[data-load-comments]");
const commentsStatus = section?.querySelector<HTMLElement>("[data-comments-status]");
const container = section?.querySelector<HTMLElement>(".giscus");

if (section && loadButton && commentsStatus && container) {
  const origin = "https://giscus.app";
  const root = document.documentElement;
  let script: HTMLScriptElement | undefined;
  let timeout: number | undefined;
  let disposed = false;
  const iframe = () => container.querySelector<HTMLIFrameElement>("iframe.giscus-frame");
  const theme = () => root.dataset.theme === "dark" ? "dark_dimmed" : "light";
  const syncTheme = () => {
    iframe()?.contentWindow?.postMessage({ giscus: { setConfig: { theme: theme() } } }, origin);
  };
  const fail = () => {
    if (disposed) return;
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
    loadButton.hidden = true;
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
      if (disposed) return;
      const frame = iframe();
      if (!frame) {
        fail();
        return;
      }
      frame.title = "Comments powered by GitHub Discussions";
    });
    timeout = window.setTimeout(fail, 20_000);
    section.append(script);
  };

  loadButton.addEventListener("click", load);
  const onFrameLoad = (event: Event) => {
    if (event.target !== iframe()) return;
    window.clearTimeout(timeout);
    commentsStatus.textContent = "";
    commentsStatus.hidden = true;
    loadButton.hidden = true;
    syncTheme();
  };
  container.addEventListener("load", onFrameLoad, true);
  const observer = new MutationObserver(syncTheme);
  observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  const onMessage = (event: MessageEvent<unknown>) => {
    const frame = iframe();
    if (!frame || event.origin !== origin || event.source !== frame.contentWindow) return;
    if (!event.data || typeof event.data !== "object" || !("giscus" in event.data)) return;
    const message = event.data.giscus;
    if (!message || typeof message !== "object" || !("error" in message) || typeof message.error !== "string") return;
    if (!message.error.includes("Discussion not found")) fail();
  };
  window.addEventListener("message", onMessage);

  load();
  return () => {
    disposed = true;
    window.clearTimeout(timeout);
    observer.disconnect();
    window.removeEventListener("message", onMessage);
    container.removeEventListener("load", onFrameLoad, true);
    loadButton.removeEventListener("click", load);
    script?.remove();
    container.replaceChildren();
  };
}
throw new Error("The comments section is missing required controls.");
}

const initialSection = document.querySelector<HTMLElement>(".article-comments");
if (initialSection) mountComments(initialSection);
