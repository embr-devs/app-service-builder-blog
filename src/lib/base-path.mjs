export function normalizeBasePath(value = "/") {
  if (typeof value !== "string" || !value.startsWith("/")
    || (value !== "/" && !value.replace(/\/$/, "").slice(1).split("/")
      .every(segment => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(segment)))) {
    throw new Error("BLOG_BASE_PATH must be / or a slash-prefixed path of lowercase words, without query or fragment.");
  }
  return value.endsWith("/") ? value : `${value}/`;
}

export function withBasePath(path, base = "/") {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) {
    throw new Error("Site paths must start with a single slash.");
  }
  return `${normalizeBasePath(base)}${path.slice(1)}`;
}

export function withoutBasePath(path, base = "/") {
  const prefix = normalizeBasePath(base);
  if (prefix === "/") return path;
  if (path === prefix.slice(0, -1)) return "/";
  return path.startsWith(prefix) ? `/${path.slice(prefix.length)}` : undefined;
}
