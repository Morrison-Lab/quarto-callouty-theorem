- Quarto tends to output verbose information when rendering documents, which can be token-consuming. You should use `--quiet` option by default when you don't need to debug something.
- When writing Lua filters, make sure you actually know [Quarto's Lua filter API](https://quarto.org/docs/extensions/lua-api.html).
- Before pushing a change to `_extensions/`, run `npm ci --prefix tests`, `npx --prefix tests playwright install chromium`, and `bash tests/run-all.sh`.
  It renders the test pages and runs every check, and `.github/workflows/tests.yml` runs it on each pull request.
- When you fix a bug, add a case that fails without the fix: a block in a page of `tests/` and an assertion in the check of that page.
  A new check gets its own lines in `tests/run-all.sh`.
