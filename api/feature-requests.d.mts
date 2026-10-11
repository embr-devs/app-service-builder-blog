export interface FeatureRequest {
  number: number;
  title: string;
  summary: string;
  url: string;
  createdAt: string;
  state: "open" | "closed";
  status: string;
  upvotes: number;
  downvotes: number;
  comments: number;
}
export interface FeatureRequestFeed {
  requests: FeatureRequest[];
  truncated: boolean;
  fetchedAt: string;
}
export const featureRequests: {
  repository: string; label: string; issuesUrl: string; submitUrl: string;
};
export function normalizeFeatureRequest(issue: unknown): FeatureRequest | null;
export function createFeatureRequestStore(options?: {
  fetcher?: typeof fetch; now?: () => number;
}): { read(): Promise<FeatureRequestFeed> };
