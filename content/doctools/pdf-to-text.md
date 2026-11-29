---
title: "PDF to text"
short: "Get the text out of a PDF as a plain .txt file."
description: "Extract the text of a PDF as a .txt file in your browser: the file is never uploaded."
weight: 10
group: from
---
[pdf.js](https://mozilla.github.io/pdf.js/) reads the letters of each page; DocTools puts them back into lines in the order the PDF stores them, with a blank line where the gap between two lines is bigger than usual. The file is UTF-8, so every language comes through.

A scanned PDF holds pictures of pages, not text: then there is nothing to read (recognising text in pictures is not part of DocTools yet).

Made with pdf.js 6.5 by Mozilla (Apache 2.0 licence, [as served](/engines/pdfjs-6.5.438/LICENSE)) and fflate 0.8.3 for the ZIP (MIT, [as served](/engines/fflate-0.8.3/LICENSE)).
