import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

// GitHub Pages caches static files. The HTML and its CSS/JS must use the
// same revision even when a visitor has earlier files in their browser cache.
export async function versionAssets() {
  let html = await readFile("index.html", "utf8");
  for (const [stem, extension] of [
    ["main", "css"],
    ["home", "css"],
    ["home", "js"],
    ["data", "js"],
    ["main", "js"],
    ["scene", "js"],
  ]) {
    let content = await readFile(`${stem}.${extension}`, "utf8");
    if (stem === "scene") {
      for (const [path] of content.matchAll(/\.\/twin\/[\w-]+\.js/g)) {
        const revision = createHash("sha256").update(await readFile(path)).digest("hex").slice(0, 12);
        content = content.replace(path, path + "?v=" + revision);
      }
    }
    const digest = createHash("sha256").update(content).digest("hex").slice(0, 12);
    const filename = `${stem}-${digest}.${extension}`;
    await writeFile(filename, content);
    const reference = new RegExp(
      `(src|href)="\\./${stem}(?:-[a-f0-9]{12})?\\.${extension}"`,
      "g",
    );
    html = html.replace(reference, `$1="./${filename}"`);
  }
  await writeFile("index.html", html);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await versionAssets();
  console.log("CSS and JavaScript use content-versioned URLs.");
}
