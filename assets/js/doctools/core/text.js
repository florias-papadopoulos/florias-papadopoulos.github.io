// DocTools: text helpers shared by the page and the PDF worker. Pure, tested in test/logic.mjs.
//   decodeText(bytes) -> string (UTF-8 or UTF-16 with a byte-order mark, UTF-8, else Windows-1252)
//   wrapText(line, maxWidth, measure) -> [lines]: one line of plain text broken at spaces to fit maxWidth;
//       a word wider than a line is cut; measure(str) -> width
//   layoutRuns(runs, maxWidth, measure) -> [{ segs: [{ text, run, w }], w }]: styled runs ({ text, ...style })
//       broken into lines; "\n" in a run is a forced break; measure(str, run) -> width
//   groupLines(items) -> [{ y, x, end, size, items }]: text pieces read from a PDF page ({ str, x, y, w, size,
//       eol }, PDF coordinates, y up) gathered into lines in the order the PDF gives them
//   lineText(line) -> string, with a space wherever the gap between two pieces is wider than a thin space
//   linesToText(lines) -> string, a blank line where the gap between two lines is clearly bigger than usual

export function decodeText(u8) {
    if (u8[0] === 0xef && u8[1] === 0xbb && u8[2] === 0xbf) return new TextDecoder("utf-8").decode(u8.subarray(3));
    if (u8[0] === 0xff && u8[1] === 0xfe) return new TextDecoder("utf-16le").decode(u8.subarray(2));
    if (u8[0] === 0xfe && u8[1] === 0xff) return new TextDecoder("utf-16be").decode(u8.subarray(2));
    try { return new TextDecoder("utf-8", { fatal: true }).decode(u8); }
    catch (e) { return new TextDecoder("windows-1252").decode(u8); }
}

// cut a word into pieces: the first no wider than firstW, the others no wider than maxW (at least one character)
function cut(word, firstW, maxW, measure) {
    const out = [];
    let cur = "";
    for (const ch of word) {
        if (cur && measure(cur + ch) > (out.length ? maxW : firstW)) { out.push(cur); cur = ch; } else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
}

export function wrapText(line, maxW, measure) {
    if (measure(line) <= maxW) return [line];
    const out = [];
    let cur = "";
    for (const tok of line.split(/( +)/)) {
        if (!tok) continue;
        if (tok[0] === " ") {
            if (cur && measure(cur + tok) <= maxW) cur += tok;
            else if (cur) { out.push(cur.replace(/ +$/, "")); cur = ""; }
            else if (!out.length) cur = tok.length * measure(" ") <= maxW ? tok : ""; // an indent at the start
            continue;
        }
        if (measure(cur + tok) <= maxW) { cur += tok; continue; }
        if (cur.trim()) { out.push(cur.replace(/ +$/, "")); cur = ""; }
        if (measure(cur + tok) <= maxW) { cur += tok; continue; }
        const parts = cut(tok, maxW - measure(cur), maxW, measure);
        cur += parts.shift();
        for (const p of parts) { out.push(cur); cur = p; }
    }
    if (cur || !out.length) out.push(cur.replace(/ +$/, ""));
    return out;
}

export function layoutRuns(runs, maxW, measure) {
    const lines = [];
    let line = { segs: [], w: 0 };
    const add = (text, run, w) => {
        const last = line.segs[line.segs.length - 1];
        if (last && last.run === run) { last.text += text; last.w += w; } else line.segs.push({ text, run, w });
        line.w += w;
    };
    const close = () => {
        // no space at the end of a line
        let last = line.segs[line.segs.length - 1];
        while (last && / $/.test(last.text)) {
            const t = last.text.replace(/ +$/, "");
            const w = t ? measure(t, last.run) : 0;
            line.w -= last.w - w;
            if (t) { last.text = t; last.w = w; break; }
            line.segs.pop();
            last = line.segs[line.segs.length - 1];
        }
        lines.push(line);
        line = { segs: [], w: 0 };
    };
    for (const run of runs) {
        for (const tok of String(run.text).split(/(\n| +)/)) {
            if (!tok) continue;
            if (tok === "\n") { close(); continue; }
            if (tok[0] === " ") { if (line.segs.length) add(" ", run, measure(" ", run)); continue; }
            const w = measure(tok, run);
            if (line.segs.length && line.w + w > maxW) close();
            if (w <= maxW) { add(tok, run, w); continue; }
            const parts = cut(tok, maxW - line.w, maxW, (s) => measure(s, run));
            parts.forEach((p, k) => { if (k) close(); add(p, run, measure(p, run)); });
        }
    }
    if (line.segs.length) close();
    return lines;
}

export function groupLines(items) {
    const lines = [];
    let cur = null, eol = false;
    for (const it of items) {
        if (!it.str || !it.str.trim()) {
            if (it.eol) eol = true;
            if (cur && it.str && it.w > 0) cur.end = Math.max(cur.end, it.x + it.w); // a space keeps the gap
            continue;
        }
        const size = Math.max(it.size, cur ? cur.size : 0);
        const fresh = !cur || eol || Math.abs(it.y - cur.y) > size * 0.5 || it.x < cur.end - size * 1.5;
        if (fresh) {
            cur = { y: it.y, x: it.x, end: it.x + it.w, size: it.size, items: [it] };
            lines.push(cur);
        } else {
            cur.items.push(it);
            cur.end = Math.max(cur.end, it.x + it.w);
            if (it.size > cur.size) cur.size = it.size;
            if (it.x < cur.x) cur.x = it.x;
        }
        eol = !!it.eol;
    }
    return lines;
}

export function lineText(line) {
    let s = "", end = null;
    for (const it of line.items) {
        if (end !== null && it.x - end > it.size * 0.15 && !/\s$/.test(s) && !/^\s/.test(it.str)) s += " ";
        s += it.str;
        end = it.x + it.w;
    }
    return s.replace(/\s+$/, "");
}

export function linesToText(lines) {
    let out = "";
    lines.forEach((l, k) => {
        if (k) {
            const prev = lines[k - 1];
            const gap = prev.y - l.y;
            out += gap > Math.max(prev.size, l.size) * 1.75 || gap < -prev.size ? "\n\n" : "\n";
        }
        out += lineText(l);
    });
    return out;
}
