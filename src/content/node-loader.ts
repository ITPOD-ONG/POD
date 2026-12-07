import { readFile } from "node:fs/promises";
import path from "node:path";
import { importContentTemplates, templateNames, type TemplateSources } from "./importer";

export async function loadDevelopmentContent() {
  const directory = path.join(process.cwd(), "content", "templates");
  const entries = await Promise.all(
    templateNames.map(async (name) => [name, await readFile(path.join(directory, `${name}.csv`), "utf8")] as const),
  );
  return importContentTemplates(Object.fromEntries(entries) as TemplateSources);
}
