import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const script = fileURLToPath(
  new URL("../configure-public-url.sh", import.meta.url),
);
const run = promisify(execFile);

async function setup(t, config) {
  const root = await mkdtemp(join(tmpdir(), "pcex-public-url-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const app = join(root, "app");
  await mkdir(join(app, "assets"), { recursive: true });
  await writeFile(join(app, "config.js"), config, { mode: 0o444 });
  return {
    app,
    start: () => run("sh", [script, app, join(root, "paths.conf")]),
  };
}

for (const [publicUrl, base] of [
  ["", ""],
  ["http://localhost:8080/pcex/app/", "http://localhost:8080/pcex/app"],
  ["https://example.org/$&", "https://example.org/$&"],
]) {
  test(`substitutes runtime URLs for ${JSON.stringify(publicUrl)}`, async (t) => {
    const config = `window.env = {\n PUBLIC_URL: ${JSON.stringify(publicUrl)},\n};`;
    const { app, start } = await setup(t, config);
    const index = join(app, "index.html");
    const bundle = join(app, "assets", "app.js");
    const image = join(app, "logo.png");
    await writeFile(
      index,
      '<script src="https://REPLACE_PUBLIC_URL/assets/app.js"></script>',
    );
    await writeFile(bundle, 'const url = "%REPLACE_PUBLIC_URL%/config.js";');
    await writeFile(image, "https://REPLACE_PUBLIC_URL");

    await start();
    await start();

    assert.equal(
      await readFile(index, "utf8"),
      `<script src="${base}/assets/app.js"></script>`,
    );
    assert.equal(
      await readFile(bundle, "utf8"),
      `const url = "${base}/config.js";`,
    );
    assert.equal(await readFile(join(app, "config.js"), "utf8"), config);
    assert.equal(await readFile(image, "utf8"), "https://REPLACE_PUBLIC_URL");
  });
}

test("fails startup when PUBLIC_URL is missing", async (t) => {
  const { start } = await setup(t, "window.env = {};");
  await assert.rejects(start(), /must define PUBLIC_URL/);
});
