// DocTools page helpers: elements, sizes, the option controls and drag-to-sort. Handed to every tool as ctx.ui.
//   el(tag, cls, text), size(bytes) -> "1.2 MB", base(name) -> name without its extension
//   choice(legend, name, items, value, onChange) -> fieldset of radio buttons (items: [{ value, label, hint }])
//   select(label, items, value, onChange) -> label with a <select> (items: [{ value, label }]); .value() reads it
//   field(label, input) -> label around an input with a caption
//   sortable(container, onDrop): drag the container's children to reorder them (mouse at once, touch after a
//       long press); onDrop(fromIndex, toIndex) is called once at the end. Buttons inside a child still work.

export function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
}

export function size(n) {
    if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + " KB";
    return (n / 1048576).toFixed(n < 10 * 1048576 ? 1 : 0) + " MB";
}

export const base = (name) => String(name || "file").replace(/\.[a-z0-9]{1,5}$/i, "");

let uid = 0;
export function choice(legend, name, items, value, onChange) {
    const fs = el("fieldset", "dt-choice");
    fs.appendChild(el("legend", null, legend));
    name = name + "-" + ++uid;
    for (const it of items) {
        const lab = el("label", "dt-opt");
        const r = el("input");
        r.type = "radio"; r.name = name; r.value = it.value; r.checked = it.value === value;
        r.addEventListener("change", () => { if (r.checked && onChange) onChange(it.value); });
        lab.appendChild(r);
        lab.appendChild(el("span", null, it.label));
        if (it.hint) lab.title = it.hint;
        fs.appendChild(lab);
    }
    fs.value = () => { const c = fs.querySelector("input:checked"); return c ? c.value : value; };
    return fs;
}

export function select(label, items, value, onChange) {
    const lab = el("label", "dt-field");
    lab.appendChild(el("span", null, label));
    const s = el("select");
    for (const it of items) {
        const o = el("option", null, it.label);
        o.value = it.value;
        if (it.value === value) o.selected = true;
        s.appendChild(o);
    }
    if (onChange) s.addEventListener("change", () => onChange(s.value));
    lab.appendChild(s);
    lab.value = () => s.value;
    return lab;
}

export function field(label, input) {
    const lab = el("label", "dt-field");
    lab.appendChild(el("span", null, label));
    lab.appendChild(input);
    return lab;
}

export function sortable(box, onDrop) {
    let drag = null;
    const items = () => Array.from(box.children);
    const end = () => {
        if (!drag) return;
        const d = drag;
        drag = null;
        clearTimeout(d.timer);
        document.removeEventListener("pointermove", move);
        document.removeEventListener("pointerup", up);
        document.removeEventListener("pointercancel", up);
        document.removeEventListener("touchmove", block, { passive: false });
        if (d.on) {
            d.node.classList.remove("dt-dragging");
            d.node.style.transform = "";
            const to = items().indexOf(d.node);
            if (to !== d.from) onDrop(d.from, to);
        }
    };
    const block = (e) => { if (drag && drag.on) e.preventDefault(); };
    const start = (d) => {
        d.on = true;
        d.node.classList.add("dt-dragging");
    };
    const move = (e) => {
        if (!drag) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.on) {
            if (drag.touch) { if (Math.hypot(dx, dy) > 10) end(); return; } // a scroll, not a drag
            if (Math.hypot(dx, dy) < 5) return;
            start(drag);
        }
        e.preventDefault();
        // the child under the pointer takes the dragged one's place
        const all = items();
        for (const it of all) {
            if (it === drag.node) continue;
            const r = it.getBoundingClientRect();
            if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
                const after = all.indexOf(it) > all.indexOf(drag.node);
                box.insertBefore(drag.node, after ? it.nextSibling : it);
                break;
            }
        }
        drag.node.style.transform = "";
        const r0 = drag.node.getBoundingClientRect();
        drag.node.style.transform = `translate(${e.clientX - drag.ox - r0.left}px, ${e.clientY - drag.oy - r0.top}px)`;
        // scroll the page when the pointer is near the top or bottom edge
        if (e.clientY < 60) window.scrollBy(0, -12); else if (e.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
    };
    const up = () => end();
    box.addEventListener("pointerdown", (e) => {
        if (drag || e.button > 0) return;
        if (e.target.closest("button, input, select, a, textarea")) return;
        const node = items().find((it) => it.contains(e.target));
        if (!node) return;
        const r = node.getBoundingClientRect();
        drag = { node, from: items().indexOf(node), x: e.clientX, y: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, touch: e.pointerType === "touch", on: false };
        if (drag.touch) {
            const d = drag;
            d.timer = setTimeout(() => { if (drag === d) start(d); }, 350);
            document.addEventListener("touchmove", block, { passive: false });
        }
        document.addEventListener("pointermove", move);
        document.addEventListener("pointerup", up);
        document.addEventListener("pointercancel", up);
    });
    // a long press on a phone must not open the picture's menu
    box.addEventListener("contextmenu", (e) => { if (drag) e.preventDefault(); });
}
