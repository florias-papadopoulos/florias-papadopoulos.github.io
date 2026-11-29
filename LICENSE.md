# Licence

**What the MIT License below covers:** the code that comes from the [hugo-website](https://github.com/pmichaillat/hugo-website)
template and the [PaperMod](https://github.com/adityatelange/hugo-PaperMod) theme it is based on (the templates,
styles and scripts in `layouts/`, `assets/` and `i18n/` derived from them; the theme itself was removed from `themes/`
on 10 November 2026).

**What it does not cover:** everything else in this repository is © Florias Papadopoulos, all rights reserved, in
particular the texts, papers, theses, slides, notebooks, photos and pictures, and the games and other code written for
this site. Please ask before reusing any of it.

**DocTools** (the lab's file tools, `/doctools/`): Compress PDF uses MuPDF, and it runs inside the page that all the
tools share, so that page's code and the Compress files are licensed under the GNU Affero General Public License,
version 3 or later, not "all rights reserved": `assets/js/doctools/page.js`, `assets/js/doctools/core/`,
`assets/js/doctools/work/netreport.js`, `assets/js/doctools/compress.js`, `assets/js/doctools/worker.js` and
`assets/js/doctools/tools/compress-pdf.js`. MuPDF itself (`static/engines/mupdf-*/`, © Artifex Software, Inc.) is under
the same licence; see `static/engines/README.md` for its source. The other tools (the rest of `assets/js/doctools/tools/`
and `assets/js/doctools/work/`) never load MuPDF and are © Florias Papadopoulos, all rights reserved, like the other code
of this site.

DocTools' other engines are served unchanged from `static/engines/` under their own licences (details and sources in
`static/engines/README.md`): pdf.js (© Mozilla and contributors, Apache License 2.0), pdf-lib (© Andrew Dillon, MIT),
fontkit (© Devon Govett and Andrew Dillon, MIT), mammoth (© Michael Williamson, BSD 2-Clause), docx (© Dolan Miu, MIT),
fflate (© Arjun Barrett, MIT), and the Liberation Sans fonts shipped with pdf.js (SIL Open Font License 1.1).

**Third-party material** keeps its own licence: for example KaTeX in `static/katex/` (MIT) and the datasets used in some
course projects (see the project pages for their sources).

---

MIT License

Copyright (c) 2023–present Pascal Michaillat  

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.