---
title: "Merge PDFs"
short: "Join several PDFs into one, in the order you choose."
description: "Merge PDF files into one in your browser: the files are never uploaded."
weight: 1
group: edit
---
The pages of each file are copied, in the order of the list, into a new PDF by [pdf-lib](https://pdf-lib.js.org/), a PDF library that runs here in your browser. Links from one page to another keep working when both pages are in the new file.

Bookmarks and form fields of the original files are not carried over: the pages look the same, but a form becomes a plain page.

A PDF that opens without a password but has restrictions (such as no editing or no copying) is still encrypted inside, and pdf-lib cannot read encrypted files. Such a file is first saved again without its encryption by [MuPDF](https://mupdf.com/), also here in your browser, so the new file has no restrictions. MuPDF is made by Artifex Software and is free software under the GNU Affero General Public License 3 ([as served](/engines/mupdf-1.28.6/LICENSE)); the page code that runs it is under the same licence ([source](https://github.com/florias-papadopoulos/florias-papadopoulos.github.io/tree/master/assets/js/doctools)).

Made with pdf-lib 1.17.1 (MIT licence, [as served](/engines/pdf-lib-1.17.1/LICENSE.md)) and pdf.js 6.5 by Mozilla for the page counts and previews (Apache 2.0 licence, [as served](/engines/pdfjs-6.5.438/LICENSE)).
