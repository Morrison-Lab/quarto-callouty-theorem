// Check that a RevealJS deck shows each titled div's label once:
// the callout title bar shows it, and the body's .theorem-title copy is hidden.
// Usage: NODE_PATH=$(npm root -g) node tests/check-revealjs.js _output/tests/revealjs-title.html
const { chromium } = require("playwright");
const path = require("path");

(async () => {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: node tests/check-revealjs.js <rendered deck>");
    process.exit(2);
  }
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("file://" + path.resolve(file));
  await page.waitForFunction(() => window.Reveal && window.Reveal.isReady());
  const result = await page.evaluate(() => {
    const callouts = [...document.querySelectorAll(".callouty-titled .callout, .callout.callouty-titled")];
    const titleEls = [...document.querySelectorAll(".callout-body .theorem-title")];
    const titleOnlyEls = [...document.querySelectorAll(".callout-body p > .callouty-title-only")];
    const visibleTitles = titleEls
      .filter((el) => getComputedStyle(el).display !== "none").length;
    const blankFirstLines = [...document.querySelectorAll(".callout-body p")]
      .filter((p) => p.querySelector(":scope > .callouty-title-only"))
      .filter((p) => getComputedStyle(p).display !== "none").length;
    const floats = [...document.querySelectorAll(".callouty-float-titled .callout, .callout.callouty-float-titled")];
    const visibleCaptions = floats
      .flatMap((c) => [...c.querySelectorAll(".callout-body figcaption")])
      .filter((el) => getComputedStyle(el).display !== "none").length;
    return { callouts: callouts.length, titles: titleEls.length, titleOnly: titleOnlyEls.length, visibleTitles, blankFirstLines, floats: floats.length, visibleCaptions };
  });
  await browser.close();
  console.log(JSON.stringify(result));
  if (result.callouts === 0) {
    console.error("FAIL: no titled callouts found; the check would pass vacuously");
    process.exit(1);
  }
  if (result.titles === 0 || result.titleOnly === 0) {
    console.error("FAIL: no body titles or title-only paragraphs found; the hiding checks would pass vacuously");
    process.exit(1);
  }
  if (result.floats === 0) {
    console.error("FAIL: no caption-titled floats found; the caption check would pass vacuously");
    process.exit(1);
  }
  if (result.visibleTitles > 0 || result.blankFirstLines > 0 || result.visibleCaptions > 0) {
    console.error("FAIL: a body still repeats the title bar");
    process.exit(1);
  }
  console.log("PASS");
})();
