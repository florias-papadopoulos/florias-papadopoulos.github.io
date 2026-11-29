# Engines

Third-party programs that run in the visitor's browser, served unchanged from this folder (Hugo copies
`static/` as it is). Each one sits in a folder named with its version, so a new version is a new folder
and no browser keeps an old cached copy. Never edit these files: replace the whole folder.

## mupdf-1.28.6

MuPDF, the PDF engine of DocTools (/doctools/), compiled to WebAssembly by its makers.

- Source of these files: the npm package `mupdf` 1.28.6, `dist/` folder, files copied unchanged
  (tarball checked against the registry's integrity hash
  `sha512-LsNqk3a9TNJGjJKWVOUK1YMlWJNxFh8bIf+SSxGI+A+WXDlkwc4R2PW/n1qINb4YpqZfOazjPdRqw95WpmCrfw==`).
- Made by Artifex Software, Inc. Licence: GNU Affero General Public License 3 or later (`LICENSE`).
- Source code: https://cgit.ghostscript.com/mupdf.git/ (tag 1.28.x), JavaScript library:
  https://github.com/ArtifexSoftware/mupdf.js
- SHA-256 of the served files:

```
5d237eadcb9640584e0050f6f958e547887b7a54d80a04043e12be9420931076  mupdf.js
44048fd1374dc17677947d8434338d0620f9e2581ab5f371904a931388dc531b  mupdf-wasm.js
931bc5fd7bda904582289e4f1428d0c89d95a90d2bba0be99a773cdbb446e027  mupdf-wasm.wasm
```

Check: `cd static/engines/mupdf-1.28.6 && sha256sum mupdf.js mupdf-wasm.js mupdf-wasm.wasm`

To update: `npm pack mupdf@<version>` in a scratch folder, check `npm view mupdf@<version> dist.integrity`
against the tarball, copy `dist/mupdf.js`, `dist/mupdf-wasm.js`, `dist/mupdf-wasm.wasm` and `LICENSE`
into a new folder `mupdf-<version>`, update `params.doctools.mupdf` in config.yml and this file, run the
DocTools tests (assets/js/doctools/README.md), then delete the old folder.

## pdfjs-6.5.438, pdf-lib-1.17.1, pdf-lib-fontkit-1.1.1, mammoth-1.13.0, docx-9.15.4, fflate-0.8.3

The other engines of DocTools (assets/js/doctools/README.md), each loaded only by the tools that need it (paths in
`params.doctools`, config.yml). All are unchanged copies from their npm packages; each tarball was checked against
`npm view <name>@<version> dist.integrity` (all matched on 2026-11-29).

