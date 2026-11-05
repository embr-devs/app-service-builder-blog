import { getCollection, type CollectionEntry } from "astro:content";
import { postSlugForDate } from "./post-paths";
import { isAuthorId, authors, type Author } from "../data/authors";
import { validateAuthorDetails, validateAuthorPhoto } from "./authors";
import { isTopicId, topics } from "../data/topics";
import { isPostPublished, publicationTimestamp } from "./publication.mjs";

export type Post = CollectionEntry<"posts"> & { slug: string };

export async function getPosts({ publishedOnly = false } = {}): Promise<Post[]> {
  for (const id of Object.keys(authors)) {
    await validateAuthorPhoto(id, getAuthor(id));
  }
  const entries: Post[] = (await getCollection("posts")).map((post) => ({
    ...post,
    slug: postSlugForDate(post.id, post.data.date),
  }));
  const slugs = new Set<string>();
  for (const post of entries) {
    if (slugs.has(post.slug)) throw new Error(`Duplicate post route: ${post.slug}`);
    slugs.add(post.slug);
  }
  const previewDrafts = import.meta.env.DEV && process.env.BLOG_PREVIEW_DRAFTS === "1";
  if (process.env.DESTINATION_DIR && entries.some((post) => post.data.publishAt)
    && !publicationTimestamp.parse(process.env.BLOG_PUBLICATION_CUTOFF)) {
    throw new Error("Scheduled Builder packages require BLOG_PUBLICATION_CUTOFF. Configure scheduled publishing before deploying scheduled posts.");
  }
  const visible = entries.filter((post) =>
    isPostPublished(post.data) || (!publishedOnly && previewDrafts));
  if (entries.filter((post) => !post.data.draft && post.data.featured).length > 1) {
    throw new Error("Only one published post may be featured.");
  }
  return visible.sort((a, b) =>
    b.data.date.valueOf() - a.data.date.valueOf() || a.slug.localeCompare(b.slug));
}

export function getAuthor(id: string): Author {
  if (!isAuthorId(id)) throw new Error(`Unknown author: ${id}`);
  const author = authors[id];
  validateAuthorDetails(id, author);
  return author;
}

export function getTopic(id: string) {
  if (!isTopicId(id)) throw new Error(`Unknown topic: ${id}`);
  return topics[id];
}
