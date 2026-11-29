---
title: "PDF to Word"
short: "Turn a PDF into a Word document (.docx) you can edit."
description: "Convert a PDF to an editable Word file (.docx) in your browser: the file is never uploaded. Approximate layout."
weight: 8
group: from
limits: "Approximate: the text comes out as paragraphs with headings, bold and italic, and the pictures in their place, but not the exact layout. Columns and tables become plain paragraphs, and a scanned PDF gives only pictures of its pages (no text recognition)."
---
[pdf.js](https://mozilla.github.io/pdf.js/) reads the text of each page with the size and style of its letters, and finds where pictures are drawn. Lines are joined into paragraphs, bigger text becomes headings (the biggest size is heading 1), and each picture is cut out of the page as pdf.js draws it and placed before the text that comes below it. [docx](https://docx.js.org/) then writes the Word file.

PDF files do not store paragraphs, only letters at positions, so the result needs some tidying in Word, more for complex layouts.

Made with pdf.js 6.5 by Mozilla (Apache 2.0 licence, [as served](/engines/pdfjs-6.5.438/LICENSE)) and docx 9.15 by Dolan Miu (MIT, [as served](/engines/docx-9.15.4/LICENSE)).
