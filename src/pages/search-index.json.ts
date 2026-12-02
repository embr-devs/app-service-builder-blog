import { getPosts } from "../lib/posts";
import { postUrl } from "../lib/format";
import { getRoadmap, roadmapUrl, workflowLabel } from "../lib/roadmap";
export async function GET() {
  const [posts, roadmap] = await Promise.all([getPosts(), getRoadmap()]);
  const entries = [
    ...posts.filter((post) => !post.data.draft).map((post) => ({
      title: post.data.title, summary: post.data.summary, tags: post.data.tags, url: postUrl(post.slug), kind: "Article",
    })),
    ...roadmap.map((item) => ({
      title: `#${item.data.number} ${item.data.title}`, summary: item.data.summary, tags: [workflowLabel(item.data.workflow), item.data.availability], url: roadmapUrl(item.id), kind: "Roadmap",
    })),
  ];
  return new Response(JSON.stringify(entries), { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
