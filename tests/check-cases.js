// Checks the HTML of tests/cases.qmd.
// usage: NODE_PATH=$(npm root -g) node tests/check-cases.js <path to cases.html>
// CHROMIUM_PATH names a browser; without it Playwright's own browser is used.
// - A title that cites an element nested in its own body ("Proof (see @lem-inner)") keeps
//   that citation as a link and gets no "§" anchor, since the target is not the element itself.
// - `color` on a callout type colors its left border and tints its title bar.
// - A colored type Quarto does not know has an icon in its color and a fold arrow.
// - No callout has a bar titled only "Note" or "Tip": the body prints its own heading.
const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');
const { pathToFileURL } = require('url');

(async () => {
  assert(process.argv[2], 'usage: node tests/check-cases.js <path to cases.html>');
  const url = pathToFileURL(path.resolve(process.argv[2])).href;
  const launch = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};
  const browser = await chromium.launch(launch);
  const page = await browser.newPage();
  await page.goto(url);
  await page.waitForTimeout(500);
  const rows = await page.$$eval('.callout-title-container', (els) => els.map((el) => ({
    text: el.textContent.trim(),
    anchors: el.querySelectorAll('a.callouty-anchor').length,
    xrefs: el.querySelectorAll('a.quarto-xref').length,
  })));
  assert(rows.length >= 4, 'expected the case callouts, found ' + rows.length);
  rows.forEach((r) => assert(!/^(Note|Tip|Important|Warning|Caution)?$/.test(r.text), 'a bar titled only by its type: "' + r.text + '"'));
  const exr = await page.$eval('div.callout-exr', (el) => ({
    border: getComputedStyle(el).borderLeftColor,
    header: getComputedStyle(el.querySelector('.callout-header')).backgroundColor,
  }));
  assert.strictEqual(exr.border, 'rgb(255, 165, 0)', 'color sets the left border: ' + exr.border);
  assert.strictEqual(exr.header, 'rgba(255, 165, 0, 0.13)', 'color tints the title bar: ' + exr.header);
  // Quarto draws the icon and the fold arrow of its own types only.
  const glyphs = await page.$eval('div.callout-exr', (el) => ({
    icon: getComputedStyle(el.querySelector('.callout-icon'), '::before').backgroundImage,
    arrow: getComputedStyle(el.querySelector('.callout-toggle'), '::before').maskImage,
  }));
  assert(glyphs.icon.includes('fill=\\"%23ffa500\\"') || glyphs.icon.includes('fill="%23ffa500"'), 'the icon takes the color: ' + glyphs.icon);
  assert(glyphs.arrow.startsWith('url('), 'a foldable callout shows its arrow: ' + glyphs.arrow);
  // A color with no type keeps the "note" default, so its rule still matches.
  const cnj = await page.$eval('#cnj-colored', (el) => {
    const box = el.closest('div.callout') || el.querySelector('div.callout');
    return { note: !!box && box.classList.contains('callout-note'), border: box ? getComputedStyle(box).borderLeftColor : '' };
  });
  assert(cnj.note, 'a colored type with no callout type is a note callout');
  assert.strictEqual(cnj.border, 'rgb(85, 139, 47)', 'color with no type sets the note border: ' + cnj.border);
  const proof = rows.filter((r) => /^(Note|Tip)?Proof \(see /.test(r.text));
  assert(proof.length >= 1, 'proof title not found');
  proof.forEach((r) => {
    assert.strictEqual(r.anchors, 0, 'a nested target must not get an anchor: ' + r.text);
    assert(r.xrefs >= 1, 'the citation stays a link: ' + r.text);
  });
  const own = rows.filter((r) => /(Theorem|Definition)[\s ]\d/.test(r.text));
  own.forEach((r) => assert.strictEqual(r.anchors, 1, 'own label needs one anchor: ' + r.text));
  // A body that opens with an HTML comment or a list starts with its own text,
  // not with a blank line left by the hidden title. Display is read from the
  // stylesheet rather than from layout, so a folded (collapsed) callout counts too.
  const openings = await page.$$eval('.callouty-titled .callout-body', (bodies) => bodies.map((b) => {
    const block = [...b.querySelectorAll('p, ul, ol')].find((el) => getComputedStyle(el).display !== 'none');
    if (!block) return { text: b.textContent, first: '' };
    const copy = block.cloneNode(true);
    copy.querySelectorAll('.theorem-title, .proof-title').forEach((t) => t.remove());
    return { text: b.textContent, first: copy.textContent.trim() };
  }));
  for (const start of ['A composite is a number', 'A unit is a number', 'Six has the divisors', 'A prime is a number']) {
    const hit = openings.filter((o) => o.text.includes(start));
    assert.strictEqual(hit.length, 1, 'case not found: ' + start);
    assert(hit[0].first.startsWith(start), 'opens with a blank line instead of "' + start + '": "' + hit[0].first + '"');
  }
  // `collapse` on one div beats its type's setting, both ways: definitions here
  // start open and proofs start folded.
  const open = await page.$$eval('div.callout .callout-collapse', (els) => els.map((el) => ({
    text: el.textContent, open: el.classList.contains('show'),
  })));
  for (const [start, want] of [
    ['A prime is a number', true], ['The number 28 is perfect', false],
    ['Six has the divisors', false], ['Twenty-eight is the sum', true],
  ]) {
    const hit = open.filter((o) => o.text.includes(start));
    assert.strictEqual(hit.length, 1, 'foldable case not found: ' + start);
    assert.strictEqual(hit[0].open, want, '"' + start + '" must start ' + (want ? 'open' : 'folded'));
  }
  // `title-from-caption`: the float's label and caption are the title, and its own caption is hidden.
  // The page script puts a "§" link between the label and the colon.
  const dat = rows.filter((r) => /Dataset[\s ]\d§: A sample dataset/.test(r.text));
  assert.strictEqual(dat.length, 1, 'the dataset title bar needs its label and caption');
  const hidden = await page.$eval('#dat-sample figcaption', (el) => getComputedStyle(el).display);
  assert.strictEqual(hidden, 'none', 'the float repeats its caption below the title bar');
  // A heading that opens the float is its caption, and does not stay in the body.
  const headed = rows.filter((r) => /Dataset[\s ]\d§: A headed dataset/.test(r.text));
  assert.strictEqual(headed.length, 1, 'the heading is the float title');
  const stray = await page.$$eval('#dat-headed h1, #dat-headed h2, #dat-headed h3', (els) => els.length);
  assert.strictEqual(stray, 0, 'the heading is repeated in the float body');
  console.log('ok', rows.length, 'titles checked');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
