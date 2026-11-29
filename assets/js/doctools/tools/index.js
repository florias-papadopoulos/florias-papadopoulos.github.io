// DocTools: the tools by id (the id is the name of the tool's page in content/doctools/). Compress PDF is only a
// placeholder here: its module (compress-pdf.js, AGPL like MuPDF) is built on its own and loaded when it is opened,
// so the rest of DocTools does not contain any of it.
import mergePdf from "./merge-pdf.js";
import splitPdf from "./split-pdf.js";
import reorderPages from "./reorder-pages.js";
import rotatePdf from "./rotate-pdf.js";
import pdfToImages from "./pdf-to-images.js";
import imagesToPdf from "./images-to-pdf.js";
import pdfToWord from "./pdf-to-word.js";
import wordToPdf from "./word-to-pdf.js";
import pdfToText from "./pdf-to-text.js";
import textToPdf from "./text-to-pdf.js";

export const TOOLS = {
    "merge-pdf": mergePdf,
    "split-pdf": splitPdf,
    "reorder-pages": reorderPages,
    "rotate-pdf": rotatePdf,
    "compress-pdf": { accept: ["pdf"], multi: true, load: true },
    "pdf-to-images": pdfToImages,
    "images-to-pdf": imagesToPdf,
    "pdf-to-word": pdfToWord,
    "word-to-pdf": wordToPdf,
    "pdf-to-text": pdfToText,
    "text-to-pdf": textToPdf,
};
