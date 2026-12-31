// The preview script's URL must change with the extension version.
// usage: node tests/check-xref-version.js <path to cases.html>
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const manifest = fs.readFileSync(path.join(__dirname, '../_extensions/callouty-theorem/_extension.yml'), 'utf8');
const version = manifest.match(/^version:\s*["']?([\d.]+)/m);
assert(version, 'missing version in _extension.yml');

const html = fs.readFileSync(process.argv[2], 'utf8');
const preview = html.match(/<script\b[^>]*\bsrc="[^"]*\/xref-previews-([^/"]+)\/xref-previews\.js"/);
assert(preview, 'missing versioned xref-previews.js script');
assert.strictEqual(preview[1], version[1], 'xref-previews.js must use the version in _extension.yml');
console.log('ok xref-previews.js', preview[1]);
