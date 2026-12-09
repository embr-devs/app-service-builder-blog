const dialog = document.querySelector<HTMLDialogElement>("[data-image-viewer]");
if (dialog && typeof dialog.showModal === "function") {
  const image = dialog.querySelector<HTMLImageElement>("[data-viewer-image]");
  const stage = dialog.querySelector<HTMLElement>("[data-image-stage]");
  const caption = dialog.querySelector<HTMLElement>("[data-image-caption]");
  const error = dialog.querySelector<HTMLElement>("[data-image-error]");
  const zoomIn = dialog.querySelector<HTMLButtonElement>("[data-zoom-in]");
  const zoomOut = dialog.querySelector<HTMLButtonElement>("[data-zoom-out]");
  const reset = dialog.querySelector<HTMLButtonElement>("[data-zoom-reset]");
  const level = dialog.querySelector<HTMLOutputElement>("[data-zoom-level]");
  const close = dialog.querySelector<HTMLButtonElement>("[data-image-close]");
  if (!image || !stage || !caption || !error || !zoomIn || !zoomOut || !reset || !level || !close) {
    throw new Error("Missing article image viewer controls.");
  }

  let trigger: HTMLImageElement | undefined;
  let zoom = 1;
  const resize = () => {
    if (!dialog.open || !image.naturalWidth || !image.naturalHeight) return;
    const fit = Math.min((stage.clientWidth - 32) / image.naturalWidth, (stage.clientHeight - 32) / image.naturalHeight, 1);
    image.style.width = `${Math.max(1, image.naturalWidth * fit * zoom)}px`;
    image.style.height = "auto";
  };
  const setZoom = (value: number) => {
    zoom = Math.min(4, Math.max(1, value));
    level.textContent = `${Math.round(zoom * 100)}%`;
    zoomOut.disabled = zoom === 1;
    zoomIn.disabled = zoom === 4;
    resize();
    if (zoom === 1) stage.scrollTo(0, 0);
  };
  const open = (source: HTMLImageElement) => {
    trigger = source;
    image.alt = source.alt;
    image.hidden = true;
    image.removeAttribute("src");
    image.style.width = "0px";
    error.hidden = true;
    caption.textContent = source.closest("figure")?.querySelector("figcaption")?.textContent?.trim() || source.alt;
    dialog.showModal();
    setZoom(1);
    image.src = source.currentSrc || source.src;
  };

  for (const source of document.querySelectorAll<HTMLImageElement>(".article-illustration img, .prose img")) {
    if (source.closest("a, button, [role='button']")) continue;
    source.setAttribute("data-image-expand", "");
    source.setAttribute("role", "button");
    source.setAttribute("tabindex", "0");
    source.setAttribute("aria-haspopup", "dialog");
    source.setAttribute("aria-label", `Enlarge image: ${source.alt || "Article image"}`);
    source.addEventListener("click", () => open(source));
    source.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      open(source);
    });
  }
  image.addEventListener("load", () => { image.hidden = false; resize(); });
  image.addEventListener("error", () => { error.hidden = false; });
  zoomIn.addEventListener("click", () => setZoom(zoom + 0.5));
  zoomOut.addEventListener("click", () => setZoom(zoom - 0.5));
  reset.addEventListener("click", () => setZoom(1));
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    image.removeAttribute("src");
    trigger?.focus({ preventScroll: true });
  });
  window.addEventListener("resize", resize);
}
