import { getCollection, type CollectionEntry } from "astro:content";

export type RoadmapItem = CollectionEntry<"roadmap">;
export const workflows = ["Backlog", "Approved", "In progress", "Under review", "Done"] as const;
export const availabilities = ["Not yet available", "Private preview", "Public preview", "GA"] as const;
export const availabilityKey = (value: string) => value.toLowerCase().replaceAll(" ", "-");
export const roadmapUrl = (id: string) => `/roadmap/${id}.html`;
export async function getRoadmap() {
  return (await getCollection("roadmap", ({ data }) => !data.draft))
    .sort((a, b) => a.data.title.localeCompare(b.data.title));
}
export function completedItems(items: RoadmapItem[]) {
  return items.filter((item) => item.data.workflow === "Done").sort((a, b) =>
    (b.data.completedDate ?? "").localeCompare(a.data.completedDate ?? "") || a.id.localeCompare(b.id));
}
