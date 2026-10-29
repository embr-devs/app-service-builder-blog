import { getCollection, type CollectionEntry } from "astro:content";
import { validateSlug } from "./format";
import { sitePath } from "./urls";

export type ReleaseNote = CollectionEntry<"releaseNotes">;

export const releaseNoteUrl = (slug: string): string =>
  sitePath(`/release-notes/${validateSlug(slug)}.html`);

export async function getReleaseNotes(): Promise<ReleaseNote[]> {
  const entries = await getCollection("releaseNotes");
  const slugs = new Set<string>();
  for (const note of entries) {
    validateSlug(note.id);
    if (slugs.has(note.id)) throw new Error(`Duplicate release note route: ${note.id}`);
    slugs.add(note.id);
  }
  return entries.filter((note) => !note.data.draft).sort((a, b) =>
    b.data.date.localeCompare(a.data.date) || a.id.localeCompare(b.id));
}
