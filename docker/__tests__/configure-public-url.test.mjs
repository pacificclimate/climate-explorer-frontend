import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { configurePublicUrl } from "../configure-public-url.mjs";

for (const publicUrl of [
  "",
  "https://example.org/pcex/app",
  "https://example.org/$&",
]) {
  test(`replaces both URL placeholders with ${JSON.stringify(publicUrl)}`, async (t) => {
    const root = await mkdtemp(join(tmpdir(), "pcex-public-url-"));
    t.after(() => rm(root, { recursive: true, force: true }));
    const config = `window.env = {\n PUBLIC_URL: ${JSON.stringify(publicUrl)},\n};`;
    await writeFile(join(root, "config.js"), config);
    await mkdir(join(root, "assets"));
    await writeFile(
      join(root, "index.html"),
      '<script src="https://REPLACE_PUBLIC_URL/assets/app.js"></script>',
    );
    await writeFile(
      join(root, "assets", "app.js"),
      'const url = "%REPLACE_PUBLIC_URL%/config.js";',
    );
    await writeFile(join(root, "logo.png"), "https://REPLACE_PUBLIC_URL");

    await configurePublicUrl(root);
    await configurePublicUrl(root);

    assert.equal(
      await readFile(join(root, "index.html"), "utf8"),
      `<script src="${publicUrl}/assets/app.js"></script>`,
    );
    assert.equal(
      await readFile(join(root, "assets", "app.js"), "utf8"),
      `const url = "${publicUrl}/config.js";`,
    );
    assert.equal(await readFile(join(root, "config.js"), "utf8"), config);
    assert.equal(
      await readFile(join(root, "logo.png"), "utf8"),
      "https://REPLACE_PUBLIC_URL",
    );
  });
}

test("fails startup when PUBLIC_URL is missing", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "pcex-public-url-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(join(root, "config.js"), "window.env = {};");
  await assert.rejects(configurePublicUrl(root), /must define PUBLIC_URL/);
});
