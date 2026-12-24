// Post-build step: the root layout renders <html lang="en"> for every page,
// so the exported Turkish pages (out/tr/**) get lang="tr" here. The app also
// sets document.documentElement.lang at runtime; this fixes the static HTML
// that crawlers and screen readers see before JavaScript runs.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), "out", "tr");
const from = '<html lang="en"';
const to = '<html lang="tr"';

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith(".html") ? [path] : [];
  });
}

const files = htmlFiles(root);
if (files.length === 0) {
  console.error(`set-html-lang: no HTML files under ${root}`);
  process.exit(1);
}
for (const file of files) {
  const html = readFileSync(file, "utf8");
  if (!html.includes(from)) {
    console.error(`set-html-lang: ${file} has no ${from}> tag; did the root layout change?`);
    process.exit(1);
  }
  writeFileSync(file, html.replace(from, to));
}
console.log(`set-html-lang: lang="tr" set on ${files.length} pages`);
