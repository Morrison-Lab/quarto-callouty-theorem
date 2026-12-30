// Checks the panel that fold-controls.lua adds, on tests/fold-controls.qmd.
// usage: NODE_PATH=$(npm root -g) node tests/check-fold-controls.js <path to fold-controls.html>
// CHROMIUM_PATH names a browser; without it Playwright's own browser is used.
const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');
const { pathToFileURL } = require('url');

// Whether a reader sees each element, so false for one in a folded callout.
const shown = (page, ids) => page.evaluate(
  (names) => names.map((id) => document.getElementById(id).checkVisibility()), ids);

(async () => {
  assert(process.argv[2], 'usage: node tests/check-fold-controls.js <path to fold-controls.html>');
  const url = pathToFileURL(path.resolve(process.argv[2])).href;
  const launch = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};
  const browser = await chromium.launch(launch);
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);

  // One box for each kind that can fold; the lemma has no title bar, so it is not listed.
  const boxes = await page.$$eval('.callouty-folds label', (els) => els.map(
    (el) => [el.textContent.trim(), el.querySelector('input').checked]));
  assert.deepStrictEqual(boxes, [
    ['Exercises (2)', true], ['Solutions (2)', false], ['Theorems (1)', true], ['Proofs (1)', true]]);
  assert(await page.$('#title-block-header + .callouty-folds'), 'the panel follows the page title');

  // Ticking and clearing a box opens and folds its kind only.
  await page.click('.callouty-folds > summary');

  // A box keeps its distance from its label under the checkbox rule of Quarto's
  // quarto-ojs.css, which a page with an Observable cell loads last.
  const ojs = await page.addStyleTag({ content: 'input[type="checkbox"] { margin: 0 0 3px; }' });
  const gap = await page.$eval('.callouty-folds label', (label) => {
    const text = document.createRange();
    text.selectNodeContents(label.lastChild);
    return text.getBoundingClientRect().left - label.querySelector('input').getBoundingClientRect().right;
  });
  assert(gap >= 3, `the box is ${gap}px from its label`);
  await ojs.evaluate((el) => el.remove());
  await page.getByLabel('Solutions').check();
  assert.deepStrictEqual(await shown(page, ['sol-one', 'sol-two', 'exr-one']), [true, true, true]);
  await page.getByLabel('Solutions').uncheck();
  await page.getByLabel('Exercises').uncheck();
  assert.deepStrictEqual(
    await shown(page, ['sol-one', 'exr-one', 'exr-two', 'thm-even']), [false, false, false, true]);

  // Bootstrap's own fold still works on a callout the panel folded.
  const header = page.locator('.callout-header:has(a[href="#exr-one"])');
  assert.strictEqual(await header.getAttribute('aria-expanded'), 'false');
  await header.locator('.callout-btn-toggle').click();
  await page.waitForFunction(() => document.getElementById('exr-one').checkVisibility());
  assert.strictEqual(await header.getAttribute('aria-expanded'), 'true');

  // A script may make the chevron the button instead of the whole title bar, as
  // qwx's a11y.js does. The panel then reports the fold on the chevron.
  const state = await page.evaluate(() => {
    const bar = document.querySelector('.callout-header:has(a[href="#exr-two"])');
    const chevron = bar.querySelector('.callout-btn-toggle');
    for (const name of ['data-bs-toggle', 'data-bs-target', 'aria-expanded']) {
      chevron.setAttribute(name, bar.getAttribute(name));
      bar.removeAttribute(name);
    }
    const box = [...document.querySelectorAll('.callouty-folds label')]
      .find((el) => el.textContent.startsWith('Exercises')).querySelector('input');
    const seen = [];
    for (let i = 0; i < 2; i += 1) {
      box.click();
      seen.push(box.checked, chevron.getAttribute('aria-expanded'), bar.hasAttribute('aria-expanded'));
    }
    return seen;
  });
  assert.deepStrictEqual(state, [true, 'true', false, false, 'false', false]);

  // The choice holds on the next page load.
  await page.reload();
  assert.deepStrictEqual(await shown(page, ['exr-one', 'sol-one', 'thm-even']), [false, false, true]);

  // A link opens the callout it points into, the second time too.
  const link = page.locator('main p > a[href="#sol-one"]');
  for (const time of ['first', 'second']) {
    await link.click();
    await page.waitForFunction(() => document.getElementById('sol-one').checkVisibility());
    assert.deepStrictEqual(await shown(page, ['exr-one']), [false], `the ${time} click opens its target only`);
    // Bootstrap ignores a click while its own animation runs.
    await page.waitForFunction(() => !document.querySelector('.collapsing'));
    await page.locator('.callout-header:has(a[href="#sol-one"]) .callout-btn-toggle').click();
    await page.waitForFunction(() => !document.getElementById('sol-one').checkVisibility());
  }

  // So does an address that names a block in a nested callout.
  await page.goto('about:blank');
  await page.goto(`${url}#sol-two`);
  assert.deepStrictEqual(await shown(page, ['sol-two', 'exr-two', 'exr-one']), [true, true, false]);

  assert.deepStrictEqual(errors, []);
  console.log('ok', boxes.length, 'kinds checked');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
