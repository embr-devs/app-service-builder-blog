import { withoutBasePath } from "./base-path.mjs";

/**
 * @param {string} href
 * @param {{ site?: string | URL, base?: string }} options
 */
export function isExternalLink(href, { site, base = "/" } = {}) {
  const absolute = /^(?:https?:)?\/\//i.test(href);
  if (!absolute && !href.startsWith("/")) return false;
  const origin = site ? new URL(site).origin : undefined;
  const url = new URL(href, site ?? "https://blog.invalid");
  if (!["http:", "https:"].includes(url.protocol)) return false;
  if (absolute && (!origin || url.origin !== origin)) return true;
  return withoutBasePath(url.pathname, base) === undefined;
}
