---
title: "PDF to images"
short: "Save the pages of a PDF as JPEG or PNG pictures."
description: "Turn PDF pages into JPEG or PNG images in your browser: the file is never uploaded."
weight: 6
group: from
---
Each page is drawn by [pdf.js](https://mozilla.github.io/pdf.js/), the PDF reader of Firefox, at the resolution you choose, and saved by your browser as a picture. JPEG makes small files and suits photos; PNG keeps text and lines perfectly sharp. More than one picture comes as a ZIP.

At 300 dpi an A4 page is about 2500 by 3500 pixels. Pages bigger than what a browser can draw at once (about 16 million pixels) are drawn a little smaller.

Made with pdf.js 6.5 by Mozilla (Apache 2.0 licence, [as served](/engines/pdfjs-6.5.438/LICENSE)) and fflate 0.8.3 for the ZIP (MIT, [as served](/engines/fflate-0.8.3/LICENSE)).
