// Checks xref-previews on the rendered tests/xref-previews site: a hover opens a
// preview of a definition on another page with its math typeset, Escape closes
// it, keyboard focus opens a section preview, and a link to another host gets none.
// The site must be served over HTTP, since a browser does not fetch file:// pages:
//   quarto render tests/xref-previews
//   (cd tests/xref-previews/_site && python3 -m http.server 8765 &)
//   NODE_PATH=$(npm root -g) node tests/xref-previews/check.js http://localhost:8765/index.html
// Run it on b.html too: index.html has no math, so it checks that MathJax is loaded on demand.
// usage: node check.js <url of a page> [screenshot path]
const { chromium } = require('playwright');
const assert = require('assert');

(async () => {
  const [url, shot] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  await page.goto(url);
  await page.waitForTimeout(1500);

  // A marked link wraps, though Quarto's stylesheet sets nowrap on its class.
  const wrap = await page.$eval('a[href$="#def-function"]', (a) => ({
    marked: a.classList.contains('quarto-xref'), space: getComputedStyle(a).whiteSpace,
  }));
  console.log('wrap:', JSON.stringify(wrap));
  assert(wrap.marked && wrap.space === 'normal', 'a marked link cannot wrap');

  // The kind of an id is matched without regard to case. Only index.html has such a link.
  const capital = await page.$$eval('a[href$="#Thm-capital"]', (links) => links.map((a) => a.classList.contains('quarto-xref')));
  console.log('capital letter:', JSON.stringify(capital));
  assert(capital.every(Boolean), 'a link to an id with a capital letter is not marked');

  // In a table on a phone, a marked link breaks between words, not inside one.
  await page.setViewportSize({ width: 390, height: 700 });
  const lines = await page.$$eval('table a.quarto-xref', (links) => links.map((a) => ({ text: a.textContent, lines: a.getClientRects().length })));
  console.log('table links:', JSON.stringify(lines));
  assert(lines.length > 0 && lines.every((l) => l.lines <= l.text.split(' ').length), 'a word in a table link was split');
  await page.setViewportSize({ width: 1000, height: 700 });

  // Mouse hover on a cross-page definition link.
  await page.hover('a[href$="#def-function"]');
  await page.waitForSelector('.tippy-box', { state: 'visible', timeout: 5000 });
  await page.waitForTimeout(1500);
  const box = await page.$eval('.tippy-box', (el) => ({
    text: el.textContent.trim().slice(0, 200),
    mjx: el.querySelectorAll('mjx-container').length,
    rawTex: /\\\(/.test(el.textContent),
  }));
  console.log('hover def:', JSON.stringify(box));
  assert(/function/i.test(box.text), 'preview lacks the definition text');
  assert(box.mjx > 0 && !box.rawTex, 'math in the preview was not typeset');
  if (shot) await page.screenshot({ path: shot });

  // Escape closes it.
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  const afterEsc = await page.$$eval('.tippy-box', (els) => els.filter((e) => e.offsetParent !== null).length);
  console.log('visible after Escape:', afterEsc);
  assert.strictEqual(afterEsc, 0, 'Escape did not close the preview');

  // Keyboard focus opens the section preview.
  await page.mouse.move(0, 0);
  await page.focus('a[href$="#sec-sets"]');
  await page.waitForTimeout(1500);
  const focused = await page.$$eval('.tippy-box', (els) => els.filter((e) => e.offsetParent !== null).map((e) => e.textContent.trim().slice(0, 120)));
  console.log('focus sec:', JSON.stringify(focused));
  assert(focused.some((t) => /Sets/.test(t)), 'focus did not open the section preview');

  // A link to another host gets no popup.
  await page.keyboard.press('Escape');
  const ext = await page.$eval('a[href^="https://example.org"]', (a) => !!a._tippy);
  assert(!ext, 'an external link got a popup');
  console.log('console:', JSON.stringify(errors));
  await browser.close();
  console.log('OK');
})().catch((e) => { console.error(e); process.exit(1); });
