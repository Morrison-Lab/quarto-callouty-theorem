# callouty-theorem extension for Quarto

This Quarto extension wraps your theorems and proofs in callout blocks for better visual appeal.

- [Repository](https://github.com/sun123zxy/quarto-callouty-theorem)
- [Live Demo](https://sun123zxy.github.io/quarto-callouty-theorem)

## Installation

```bash
quarto add sun123zxy/quarto-callouty-theorem
```

This will install the extension under the `_extensions` subdirectory. If you're using version control, you may want to check in this directory.

Modify the YAML front matter of your document or `_quarto.yml` to include the extension. In most scenarios, you may only wish to enable this extension for HTML output like so:

```yaml
format:
  html:
    filters:
      - callouty-theorem
```

Though you can also enable it globally for all formats:

```yaml
filters:
  - callouty-theorem
```

## Usage & Examples

Here is a typical configuration:

```yaml
callouty-theorem:
  proof: # Type of the theorem or proof. Note that for theorems 3-letter abbreviation (`thm`, etc.) should be used
    override-title: true # Whether to override the title of the callout block by the name of the theorem or proof
    callout: # Configuration for the callout block. Refer to Quarto's Callout documentation for more information
      type: note
      appearance: default
      collapse: true
      icon: true
```

Above will wrap all proofs into collapsable callout blocks with its icon and an overrided title. 

Since 1.4.0 the defaults put the type, number and name of a theorem-type or proof-type div on a title bar of its own, apart from the body, and make every wrapped div foldable (open unless `collapse: true`).
So `thm: {callout: {type: note}}` is enough: `override-title` defaults to `true`, `appearance` to `default` and `collapse` to `false`.
Set `override-title: false` (optionally with `title-ref: true`) or `appearance: minimal` to opt out; a `minimal` or `simple` callout has no title bar.
`title-ref: true` only takes effect together with `override-title: false`, because `override-title` is now `true` by default and builds the numbered header itself; on its own `title-ref` does nothing.
Outside HTML (PDF and Word), a theorem-type div keeps its own heading in the body ("Definition 1.1 (name)"), and no stylesheet there can hide it, so since 1.4.1 these types are always a minimal box with that heading, whatever `appearance` or `override-title` says, instead of a title bar that repeats it (or a bar titled "Note").
Proofs, solutions and the other proof-type divs keep their title bar in every format.
Since 1.4.1 the "§" link goes only to a link in the title whose target is the callout itself or the div that opens its body, so a div whose name cites another element (`Solution to @exr-1`, or `Proof (see @lem-inner)` for a lemma nested in the proof) keeps that link as it is.
The number in the title bar is plain text followed by a "§" link to the div's `#id`.
Only the label gets the link; a cross-reference inside the name, as in "Solution to Exercise 1", stays an ordinary link.

- In HTML-based formats, a numbered element's header reads "Solution 3 (name)" under `override-title: true` too, and `title-ref: true` works for proofs, remarks and solutions that carry a `#prf-`, `#rem-` or `#sol-` id, so every numbered type can show its type, number and name in the title bar. An unnumbered `.proof` or `.solution` keeps the plain type label. Since 1.2.0, `override-title: true` on a numbered theorem also gives "Theorem 1 (name)", where 1.1.0 gave "Theorem (name)". The "Proof of ..." rule below covers only unnumbered elements; a numbered one keeps its number and shows the name in parentheses. Only ids with a prefix Quarto registers (`thm`, `lem`, `cor`, `prp`, `cnj`, `def`, `exm`, `exr`, `alg`, `prf`, `rem`, `sol`) count as numbered.
- `title-ref: true` (numbered theorem types, with `override-title: false`) puts the numbered label, such as "Example 1 (name)", in the callout header via a cross-reference to the element's own id, so the header is not left with Quarto's default title (the type key, e.g. "Exm"). Since 1.2.1 this applies to HTML-based formats only (including slides), and since 1.2.2 so does the number that `override-title: true` adds to a numbered element's header: PDF and Word have no stylesheet to hide the label repeated in the body, so they keep the body label and Quarto's default header. Hide the label repeated in the body with CSS: `.callout-exm .callout-body .theorem-title { display: none; }`.
- A callout whose header carries the title (`override-title: true` or `title-ref`) does not repeat it in the body: the extension adds a stylesheet that hides the body's theorem or proof title. A name that already starts with the type label, such as "Proof of ...", is used as the whole title rather than "Proof (Proof of ...)".
- With `title-ref`, the header shows the label ("Example 1") as plain text, followed by a small "§" link to the element's `#id`.
  Since 1.2.3 a script makes this swap in the browser, so the label is not itself a hyperlink and its hover preview, which inherited the header's bold type, is gone.
  Bootstrap's fold toggle would swallow a click on the "§", so the script also lets that click through: the anchor follows its link and leaves the fold alone, while the rest of the header and the chevron still fold.
- Hovering a cross-reference to an element inside a callout previews the whole callout, open, with its header and colour bar, rather than the bare inner div.
- Since 1.3.0, figures and tables are supported too, under the keys `fig` and `tbl`.
  A `::: {#fig-x}` div, a figure image with an `#fig-` id, and a table whose caption carries a `{#tbl-x}` id each get wrapped in a callout, and the numbering and `@fig-x` cross-references are unchanged.
  The caption already reads "Figure 1: ...", so there is no `override-title` or `title-ref` for these; use `appearance: minimal`, which draws the colored bar and no header.
  A panel of subfigures is one callout, and its subfigures are not wrapped again.
  A float in the margin (`.column-margin`) is left as it is, since Quarto moves it out of its container.
  Per-div attributes (`appearance`, `collapse`, `icon`, `type`) work as they do for theorems.
  Since 1.4.2, a figure or table is not wrapped in LaTeX (PDF): the callout is a tcolorbox, and a table with many link footnotes (`links-as-notes`) ran the footnote counter past 26 inside it, failing with "Counter too large".
  The caption keeps the float recognizable there; HTML and slides are unchanged.
  Since 1.6.0, any float type declared with `crossref: custom:` and `kind: float` (a `dat-` dataset or a `vid-` video, say) is wrapped too, under its own key in `callouty-theorem:`, exactly as `fig` and `tbl` are.
  A float type with no entry under `callouty-theorem:` is left as it is.
  Since 1.7.0, `title-from-caption: true` on a float type puts its numbered label and caption on the callout's title bar ("Dataset 1: ..."), with `callout: {appearance: default}`, so the bar folds like a theorem's, and the float's own caption below is hidden.
  Use it for a float with a long body, such as a dataset description, where a bare caption at the bottom reads as an afterthought.
  It applies to HTML-based formats only; PDF keeps the plain float.
  Since 1.8.0, a heading at the top of such a float's div is its caption, as a heading is a theorem's title, so `::: {#dat-wcgs}` followed by `## The WCGS data` gives "Dataset 1: The WCGS data".
  Quarto itself takes a float's caption from the div's last paragraph, so the extension moves that paragraph back to the end of the body.
  A div with no heading keeps the last-paragraph caption.
  Since 1.9.7, the heading is the caption in PDF too, and a float callout with no title is a minimal box, not a bar titled "Note".
- You can override callout settings for individual theorem/proof divs by adding attributes directly on the div. Per-div attributes take precedence over the global `callouty-theorem` metadata config.

### Callout colors (since 1.9.0)

A `color` under a type's `callout:` colors that callout type in HTML and RevealJS slides: its left border, and a light tint of it behind the title bar.
Give it as a six-digit hex color; anything else stops the render with an error naming the type.
Quote the value, as below.
Unquoted, YAML reads `#1B5E20` as a comment, so the key arrives empty and no error is raised.
Since 1.9.3, a colored type that Quarto does not know, such as `def`, also gets an icon in its color, and an arrow on its title bar to fold it.
Quarto draws both for its own five types only.
Since 1.9.4, a color on one of those five types also colors its border on slides made with Quarto 1.6.
Color is set for a type, not for one div: a `color` attribute on a div is not read.

```yaml
callouty-theorem:
  def:
    callout:
      type: def
      color: "#1B5E20"
```

So a site that only colors its theorem-type callouts no longer needs `coatless-quarto/custom-callout` for it.
PDF output keeps Quarto's own callout colors.

### The lab palette (since 1.9.0)

[`lab-callouts.yml`](_extensions/callouty-theorem/lab-callouts.yml) holds the Morrison Lab's type map and colors (from `Morrison-Lab/lds`), so every lab site reads one copy instead of keeping its own.
Load it in `_quarto.yml`, and list the filter for HTML:

```yaml
metadata-files:
  - _extensions/Morrison-Lab/callouty-theorem/lab-callouts.yml

format:
  html:
    filters:
      - Morrison-Lab/callouty-theorem
```

A palette change is then made in that file here, and reaches each site with `quarto add Morrison-Lab/quarto-callouty-theorem`.
Quarto lets a file in `metadata-files` override `_quarto.yml` itself.
So a site that needs a different value for one type sets it in a directory `_metadata.yml` or in a document's front matter, not in `_quarto.yml`.

### Definition list (since 1.5.0)

Set `def-list: true` in a page's or project's metadata, and the page ends with a "Definitions on this page" list: one entry per `#def-` div, in page order, linked to the div.
Included subfiles count, because the filter reads the rendered document.
`def-list-title` changes the heading.
The filter is off by default.

### Open or fold every block of one kind (since 1.10.0)

Set `fold-controls: true` in a page's or project's metadata, and a panel under the page title lists the kinds of theorem-type and proof-type callout on the page, each with a checkbox and a count.
Clearing "Solutions" folds every solution, and ticking it opens them all.
The reader's browser remembers each choice for the site's other pages.
A link to a block in a folded callout opens that callout and scrolls to the block.
Only callouts with a title bar can fold, so a `minimal` or `simple` one is not listed.
HTML only: reveal.js decks, PDF and Word are unchanged.
The filter is off by default.

### Hover previews of links to other pages (since 1.9.0)

Quarto shows a pop-up preview when a reader hovers over, or tabs to, a cross-reference that its own crossref stage wrote (`@def-function`), even one to another page of the website.
A link written by hand, such as `[function](functions.qmd#def-function)`, or by another filter, has no such preview, because Quarto previews only links with the class `quarto-xref`.
Set `xref-previews: true` in a page's or project's metadata, and every link in the page body whose fragment names a numbered element (`#def-`, `#thm-`, `#sec-` and the other built-in kinds) gets that class in the browser, so Quarto's own hover code previews it.
Quarto keeps the text of such a link on one line, so since 1.9.5 the script lets the links it marks wrap;
without that, a link on a long phrase runs past the edge of a phone screen.
Since 1.9.6 such a link in a table breaks only between words, where Quarto would also split a word in a narrow column.
That code fetches the target page, shows the element, and closes the preview on Escape or when focus leaves it.
The extension also typesets the math in a preview fetched from another page, which Quarto leaves as TeX.
On a page with no math of its own, it loads MathJax on first need, without that page's macros.

A link to the page's own origin is always previewed.
A link to another origin is previewed only when it starts with one of `sites` (default `https://morrison-lab.github.io/`), since the browser refuses a cross-origin fetch the server does not allow.
`kinds` adds id prefixes, such as a custom float type:

```yaml
xref-previews:
  sites: ["https://morrison-lab.github.io/"]
  kinds: [dat]
```

HTML only; reveal.js decks, PDF and Word are unchanged.
`tests/xref-previews/` is a three-page site with a browser check.
`bash tests/run-all.sh` runs it with the extension's other tests.

See the source code of [example.qmd](example.qmd) for details.

## License

This extension is licensed under the [MIT License](LICENSE).