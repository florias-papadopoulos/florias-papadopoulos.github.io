// DocTools page script: the entry point that Hugo bundles (js.Build, layouts/partials/doctools/app.html) into one
// file with core/ and tools/. The engines are not in it: each is loaded from static/engines/ when a tool needs it.
// Compress PDF's own module (tools/compress-pdf.js, AGPL) is a separate file, loaded only when that tool is opened.
import { startApp } from "./core/app.js";
import { TOOLS } from "./tools/index.js";

startApp(TOOLS);
