// Checks the Word file of tests/cases.qmd: no bar titled only "Note" or "Tip",
// and a heading that opens a float is the float's caption.
// usage: node tests/check-docx.js <path to cases.docx>   (needs unzip)
const { execFileSync } = require('child_process');
const assert = require('assert');
const path = require('path');

assert(process.argv[2], 'usage: node tests/check-docx.js <path to cases.docx>');
const xml = execFileSync('unzip', ['-p', path.resolve(process.argv[2]), 'word/document.xml'], { encoding: 'utf8' });
const paragraphs = (xml.match(/<w:p[ >].*?<\/w:p>/gs) || [])
  .map((p) => (p.match(/<w:t[^>]*>[^<]*/g) || []).map((t) => t.replace(/<[^>]*>/, '')).join('').trim())
  .filter(Boolean);
assert(paragraphs.some((p) => /^Theorem\s\d/.test(p)), 'theorem headings not found in the Word text');
paragraphs.forEach((p) => assert(!/^(Note|Tip|Important|Warning|Caution)$/.test(p), 'a bar titled only by its type: "' + p + '"'));
['A sample dataset', 'A headed dataset'].forEach((caption) => {
  const hits = paragraphs.filter((p) => p.includes(caption));
  assert.strictEqual(hits.length, 1, '"' + caption + '" is printed ' + hits.length + ' times');
  assert(/^Dataset\s\d: /.test(hits[0]), 'not a caption: "' + hits[0] + '"');
});
console.log('ok', paragraphs.length, 'paragraphs checked');
