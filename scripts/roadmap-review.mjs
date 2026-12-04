import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const workflowLabels = { Backlog: "Backlog", InProgress: "In progress", Done: "Done" };
const availabilityLabels = {
  NotYetAvailable: "Not yet available",
  PrivatePreview: "Private preview",
  PublicPreview: "Public preview",
  GA: "GA",
};

function exactFields(value, fields, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)
    || Object.keys(value).length !== fields.length
    || fields.some(field => !Object.hasOwn(value, field))) {
    throw new Error(`${label} must contain exactly: ${fields.join(", ")}.`);
  }
}

export function validateExport(value, roadmap) {
  exactFields(value, ["schemaVersion", "items"], "Reviewed export");
  if (![1, 2, 3].includes(value.schemaVersion) || !Array.isArray(value.items)) {
    throw new Error("Reviewed export requires schemaVersion 1, 2, or 3 and an items array.");
  }
  if (value.schemaVersion === 1 && roadmap.some(item => item.estimatedQuarter)) {
    throw new Error("Existing estimated quarters require a version 2 reviewed export.");
  }
  const known = new Set();
  for (const item of roadmap) {
    if (known.has(item.id)) throw new Error("Local roadmap contains duplicate IDs.");
    known.add(item.id);
  }
  const publicIds = new Set(roadmap.filter(item => !item.draft).map(item => item.id));
  const seen = new Set();
  for (const item of value.items) {
    const fields = ["stableId", ...(value.schemaVersion === 3 ? ["title"] : []), "workflow", "availability"];
    if (value.schemaVersion >= 2 && item && Object.hasOwn(item, "estimatedQuarter")) fields.push("estimatedQuarter");
    exactFields(item, fields, "Export item");
    if (value.schemaVersion === 3 && (typeof item.title !== "string" || !item.title.trim()
      || item.title !== item.title.trim() || item.title.length > 80 || /[\r\n]/.test(item.title))) {
      throw new Error("title must be a reviewed, trimmed, single-line public title of at most 80 characters.");
    }
    if (Object.hasOwn(item, "estimatedQuarter") && (typeof item.estimatedQuarter !== "string"
      || !/^20\d{2}-Q[1-4]$/.test(item.estimatedQuarter))) {
      throw new Error("estimatedQuarter must be a calendar-year YYYY-Q1 through YYYY-Q4 estimate; omit TBD.");
    }
    if (typeof item.stableId !== "string" || !publicIds.has(item.stableId)) {
      throw new Error("Export contains an unknown or nonpublic stableId; membership changes require separate review.");
    }
    if (seen.has(item.stableId)) throw new Error(`Duplicate stableId: ${item.stableId}.`);
    seen.add(item.stableId);
    if (!Object.hasOwn(workflowLabels, item.workflow)
      || typeof item.workflow !== "string"
      || !Object.hasOwn(availabilityLabels, item.availability)
      || typeof item.availability !== "string") {
      throw new Error(`Invalid workflow or availability for ${item.stableId}.`);
    }
  }
  if (seen.size !== publicIds.size) {
    throw new Error(`Export must include every public ID exactly once (${publicIds.size} required, ${seen.size} supplied).`);
  }
  return value;
}

export function getDrift(value, roadmap) {
  validateExport(value, roadmap);
  const exported = new Map(value.items.map(item => [item.stableId, item]));
  return roadmap.filter(item => !item.draft).flatMap(item => {
    const reviewed = exported.get(item.id);
    const workflow = workflowLabels[reviewed.workflow];
    const availability = availabilityLabels[reviewed.availability];
    const titled = value.schemaVersion === 3;
    const timed = value.schemaVersion >= 2;
    return item.workflow === workflow && item.availability === availability
      && (!timed || item.estimatedQuarter === reviewed.estimatedQuarter)
      && (!titled || item.title === reviewed.title) ? [] : [{
      id: item.id,
      before: { ...(titled ? { title: item.title } : {}), workflow: item.workflow, availability: item.availability, ...(timed ? { estimatedQuarter: item.estimatedQuarter } : {}) },
      after: { ...(titled ? { title: reviewed.title } : {}), workflow, availability, ...(timed ? { estimatedQuarter: reviewed.estimatedQuarter } : {}) },
    }];
  });
}

