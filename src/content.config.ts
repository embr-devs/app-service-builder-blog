import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import { isAuthorId } from "./data/authors";
import { isTopicId } from "./data/topics";

const posts = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string().min(1),
    summary: z.string().min(1),
    date: z.coerce.date(),
    author: z.string().refine(isAuthorId, "Unknown author; add it to src/data/authors.ts."),
    tags: z.array(z.string().refine(isTopicId, "Unknown topic; add it to src/data/topics.ts."))
      .min(1).refine((tags) => new Set(tags).size === tags.length, "Tags must be unique."),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    demo: z.boolean().default(false),
    image: z.enum(["manifest", "workflow", "layers"]).optional(),
  }),
});

export const collections = { posts };
