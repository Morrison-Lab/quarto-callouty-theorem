// Typesets the math in a hover preview (xref-previews.lua).
//
// Quarto's hover code shows an element fetched from another page as that
// page's HTML, where math is still TeX between \( \) or \[ \] delimiters,
// because MathJax typesets a page in the browser. It calls Quarto.typesetMath
// on the element while it is detached, and MathJax does not typeset a node
// outside the document, so the preview showed raw TeX.
// This typesets the preview once tippy has put it in the page.
// It sets a tippy default, which Quarto's own options do not override, before
// Quarto creates its popups: both run on DOMContentLoaded, and this script is
// in the head, so its listener runs first.
// Quarto loads MathJax only on a page that has math, so on a page with none
// this loads it the first time a preview needs it, from the URL Quarto 1.11 uses.
(function () {
  "use strict";

  var TEX = /\\\(|\\\[|\$\$/;
  var MATHJAX_URL = "https://cdn.jsdelivr.net/npm/mathjax@4/tex-chtml.js";
  var loading = null;

  // A promise of a MathJax that can typeset, loading it if the page has none.
  function mathjax() {
    var mj = window.MathJax;
    if (mj && typeof mj.typesetPromise === "function") {
      return mj.startup && mj.startup.promise ? mj.startup.promise.then(function () { return mj; }) : Promise.resolve(mj);
    }
    if (!loading) {
      loading = new Promise(function (resolve, reject) {
        // A MathJax script already on the page (deferred, still loading) is waited for, not loaded twice.
        var script = document.querySelector('script[src*="mathjax"]');
        if (!script) {
          script = document.createElement("script");
          script.src = MATHJAX_URL;
          script.async = true;
          document.head.appendChild(script);
        }
        script.addEventListener("load", function () {
          window.MathJax.startup.promise.then(function () { resolve(window.MathJax); }, reject);
        });
        script.addEventListener("error", reject);
      });
    }
    return loading;
  }

  function typeset(instance) {
    var box = instance.popper;
    if (!box || !TEX.test(box.textContent)) return;
    mathjax().then(function (mj) {
      return mj.typesetPromise([box]);
    }).catch(function (error) {
      console.warn("xref-previews: could not typeset the math in a preview", error);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!window.tippy || typeof window.tippy.setDefaultProps !== "function") return;
    window.tippy.setDefaultProps({ onMount: typeset });
  });
})();
