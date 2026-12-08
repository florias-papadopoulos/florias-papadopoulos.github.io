# DocTools

The lab tab `/doctools/`: tools for documents that run entirely in the visitor's browser. Files are never
uploaded. Eleven tools: Merge PDFs, Split PDF, Reorder pages, Rotate pages, Compress PDF, PDF to images, Images to
PDF, PDF to Word, Word to PDF, PDF to text, Text to PDF. The plan is kept outside the repository
(`__NotOnline/file-tools/plan.md`).

Licence: Compress PDF uses MuPDF and runs inside the page all tools share, so the shared page code and the Compress
files are under the GNU Affero General Public License 3 or later: `page.js`, `core/`, `work/netreport.js`, `compress.js`,
`worker.js` and `tools/compress-pdf.js`. The other tools (the rest of `tools/` and `work/`) never load MuPDF and are all
rights reserved like the site's other code (LICENSE.md). The page code also uses MuPDF itself, for Merge, Split,
Reorder and Rotate: a PDF that opens without a password but has restrictions is encrypted inside, which pdf-lib cannot
read, so `core/app.js` has the MuPDF worker (`worker.js`, op `unlock`, through `core/engines.js unlock()`) save it again
without the encryption before the tool runs. Those four tools' pages state it, with MuPDF's licence. Engines are served unchanged from
`static/engines/` (see its README.md for sources, licences and SHA-256).

## One page, many tools

