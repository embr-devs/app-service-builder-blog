import { isExternalLink } from "../src/lib/external-links.mjs";
import rehypeRaw from "rehype-raw";

export default function rehypeExternalLinks(options) {
  const isArticle = file => file.history?.some(path => /(?:^|[/\\])content[/\\]posts[/\\]/.test(path)) ?? false;
  const containsRaw = node => node.type === "raw" || (node.children ?? []).some(containsRaw);
  const transform = node => {
    if (node.type === "element" && node.tagName === "a"
      && typeof node.properties?.href === "string" && isExternalLink(node.properties.href, options)) {
      node.properties.target = "_blank";
      const rel = node.properties.rel ?? [];
      node.properties.rel = [...new Set([...(Array.isArray(rel) ? rel : rel.split(/\s+/)), "noopener", "noreferrer"])];
      node.children.push({
        type: "element", tagName: "span", properties: { className: ["sr-only"] },
        children: [{ type: "text", value: " (opens in a new tab)" }],
      });
    }
    if ((node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") && node.name === "a") {
      const href = node.attributes.find(attribute => attribute.name === "href");
      if (typeof href?.value === "string" && isExternalLink(href.value, options)) {
        const rel = node.attributes.find(attribute => attribute.name === "rel");
        const tokens = typeof rel?.value === "string" ? rel.value.split(/\s+/) : [];
        node.attributes = node.attributes.filter(attribute => !["target", "rel"].includes(attribute.name));
        node.attributes.push(
          { type: "mdxJsxAttribute", name: "target", value: "_blank" },
          { type: "mdxJsxAttribute", name: "rel", value: [...new Set([...tokens, "noopener", "noreferrer"])].join(" ") },
        );
        node.children.push({
          type: "mdxJsxTextElement", name: "span",
          attributes: [{ type: "mdxJsxAttribute", name: "className", value: "sr-only" }],
          children: [{ type: "text", value: " (opens in a new tab)" }],
        });
      }
    }
    for (const child of node.children ?? []) transform(child);
  };
  return (tree, file) => {
    if (!isArticle(file)) return;
    // Astro normally parses literal HTML after custom plugins have run.
    const parsed = containsRaw(tree) ? rehypeRaw()(tree, file) : tree;
    transform(parsed);
    return parsed;
  };
}
