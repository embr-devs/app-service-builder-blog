import { sitePath } from "./urls.ts";

const safeSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateSlug(slug: string): string {
  if (!safeSlug.test(slug)) {
    throw new Error(`Invalid route slug "${slug}". Use lowercase words separated by hyphens.`);
  }
  return slug;
}

export const postDiscussionKey = (slug: string): string =>
  `/posts/${validateSlug(slug)}.html`;

export const postUrl = (slug: string): string => sitePath(postDiscussionKey(slug));

export const topicUrl = (slug: string): string =>
  sitePath(`/topics/${validateSlug(slug)}.html`);

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function readingTime(body: string): number {
  const prose = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`>|]/g, " ");
  return Math.max(1, Math.ceil(prose.trim().split(/\s+/).filter(Boolean).length / 200));
}
