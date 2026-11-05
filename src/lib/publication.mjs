import { z } from "astro/zod";

export const publicationTimestamp = z.preprocess(
  (value) => value === null || (typeof value === "string" && !value.trim()) ? undefined : value,
  z.iso.datetime({ offset: true }).transform((value) => new Date(value)).optional(),
);

export function getPublicationCutoff(
  value = process.env.BLOG_PUBLICATION_CUTOFF,
  now = Date.now(),
) {
  const cutoff = publicationTimestamp.parse(value) ?? new Date(now);
  if (cutoff.valueOf() > now) throw new Error("BLOG_PUBLICATION_CUTOFF must not be in the future.");
  return cutoff;
}

export const publicationCutoff = getPublicationCutoff();

/** @param {{ draft: boolean, publishAt?: Date }} post */
export function isPostPublished(post, cutoff = publicationCutoff) {
  return !post.draft && (!post.publishAt || post.publishAt.valueOf() <= cutoff.valueOf());
}