export function applyReview(value, roadmap, reviewDate) {
  if (typeof reviewDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(reviewDate)
    || Number.isNaN(Date.parse(reviewDate))
    || new Date(reviewDate).toISOString().slice(0, 10) !== reviewDate
    || reviewDate > new Date().toISOString().slice(0, 10)) {
    throw new Error("--review-date must be a real YYYY-MM-DD date, not a future delivery date.");
  }
  const drift = new Map(getDrift(value, roadmap).map(item => [item.id, item]));
  return roadmap.map(item => {
    const change = drift.get(item.id);
    if (!change) return item;
    const statusChanged = change.before.workflow !== change.after.workflow
      || change.before.availability !== change.after.availability
      || change.before.estimatedQuarter !== change.after.estimatedQuarter;
    if (!statusChanged) return { ...item, title: change.after.title };
    if (item.completedDate && item.completedDate > reviewDate) {
      throw new Error(`Review date predates the existing completion confirmation for ${item.id}.`);
    }
    const completion = change.after.workflow === "Done" && !item.completedDate
      ? " Completion date not recorded; this review date is not a completion or release date."
      : "";
    const estimate = change.after.estimatedQuarter && change.before.estimatedQuarter !== change.after.estimatedQuarter
      ? " The reviewed ETA estimate supersedes earlier ETA or delivery-quarter statements below; it remains subject to change."
      : "";
    return {
      ...item,
      ...change.after,
      rationale: `Reviewed status alignment on ${reviewDate}: ${change.after.workflow === "Done" ? "Shipped" : change.after.workflow} / ${change.after.availability}. This supersedes earlier workflow and availability statements below; it does not broaden the documented capability scope.${completion}${estimate} This alignment is not a new release announcement or a promise of support beyond the documented scope and reviewed availability. No future delivery commitment is implied. Earlier review context: ${item.rationale}`,
    };
  });
}

const formatRoadmap = items => `[\n${items.map(item => `  ${JSON.stringify(item)}`).join(",\n")}\n]\n`;
const formatExport = value => `{\n  "schemaVersion": ${value.schemaVersion},\n  "items": [\n${value.items.map(item =>
  `    ${JSON.stringify(item)}`).join(",\n")}\n  ]\n}\n`;

export async function runReview(args, directory = root) {
  const [mode, input, ...options] = args;
  if (!["check", "import"].includes(mode) || (mode === "check" && options.length)
    || (mode === "import" && (!input || options.length !== 2 || options[0] !== "--review-date"))) {
    throw new Error("Usage: roadmap-review.mjs check [export.json] | import <export.json> --review-date YYYY-MM-DD");
  }
  const contentPath = resolve(directory, "src/content/roadmap.json");
  const snapshotPath = resolve(directory, "docs/roadmap-reviewed-export.json");
  const inputPath = input ? resolve(input) : snapshotPath;
  if (inputPath === contentPath) throw new Error("Export input must not be the roadmap content file.");
  const [roadmap, value] = await Promise.all([
    readFile(contentPath, "utf8").then(JSON.parse),
    readFile(inputPath, "utf8").then(JSON.parse),
  ]);
  const drift = getDrift(value, roadmap);
  if (mode === "import" && value.schemaVersion !== 3) {
    throw new Error("Import requires a version 3 export with reviewed public titles so the saved snapshot keeps them.");
  }
  for (const change of drift) {
    if (value.schemaVersion === 3 && change.before.title !== change.after.title) {
      console.log(`${change.id}: title "${change.before.title}" -> "${change.after.title}"`);
    }
    console.log(`${change.id}: ${change.before.workflow} / ${change.before.availability} -> ${change.after.workflow} / ${change.after.availability}`);
    if (value.schemaVersion >= 2 && change.before.estimatedQuarter !== change.after.estimatedQuarter) {
      console.log(`  ETA: ${change.before.estimatedQuarter ?? "unset"} -> ${change.after.estimatedQuarter ?? "unset"} (calendar year; subject to change)`);
    }
  }
  if (mode === "check" && drift.length) {
    throw new Error(`${drift.length} roadmap title/status/availability/estimate mismatch(es); review before importing.`);
  }
  if (mode === "import") {
    const reviewed = applyReview(value, roadmap, options[1]);
    await writeFile(contentPath, formatRoadmap(reviewed));
    await writeFile(snapshotPath, formatExport(value));
    console.log(`Imported reviewed snapshot: ${drift.length} item(s) changed. Review the diff; nothing was published.`);
  } else {
    console.log(`Reviewed export matches all ${value.items.length} public roadmap items.`);
  }
  return drift;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    await runReview(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
