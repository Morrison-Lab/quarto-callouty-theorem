// Check that `color` colors a callout type on RevealJS slides: its left border, and a tint
// behind its title. A callout of another type nested in it must keep its own colors.
// Usage: NODE_PATH=$(npm root -g) node tests/check-revealjs-colors.js _output/tests/revealjs-colors.html
// CHROMIUM_PATH names a browser; without it Playwright's own browser is used.
const { chromium } = require("playwright");
const assert = require("assert");
const path = require("path");
const { pathToFileURL } = require("url");

(async () => {
  assert(process.argv[2], "usage: node tests/check-revealjs-colors.js <rendered deck>");
  const launch = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};
  const browser = await chromium.launch(launch);
  const page = await browser.newPage();
  await page.goto(pathToFileURL(path.resolve(process.argv[2])).href);
  await page.waitForFunction(() => window.Reveal && window.Reveal.isReady());
  const colors = await page.evaluate(() => {
    const read = (id) => {
      const target = document.getElementById(id);
      const box = target && (target.closest("div.callout") || target.querySelector("div.callout"));
      const title = box && box.querySelector(":scope > .callout-body > .callout-title");
      return title && {
        border: getComputedStyle(box).borderLeftColor,
        title: getComputedStyle(title).backgroundColor,
      };
    };
    return Object.fromEntries(["exm-plain", "exr-outer", "def-nested", "exm-nested"].map((id) => [id, read(id)]));
  });
  await browser.close();
  Object.entries(colors).forEach(([id, seen]) => assert(seen, "no callout with a title found for " + id));

  assert.deepStrictEqual(colors["exr-outer"], { border: "rgb(255, 165, 0)", title: "rgba(255, 165, 0, 0.13)" });
  assert.deepStrictEqual(colors["def-nested"], { border: "rgb(27, 94, 32)", title: "rgba(27, 94, 32, 0.13)" });
  // Quarto picks the colors of an uncolored type, so compare with the one that is not nested.
  assert.deepStrictEqual(colors["exm-nested"], colors["exm-plain"]);
  assert.notStrictEqual(colors["exm-plain"].border, colors["exr-outer"].border);
  console.log("ok", JSON.stringify(colors));
})().catch((error) => { console.error(error); process.exit(1); });