- **pdf.js 6.5.438** (Mozilla, Apache 2.0, `LICENSE`; https://github.com/mozilla/pdf.js): npm `pdfjs-dist`, integrity
  `sha512-vg8Pw1x+AFKy4AMDvhuWl5cOYV8d698UoEANoFFhc79hqXDnZQqnOXoxw3HG907WHOg1JYOvLhP756boddFxpA==`. Served:
  `legacy/build/pdf.min.mjs` and `legacy/build/pdf.worker.min.mjs` (the legacy build, which also runs in browsers a
  few versions old, e.g. older iPhones), and the folders `cmaps/`, `standard_fonts/` (with the Liberation Sans fonts,
  SIL Open Font License, `standard_fonts/LICENSE_LIBERATION`, also used by Word to PDF and Text to PDF), `iccs/` and
  `wasm/` without `quickjs-eval.*` (the scripting sandbox, not used). Licences of the decoders in `wasm/LICENSE_*`.
- **pdf-lib 1.17.1** (Andrew Dillon, MIT, `LICENSE.md`; https://github.com/Hopding/pdf-lib): `dist/pdf-lib.esm.min.js`,
  integrity `sha512-V/mpyJAoTsN4cnP31vc0wfNA1+p20evqqnap0KLoRUN0Yk/p3wN52DOEsL4oBFcLdb76hlpKPtzJIgo67j/XLw==`.
- **@pdf-lib/fontkit 1.1.1** (Devon Govett, Andrew Dillon, MIT according to its package.json, which has no licence file;
  https://github.com/Hopding/fontkit): `dist/fontkit.umd.min.js` (the UMD file: the ES file imports `pako` by name,
  which a browser cannot resolve), integrity
  `sha512-KjMd7grNapIWS/Dm0gvfHEilSyAmeLvrEGVcqLGi0VYebuqqzTbgF29efCx7tvx+IEbG3zQciRSWl3GkUSvjZg==`.
- **mammoth 1.13.0** (Michael Williamson, BSD 2-Clause, `LICENSE`; https://github.com/mwilliamson/mammoth.js):
  `mammoth.browser.min.js`, integrity
  `sha512-2cawcYFcP7ISfXbBcL9lmVgTNWo88v/52ND1gnywHtVT/pX0//puPnf0iMPV9ZgmuvNOE+zkIhDgZ9M2c2dDDg==`.
- **docx 9.15.4** (Dolan Miu, MIT, `LICENSE`; https://github.com/dolanmiu/docx): `dist/index.mjs`, integrity
  `sha512-5UUTdR+eE7KVeNroYYt6K0Ixi9yez18BBKnypz3XyQSR8FsVYTiZ4vqKZr83JHjYPAgO+Tw7T/+13KyITpkgFw==`. (9.15.4 and not the
  newest 9.16.2: that one was a day old; versions are taken only when at least two weeks old.)
- **fflate 0.8.3** (Arjun Barrett, MIT, `LICENSE`; https://github.com/101arrowz/fflate): `esm/browser.js`, integrity
  `sha512-tbZNuJrLwGUp3zshBtdy4W+ORxZuIh8a5ilyIEQDC5rY1f3U20JMry0Ll3WBzU58EZKsEuJFXhb5gwv8CsPvgA==`.
- SHA-256 of the served files:

```
522ad2c83bc8a0010e7f0cc60d0892b77c8d2bf2c9702dc12288311d94270f42  pdfjs-6.5.438/pdf.min.mjs
b4c8353ded0d88d2e2009574a29eb4e0c3ff7e942ecdf51ef5f71566a9667f31  pdfjs-6.5.438/pdf.worker.min.mjs
d9e27311e33f457adcc9508285f97bd4311e824084852de360795c194307cd2d  pdfjs-6.5.438: the 198 files of cmaps, standard_fonts, wasm, iccs (see below)
72c052d97b4d5d9fa6cdbdcb7ad709f03d4ddb1122390cb3afeba4d88651d969  pdf-lib-1.17.1/pdf-lib.esm.min.js
d8df561b9fba98e24f2e5130e40948809281bbbc55a20c412359f1a0a5eb35a6  pdf-lib-fontkit-1.1.1/fontkit.umd.min.js
92914a3708cfdf1e62cb553d1856a7fedab21da83d8ee82845de2f897b368cab  mammoth-1.13.0/mammoth.browser.min.js
fae2d38900f111e4572b216bdaadc7902575bdffe726d9c3801b95aa83fe776b  docx-9.15.4/index.mjs
b7ca4450b19559a1d50eb381adcee94b82449674be4cd17789d9beba7e6122a1  fflate-0.8.3/browser.js
```

Check the pdf.js data folders as one hash: `cd static/engines/pdfjs-6.5.438 && find cmaps standard_fonts wasm iccs -type f | sort | xargs sha256sum | sha256sum`

To update one: `npm pack <name>@<version>` in a scratch folder, check `npm view <name>@<version> dist.integrity` against
the tarball, copy the same files into a new folder `<name>-<version>`, change `params.doctools` in config.yml and this
file, run the DocTools tests (assets/js/doctools/README.md: Node tests and the browser check), then delete the old
folder.

## maplibre-gl-6.16.0, quantized-mesh-decoder-1.2.8

The map engine of the Switzerland page (/switzerland/, assets/js/switzerland/), loaded only after the visitor
agreed to load swisstopo's maps (folder names in `params.switzerland`, config.yml).

- MapLibre GL JS 6.16.0: the npm package `maplibre-gl`, `dist/maplibre-gl.mjs`, `dist/maplibre-gl-worker.mjs`,
  `dist/maplibre-gl.css` and `LICENSE.txt`, copied unchanged (registry integrity
  `sha512-gApO66EMtoDZuio680RUBvskR7ahFd/NNhLN4tBAs+Y7FeT4gQV8zVFgYVMRmFxQznOEzecW19w6xOd9XjZjiA==`, matched).
  Licence: BSD 3-Clause. Source: https://github.com/maplibre/maplibre-gl-js
- The terrain: swisstopo's quantized-mesh terrain is turned into MapLibre terrain by this site's own worker
  (assets/js/switzerland/terrain-worker.js), adapted from maplibre-gl-3dtiles-terrain 0.1.0 (BSD 3-Clause,
  © 2026 Clement IGONET; its notice is in the worker), which drew the heights on the main thread.
- @here/quantized-mesh-decoder 1.2.8: `src/index.js` and `LICENSE` (registry integrity
  `sha512-fYOgpANVVMT38cHlCAIqzUun0cvhWGjpTI+jCbFtdfWgE24+sHtoCqPFvue6UhC9LA64j//lrdMKtryUvskqiA==`, matched).
  Licence: MIT, © HERE Europe B.V.
- SHA-256 of the served files:

```
fbbdf8ddd9a48e49059a4be6795a4f214a711314bb5809f72d3730b48e7897e3  maplibre-gl-6.16.0/maplibre-gl.mjs
0bf06492bdb7ba3d4132b78e435621bfba60d5250967991c02b1a73affea8cd5  maplibre-gl-6.16.0/maplibre-gl-worker.mjs
a90798a1953017790e590f7e1bd35ff103a8a4263972cb47290b78adf86f8c20  maplibre-gl-6.16.0/maplibre-gl.css
a6ec1aa35ffe71025a70a701f5c7f1e9730d3ee3407c1114ffb7b37827cc80fc  quantized-mesh-decoder-1.2.8/index.js
```

To update one: `npm pack <name>@<version>` in a scratch folder, check `npm view <name>@<version> dist.integrity`
against the tarball, copy the same files into a new folder, change `params.switzerland` in config.yml and this file,
check the page (3D, Sun, Then and now), then delete the old folder.
