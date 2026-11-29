---
title: "Split PDF"
short: "Cut a PDF into parts: pages you choose, every few pages, or every page on its own."
description: "Split a PDF into several files in your browser: the file is never uploaded."
weight: 2
group: edit
---
Write the pages you want as ranges: `1-3, 7, 9-` gives three PDFs, pages 1 to 3, page 7, and page 9 to the end. Tick "Put all of them into one PDF" to get a single file with just those pages. Or split every few pages, or into one file per page. More than one file comes as a ZIP.

Each new PDF holds only its own pages: [pdf-lib](https://pdf-lib.js.org/) copies them into a new file, and links to pages that are not in it are removed, so nothing of the other pages travels along hidden inside.

Made with pdf-lib 1.17.1 (MIT licence, [as served](/engines/pdf-lib-1.17.1/LICENSE.md)), pdf.js 6.5 by Mozilla (Apache 2.0, [as served](/engines/pdfjs-6.5.438/LICENSE)) and fflate 0.8.3 for the ZIP (MIT, [as served](/engines/fflate-0.8.3/LICENSE)).
