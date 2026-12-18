import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { access, readFile, readdir } from "node:fs/promises";
import test from "node:test";

const projectRoot = new URL("../../", import.meta.url);
const buildRoot = new URL("../../dist/", import.meta.url);

test("production artifact exposes only the world homepage", async () => {
  execFileSync("npm", ["run", "build"], {
    cwd: projectRoot,
    stdio: "pipe"
  });

  for (const asset of await readdir(new URL('assets/', buildRoot))) {
    if (!/\.(?:js|css)$/.test(asset)) continue;
    const source = await readFile(new URL(`assets/${asset}`, buildRoot), 'utf8');
    assert.doesNotMatch(source, /getContext\(\s*['"`]2d['"`]|OffscreenCanvas|game-effects|game-visuals/, asset);
  }
  const html = await readFile(new URL("index.html", buildRoot), "utf8");
  await assert.rejects(access(new URL("platform.html", buildRoot)), { code: "ENOENT" });
  const stylesheets = [];
  for (const document of [html]) {
    const styles = [...document.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)];
    assert.ok(styles.length, "each entry must reference its own emitted stylesheet");
    const contents = [];
    for (const [, href] of styles) {
      assert.match(href, /^\/assets\/[^/]+\.css$/);
      contents.push(await readFile(new URL(href.slice(1), buildRoot), "utf8"));
    }
    stylesheets.push(contents.join('\n'));
    for (const [, src] of document.matchAll(/<script\b[^>]*src="([^"]+)"/g)) {
      assert.match(src, /^\/assets\/[^/]+\.js$/);
      await access(new URL(src.slice(1), buildRoot));
    }
  }
  const [stylesheet] = stylesheets;

  assert.match(html, /<meta name="color-scheme" content="dark"\s*\/?>/);
  assert.match(html, /首页/);
  assert.match(html, /作品/);
  assert.match(html, /关于/);
  assert.doesNotMatch(html, /本站/);
  assert.match(html, /data-language="zh-CN"/);
  assert.match(html, /data-language="en"/);
  assert.equal((html.match(/<main\b/g) ?? []).length, 1);
  assert.match(html, /正在构建世界/);
  assert.match(
    html,
    /<canvas\b(?=[^>]*\bid="shader-canvas")(?=[^>]*\baria-hidden="true")[^>]*><\/canvas>/
  );
  assert.match(html, /<script\b[^>]*type="module"/i);
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic/i);
  assert.match(stylesheet, /radial-gradient/);
  assert.match(stylesheet, /pointer-events:none/);
  assert.match(stylesheet, /@keyframes/);
  await access(new URL(".nojekyll", buildRoot));
  const bloom = new URL("portfolio/bloom-trail/", buildRoot);
  const bloomJournal = await readFile(new URL("log.html", bloom), "utf8");
  assert.match(bloomJournal, /<h1>风蚀谷/);
  assert.ok(bloomJournal.includes('src="./demo.mp4"'));
  assert.ok(bloomJournal.includes('href="./index.html"'));
  await access(new URL("demo.mp4", bloom));
  await access(new URL("index.html", bloom));
  await assert.rejects(access(new URL("log.md", bloom)), { code: "ENOENT" });

  const journalSource = await readFile(new URL("portfolio/atlantis/log.md", projectRoot), "utf8");
  const journal = await readFile(new URL("portfolio/atlantis/log.html", buildRoot), "utf8");
  const title = journalSource.split("\n")[0].slice(2)
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  assert.ok(journal.includes(`<h1>${title}</h1>`));
  assert.match(journal, /href="\/#notes"/);
  for (const directory of [".", "../bagua-city", "../wanghai-city"]) {
    assert.ok(journal.includes(`src="${directory}/auto-tour.mp4"`));
    assert.ok(journal.includes(`href="${directory}/index.html" target="_blank" rel="noopener"`));
    const base = new URL("portfolio/atlantis/", buildRoot);
    await access(new URL(`${directory}/auto-tour.mp4`, base));
    await access(new URL(`${directory}/index.html`, base));
  }
  assert.equal((journal.match(/<video controls\b/g) ?? []).length, 3);
  await assert.rejects(access(new URL("portfolio/atlantis/log.md", buildRoot)), { code: "ENOENT" });
});
