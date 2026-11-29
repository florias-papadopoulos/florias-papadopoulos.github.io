---
title: "Merge PDFs"
short: "Join several PDFs into one, in the order you choose."
description: "Merge PDF files into one in your browser: the files are never uploaded."
weight: 1
group: edit
---
The pages of each file are copied, in the order of the list, into a new PDF by [pdf-lib](https://pdf-lib.js.org/), a PDF library that runs here in your browser. Links from one page to another keep working when both pages are in the new file.

Bookmarks and form fields of the original files are not carried over: the pages look the same, but a form becomes a plain page.

Made with pdf-lib 1.17.1 (MIT licence, [as served](/engines/pdf-lib-1.17.1/LICENSE.md)) and pdf.js 6.5 by Mozilla for the page counts and previews (Apache 2.0 licence, [as served](/engines/pdfjs-6.5.438/LICENSE)).
