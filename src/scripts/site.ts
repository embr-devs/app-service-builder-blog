const themeToggle = document.querySelector<HTMLButtonElement>(".theme-toggle");
if (themeToggle) {
  const root = document.documentElement;
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  const status = document.querySelector<HTMLElement>("#theme-status");
  const applyTheme = (theme: "light" | "dark") => {
    root.dataset.theme = theme;
    themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
    themeToggle.title = `Switch to ${theme === "dark" ? "light" : "dark"} theme`;
  };
  applyTheme(root.dataset.theme === "dark" ? "dark" : "light");
  themeToggle.hidden = false;
  themeToggle.addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.themePreference = theme;
    applyTheme(theme);
    try {
      window.localStorage.setItem("builder-blog-theme", theme);
      if (status) {
        status.textContent = "";
        status.hidden = true;
      }
    } catch (error) {
      console.warn("Could not save the theme preference.", error);
      if (status) {
        status.textContent = "Theme changed for this page. Your browser prevented saving it for future visits.";
        status.hidden = false;
      }
    }
  });
  systemTheme.addEventListener("change", (event) => {
    if (root.dataset.themePreference === "system") applyTheme(event.matches ? "dark" : "light");
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== "builder-blog-theme" && event.key !== null) return;
    const preference = event.newValue === "light" || event.newValue === "dark" ? event.newValue : "system";
    if (preference === "system" && event.newValue !== null) console.warn("Ignored an invalid saved theme preference.");
    root.dataset.themePreference = preference;
    applyTheme(preference === "system" ? (systemTheme.matches ? "dark" : "light") : preference);
  });
}

const menus = Array.from(document.querySelectorAll<HTMLDetailsElement>("details[data-menu]"));

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Node)) return;
  for (const menu of menus) {
    if (!menu.contains(event.target)) menu.open = false;
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const focusedMenu = menus.find((menu) => menu.open && menu.contains(document.activeElement));
  for (const menu of menus) menu.open = false;
  focusedMenu?.querySelector<HTMLElement>("summary")?.focus();
});

document.querySelectorAll<HTMLElement>(".prose pre").forEach((pre, index) => {
  const frame = document.createElement("div");
  frame.className = "code-frame";
  pre.before(frame);
  frame.append(pre);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "copy-code";
  button.textContent = "Copy";
  button.setAttribute("aria-label", `Copy code example ${index + 1}`);
  frame.append(button);
  const status = document.querySelector<HTMLElement>("#copy-status");
  if (!navigator.clipboard || !window.isSecureContext) {
    button.disabled = true;
    button.textContent = "Select to copy";
    button.setAttribute("aria-label", "Clipboard unavailable; select the code to copy it manually.");
    return;
  }
  button.addEventListener("click", async () => {
    button.disabled = true;
    button.textContent = "Copying...";
    try {
      await navigator.clipboard.writeText(pre.querySelector("code")?.textContent ?? pre.textContent ?? "");
      button.textContent = "Copied";
      if (status) status.textContent = `Code example ${index + 1} copied.`;
    } catch {
      button.textContent = "Copy failed";
      if (status) status.textContent = "Clipboard access failed. Select the code and copy it manually.";
    } finally {
      button.disabled = false;
      window.setTimeout(() => { button.textContent = "Copy"; }, 2500);
    }
  });
});
