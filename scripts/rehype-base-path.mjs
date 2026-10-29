import { withBasePath } from "../src/lib/base-path.mjs";

export default function rehypeBasePath({ base }) {
  return function transform(node) {
    if (node.type === "element" && node.properties) {
      for (const key of ["href", "src", "poster"]) {
        const value = node.properties[key];
        if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
          node.properties[key] = withBasePath(value, base);
        }
      }
    }
    if (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") {
      for (const attribute of node.attributes ?? []) {
        if (attribute.type === "mdxJsxAttribute" && ["href", "src", "poster"].includes(attribute.name)
          && typeof attribute.value === "string" && attribute.value.startsWith("/") && !attribute.value.startsWith("//")) {
          attribute.value = withBasePath(attribute.value, base);
        }
      }
    }
    for (const child of node.children ?? []) transform(child);
  };
}
