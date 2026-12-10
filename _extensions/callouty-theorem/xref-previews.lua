-- Opt-in companion of callouty-theorem: hover previews for links to numbered
-- elements on other pages and on the lab's other sites.
--
-- Quarto previews a reference on hover only when the link has the class
-- `quarto-xref`, which it gives to the links its own crossref stage writes
-- (`@def-function`). Its hover code already fetches another page, finds the
-- element by id and shows it, with Esc and focus handling (quarto-cli's
-- quarto-html-after-body.ejs). A link written by hand (`[function](functions.qmd#def-function)`),
-- or written by a filter such as cross-page-refs.lua or cross-site-xrefs.lua,
-- has no such class, so it shows nothing. This filter gives the class to every
-- link whose fragment names a numbered element (`#def-`, `#thm-`, `#sec-` and
-- the other kinds below) on a page of this site or of a listed site, so
-- Quarto's own hover code previews it.
-- xref-previews.js typesets the math in a fetched preview, which Quarto leaves as TeX.
--
-- Opt in with `xref-previews: true` in the project or page metadata, or give a map:
--
--   xref-previews:
--     sites: ["https://morrison-lab.github.io/"]  # URL prefixes whose pages are previewed
--     kinds: [dat]                                # id prefixes added to the built-in ones
--
-- A relative link always counts as this site; `website.site-url` is added to
-- `sites`. A link to any other host is left alone, since the browser would
-- refuse to fetch its page.
-- HTML only: reveal.js decks, PDF and Word are unchanged.

local KINDS = {
  "def", "thm", "lem", "cor", "prp", "cnj", "exm", "exr", "sol", "rem", "alg",
  "fig", "tbl", "lst", "eq", "sec",
}
local SITES = { "https://morrison-lab.github.io/" }

local kinds = {}
local sites = {}

local function list(value)
  local out = {}
  if type(value) ~= "table" then return out end
  for _, item in ipairs(value) do
    table.insert(out, pandoc.utils.stringify(item))
  end
  return out
end

local function starts_with(text, prefix)
  return text:sub(1, #prefix) == prefix
end

-- Whether the page behind `target` is one whose element can be previewed.
local function previewable_page(target)
  -- A relative link (no scheme, not protocol-relative) is a page of this site.
  if not target:match("^%a[%w+.-]*:") and not starts_with(target, "//") then
    return true
  end
  for _, site in ipairs(sites) do
    if starts_with(target, site) then return true end
  end
  return false
end

local function previewable(target)
  local fragment = target:match("#([^#]+)$")
  if not fragment then return false end
  local kind = fragment:match("^(%a+)%-.")
  return kind ~= nil and kinds[kind] == true and previewable_page(target)
end

local function Link(el)
  if el.classes:includes("quarto-xref") then return nil end
  if not previewable(el.target) then return nil end
  el.classes:insert("quarto-xref")
  return el
end

function Pandoc(doc)
  if not quarto.doc.is_format("html") or quarto.doc.is_format("revealjs") then
    return nil
  end
  local option = doc.meta["xref-previews"]
  if option == nil then return nil end
  if type(option) ~= "table" or option.t == "MetaInlines" or option.t == "MetaBool" then
    if pandoc.utils.stringify(option) ~= "true" then return nil end
    option = {}
  end
  for _, kind in ipairs(KINDS) do kinds[kind] = true end
  for _, kind in ipairs(list(option.kinds)) do kinds[kind] = true end
  sites = option.sites and list(option.sites) or { table.unpack(SITES) }
  local website = doc.meta.website
  if type(website) == "table" and website["site-url"] then
    local url = pandoc.utils.stringify(website["site-url"])
    if url ~= "" then table.insert(sites, url) end
  end
  quarto.doc.add_html_dependency({
    name = "xref-previews",
    version = "1.0.0",
    scripts = { "xref-previews.js" },
  })
  return doc:walk({ Link = Link })
end

return { { Pandoc = Pandoc } }
