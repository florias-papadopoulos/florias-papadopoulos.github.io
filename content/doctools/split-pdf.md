---
title: "Split PDF"
short: "Cut a PDF into parts: pages you choose, every few pages, or every page on its own."
description: "Split a PDF into several files in your browser: the file is never uploaded."
weight: 2
group: edit
---
Write the pages you want as ranges: `1-3, 7, 9-` gives three PDFs, pages 1 to 3, page 7, and page 9 to the end. Tick "Put all of them into one PDF" to get a single file with just those pages. Or split every few pages, or into one file per page. More than one file comes as a ZIP.

Each new PDF holds only its own pages: [pdf-lib](https://pdf-lib.js.org/) copies them into a new file, and links to pages that are not in it are removed, so nothing of the other pages travels along hidden inside.

A PDF that opens without a password but has restrictions (such as no editing or no copying) is still encrypted inside, and pdf-lib cannot read encrypted files. Such a file is first saved again without its encryption by [MuPDF](https://mupdf.com/), also here in your browser, so the new file has no restrictions. MuPDF is made by Artifex Software and is free software under the GNU Affero General Public License 3 ([as served](/engines/mupdf-1.28.6/LICENSE)); the page code that runs it is under the same licence ([source](https://github.com/florias-papadopoulos/florias-papadopoulos.github.io/tree/master/assets/js/doctools)).

Made with pdf-lib 1.17.1 (MIT licence, [as served](/engines/pdf-lib-1.17.1/LICENSE.md)), pdf.js 6.5 by Mozilla (Apache 2.0, [as served](/engines/pdfjs-6.5.438/LICENSE)) and fflate 0.8.3 for the ZIP (MIT, [as served](/engines/fflate-0.8.3/LICENSE)).
