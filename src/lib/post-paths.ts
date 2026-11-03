import { validateSlug } from "./format.ts";

export function parsePostPath(path: string) {
  const match = /^([1-9]\d{3})\/(0[1-9]|1[0-2])\/([^/]+)\/index\.mdx?$/.exec(path);
  if (!match) {
    throw new Error(`Invalid post path "${path}". Use YYYY/MM/<slug>/index.md or index.mdx.`);
  }
  const [, year, month, slug] = match;
  validateSlug(slug);
  return { year: Number(year), month: Number(month), slug };
}

export function postSlugForDate(path: string, date: Date): string {
  const { year, month, slug } = parsePostPath(path);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() + 1 !== month) {
    throw new Error(`Post folder "${path}" must match its publication date's UTC year and month.`);
  }
  return slug;
}
