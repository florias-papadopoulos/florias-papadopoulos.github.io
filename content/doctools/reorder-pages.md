---
title: "Reorder pages"
short: "Put the pages of a PDF in a new order, and delete the ones you do not want."
description: "Reorder and delete PDF pages in your browser: the file is never uploaded."
weight: 3
group: edit
---
Every page is shown as a small picture drawn by [pdf.js](https://mozilla.github.io/pdf.js/). Drag a page to its new place, or move it with its arrows; × deletes it. "Start again" brings back the pages as they are in the file.

When you only change the order, the pages are rearranged inside the same file, so bookmarks, links and forms keep working. When you delete pages, the pages you keep are copied into a new file instead, so the deleted ones are really gone and cannot be recovered from it (bookmarks and form fields are not carried over then).

A PDF that opens without a password but has restrictions (such as no editing or no copying) is still encrypted inside, and pdf-lib cannot read encrypted files. Such a file is first saved again without its encryption by [MuPDF](https://mupdf.com/), also here in your browser, so the new file has no restrictions. MuPDF is made by Artifex Software and is free software under the GNU Affero General Public License 3 ([as served](/engines/mupdf-1.28.6/LICENSE)); the page code that runs it is under the same licence ([source](https://github.com/florias-papadopoulos/florias-papadopoulos.github.io/tree/master/assets/js/doctools)).

Made with pdf.js 6.5 by Mozilla (Apache 2.0 licence, [as served](/engines/pdfjs-6.5.438/LICENSE)) and pdf-lib 1.17.1 (MIT, [as served](/engines/pdf-lib-1.17.1/LICENSE.md)).
