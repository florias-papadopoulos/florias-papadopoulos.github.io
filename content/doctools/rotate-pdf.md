---
title: "Rotate pages"
short: "Turn pages that are sideways or upside down: every page, or only the ones you pick."
description: "Rotate PDF pages in your browser: the file is never uploaded."
weight: 4
group: edit
---
Turn every page at once with the buttons above the pages, or single pages with the arrows under each picture. Each click is a quarter turn.

The pages are not redrawn: the PDF only records how each page is turned, so text stays sharp and selectable, and links, bookmarks and forms stay as they are.

A PDF that opens without a password but has restrictions (such as no editing or no copying) is still encrypted inside, and pdf-lib cannot read encrypted files. Such a file is first saved again without its encryption by [MuPDF](https://mupdf.com/), also here in your browser, so the new file has no restrictions. MuPDF is made by Artifex Software and is free software under the GNU Affero General Public License 3 ([as served](/engines/mupdf-1.28.6/LICENSE)); the page code that runs it is under the same licence ([source](https://github.com/florias-papadopoulos/florias-papadopoulos.github.io/tree/master/assets/js/doctools)).

Made with pdf.js 6.5 by Mozilla for the pictures (Apache 2.0 licence, [as served](/engines/pdfjs-6.5.438/LICENSE)) and pdf-lib 1.17.1 (MIT, [as served](/engines/pdf-lib-1.17.1/LICENSE.md)).
