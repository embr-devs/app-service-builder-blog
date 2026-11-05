import { getPosts } from "../lib/posts";
import { publicationCutoff } from "../lib/publication.mjs";

export async function GET() {
  const posts = await getPosts({ publishedOnly: true });
  return Response.json({
    version: 1,
    cutoff: publicationCutoff.toISOString(),
    posts: posts.map((post) => post.slug).sort(),
  });
}
