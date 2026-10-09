import { cp, mkdir, realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, parse, sep } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const project = fileURLToPath(new URL("../", import.meta.url));
const within = (parent, child) => {
  const rel = relative(parent, child);
  return rel === "" || (!rel.startsWith(`..${sep}`) && rel !== ".." && !isAbsolute(rel));
};

export async function stageBuilderOutput({
  destination = process.env.DESTINATION_DIR,
  source = resolve(project, "dist"),
} = {}) {
  if (!destination || !isAbsolute(destination)) {
    throw new Error("DESTINATION_DIR must be an absolute output directory.");
  }
  const directory = resolve(destination);
  if (directory === parse(directory).root || directory === homedir()
    || within(project, directory) || within(directory, project)) {
    throw new Error("DESTINATION_DIR must not be a root, home, or project directory.");
  }
  await mkdir(directory, { recursive: true });
  const resolvedDirectory = await realpath(directory);
  const resolvedSource = await realpath(source);
  const resolvedProject = await realpath(project);
  if (resolvedDirectory === parse(resolvedDirectory).root || resolvedDirectory === homedir()
    || within(resolvedProject, resolvedDirectory) || within(resolvedDirectory, resolvedProject)
    || within(resolvedSource, resolvedDirectory) || within(resolvedDirectory, resolvedSource)) {
    throw new Error("DESTINATION_DIR resolves to an unsafe or overlapping directory.");
  }
  if (!(await stat(resolve(resolvedSource, "index.html"))).isFile()) {
    throw new Error("The static build must contain index.html.");
  }
  const output = resolve(resolvedDirectory, "dist");
  try {
    await stat(output);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    await cp(resolvedSource, output, { recursive: true, force: false, errorOnExist: true });
    console.log(`Builder static output staged at ${output}`);
    return output;
  }
  throw new Error("The Builder dist destination already exists. Use a fresh destination to avoid stale output.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await stageBuilderOutput();
}
