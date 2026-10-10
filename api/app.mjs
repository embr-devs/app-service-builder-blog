import { createServer } from "node:http";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const sessionPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function createApp({ store, slugs, origin, engagement, roadmapSlugs = [], roadmapEngagement, now = Date.now, maxRequests = 120 }) {
  const published = new Set(slugs);
  const roadmap = new Set(roadmapSlugs);
  if (roadmapSlugs.some((slug) => !slugPattern.test(slug) || slug === "completed")) throw new Error("Invalid roadmap manifest.");
  if (!published.size || slugs.some((slug) => !slugPattern.test(slug))) throw new Error("Invalid published article manifest.");
  if (new URL(origin).origin !== origin) throw new Error("SITE_URL must be an origin.");
  let windowStart = now();
  let requests = 0;
  let inFlight = 0;
  const server = createServer({ connectionsCheckingInterval: 1_000 }, async (req, res) => {
    req.setTimeout(5_000, () => req.destroy());
    const send = (status, payload, extra = {}) => {
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        ...extra,
      });
      res.end(JSON.stringify(payload));
    };
    const path = (req.url || "").split("?")[0];
    if (req.method === "GET" && path === "/api/health") {
      if (inFlight >= 8) { send(503, { error: "busy" }); return; }
      inFlight++;
      try { await store.health(); send(200, { status: "ok" }); }
      catch (error) {
        console.error("Counter health check failed.", { code: error.code || "database_error" });
        send(503, { error: "database_unavailable" });
      }
      finally { inFlight--; }
      return;
    }
    const match = /^\/api\/(views|engagement|roadmap-engagement)\/([a-z0-9-]+)$/.exec(path);
    const isRoadmap = match?.[1] === "roadmap-engagement";
    if (!match || !(isRoadmap ? roadmap : published).has(match[2])) { send(404, { error: "article_not_found" }); return; }
    const isEngagement = match[1] !== "views";
    const methods = isEngagement ? ["GET"] : ["GET", "POST"];
    if (!methods.includes(req.method)) {
      send(405, { error: "method_not_allowed" }, { Allow: methods.join(", ") }); return;
    }
    if (now() - windowStart >= 60_000) { requests = 0; windowStart = now(); }
    if (++requests > maxRequests || inFlight >= 8) {
      send(429, { error: "rate_limited" }, { "Retry-After": "60" }); return;
    }
    if (req.method === "POST") {
      if (req.headers.origin !== origin || req.headers["sec-fetch-site"] === "cross-site") {
        send(403, { error: "origin_not_allowed" }); return;
      }
      if (req.headers["content-type"]?.split(";")[0].trim() !== "application/json") {
        send(415, { error: "json_required" }); return;
      }
      if (Number(req.headers["content-length"]) > 256) {
        send(413, { error: "request_too_large" }); return;
      }
    }
    inFlight++;
    try {
      if (isEngagement) { send(200, await (isRoadmap ? roadmapEngagement : engagement).read(match[2])); return; }
      if (req.method === "GET") { send(200, { views: await store.read(match[2]) }); return; }
      let body = "";
      for await (const chunk of req) {
        body += chunk.toString("utf8");
        if (Buffer.byteLength(body) > 256) { send(413, { error: "request_too_large" }); return; }
      }
      let input;
      try { input = JSON.parse(body); }
      catch { send(400, { error: "invalid_json" }); return; }
      if (!input || typeof input.session !== "string" || !sessionPattern.test(input.session)
        || Object.keys(input).length !== 1) {
        send(400, { error: "invalid_session" }); return;
      }
      send(200, await store.record(match[2], input.session));
    } catch (error) {
      console.error(isEngagement ? "Discussion count request failed." : "View-count request failed.", { code: error.code || "request_error" });
      if (!res.headersSent && !res.destroyed) send(503, { error: isEngagement ? "engagement_unavailable" : "counter_unavailable" });
    } finally { inFlight--; }
  });
  server.requestTimeout = 5_000;
  server.headersTimeout = 5_000;
  server.keepAliveTimeout = 5_000;
  return server;
}
