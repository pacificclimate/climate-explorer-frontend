import { readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export async function configurePublicUrl(root) {
  const config = await readFile(join(root, "config.js"), "utf8");
  const match = config.match(/^\s*PUBLIC_URL\s*:\s*(["'])(.*?)\1/m);
  if (!match)
    throw new Error("config.js must define PUBLIC_URL as a quoted string");
  const publicUrl = match[2];

  async function replaceInDirectory(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        await replaceInDirectory(path);
      } else if (entry.isFile() && /\.(js|html|css|json)$/i.test(entry.name)) {
        const original = await readFile(path, "utf8");
        const updated = original
          .replaceAll("%REPLACE_PUBLIC_URL%", () => publicUrl)
          .replaceAll("https://REPLACE_PUBLIC_URL", () => publicUrl);
        if (updated !== original) await writeFile(path, updated);
      }
    }
  }
  await replaceInDirectory(root);
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await configurePublicUrl(process.cwd());
}
