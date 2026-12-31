#!/usr/bin/env bash
# Renders the test pages and runs every check in tests/.
# usage: bash tests/run-all.sh
# needs: Quarto, a TeX installation for the PDF, pdftotext, unzip, python3, curl,
#        and node with the `playwright` package and its Chromium
#        (NODE_PATH must hold the package: NODE_PATH=$(npm root -g))
# CHROMIUM_PATH names a browser; without it Playwright's own browser is used.
# Every page is tested, even after one fails, and the script then exits 1.
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1

port=${PORT:-8765}
failed=()

# run <name> <command>...: run one step, and record its name when it fails
run() {
  local name=$1
  shift
  echo "== $name"
  "$@" && return
  failed+=("$name")
  echo "FAILED: $name"
  return 1
}

# render <arguments of quarto render>...: Quarto's own `error` function for Lua
# filters logs "ERROR" and carries on, and the render exits 0, so read the log.
# `--quiet` would hide that line. The log is printed only when the render fails.
render() {
  local log
  if log=$(quarto render "$@" 2>&1) && ! grep -q "ERROR" <<< "$log"; then
    return 0
  fi
  echo "$log"
  return 1
}

# A check runs only after its page rendered: a failed render leaves the last
# run's page in place, and the check could pass on that.
run "render example.qmd" render example.qmd --to html &&
  run "check-labels.js" node tests/check-labels.js _output/example.html

if run "render cases.qmd (HTML)" render tests/cases.qmd --to html; then
  run "check-cases.js" node tests/check-cases.js _output/tests/cases.html
  run "check-xref-version.js" node tests/check-xref-version.js _output/tests/cases.html
fi

run "render cases.qmd (Word)" render tests/cases.qmd --to docx &&
  run "check-docx.js" node tests/check-docx.js _output/tests/cases.docx

run "render cases.qmd (PDF)" render tests/cases.qmd --to pdf &&
  run "check-pdf.js" node tests/check-pdf.js _output/tests/cases.pdf

run "render revealjs-title.qmd" render tests/revealjs-title.qmd &&
  run "check-revealjs.js" node tests/check-revealjs.js _output/tests/revealjs-title.html

run "render revealjs-colors.qmd" render tests/revealjs-colors.qmd &&
  run "check-revealjs-colors.js" node tests/check-revealjs-colors.js _output/tests/revealjs-colors.html

run "render fold-controls.qmd" render tests/fold-controls.qmd &&
  run "check-fold-controls.js" node tests/check-fold-controls.js _output/tests/fold-controls.html

if run "render xref-previews" render tests/xref-previews; then
  # A browser does not fetch file:// pages, so the previews need a server.
  python3 -m http.server "$port" --bind 127.0.0.1 --directory tests/xref-previews/_site > /dev/null 2>&1 &
  server=$!
  trap 'kill "$server"' EXIT
  # Wait up to 10 seconds for the server to answer.
  for _ in $(seq 50); do
    curl --silent --fail --output /dev/null "http://127.0.0.1:$port/index.html" && break
    sleep 0.2
  done
  for page in index b; do
    run "xref-previews/check.js ($page.html)" node tests/xref-previews/check.js "http://127.0.0.1:$port/$page.html"
  done
fi

if [ ${#failed[@]} -gt 0 ]; then
  echo "${#failed[@]} step(s) failed:"
  printf '  %s\n' "${failed[@]}"
  exit 1
fi
echo "All steps passed."
