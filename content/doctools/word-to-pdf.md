---
title: "Word to PDF"
short: "Turn a Word document (.docx) into a PDF."
description: "Convert a Word document (.docx) to PDF in your browser: the file is never uploaded. Approximate layout."
weight: 9
group: to
limits: "A .docx file does not say where its lines and pages break: Word works that out itself, with its own fonts and layout rules. So this tool lays the content out on its own (text, headings, lists, tables, pictures, in Liberation Sans): the result looks clean but not identical to Word. Only .docx files, not the old .doc."
---
[mammoth](https://github.com/mwilliamson/mammoth.js) reads the Word file and keeps its structure: headings, paragraphs, lists, tables, pictures and links. DocTools then sets this on PDF pages with [pdf-lib](https://pdf-lib.js.org/), in the Liberation Sans font (Latin, Greek and Cyrillic letters). The result is a clean, readable PDF with selectable text, not a copy of how Word shows the document; for that, Word itself (File, Save as PDF) is the best tool.

Made with mammoth 1.13 by Michael Williamson (BSD 2-Clause licence, [as served](/engines/mammoth-1.13.0/LICENSE)), pdf-lib 1.17.1 (MIT, [as served](/engines/pdf-lib-1.17.1/LICENSE.md)) with [fontkit](https://github.com/Hopding/fontkit) 1.1.1 by Devon Govett and Andrew Dillon (MIT), and the Liberation Sans font (SIL Open Font License, [as served](/engines/pdfjs-6.5.438/standard_fonts/LICENSE_LIBERATION)).
