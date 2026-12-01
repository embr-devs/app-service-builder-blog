import { getCollection, type CollectionEntry } from "astro:content";
import { sitePath } from "./urls";

export type RoadmapItem = CollectionEntry<"roadmap">;
export const workflows = ["Backlog", "In progress", "Done"] as const;
export const doneLimit = 6;
export const availabilities = ["Not yet available", "Private preview", "Public preview", "GA"] as const;
export const availabilityKey = (value: string) => value.toLowerCase().replaceAll(" ", "-");
export const roadmapUrl = (id: string) => sitePath(`/roadmap.html?item=${id}#feature-${id}`);
export const roadmapDiscussionKey = (id: string) => `/roadmap/${id}.html`;
export const estimatedEta = (item: RoadmapItem) => item.data.workflow !== "Done" && item.data.estimatedQuarter
  ? `${item.data.estimatedQuarter.slice(5)} ${item.data.estimatedQuarter.slice(0, 4)}`
  : undefined;
export async function getRoadmap() {
  const items = await getCollection("roadmap");
  const numbers = new Set<number>();
  const publicIds = new Set(items.filter(({ data }) => !data.draft).map(item => item.id));
  for (const item of items) {
    if (numbers.has(item.data.number)) throw new Error(`Duplicate roadmap item number: ${item.data.number}.`);
    numbers.add(item.data.number);
    if (item.data.relatedItem && (item.data.relatedItem === item.id || !publicIds.has(item.data.relatedItem))) {
      throw new Error(`Invalid related public roadmap item for ${item.id}: ${item.data.relatedItem}.`);
    }
  }
  return items.filter(({ data }) => !data.draft)
    .sort((a, b) => a.data.title.localeCompare(b.data.title));
}
export function completedItems(items: RoadmapItem[]) {
  return items.filter((item) => item.data.workflow === "Done").sort((a, b) =>
    (b.data.completedDate ?? "").localeCompare(a.data.completedDate ?? "") || a.id.localeCompare(b.id));
}
