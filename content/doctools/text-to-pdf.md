---
title: "Text to PDF"
short: "Turn a plain text file into a neat PDF."
description: "Convert a .txt file to PDF in your browser: the file is never uploaded."
weight: 11
group: to
---
The text is set line by line with margins of 2 cm; long lines are broken at spaces to fit the page, and a form feed character starts a new page. Liberation Sans has Latin, Greek and Cyrillic letters; Courier gives every letter the same width (good for code and tables made of spaces) but only has Western letters, so a text with others is set in Liberation Sans.

The file can be UTF-8, UTF-16 or an older Windows encoding: DocTools works out which.

Made with pdf-lib 1.17.1 (MIT, [as served](/engines/pdf-lib-1.17.1/LICENSE.md)) with [fontkit](https://github.com/Hopding/fontkit) 1.1.1 by Devon Govett and Andrew Dillon (MIT) and the Liberation Sans font (SIL Open Font License, [as served](/engines/pdfjs-6.5.438/standard_fonts/LICENSE_LIBERATION)).
