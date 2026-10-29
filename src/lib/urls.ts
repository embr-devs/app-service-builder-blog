import { withBasePath, withoutBasePath } from "./base-path.mjs";

const basePath = import.meta.env?.BASE_URL ?? "/";
export const sitePath = (path: string): string => withBasePath(path, basePath);
export const siteRelativePath = (path: string): string | undefined => withoutBasePath(path, basePath);