Every DocTools address (`/doctools/` and `/doctools/<tool>/`) shows the same page, `layouts/partials/doctools/app.html`:
the front page (a drop zone that recognises a file by its first bytes and offers the tools for it, and the list of
tools), the tool frame (limits line, options, drop zone, files, the tool's own view, Run, Clear, progress, results),
the "Where your files went" box and "How it works". The tools switch **inside the page** (history.pushState; Back and
Forward work), which is how "Continue with..." hands a result to the next tool: it stays in the page's memory, never in
sessionStorage or anywhere else. Each tool remembers its files while another tool is open (for Back), in memory only.
A tool's page is `content/doctools/<id>.md`: title, `short`, `description`, `weight`, `group` (edit, from, to),
optional `limits` (the honest limits line), and the "How it works" text with the engines' credits.

## Files

- `page.js`: the entry point; Hugo bundles it with `core/` and `tools/` (js.Build) into one script.
- `core/app.js`: the page (files, run, results, chaining, front page, switching, Clear, Back).
- `core/ui.js`: elements, sizes, option controls, `sortable()` (drag to reorder: mouse at once, touch after a long press).
- `core/net.js`: the "Where your files went" box.
- `core/engines.js`: loads the engines when first needed and starts every worker from a blob: URL.
- `core/preview.js`: page pictures and result previews, drawn into canvases.
- `core/sniff.js`, `core/ranges.js`, `core/images.js`, `core/text.js`: pure logic (type sniffing, page ranges, picture
  sizes and EXIF turns, text decoding, line breaking, text lines from PDF pieces). Tested.
- `tools/<id>.js`: one module per tool; `tools/index.js` lists them. Helpers: `common.js` (results, ZIP), `pages.js` (the
  page grid of Reorder and Rotate), `pdftext.js` (text pieces of a page from pdf.js). PDF to Word, all pure and
  tested (no browser needed): `pdfshapes.js` (pictures, rules and plot drawings from the operator list),
  `pdftables.js` (ruled tables, tables with horizontal rules only, tables without lines), `pdfcolumns.js` (columns
  and reading order, plots drawn with lines as pictures), `pdfword.js` (paragraphs and headings), `pdfdocx.js` (the
  Word file); `pdf-to-word.js` exports `readPage(lib, page)` for the Node tests.
- `work/worker.js`: the PDF worker (bundled with `edit.js`: merge, split, reorder, rotate; `make.js`: pictures and
  text to PDF; `flow.js`: the Word layout). `work/netreport.js`: the first module of every worker.
- `compress.js`, `worker.js`: Compress PDF's MuPDF worker (AGPL), unchanged in how it works since 2026-11-22.
- `test/logic.mjs`, `test/work.mjs`, `test/run.mjs`: the tests (below).

## The tool API

A tool module exports an object:

```
{
  accept: ["pdf"],            // kinds it takes: "pdf", "image", "docx", "text" (core/sniff.js kindOf)
  types: ".pdf,...",          // the file chooser's accept list
  multi: true, order: true,   // several files; the list can be reordered (arrows, drag)
  pages: true,                // the core counts the pages of each PDF (pdf.js) and shows them; locked PDFs are marked
  unlock: true,               // the tool reads its PDFs with pdf-lib: the core first removes the encryption of PDFs
                              // with restrictions but no password (found by pdf.js when counting pages, needs pages)
  auto: false,                // true: runs by itself on every change of files or options (Compress), no Run button
  min, minText,               // at least this many files, else this message
  drop, wrong, runLabel,      // drop zone title, the message for a wrong kind of file, the Run button's text
  setup(ctx),                 // build the options into ctx.opts (and anything into ctx.view); keep state in ctx.state
  changed(ctx, { orderOnly }),// the files changed (Reorder and Rotate build their page grid here)
  async run(ctx),             // do the work; return a list of results, or null when it showed a message instead
  leave(ctx),                 // the tool is closed or cleared: stop workers, drop views
}
```

`ctx`: `inputs` (the usable files: `{ id, name, size, type, kind, bytes: ArrayBuffer, pages }`; never change `bytes`,
send copies to workers), `opts`, `view`, `state`, `ui` (`el, size, base, choice, select, field, sortable`), `engines`
(below), `progress(label, done, total)`, `message(text, isError)`, `pdf(input)` (the input's pdf.js document, shared,
closed by the core), `mime(kind)`, `rerun()` (auto tools), `refresh()` (redraw the file list), `stale()` (drop old
results after an option changed), `show(results)`.

A result: `{ name, blob, kind, type, note, warn, ok, preview: { pdf: bytes } | { images: [blob] } | { text },
items: [{ name, blob, type }] }`. The core shows name, size, note, Download (a blob: URL, revoked when the result goes),
the preview, and "Continue with" for every tool that takes `items` (default: the result itself). A result without
`blob` is only a message (Compress: "already compact").

`engines` (core/engines.js): `pdfjs()`, `openPdf(bytes, moreOptions)`, `work(op, args, transfer, onProgress)` (the PDF
worker: ops `count, merge, split, organize, images, text, flow`, see work/worker.js), `unlock(bytes)` (MuPDF, used by
the core for `unlock` tools), `blobWorker(urls)`, `fflate()`,
`docx()`, `mammoth()`, `zip(files)`, `reset()`, `cfg`, `abs(url)`.

Adding a tool: `content/doctools/<id>.md`, `tools/<id>.js`, an entry in `tools/index.js`, its page in the counter's list
(`PAGES` in tools/workers/stats/worker.js, re-pasted by the owner), and a test.

## Privacy rules (do not loosen)

- The page's Content-Security-Policy (`layouts/partials/head.html`, section `doctools`) is the site's policy plus
  `'wasm-unsafe-eval'` (compiling WebAssembly, no JavaScript eval) and `worker-src 'self' blob:`. Requests can only
  go to this site and the visit counter; the counter gets the page name on load, as on every page (switching tools
  inside the page sends nothing). Pictures are drawn into canvases: img-src stays `'self' data:`.
- **Every worker is started from a blob: URL** whose lines import `work/netreport.js` and then the worker module
  (`engines.blobWorker`). A worker created from its own URL gets the CSP of its HTTP headers, and GitHub Pages sends
  none, so such a worker could send requests anywhere; a blob worker inherits the page's policy. Checked in Firefox
  (2026-11-22) and in Chrome (2026-11-29): a blob worker's fetch to another server is blocked. pdf.js gets its worker
  as `GlobalWorkerOptions.workerPort`, and `disableWorkerRendering` so that it never starts a worker of its own.
- The requests box counts inside workers too: netreport.js posts every resource entry of its worker (`{ dtnet }`).
- No file content is stored (no localStorage, sessionStorage, IndexedDB or service worker). Download URLs are revoked
  when their result goes (new run, another tool, Clear). Clear also closes the open PDFs and stops the PDF and MuPDF workers.
- Split and Reorder (with deleted pages) copy pages into a new file, after turning links to other pages into page
  numbers (`work/edit.js prepare`), so a part never carries the rest of the document hidden inside it.

## Tests

Node 20 or newer, from the repository root:

- `node assets/js/doctools/test/logic.mjs`: sniffing, ranges, picture sizes and EXIF matrices, text layout, PDF to
  Word paragraphs, headings, lines drawn, table columns and page columns (73 checks).
- `node assets/js/doctools/test/work.mjs [x] [out-folder]`: the PDF worker's jobs with the served pdf-lib on PDFs of
  this site: merge (no hidden second copies of pages, links point inside), split (no hidden pages), reorder, delete,
  rotate, pictures on A4, Letter and own size, text (Greek, form feed, the Courier fallback), the Word layout; and
  PDF to Word on small PDFs made there (two columns with a title across, a ruled 4 by 3 table with a joined cell, a
  table without lines, a table inside one column, numbered equations that must stay text), checked in the .docx's
  document.xml. With a folder of PDFs as first argument, it also converts them and lists the tables found.
- `node assets/js/doctools/test/run.mjs [out-folder]`: Compress PDF (MuPDF) on four PDFs of this site.
- In a browser: build with `hugo --destination .preview/build-doctools`, serve that folder, and drive each tool (the
  checks used on 2026-11-29 ran in Chrome headless shell and Firefox: outputs open with poppler, page counts,
  rotations, zero requests outside this site, no CSP errors, 390 and 375 pixel wide phones).
