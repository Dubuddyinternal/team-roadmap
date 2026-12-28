/* =====================================================================
   WIKI DIAGRAMS — flow charts, org charts, swimlanes… drawn inside a wiki
   document (wiki-docs.js), started from a ready-made one, or imported
   from Claude.

   A diagram is plain data: { v:1, wide:true, els:[…] }. The elements use the
   same fields as a Claude whiteboard, back to front, so a board copied in
   Claude can be pasted here and every box stays editable:
     shape      kind, x, y, w, h, color, stroke, hollow, size, textAlign, text
     note       a sticky note          container  a section with a title above it
     text       words with no box      image      a picture (data: only)
     stroke     a pen line             arrow      from / to = an id or [x, y],
                                       fromSide / toSide, label, head, dash, bends
   Text may use **bold**, *italic*, `code` and [words](https://…).

   Everything that comes from outside goes through cleanEls() and the SVG is
   built here from checked values, so pasted data can't bring in any markup.

   WDia.svg(data, opts)     → the diagram as an SVG string
   WDia.words(data)         → its words, for the wiki's search
   WDia.open(opts)          → the full-screen editor (or viewer)
   WDia.gallery(opts)       → pick a ready-made one, a blank one, or import
   WDia.importer(opts)      → the "Import from Claude" window
   WDia.read(html, text)    → what a paste holds: { els } | { svg } | { error } | null
   WDia.png(data, name)     → download it as a picture
   ===================================================================== */
(function () {
"use strict";
if (window.WDia) return;

/* ------------------------------------------------------------ constants */
const FILL = { white: "#FFFFFF", gray: "#E1E4E9", blue: "#8EC3F8", green: "#A6DFB4", yellow: "#FFE38A", orange: "#FFC593", pink: "#F8B7CF", purple: "#CFC0F7" };
const LINE = { ink: "#23211F", gray: "#8A8F98", terracotta: "#D9622B", blue: "#2F7CC4", green: "#2E8B57", purple: "#7C5CBF" };
const LINE_NAME = { ink: "Black", gray: "Grey", terracotta: "Orange", blue: "Blue", green: "Green", purple: "Purple" };
const ALIAS = { peach: "orange", grey: "gray" };
const KINDS = ["rounded", "rect", "pill", "diamond", "ellipse", "parallelogram", "hexagon", "document", "database", "queue", "cloud", "person"];
const KIND_NAME = { rounded: "Step", rect: "Box", pill: "Start / end", diamond: "Decision", ellipse: "Circle", parallelogram: "Input", hexagon: "Preparation", document: "Document", database: "Database", queue: "Queue", cloud: "Cloud", person: "Person" };
const SIZES = { small: 14, body: 16, large: 28, title: 48, huge: 96 };
const SIDES = ["top", "right", "bottom", "left"];
const APP_FONT = 'Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif';
const FILE_FONT = "Arial,Helvetica,sans-serif";     // for pictures and print, where the web font isn't there
const MAX_ELS = 1500, FAR = 100000;

const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const num = (v, lo, hi) => (typeof v === "number" && isFinite(v)) ? Math.min(hi, Math.max(lo, v)) : undefined;
const r1 = v => Math.round(v * 10) / 10;
const uid = () => "n" + Math.random().toString(36).slice(2, 9);
const copy = o => JSON.parse(JSON.stringify(o));
const HEX = /^#[0-9a-f]{6}$/i;
const colour = (c, map, d) => { c = ALIAS[c] || c; return typeof c === "string" && (Object.prototype.hasOwnProperty.call(map, c) || HEX.test(c)) ? c : d; };
const hexOf = (c, map) => map[c] || (HEX.test(c || "") ? c : "#000000");
function darker(hex, by) { const n = parseInt(hex.slice(1), 16); return "#" + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * (1 - by)).toString(16).padStart(2, "0")).join(""); }
function inkOn(hex) { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) < 120 ? "#FFFFFF" : "#1F1D1B"; }

/* ------------------------------------------------------------ checking elements */
/* returns { els, skipped } — only known fields with sane values; arrows that join nothing are dropped */
function cleanEls(list) {
  const out = [], ids = new Set(), skipped = {};
  const skip = what => { skipped[what] = (skipped[what] || 0) + 1; };
  const okId = v => typeof v === "string" && /^[\w.~:@+-]{1,40}$/.test(v) && !/^\.+$/.test(v);
  (Array.isArray(list) ? list : []).slice(0, MAX_ELS).forEach(e => {
    if (!e || typeof e !== "object") return;
    let id = okId(e.id) ? e.id : uid(); while (ids.has(id)) id = uid();
    const text = typeof e.text === "string" ? e.text.replace(/\r\n?/g, "\n").slice(0, 4000) : "";
    const size = SIZES[e.size] ? e.size : num(e.size, 8, 400);
    const o = { id, type: e.type };
    const groups = (Array.isArray(e.groups) ? e.groups : []).filter(okId).slice(0, 6);
    if (e.type === "arrow") {
      const end = v => Array.isArray(v) && num(v[0], -FAR, FAR) !== undefined && num(v[1], -FAR, FAR) !== undefined ? [num(v[0], -FAR, FAR), num(v[1], -FAR, FAR)] : (okId(v) ? v : null);
      o.from = end(e.from); o.to = end(e.to);
      if (!o.from || !o.to || o.from === o.to) return;
      if (SIDES.includes(e.fromSide)) o.fromSide = e.fromSide;
      if (SIDES.includes(e.toSide)) o.toSide = e.toSide;
      if (Array.isArray(e.bends) && /^[hv]$/.test(e.bends[0]) && e.bends.length <= 13 && e.bends.slice(1).every(n => num(n, -FAR, FAR) === n)) o.bends = e.bends.slice();
      const hs = Array.isArray(e.heads) ? e.heads.map(h => h && h !== "none") : null;
      o.head = hs ? (hs[0] && hs[1] ? "both" : hs[1] ? "end" : hs[0] ? "start" : "none") : (["both", "none", "start"].includes(e.head) ? e.head : "end");
      if (e.dash === true) o.dash = true;
      if (num(e.weight, 1, 12)) o.weight = num(e.weight, 1, 12);
      o.color = colour(e.color, LINE, "ink");
      if (typeof e.label === "string" && e.label.trim()) o.label = e.label.trim().slice(0, 200);
    } else {
      o.x = num(e.x, -FAR, FAR); o.y = num(e.y, -FAR, FAR);
      if (o.x === undefined || o.y === undefined) { if (e.type !== "sticker") return; }
      if (e.type === "shape" || e.type === "note" || e.type === "container") {
        const d = { shape: [240, 90], note: [180, 180], container: [480, 320] }[e.type];
        o.w = num(e.w, 8, 20000) || d[0]; o.h = num(e.h, 8, 20000) || d[1]; o.text = text;
        o.color = colour(e.color, FILL, { shape: "gray", note: "yellow", container: "white" }[e.type]);
        if (e.type === "shape") o.kind = KINDS.includes(e.kind) ? e.kind : "rounded";
        if (typeof e.stroke === "string") o.stroke = colour(e.stroke, LINE, "ink");
        if (e.hollow === true && o.stroke) o.hollow = true;
        if (size) o.size = size;
        if (["left", "right"].includes(e.textAlign)) o.textAlign = e.textAlign;
      } else if (e.type === "text") {
        if (!text.trim()) return;
        o.text = text; o.size = size || "body"; o.color = colour(e.color, LINE, "ink");
        if (num(e.wrap, 20, 20000)) o.wrap = num(e.wrap, 20, 20000);
        if (["center", "right"].includes(e.textAlign)) o.textAlign = e.textAlign;
      } else if (e.type === "stroke") {
        const p = Array.isArray(e.points) ? e.points.slice(0, 8000) : [];
        if (p.length < 4 || p.length % 2 || !p.every(n => num(n, -FAR, FAR) === n)) return;
        o.points = p.map(r1); o.color = colour(e.color, LINE, "ink"); o.width = num(e.width, 1, 60) || 4;
      } else if (e.type === "image") {
        const src = typeof e.src === "string" ? e.src : "";
        if (!/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(src) || src.length > 1400000) { skip("picture"); return; }
        o.src = src; o.w = num(e.w, 8, 20000) || 240; o.h = num(e.h, 8, 20000) || 160;
        if (typeof e.alt === "string") o.alt = e.alt.slice(0, 200);
      } else if (e.type === "table") {
        tableEls(e, id).forEach(c => { ids.add(c.id); out.push(c); });
        return;
      } else { skip({ html: "embedded page", link: "link card", sticker: "sticker" }[e.type] || "item"); return; }
    }
    if (groups.length) o.groups = groups;
    ids.add(id); out.push(o);
  });
  const boxes = new Set(out.filter(e => e.type !== "arrow").map(e => e.id));
  return { els: out.filter(e => e.type !== "arrow" || [e.from, e.to].every(v => Array.isArray(v) || boxes.has(v))), skipped };
}
/* a Claude table becomes a grid of boxes, grouped so it moves as one */
function tableEls(t, id) {
  const line = m => Object.keys(m && typeof m === "object" ? m : {}).filter(k => m[k] && typeof m[k] === "object").sort((a, b) => (m[a].at || 0) - (m[b].at || 0)).slice(0, 60);
  const cols = line(t.cols), rows = line(t.rows), out = [];
  let y = t.y;
  rows.forEach((rk, ri) => {
    const cell = ck => typeof t.rows[rk][ck] === "string" ? t.rows[rk][ck].slice(0, 1000) : "";
    const w = ck => num(t.cols[ck].w, 30, 2000) || 140;
    const h = Math.max(38, ...cols.map(ck => layout(cell(ck), 15, w(ck) - 20, APP_FONT, ri === 0).length * 20 + 16));
    let x = t.x;
    cols.forEach(ck => {
      const f = t.fills && t.fills[rk] && t.fills[rk][ck], txt = cell(ck);
      out.push({ id: uid(), type: "shape", kind: "rect", x, y, w: w(ck), h, size: 15, textAlign: "left",
        color: colour(f, FILL, ri === 0 ? "gray" : "white"), text: ri === 0 && txt && !/\*\*/.test(txt) ? "**" + txt + "**" : txt, groups: [id] });
      x += w(ck);
    });
    y += h;
  });
  return out;
}

/* ------------------------------------------------------------ words: marks, measuring, wrapping */
const ctx = document.createElement("canvas").getContext("2d");
let _font = "", widths = new Map();
function wide(t, size, b, i, c, fam) {
  const f = (i ? "italic " : "") + (b ? "600 " : "400 ") + size + "px " + (c ? "monospace" : fam), key = f + "|" + t;
  let w = widths.get(key); if (w !== undefined) return w;
  if (_font !== f) { ctx.font = f; _font = f; }
  w = ctx.measureText(t).width;
  if (widths.size > 20000) widths = new Map();
  widths.set(key, w); return w;
}
// measurements taken before the web font arrives would be off
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { widths = new Map(); _font = ""; });
const MARK = /\*\*\*([^*\n]+)\*\*\*|\*\*([^\n]+?)\*\*|\*([^*\s][^*\n]*)\*|`([^`\n]+)`|\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g;
function runs(line, bold) {
  const out = []; let at = 0, m; MARK.lastIndex = 0;
  const put = (t, o) => { if (t) out.push(Object.assign({ t, b: bold }, o)); };
  while ((m = MARK.exec(line))) {
    put(line.slice(at, m.index));
    if (m[1]) put(m[1], { b: true, i: true }); else if (m[2]) put(m[2], { b: true }); else if (m[3]) put(m[3], { i: true });
    else if (m[4]) put(m[4], { c: true }); else put(m[5], { href: m[6] });
    at = m.index + m[0].length;
  }
  put(line.slice(at)); return out;
}
/* text → lines of runs, wrapped to `max` px */
function layout(text, size, max, fam, bold) {
  const lines = [];
  String(text || "").split("\n").forEach(raw => {
    let cur = [], w = 0;
    const end = () => { while (cur.length && !cur[cur.length - 1].t.trim()) w -= cur.pop().w; lines.push({ runs: cur, w }); cur = []; w = 0; };
    runs(raw.replace(/^\s*[-•]\s+/, "•  "), bold).forEach(r => {
      (r.t.match(/\s+|\S+/g) || []).forEach(word => {
        const W = t => wide(t, size, r.b, r.i, r.c, fam);
        let ww = W(word);
        if (!word.trim()) { if (cur.length) { cur.push(Object.assign({}, r, { t: word, w: ww })); w += ww; } return; }
        if (w + ww > max && cur.length) end();
        while (ww > max && word.length > 1) {          // one word longer than the box: break it
          let n = word.length - 1; while (n > 1 && W(word.slice(0, n)) > max) n--;
          const bit = word.slice(0, n); cur.push(Object.assign({}, r, { t: bit, w: W(bit) })); w += W(bit); end();
          word = word.slice(n); ww = W(word);
        }
        cur.push(Object.assign({}, r, { t: word, w: ww })); w += ww;
      });
    });
    end();
  });
  return lines;
}
/* the biggest size (up to the one asked for) at which the words fit the box */
function fit(text, size, w, h, fam) {
  const low = Math.max(8, size * 0.5);
  for (let s = size; ; s -= Math.max(0.5, size * 0.06)) {
    const L = layout(text, s, w, fam), long = String(text).replace(/[*`]/g, "").split(/\s+/).some(x => wide(x, s, false, false, false, fam) > w);
    if ((L.length * s * 1.3 <= h && !long) || s <= low) return { lines: L, size: s };
  }
}
function textSvg(lines, size, x, top, anchor, fill, fam) {
  const lh = size * 1.3;
  return lines.map((l, n) => {
    if (!l.runs.length) return "";
    const joined = [];                                  // neighbours that look the same become one tspan
    l.runs.forEach(r => { const p = joined[joined.length - 1]; if (p && p.b === r.b && p.i === r.i && p.c === r.c && p.href === r.href) p.t += r.t; else joined.push(Object.assign({}, r)); });
    return `<text x="${r1(x)}" y="${r1(top + lh * n + lh / 2 + size * 0.35)}" text-anchor="${anchor}" font-size="${r1(size)}" fill="${fill}" font-family="${esc(fam)}" xml:space="preserve">`
      + joined.map(r => {
        const t = `<tspan${r.b ? ' font-weight="600"' : ""}${r.i ? ' font-style="italic"' : ""}${r.c ? ' font-family="monospace"' : ""}${r.href ? ' text-decoration="underline"' : ""}>${esc(r.t)}</tspan>`;
        return r.href ? `<a href="${esc(r.href)}" target="_blank" rel="noopener noreferrer">${t}</a>` : t;
      }).join("") + "</text>";
  }).join("");
}
const px = e => SIZES[e.size] || (typeof e.size === "number" ? e.size : (e.type === "shape" || e.type === "note" ? 15 : 16));

/* ------------------------------------------------------------ boxes */
function boxOf(e, fam) {
  if (e.type === "text") {
    const s = px(e), L = layout(e.text, s, e.wrap || 1e6, fam || APP_FONT);
    return { x: e.x, y: e.y, w: e.wrap || Math.max(10, ...L.map(l => l.w)), h: Math.max(1, L.length) * s * 1.3 };
  }
  if (e.type === "stroke") {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (let i = 0; i < e.points.length; i += 2) { a = Math.min(a, e.points[i]); c = Math.max(c, e.points[i]); b = Math.min(b, e.points[i + 1]); d = Math.max(d, e.points[i + 1]); }
    return { x: e.x + a, y: e.y + b, w: c - a, h: d - b };
  }
  return { x: e.x, y: e.y, w: e.w, h: e.h };
}
const mid = b => [b.x + b.w / 2, b.y + b.h / 2];
const union = list => { if (!list.length) return null; const x = Math.min(...list.map(b => b.x)), y = Math.min(...list.map(b => b.y)); return { x, y, w: Math.max(...list.map(b => b.x + b.w)) - x, h: Math.max(...list.map(b => b.y + b.h)) - y }; };

/* ------------------------------------------------------------ arrows: which side, which way */
/* where an arrow touches a side, `off` px from its middle, on the outline of the shape */
function touch(e, b, side, off) {
  const [cx, cy] = mid(b), flat = side === "left" || side === "right", half = flat ? b.h / 2 : b.w / 2;
  let deep = 1;                                         // how far out the outline is at that offset (diamonds and circles curve in)
  const t = half ? Math.min(1, Math.abs(off) / half) : 0;
  if (e && e.type === "shape") {
    if (e.kind === "diamond") deep = 1 - t;
    else if (e.kind === "ellipse") deep = Math.sqrt(1 - t * t);
    if (e.kind === "parallelogram" && flat) return { x: side === "left" ? b.x + skew(e) / 2 * (1 - off / half) : b.x + b.w - skew(e) / 2 * (1 + off / half), y: cy + off };
  }
  if (flat) return { x: cx + (side === "right" ? 1 : -1) * b.w / 2 * deep, y: cy + off };
  return { x: cx + off, y: cy + (side === "bottom" ? 1 : -1) * b.h / 2 * deep };
}
function sidesFor(a, b, A, B) {
  const gx = Math.max(B.x - (A.x + A.w), A.x - (B.x + B.w)), gy = Math.max(B.y - (A.y + A.h), A.y - (B.y + B.h));
  const [ax, ay] = mid(A), [bx, by] = mid(B), flat = gx >= gy;
  return [a.fromSide || (flat ? (bx >= ax ? "right" : "left") : (by >= ay ? "bottom" : "top")), a.toSide || (flat ? (bx >= ax ? "left" : "right") : (by >= ay ? "top" : "bottom"))];
}
const FLAT = { left: 1, right: 1 }, TURN = { top: "left", bottom: "right", left: "top", right: "bottom" };
/* right-angle legs between two points that leave / enter by a side; `shift` keeps neighbours' middle legs apart */
function legs(a, b, A, B, shift) {
  const S = 26, P = (x, y) => ({ x, y });
  if (!!FLAT[a.s] !== !!FLAT[b.s]) {
    if (!FLAT[a.s]) return legs(b, a, B, A, shift).reverse();
    const da = a.s === "right" ? 1 : -1, db = b.s === "bottom" ? 1 : -1;
    if ((b.x - a.x) * da > 6 && (a.y - b.y) * db > 6) return [a, P(b.x, a.y), b];
    const ax = a.x + da * S, by = b.y + db * S;
    return [a, P(ax, a.y), P(ax, by), P(b.x, by), b];
  }
  if (!FLAT[a.s]) {                                     // up-down: the same thing with x and y swapped
    const T = p => ({ x: p.y, y: p.x, s: TURN[p.s] }), TB = q => ({ x: q.y, y: q.x, w: q.h, h: q.w });
    return legs(T(a), T(b), TB(A), TB(B), shift).map(p => P(p.y, p.x));
  }
  const da = a.s === "right" ? 1 : -1, db = b.s === "right" ? 1 : -1;
  if (da === db) { const x = da > 0 ? Math.max(a.x, b.x) + S : Math.min(a.x, b.x) - S; return [a, P(x, a.y), P(x, b.y), b]; }
  const gap = (b.x - a.x) * da, level = Math.abs(a.y - b.y) < 1;
  if (gap >= (level ? 1 : 12)) {
    if (level) return [a, b];
    const room = gap / 2 - 8, m = (a.x + b.x) / 2 + Math.max(-room, Math.min(room, (shift || 0) * (b.y > a.y ? -1 : 1) * da));
    return [a, P(m, a.y), P(m, b.y), b];
  }
  const ax = a.x + da * S, bx = b.x + db * S;           // facing away: go round, through the gap if there is one
  const y = A.y + A.h + 16 < B.y ? (A.y + A.h + B.y) / 2 : B.y + B.h + 16 < A.y ? (B.y + B.h + A.y) / 2 : Math.max(A.y + A.h, B.y + B.h) + S;
  return [a, P(ax, a.y), P(ax, y), P(bx, y), P(bx, b.y), b];
}
/* a planned route: ["v", 65, -160] = leave upright, then one leg per number, measured from the middle of
   `from` for the first half and of `to` for the rest (the same as a Claude board's "bends") */
function bent(bends, ea, eb, A, B) {
  const n = bends.length - 1, up = i => (i % 2 === 0) === (bends[0] === "v"), [ax, ay] = mid(A), [bx, by] = mid(B), at = [];
  for (let i = 0; i < n + 2; i++) {
    const v = up(i);
    if (i === 0) at.push(v ? ax : ay);
    else if (i === n + 1) at.push(v ? bx : by);
    else { const first = i - 1 < Math.ceil(n / 2); at.push((v ? (first ? ax : bx) : (first ? ay : by)) + bends[i]); }
  }
  const pts = [];
  for (let i = 0; i < n + 1; i++) pts.push(up(i) ? { x: at[i], y: at[i + 1] } : { x: at[i + 1], y: at[i] });
  const face = (e, box, p, v) => { const [cx, cy] = mid(box); return touch(e, box, v ? (p.y >= cy ? "bottom" : "top") : (p.x >= cx ? "right" : "left"), 0); };
  return [face(ea, A, pts[0], up(0))].concat(pts, [face(eb, B, pts[pts.length - 1], up(n + 1))]);
}
const tidy = pts => pts.filter((p, i) => !i || Math.abs(p.x - pts[i - 1].x) > 0.5 || Math.abs(p.y - pts[i - 1].y) > 0.5)
  .filter((p, i, a) => !i || i === a.length - 1 || !((Math.abs(a[i - 1].x - p.x) < 0.5 && Math.abs(a[i + 1].x - p.x) < 0.5) || (Math.abs(a[i - 1].y - p.y) < 0.5 && Math.abs(a[i + 1].y - p.y) < 0.5)));
/* every arrow's points. Arrows that end on the same side are spread out along it; arrows that leave from the
   same side share one trunk, like an org chart */
function routes(els, fam) {
  const by = new Map(els.map(e => [e.id, e])), out = new Map(), box = new Map(), slots = new Map(), plan = [];
  const B = v => { if (Array.isArray(v)) return { x: v[0], y: v[1], w: 0, h: 0 }; if (!box.has(v)) box.set(v, boxOf(by.get(v), fam)); return box.get(v); };
  els.forEach(a => {
    if (a.type !== "arrow" || [a.from, a.to].some(v => !Array.isArray(v) && !by.get(v))) return;
    const A = B(a.from), Z = B(a.to), ea = by.get(a.from), eb = by.get(a.to);
    if (a.bends) { out.set(a.id, tidy(bent(a.bends, ea, eb, A, Z))); return; }
    const [s, t] = sidesFor(a, a, A, Z), p = { a, A, Z, ea, eb, s, t, so: 0, to: 0 };
    plan.push(p);
    const slot = (v, side, other, end) => {
      if (Array.isArray(v)) return;
      const k = v + "|" + side, list = slots.get(k) || slots.set(k, []).get(k), c = mid(other)[FLAT[side] ? 1 : 0], own = mid(B(v))[FLAT[side] ? 1 : 0];
      if (end === "so") { const trunk = list.find(x => x.end === "so"); if (trunk) { trunk.of.push(p); return; } }
      list.push({ end, of: [p], c, own, side, len: FLAT[side] ? B(v).h : B(v).w });
    };
    slot(a.from, s, Z, "so"); slot(a.to, t, A, "to");
  });
  slots.forEach(list => {
    if (list.length < 2) return;
    list.sort((p, q) => p.c - q.c);
    const straight = list.findIndex(x => Math.abs(x.c - x.own) < 1 && x.of.length === 1), step = Math.min(22, list[0].len * 0.7 / list.length);
    list.forEach((x, i) => { const o = (i - (straight >= 0 ? straight : (list.length - 1) / 2)) * step; x.of.forEach(p => { p[x.end] = o; }); });
  });
  plan.forEach(p => {
    const a = Object.assign(touch(p.ea, p.A, p.s, p.so), { s: p.s }), b = Object.assign(touch(p.eb, p.Z, p.t, p.to), { s: p.t });
    // a side offset that only makes a tiny jog isn't worth it: keep the line straight
    if (FLAT[p.s] && FLAT[p.t] && Math.abs(a.y - b.y) < 3) b.y = a.y; if (!FLAT[p.s] && !FLAT[p.t] && Math.abs(a.x - b.x) < 3) b.x = a.x;
    out.set(p.a.id, tidy(legs(a, b, p.A, p.Z, p.to || p.so)));
  });
  return out;
}
/* where a label goes: the longest leg, but not the first one if it can be helped (other arrows may share it) */
function longest(pts) { let k = 0, best = -1; for (let i = 1; i < pts.length; i++) { const d = (Math.abs(pts[i].x - pts[i - 1].x) + Math.abs(pts[i].y - pts[i - 1].y)) * (i === 1 && pts.length > 2 ? 0.6 : 1); if (d > best) { best = d; k = i; } } return { x: (pts[k].x + pts[k - 1].x) / 2, y: (pts[k].y + pts[k - 1].y) / 2 }; }
function arrowSvg(e, pts) {
  if (!pts || pts.length < 2) return "";
  const c = hexOf(e.color, LINE), w = e.weight || 2, H = 7 + w * 2;
  pts = pts.map(p => ({ x: p.x, y: p.y }));
  const pull = (p, q, d) => { const L = Math.hypot(q.x - p.x, q.y - p.y) || 1, k = Math.min(d, L * 0.8) / L; return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k }; };
  let heads = "";
  const head = (i, j) => {
    const tip = pull(pts[i], pts[j], 3), back = pull(pts[i], pts[j], 3 + H), dx = tip.x - back.x, dy = tip.y - back.y;
    heads += `<path d="M${r1(tip.x)} ${r1(tip.y)}L${r1(back.x - dy * 0.42)} ${r1(back.y + dx * 0.42)}L${r1(back.x + dy * 0.42)} ${r1(back.y - dx * 0.42)}Z" fill="${c}"/>`;
    pts[i] = pull(pts[i], pts[j], 3 + H * 0.7);
  };
  const n = pts.length - 1, hd = e.head || "end";
  if (hd === "end" || hd === "both") head(n, n - 1);
  if (hd === "start" || hd === "both") head(0, 1);
  let d = `M${r1(pts[0].x)} ${r1(pts[0].y)}`;
  for (let i = 1; i < n; i++) {                         // rounded corners
    const p = pts[i], a = pts[i - 1], b = pts[i + 1], r = Math.min(10, Math.hypot(a.x - p.x, a.y - p.y) / 2, Math.hypot(b.x - p.x, b.y - p.y) / 2), u = pull(p, a, r), v = pull(p, b, r);
    d += `L${r1(u.x)} ${r1(u.y)}Q${r1(p.x)} ${r1(p.y)} ${r1(v.x)} ${r1(v.y)}`;
  }
  d += `L${r1(pts[n].x)} ${r1(pts[n].y)}`;
  return `<path class="hit" d="${d}" fill="none" stroke="transparent" stroke-width="16"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${e.dash ? ` stroke-dasharray="${w * 3.5} ${w * 3}"` : ""} stroke-linejoin="round"/>` + heads;
}
/* labels are drawn after everything else, so no other arrow runs over one */
function labelSvg(e, R, fam) {
  const pts = e.type === "arrow" && e.label && R.get(e.id); if (!pts || pts.length < 2) return "";
  const m = longest(pts), L = layout(e.label, 14, 180, fam), w = Math.max(...L.map(l => l.w)) + 10, h = L.length * 18.2 + 2;
  return `<rect x="${r1(m.x - w / 2)}" y="${r1(m.y - h / 2)}" width="${r1(w)}" height="${r1(h)}" rx="4" fill="#FFFFFF"/>` + textSvg(L, 14, m.x, m.y - h / 2 + 1, "middle", hexOf(e.color, LINE), fam);
}

/* ------------------------------------------------------------ shapes */
const skew = e => Math.min(e.w * 0.22, e.h * 0.4);
function outline(e) {
  const { x, y, w, h } = e, P = (...a) => "M" + a.map(p => r1(p[0]) + " " + r1(p[1])).join("L") + "Z";
  const rect = r => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${r1(r)}" `;
  switch (e.kind) {
    case "rect": return rect(2);
    case "pill": return rect(Math.min(w, h) / 2);
    case "ellipse": return `<ellipse cx="${r1(x + w / 2)}" cy="${r1(y + h / 2)}" rx="${r1(w / 2)}" ry="${r1(h / 2)}" `;
    case "diamond": return `<path stroke-linejoin="round" d="${P([x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2])}" `;
    case "parallelogram": { const s = skew(e); return `<path stroke-linejoin="round" d="${P([x + s, y], [x + w, y], [x + w - s, y + h], [x, y + h])}" `; }
    case "hexagon": { const s = Math.min(w * 0.2, h * 0.5); return `<path stroke-linejoin="round" d="${P([x + s, y], [x + w - s, y], [x + w, y + h / 2], [x + w - s, y + h], [x + s, y + h], [x, y + h / 2])}" `; }
    case "document": { const d = Math.min(14, h * 0.16); return `<path d="M${r1(x)} ${r1(y)}H${r1(x + w)}V${r1(y + h - d)}Q${r1(x + w * 0.75)} ${r1(y + h - 3 * d)} ${r1(x + w / 2)} ${r1(y + h - d)}T${r1(x)} ${r1(y + h - d)}Z" `; }
    case "database": { const d = Math.min(16, h * 0.18); return `<path d="M${r1(x)} ${r1(y + d)}A${r1(w / 2)} ${r1(d)} 0 0 1 ${r1(x + w)} ${r1(y + d)}V${r1(y + h - d)}A${r1(w / 2)} ${r1(d)} 0 0 1 ${r1(x)} ${r1(y + h - d)}Z" `; }
    case "queue": { const d = Math.min(16, w * 0.12); return `<path d="M${r1(x + d)} ${r1(y)}H${r1(x + w - d)}A${r1(d)} ${r1(h / 2)} 0 0 1 ${r1(x + w - d)} ${r1(y + h)}H${r1(x + d)}A${r1(d)} ${r1(h / 2)} 0 0 1 ${r1(x + d)} ${r1(y)}Z" `; }
    case "cloud": { const q = (a, b) => r1(x + w * a) + " " + r1(y + h * b); return `<path d="M${q(.24, .92)}C${q(-.06, .92)} ${q(-.04, .46)} ${q(.17, .44)}C${q(.15, .08)} ${q(.46, -.06)} ${q(.56, .2)}C${q(.72, .02)} ${q(.94, .2)} ${q(.86, .44)}C${q(1.06, .5)} ${q(1.02, .92)} ${q(.78, .92)}Z" `; }
    case "person": { const r = Math.min(w * 0.18, h * 0.17), cx = x + w / 2; return `<path d="M${r1(cx - r)} ${r1(y + r)}a${r1(r)} ${r1(r)} 0 1 0 ${r1(2 * r)} 0a${r1(r)} ${r1(r)} 0 1 0 ${r1(-2 * r)} 0ZM${r1(cx - 2 * r)} ${r1(y + h * 0.62)}C${r1(cx - 2 * r)} ${r1(y + 1.7 * r)} ${r1(cx + 2 * r)} ${r1(y + 1.7 * r)} ${r1(cx + 2 * r)} ${r1(y + h * 0.62)}Z" `; }
    default: return rect(Math.min(12, w / 4, h / 4));
  }
}
/* the front edge of a database's lid, or of a queue's end */
function lid(e) {
  const { x, y, w, h } = e, a = Math.min(16, h * 0.18), b = Math.min(16, w * 0.12);
  return e.kind === "database" ? `M${r1(x)} ${r1(y + a)}A${r1(w / 2)} ${r1(a)} 0 0 0 ${r1(x + w)} ${r1(y + a)}` : e.kind === "queue" ? `M${r1(x + w - b)} ${r1(y)}A${r1(b)} ${r1(h / 2)} 0 0 0 ${r1(x + w - b)} ${r1(y + h)}` : "";
}
/* the part of a shape where words can go */
function inner(e) {
  const c = (kw, kh, dy) => ({ x: e.x + e.w * (1 - kw) / 2, y: e.y + e.h * (1 - kh) / 2 + (dy || 0), w: e.w * kw, h: e.h * kh });
  switch (e.type === "shape" ? e.kind : "") {
    case "diamond": return c(0.64, 0.56);
    case "ellipse": return c(0.76, 0.74);
    case "cloud": return c(0.66, 0.56, e.h * 0.06);
    case "hexagon": return c(0.74, 0.9);
    case "parallelogram": { const s = skew(e); return { x: e.x + s, y: e.y + 5, w: Math.max(10, e.w - 2 * s), h: e.h - 10 }; }
    case "pill": { const p = Math.min(e.w / 4, e.h / 3); return { x: e.x + p, y: e.y + 3, w: e.w - 2 * p, h: e.h - 6 }; }
    case "document": return { x: e.x + 10, y: e.y + 5, w: Math.max(10, e.w - 20), h: e.h * 0.78 };
    case "database": { const d = Math.min(16, e.h * 0.18); return { x: e.x + 10, y: e.y + 2 * d, w: Math.max(10, e.w - 20), h: Math.max(10, e.h - 3 * d) }; }
    case "queue": { const d = Math.min(16, e.w * 0.12); return { x: e.x + d, y: e.y + 5, w: Math.max(10, e.w - 3 * d), h: e.h - 10 }; }
    case "person": return { x: e.x, y: e.y + e.h * 0.64, w: e.w, h: e.h * 0.36 };
  }
  return { x: e.x + 12, y: e.y + 6, w: Math.max(10, e.w - 24), h: Math.max(10, e.h - 12) };
}
function drawEl(e, R, fam, hide) {
  switch (e.type) {
    case "arrow": return arrowSvg(e, R.get(e.id));
    case "container": {
      const L = layout(e.text.replace(/\n/g, " "), 22, 1e6, fam)[0], k = L.w > e.w ? Math.max(0.5, e.w / L.w) : 1;
      return `<rect x="${r1(e.x)}" y="${r1(e.y)}" width="${r1(e.w)}" height="${r1(e.h)}" rx="12" fill="${hexOf(e.color, FILL)}" stroke="${e.stroke ? hexOf(e.stroke, LINE) : "#7A7E86"}" stroke-width="1.6"/>`
        + (hide ? "" : textSvg([L], 22 * k, e.x + 2, e.y - 32, "start", "#5B6068", fam));
    }
    case "text": {
      if (hide) return "";
      const s = px(e), b = boxOf(e, fam), an = e.textAlign === "center" ? "middle" : e.textAlign === "right" ? "end" : "start";
      return `<rect class="hit" x="${r1(b.x)}" y="${r1(b.y)}" width="${r1(b.w)}" height="${r1(b.h)}" fill="transparent"/>` + textSvg(layout(e.text, s, e.wrap || 1e6, fam), s, b.x + (an === "middle" ? b.w / 2 : an === "end" ? b.w : 0), b.y, an, hexOf(e.color, LINE), fam);
    }
    case "stroke": {
      const p = e.points; let d = `M${r1(e.x + p[0])} ${r1(e.y + p[1])}`;
      for (let i = 2; i < p.length; i += 2) d += `L${r1(e.x + p[i])} ${r1(e.y + p[i + 1])}`;
      return `<path class="hit" d="${d}" fill="none" stroke="transparent" stroke-width="${e.width + 12}"/><path d="${d}" fill="none" stroke="${hexOf(e.color, LINE)}" stroke-width="${e.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    case "image": return `<image x="${r1(e.x)}" y="${r1(e.y)}" width="${r1(e.w)}" height="${r1(e.h)}" preserveAspectRatio="xMidYMid meet" href="${esc(e.src)}"/>`;
  }
  const f = hexOf(e.color, FILL), st = e.stroke ? hexOf(e.stroke, LINE) : darker(f, f.toUpperCase() === "#FFFFFF" ? 0.45 : 0.14);
  let s = (e.type === "note" ? `<rect x="${r1(e.x)}" y="${r1(e.y)}" width="${r1(e.w)}" height="${r1(e.h)}" rx="3" ` : outline(e))
    + `fill="${e.hollow ? "#FFFFFF" : f}" stroke="${st}" stroke-width="${e.stroke ? 2 : 1.2}"/>`;
  if (lid(e)) s += `<path d="${lid(e)}" fill="none" stroke="${st}" stroke-width="${e.stroke ? 2 : 1.2}"/>`;
  if (e.text.trim() && !hide) {
    const b = inner(e), t = fit(e.text, px(e), b.w, b.h, fam), an = e.textAlign === "left" ? "start" : e.textAlign === "right" ? "end" : "middle";
    s += textSvg(t.lines, t.size, an === "start" ? b.x : an === "end" ? b.x + b.w : b.x + b.w / 2, b.y + (b.h - t.lines.length * t.size * 1.3) / 2, an, e.hollow || e.kind === "person" ? "#1F1D1B" : inkOn(f), fam);
  }
  return s;
}
function extent(els, R, fam) {
  const b = els.filter(e => e.type !== "arrow").map(e => { const q = boxOf(e, fam); return e.type === "container" && e.text ? { x: q.x, y: q.y - 34, w: q.w, h: q.h + 34 } : q; });
  (R || routes(els, fam)).forEach(p => p.forEach(q => b.push({ x: q.x, y: q.y, w: 0, h: 0 })));
  return union(b);
}
/* the whole diagram as one SVG; checked again here, because saved data is only as safe as whoever saved it */
function svg(data, opts) {
  opts = opts || {};
  const els = cleanEls(data && data.els).els, fam = opts.file ? FILE_FONT : APP_FONT, R = routes(els, fam), b = extent(els, R, fam) || { x: 0, y: 0, w: 400, h: 200 }, m = opts.margin == null ? 16 : opts.margin;
  const w = Math.ceil(b.w + 2 * m), h = Math.ceil(b.h + 2 * m);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r1(b.x - m)} ${r1(b.y - m)} ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(words(data).slice(0, 300) || "Diagram")}">`
    + (opts.file ? `<rect x="${r1(b.x - m)}" y="${r1(b.y - m)}" width="${w}" height="${h}" fill="#FFFFFF"/>` : "")
    + els.map(e => drawEl(e, R, fam)).join("") + els.map(e => labelSvg(e, R, fam)).join("") + "</svg>";
}
function words(data) {
  return cleanEls(data && data.els).els.map(e => e.type === "arrow" ? e.label || "" : e.text || "").filter(Boolean).join(" ").replace(/\*\*|`/g, "").replace(/\s+/g, " ").trim();
}
function picture(data, cb) {
  const s = svg(data, { file: true, margin: 30 }), m = /width="(\d+)" height="(\d+)"/.exec(s), w = +m[1], h = +m[2], k = Math.min(2, 8000 / w, 8000 / h), img = new Image();
  img.onload = () => { const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); c.toBlob(cb, "image/png"); };
  img.onerror = () => cb(null);
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
}
function png(data, name) {
  picture(data, blob => {
    if (!blob) { say("Couldn't make the picture"); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = (String(name || "diagram").replace(/[^\w\- ]+/g, "").trim() || "diagram") + ".png";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
}
function say(t) { if (typeof toast === "function") toast(t); }

/* ------------------------------------------------------------ Mermaid flow charts (Claude writes these a lot) */
const M_OPEN = [["(((", ")))", "ellipse"], ["((", "))", "ellipse"], ["([", "])", "pill"], ["[[", "]]", "rect"], ["[(", ")]", "database"], ["{{", "}}", "hexagon"], ["[/", "/]", "parallelogram"], ["[\\", "\\]", "parallelogram"], ["[/", "\\]", "parallelogram"], ["{", "}", "diamond"], ["(", ")", "rounded"], ["[", "]", "rect"], [">", "]", "document"]];
function mText(t) {
  return t.trim().replace(/^"([\s\S]*)"$/, "$1").replace(/^`([\s\S]*)`$/, "$1").replace(/<br\s*\/?>|\\n/gi, "\n").replace(/<\/?(b|strong)>/gi, "**").replace(/<[^>]+>/g, "")
    .replace(/#quot;|&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/#(\d+);/g, (m, n) => String.fromCodePoint(Math.min(+n, 0x10FFFF))).trim();
}
function mermaid(src) {
  const nodes = new Map(), edges = [], groups = [], stack = [], styles = {}, classes = {}, bad = [];
  let dir = "TB", started = false;
  const node = id => { if (!nodes.has(id)) nodes.set(id, { id, text: id, kind: "rounded", n: nodes.size }); const v = nodes.get(id); if (stack.length && !v.g) { v.g = stack[stack.length - 1]; } return v; };
  const lines = src.replace(/\r/g, "").replace(/^\s*---\n[\s\S]*?\n---\n/, "").split("\n").map(l => l.replace(/%%.*$/, "").trim()).filter(Boolean);
  lines.forEach(line => {
    let m;
    if (!started) { if ((m = /^(?:flowchart|graph)(?:-elk)?\s*(TB|TD|BT|RL|LR)?\s*;?\s*(.*)$/i.exec(line))) { started = true; dir = (m[1] || "TB").toUpperCase(); line = m[2]; if (!line) return; } else return; }
    line = line.replace(/;\s*$/, "");
    if ((m = /^subgraph\s+(.+)$/i.exec(line))) { const q = /^([\w-]+)\s*\[(.+)\]$/.exec(m[1]), g = { id: q ? q[1] : m[1].replace(/"/g, ""), title: mText(q ? q[2] : m[1]) }; groups.push(g); stack.push(g); return; }
    if (/^end$/i.test(line)) { stack.pop(); return; }
    if (/^(direction|linkStyle|click|accTitle|accDescr)\b/i.test(line)) return;
    const fill = s => { const f = /fill:\s*(#[0-9a-f]{3,6})\b/i.exec(s); if (!f) return null; const h = f[1].length === 4 ? "#" + f[1].slice(1).replace(/./g, "$&$&") : f[1]; return HEX.test(h) ? h : null; };
    if ((m = /^style\s+([\w,-]+)\s+(.+)$/i.exec(line))) { m[1].split(",").forEach(i => { styles[i] = fill(m[2]); }); return; }
    if ((m = /^classDef\s+([\w,-]+)\s+(.+)$/i.exec(line))) { m[1].split(",").forEach(i => { classes[i] = fill(m[2]); }); return; }
    if ((m = /^class\s+([\w,-]+)\s+([\w-]+)$/i.exec(line))) { m[1].split(",").forEach(i => { styles[i] = "." + m[2]; }); return; }
    let rest = line, ok = true;
    const one = () => {
      const i = /^\s*([\w\u0080-\uFFFF]+(?:[-.](?=[\w\u0080-\uFFFF])[\w\u0080-\uFFFF]+)*)/.exec(rest); if (!i) return null;
      const v = node(i[1]); rest = rest.slice(i[0].length);
      const at = /^@\{([^}]*)\}/.exec(rest);
      if (at) { const l = /label:\s*"([^"]*)"/.exec(at[1]); if (l) v.text = mText(l[1]); rest = rest.slice(at[0].length); }
      for (const [o, c, kind] of M_OPEN) {
        if (!rest.startsWith(o)) continue;
        const inside = rest.slice(o.length), q = /^\s*"[^"]*"\s*/.exec(inside), end = inside.indexOf(c, q ? q[0].length : 0);
        if (end < 0) continue;
        v.text = mText(inside.slice(0, end)) || v.id; v.kind = kind; rest = inside.slice(end + c.length); break;
      }
      const cl = /^:::([\w-]+)/.exec(rest); if (cl) { styles[v.id] = "." + cl[1]; rest = rest.slice(cl[0].length); }
      return v;
    };
    const many = () => { const l = []; for (;;) { const v = one(); if (!v) return l.length ? null : l; l.push(v); const a = /^\s*&/.exec(rest); if (!a) return l; rest = rest.slice(a[0].length); } };
    const link = () => {
      let m = /^\s*([<xo](?=[-=]))?(-{2,}|={2,}|-\.+-)(>|[xo](?=\s))?\s*(?:\|([^|]*)\|)?/.exec(rest);
      if (m && (m[3] || m[2].length > 2)) { rest = rest.slice(m[0].length); return { label: m[4], two: !!m[1], head: !!m[3], how: m[2] }; }
      m = /^\s*(<)?(--|==|-\.)\s*("[^"]*"|[^|>"]+?)\s*(-{2,}|={2,}|\.+-)([>xo])?(?=[\s\w"]|$)/.exec(rest);
      if (m) { rest = rest.slice(m[0].length); return { label: m[3], two: !!m[1], head: !!m[5], how: m[2] }; }
      return null;
    };
    let left = many(); if (!left || !left.length) ok = false;
    while (ok && rest.trim()) {
      const k = link(), right = k && many(); if (!right || !right.length) { ok = false; break; }
      left.forEach(a => right.forEach(b => { if (a !== b) edges.push({ a, b, label: k.label ? mText(k.label).replace(/\n/g, " ") : "", dash: k.how[1] === ".", thick: k.how[0] === "=", head: k.two ? "both" : k.head ? "end" : "none" }); }));
      left = right;
    }
    if (!ok) bad.push(line);
  });
  if (!nodes.size) return null;
  nodes.forEach(v => { let s = styles[v.id]; if (typeof s === "string" && s[0] === ".") s = classes[s.slice(1)]; if (s) v.color = s; });
  return { els: arrange([...nodes.values()], edges, dir, groups), bad };
}
/* places a graph in layers, so that arrows run one way and cross as little as they can */
function arrange(nodes, edges, dir, groups) {
  const LR = dir === "LR" || dir === "RL", flip = dir === "BT" || dir === "RL";
  nodes.forEach(v => {
    const L = layout(v.text, 16, 200, APP_FONT), tw = Math.max(...L.map(l => l.w)), th = L.length * 21, k = v.kind === "diamond" ? 1.75 : v.kind === "ellipse" || v.kind === "hexagon" ? 1.4 : 1;
    v.w = Math.max(140, Math.ceil((tw * k + 44) / 10) * 10); v.h = Math.max(v.kind === "diamond" ? 100 : 60, Math.ceil((th * (k > 1.5 ? 2.2 : k) + 28) / 10) * 10); v.out = []; v.in = [];
  });
  edges.forEach(e => { e.a.out.push(e); });
  const seen = new Map(); let walk;                     // arrows that go back up a loop don't count for the layers
  walk = v => { seen.set(v, 1); v.out.forEach(e => { if (seen.get(e.b) === 1) e.back = true; else if (!seen.has(e.b)) walk(e.b); }); seen.set(v, 2); };
  const hasIn = new Set(edges.map(e => e.b)); nodes.filter(v => !hasIn.has(v)).concat(nodes).forEach(v => { if (!seen.has(v)) walk(v); });
  const fwd = edges.filter(e => !e.back), deg = new Map(nodes.map(v => [v, 0])); fwd.forEach(e => deg.set(e.b, deg.get(e.b) + 1));
  nodes.forEach(v => { v.rank = 0; });
  const queue = nodes.filter(v => !deg.get(v));
  while (queue.length) { const v = queue.shift(); v.out.forEach(e => { if (e.back) return; e.b.rank = Math.max(e.b.rank, v.rank + 1); deg.set(e.b, deg.get(e.b) - 1); if (!deg.get(e.b)) queue.push(e.b); }); }
  const layers = []; const put = v => { (layers[v.rank] = layers[v.rank] || []).push(v); };
  nodes.forEach(v => { v.c = LR ? v.h : v.w; v.m = LR ? v.w : v.h; put(v); });
  const link = (a, b) => { a.dn = (a.dn || []).concat(b); b.up = (b.up || []).concat(a); };
  fwd.forEach(e => {                                    // a long arrow keeps a free lane through the layers it passes
    let p = e.a; e.lane = [];
    for (let r = e.a.rank + 1; r < e.b.rank; r++) { const d = { lane: 1, rank: r, c: 24, m: 0, n: e.a.n, g: e.a.g === e.b.g ? e.a.g : undefined }; put(d); e.lane.push(d); link(p, d); p = d; }
    link(p, e.b);
  });
  const gi = v => v.g ? groups.indexOf(v.g) + 1 : 0;
  const mean = (l, f) => l && l.length ? l.reduce((s, x) => s + f(x), 0) / l.length : null;
  const number = L => L.forEach((v, i) => { v.i = i; });
  layers.forEach(number);
  for (let s = 0; s < 10; s++) {
    const down = s % 2 === 0;
    (down ? layers : layers.slice().reverse()).forEach(L => {
      L.forEach(v => { const k = mean(down ? v.up : v.dn, x => x.i); v.k = k == null ? v.i : k; });
      L.sort((a, b) => (groups.length ? gi(a) - gi(b) : 0) || a.k - b.k || a.i - b.i); number(L);
    });
  }
  const GAP = LR ? 40 : 50, sep = (a, b) => (a.c + b.c) / 2 + GAP + (a.g !== b.g && (a.g || b.g) ? 40 : 0);
  layers.forEach(L => { let at = 0; L.forEach((v, i) => { if (i) at += sep(L[i - 1], v); v.p = at; }); L.forEach(v => { v.p -= at / 2; }); });
  for (let s = 0; s < 24; s++) {
    const down = s % 2 === 0;
    (down ? layers : layers.slice().reverse()).forEach(L => {
      const want = L.map(v => { const k = mean(down ? v.up : v.dn, x => x.p); return k == null ? v.p : k; }), f = [], b = [];
      L.forEach((v, i) => { f[i] = i ? Math.max(want[i], f[i - 1] + sep(L[i - 1], v)) : want[i]; });
      for (let i = L.length - 1; i >= 0; i--) b[i] = i < L.length - 1 ? Math.min(want[i], b[i + 1] - sep(L[i], L[i + 1])) : want[i];
      L.forEach((v, i) => { v.p = (f[i] + b[i]) / 2; });
    });
  }
  layers.forEach(L => L.forEach((v, i) => {              // almost in line with the one above: put it in line
    if (!v.up || v.up.length !== 1 || Math.abs(v.up[0].p - v.p) > 60) return;
    const p = v.up[0].p; if ((!i || p - L[i - 1].p >= sep(L[i - 1], v) - 20) && (i === L.length - 1 || L[i + 1].p - p >= sep(v, L[i + 1]) - 20)) v.p = p;
  }));
  const labels = fwd.some(e => e.label), between = LR ? (labels ? 140 : 80) : (labels ? 84 : 64) + (groups.length ? 30 : 0);
  let at = 0; const start = [], thick = layers.map(L => Math.max(...L.map(v => v.m)));
  thick.forEach((t, i) => { start[i] = at; at += t + between; });
  const total = at - between;
  const X = (p, m) => { if (flip) m = total - m; return LR ? [m, p] : [p, m]; };
  nodes.forEach(v => { const [x, y] = X(v.p, start[v.rank] + thick[v.rank] / 2); v.x = Math.round(x - v.w / 2); v.y = Math.round(y - v.h / 2); });
  const [out, into] = LR ? (flip ? ["left", "right"] : ["right", "left"]) : (flip ? ["top", "bottom"] : ["bottom", "top"]), dirn = flip ? -1 : 1;
  const far = Math.max(...layers.map(L => Math.max(...L.map(v => v.p + v.c / 2)))), last = v => layers[v.rank][layers[v.rank].length - 1] === v; let loops = 0;
  const arrows = edges.map(e => {
    const o = { id: uid(), type: "arrow", from: "m-" + e.a.n, to: "m-" + e.b.n, head: e.head, color: "ink" };
    if (e.label) o.label = e.label; if (e.dash) o.dash = true; if (e.thick) o.weight = 3.5;
    const cx = v => v.x + v.w / 2, cy = v => v.y + v.h / 2;
    if (e.back) {                                       // out by the side if nothing stands there, else through the gap between two layers
      const lane = far + 40 + 26 * loops++, c = v => LR ? cy(v) : cx(v), after = dirn * (thick[e.a.rank] / 2 + between / 3), before = -dirn * (thick[e.b.rank] / 2 + between / 3), [side, run] = LR ? ["v", "h"] : ["h", "v"];
      o.bends = last(e.a) ? (last(e.b) ? [side, lane - c(e.a)] : [side, lane - c(e.a), before]) : last(e.b) ? [run, after, lane - c(e.b)] : [run, after, lane - c(e.a), before];
      o.bends = o.bends.map(n => typeof n === "number" ? Math.round(n) : n); return o;
    }
    if (e.lane.length) {
      const p = e.lane.reduce((s, d) => s + d.p, 0) / e.lane.length, a = LR ? cy(e.a) : cx(e.a), b = LR ? cy(e.b) : cx(e.b);
      if (Math.abs(p - a) > 6 || Math.abs(p - b) > 6) {
        const y1 = dirn * (thick[e.a.rank] / 2 + between / 2), y2 = -dirn * (thick[e.b.rank] / 2 + between / 2);
        o.bends = [LR ? "h" : "v", Math.round(y1), Math.round(p - a), Math.round(y2)]; return o;
      }
    }
    o.fromSide = out; o.toSide = into; return o;
  });
  const frames = [];
  groups.forEach(g => {
    const inside = nodes.filter(v => v.g === g); if (!inside.length) return;
    const b = union(inside), f = { x: b.x - 24, y: b.y - 24, w: b.w + 48, h: b.h + 48 };
    if (nodes.some(v => v.g !== g && v.x < f.x + f.w && v.x + v.w > f.x && v.y < f.y + f.h && v.y + v.h > f.y - 30)) return;   // it would swallow a box that isn't in it
    frames.push(Object.assign({ id: uid(), type: "container", text: g.title, color: "white" }, f));
  });
  return frames.concat(nodes.map(v => ({ id: "m-" + v.n, type: "shape", kind: v.kind === "rect" ? "rounded" : v.kind, x: v.x, y: v.y, w: v.w, h: v.h, color: v.color || (v.kind === "diamond" ? "yellow" : v.kind === "pill" || v.kind === "ellipse" ? "green" : "gray"), size: "body", text: v.text })), arrows);
}

/* ------------------------------------------------------------ reading what was pasted */
const BOARD = /data-appifact-object="([A-Za-z0-9+/=]+)"/;   // how Claude puts a copied board on the clipboard
function isBoard(html) { return BOARD.test(html || ""); }
function read(html, text) {
  text = String(text || "").trim();
  const m = BOARD.exec(html || "");
  if (m) {
    try {
      const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0))));
      if (o && o.kind === "whiteboard-elements" && Array.isArray(o.data)) return found(o.data);
      return { error: "Only words were copied. In Claude, click an empty spot on the board first, then press " + KEY + "+A and " + KEY + "+C." };
    } catch (_) { return { error: "That copy didn't come through whole. Copy the board in Claude again." }; }
  }
  if (!text) return null;
  const fence = /```[\w-]*[ \t]*\n([\s\S]*?)```/.exec(text), body = (fence ? fence[1] : text).trim();
  if (/^[[{]/.test(body)) {
    try {
      const j = JSON.parse(body);
      let list = Array.isArray(j) ? j : j.elements || j.els || null;
      if (!list) list = Object.keys(j).filter(k => j[k] && typeof j[k] === "object" && j[k].type).map(k => Object.assign({ id: k }, j[k]));
      if (Array.isArray(list) && list.length) return Object.assign(found(list), typeof j.title === "string" ? { title: j.title.slice(0, 120) } : {});
    } catch (_) { return { error: "That looks like a diagram, but part of it is missing. Copy Claude's whole reply and paste it again." }; }
  }
  const mm = /(?:^|\n)\s*(?:flowchart|graph)(?:-elk)?[ \t]*(?:TB|TD|BT|RL|LR)?[ \t]*(?:;|\n)/i.exec("\n" + body + "\n");
  if (mm) {
    const g = mermaid(body);
    if (!g) return { error: "No boxes were found in that flow chart." };
    const r = found(g.els); if (g.bad.length) r.note = g.bad.length + (g.bad.length === 1 ? " line" : " lines") + " couldn't be read and " + (g.bad.length === 1 ? "was" : "were") + " left out: " + g.bad.slice(0, 2).join(" · ").slice(0, 160);
    return r;
  }
  if (/^\s*(sequenceDiagram|gantt|classDiagram|stateDiagram|erDiagram|journey|pie|mindmap|timeline|gitGraph|quadrantChart)/m.test(body)) return { error: "Only Mermaid flow charts can be turned into boxes. Ask Claude for a flow chart, or save this one as a picture and upload it." };
  const sv = /<svg[\s\S]*<\/svg>/i.exec(body); if (sv) return { svg: sv[0] };
  if (/^https?:\/\/(www\.)?claude\.(ai|com|site)\/\S+$/i.test(text)) return { error: "A link isn't enough: boards in Claude are private, so the wiki can't open them. Open the board, press " + KEY + "+A and " + KEY + "+C on it, then paste here." };
  return { error: "There's no diagram in what you pasted. Copy the board itself in Claude, or Claude's whole reply." };
}
function found(list) {
  const c = cleanEls(list);
  if (!c.els.length) return { error: "Nothing in there can be drawn here." };
  const left = Object.keys(c.skipped).map(k => c.skipped[k] + " " + k + (c.skipped[k] > 1 ? "s" : ""));
  return Object.assign({ els: c.els }, left.length ? { note: "Left out, because the wiki can't show them: " + left.join(", ") + "." } : {});
}
/* a picture (PNG, JPG, SVG…) → one image element; drawn onto a canvas, so nothing but pixels comes in */
function imageEl(src, cb) {
  const img = new Image();
  img.onerror = () => cb(null);
  img.onload = () => {
    let w = img.naturalWidth || 1200, h = img.naturalHeight || 800; const k0 = /svg/.test(src.slice(0, 40)) ? 2 : 1;
    const pack = max => {
      const k = Math.min(k0, max / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      const p = c.toDataURL("image/png"), j = c.toDataURL("image/jpeg", 0.85); return p.length < j.length * 1.4 ? p : j;
    };
    let d; try { d = pack(2200); if (d.length > 700000) d = pack(1500); if (d.length > 900000) d = pack(1000); } catch (_) { cb(null); return; }
    const s = Math.min(1, 1400 / w); cb({ id: uid(), type: "image", x: 0, y: 0, w: Math.round(w * s), h: Math.round(h * s), src: d });
  };
  img.src = src;
}
function fileEl(file, cb) { const r = new FileReader(); r.onload = () => imageEl(r.result, cb); r.onerror = () => cb(null); r.readAsDataURL(file); }

/* ------------------------------------------------------------ ready-made diagrams */
const KEY = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘" : "Ctrl";
const S = (id, kind, x, y, w, h, color, text, more) => Object.assign({ id, type: "shape", kind, x, y, w, h, color, size: "body", text }, more);
const A = (id, from, fromSide, to, toSide, more) => Object.assign({ id, type: "arrow", from, to, head: "end", color: "ink" }, fromSide ? { fromSide } : {}, toSide ? { toSide } : {}, more);
const TEMPLATES = [
  { id: "flow", name: "Flow chart", hint: "Steps with a yes / no decision", els: () => [
    S("a", "pill", 0, 0, 220, 70, "green", "Start"), S("b", "rounded", 0, 134, 220, 80, "gray", "**First step**\nWho does it"), S("c", "diamond", -20, 288, 260, 140, "yellow", "All okay?"),
    S("d", "rounded", 0, 512, 220, 80, "gray", "**Next step**\nWho does it"), S("e", "pill", 0, 656, 220, 70, "green", "Done"), S("f", "rounded", 390, 318, 220, 80, "orange", "**Fix it**\nWhat to correct"),
    A("1", "a", "bottom", "b", "top"), A("2", "b", "bottom", "c", "top"), A("3", "c", "bottom", "d", "top", { label: "Yes" }), A("4", "d", "bottom", "e", "top"), A("5", "c", "right", "f", "left", { label: "No" }), A("6", "f", "top", "b", "right")] },
  { id: "quarter", name: "Strategy to weekly tasks", hint: "OKRs, department plans by month, review loop", els: () => {
    const rows = ["Marketing", "Product", "Content", "Customer support"], months = ["Month 1", "Month 2", "Month 3"], X = [358, 732, 1106], els = [
      { id: "t", type: "text", x: 0, y: -170, text: "From strategy to weekly tasks", size: "title", color: "ink" },
      S("s1", "rounded", 0, 0, 300, 90, "gray", "**Strategy** (1 year)\nWhere we are going"), S("s2", "rounded", 380, 0, 300, 90, "gray", "**Company OKRs** (quarter)\nGoals and how we measure them"),
      S("s3", "rounded", 760, 0, 300, 90, "gray", "**Initiatives** (quarter)\nProjects that move the numbers"), S("s4", "rounded", 1140, 0, 300, 90, "blue", "**Monthly planning**\nHeads agree plans together"),
      { id: "box", type: "container", x: 0, y: 190, w: 1440, h: 460, color: "white", text: "Department monthly plans" },
      { id: "h", type: "text", x: 24, y: 207, text: "**Department and its key result**", size: "body", color: "ink" }];
    months.forEach((m, i) => els.push(S("m" + i, "pill", X[i], 202, 310, 32, "blue", m)));
    rows.forEach((r, i) => { els.push(S("d" + i, "rounded", 24, 250 + i * 100, 270, 76, "gray", "**" + r + "**\nKey result")); X.forEach((x, j) => els.push(S("p" + i + j, "rounded", x, 250 + i * 100, 310, 76, "gray", "What we will do\nTarget"))); });
    return els.concat([S("w", "rounded", 1140, 720, 300, 90, "gray", "**Weekly tasks**\nShort check on progress and blockers"), S("r", "rounded", 776, 720, 300, 90, "gray", "**Month-end review**\nContinue, stop or change"),
      S("q", "diamond", 452, 700, 260, 130, "gray", "Quarter finished?"), S("z", "rounded", 0, 720, 308, 90, "gray", "**Quarter review**\nScore the OKRs, set the next ones"),
      A("1", "s1", "right", "s2", "left"), A("2", "s2", "right", "s3", "left"), A("3", "s3", "right", "s4", "left"), A("4", "s4", "bottom", [1290, 186]), A("5", "m0", "right", "m1", "left"), A("6", "m1", "right", "m2", "left"),
      A("7", [1290, 654], null, "w", "top"), A("8", "w", "left", "r", "right"), A("9", "r", "left", "q", "right"), A("10", "q", "left", "z", "right", { label: "Yes" }), A("11", "q", null, "s4", null, { bends: ["v", 95, 200], label: "No" }), A("12", "z", null, "s2", null, { bends: ["h", -204, -80] })]);
  } },
  { id: "lanes", name: "Who does what", hint: "One lane per team, work passed between them", els: () => {
    const lane = (i, name) => ({ id: "l" + i, type: "container", x: 0, y: i * 200, w: 1180, h: 140, color: "white", text: name });
    return [lane(0, "Customer"), lane(1, "Support"), lane(2, "Product"),
      S("a", "pill", 30, 30, 200, 80, "green", "Reports a problem"), S("b", "rounded", 310, 230, 200, 80, "gray", "Checks and tags it"), S("c", "diamond", 590, 212, 220, 116, "yellow", "Known issue?"),
      S("d", "rounded", 600, 430, 200, 80, "gray", "Fixes it"), S("e", "rounded", 940, 230, 200, 80, "gray", "Sends the answer"), S("f", "pill", 940, 30, 200, 80, "green", "Problem solved"),
      A("1", "a", "right", "b", "top"), A("2", "b", "right", "c", "left"), A("3", "c", "right", "e", "left", { label: "Yes" }), A("4", "c", "bottom", "d", "top", { label: "No" }), A("5", "d", "right", "e", "bottom"), A("6", "e", "top", "f", "bottom")];
  } },
  { id: "org", name: "Org chart", hint: "People and who they report to", els: () => {
    const P = (id, x, y, c, t) => S(id, "rounded", x, y, 210, 76, c, t), els = [P("a", 480, 0, "blue", "**Name**\nFounder")];
    [0, 1, 2].forEach(i => { els.push(P("b" + i, 120 + i * 360, 160, "gray", "**Name**\nHead of team"), A("x" + i, "a", "bottom", "b" + i, "top", { head: "none" })); [0, 1].forEach(j => els.push(P("c" + i + j, i * 360 + j * 0 + 120, 320 + j * 110, "white", "**Name**\nRole"))); els.push(A("y" + i, "b" + i, "bottom", "c" + i + "0", "top", { head: "none" }), A("z" + i, "c" + i + "0", "bottom", "c" + i + "1", "top", { head: "none" })); });
    return els;
  } },
  { id: "cycle", name: "Repeating cycle", hint: "Plan, do, review, improve", els: () => [
    S("a", "rounded", 0, 0, 240, 96, "blue", "**Plan**\nPick what matters"), S("b", "rounded", 420, 0, 240, 96, "green", "**Do**\nWork in weekly tasks"), S("c", "rounded", 420, 240, 240, 96, "yellow", "**Review**\nCheck the numbers"), S("d", "rounded", 0, 240, 240, 96, "orange", "**Improve**\nKeep, stop or change"),
    A("1", "a", "right", "b", "left"), A("2", "b", "bottom", "c", "top"), A("3", "c", "left", "d", "right"), A("4", "d", "top", "a", "bottom")] },
];
const PROMPT = `Make a diagram for our team wiki: [SAY WHAT THE DIAGRAM SHOULD SHOW]

Reply with one code block of JSON and nothing else, in this form:
{"title":"...","elements":[ ...from back to front... ]}

Elements (x, y, w, h in pixels; y goes down):
- {"id":"e1","type":"shape","kind":"rounded","x":0,"y":0,"w":240,"h":90,"color":"gray","size":"body","text":"**Step name**\\nOne short line"}
  kind: rounded (a step), pill (start or end), diamond (a question), rect, ellipse, parallelogram, hexagon, document, database
  color: white, gray, blue, green, yellow, orange, pink, purple. Use one colour for one meaning.
- {"id":"e2","type":"arrow","from":"e1","to":"e3","fromSide":"right","toSide":"left","label":"Yes"}
  sides: top, right, bottom, left. label is optional. "dash":true makes it dashed, "color":"terracotta" makes it stand out.
- {"id":"e4","type":"container","x":-30,"y":-30,"w":900,"h":300,"text":"Group name"}
  a frame around related boxes. Put it before them in the list, and leave 40 px free above it for its name.
- {"id":"e5","type":"text","x":0,"y":-140,"text":"Title","size":"title"}
  size: small, body, large, title

Layout: line boxes up in rows and columns. Leave 80 px between boxes joined by an arrow, 150 px if the arrow has a label. Nothing overlaps. Few words in each box.`;

/* ------------------------------------------------------------ styles for the windows */
const CSS = `
#wdg{position:fixed;inset:0;z-index:455;background:#F6F7F9;display:flex;flex-direction:column;font-family:var(--sans);color:var(--ink);outline:none}
.wdg-top{display:flex;align-items:center;gap:8px;padding:9px 14px;background:var(--card);border-bottom:1px solid var(--line)}
.wdg-top b{font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.wdg-sp{flex:1}
.wdg-b{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:8px;padding:6px 11px;font:inherit;font-size:13px;line-height:1.3;cursor:pointer;white-space:nowrap}
.wdg-b:hover{background:#F6F2EE}.wdg-b:disabled{opacity:.4;cursor:default}.wdg-b.pri{background:var(--indigo);border-color:var(--indigo);color:#fff}.wdg-b.on{background:var(--indigo-soft);border-color:var(--indigo);color:#A83E12}
.wdg-b:focus-visible,.wdg-tool:focus-visible,.wdg-card:focus-visible{outline:2px solid var(--indigo);outline-offset:1px}
.wdg-main{flex:1;display:flex;min-height:0}
.wdg-side{width:148px;flex:none;overflow:auto;background:var(--card);border-right:1px solid var(--line);padding:10px 8px}
.wdg-tool{display:flex;align-items:center;gap:9px;width:100%;border:none;background:none;border-radius:8px;padding:6px 8px;font:inherit;font-size:13px;text-align:left;color:var(--ink);cursor:pointer;touch-action:none}
.wdg-tool:hover{background:#F3F4F6}.wdg-tool.on{background:var(--indigo-soft);color:#A83E12}
.wdg-tool svg{flex:none}
.wdg-side hr{border:none;border-top:1px solid var(--line);margin:8px 4px}
.wdg-stage{flex:1;position:relative;min-width:0;overflow:hidden;touch-action:none;background-color:#fff;background-image:radial-gradient(#D5D9DF 1px,transparent 1px)}
.wdg-stage>svg{position:absolute;inset:0;width:100%;height:100%;user-select:none;-webkit-user-select:none}
.wdg-stage a{cursor:inherit}
.wdg-props{position:absolute;left:12px;right:12px;top:10px;display:flex;justify-content:center;pointer-events:none}
.wdg-props>div{pointer-events:auto;display:flex;flex-wrap:wrap;align-items:center;gap:5px;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:6px 8px;box-shadow:0 4px 14px rgba(0,0,0,.09)}
.wdg-props .wdg-b{padding:4px 8px}
.wdg-props select{border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font:inherit;font-size:13px;padding:4px 6px;max-width:130px}
.wdg-props i{width:1px;height:20px;background:var(--line);margin:0 3px}
.wdg-sw{width:21px;height:21px;border-radius:50%;border:1px solid rgba(0,0,0,.22);cursor:pointer;padding:0;flex:none}.wdg-sw.on{outline:2px solid var(--indigo);outline-offset:1px}
.wdg-sw.line{border-radius:5px;height:21px}
.wdg-zoom{position:absolute;right:12px;bottom:12px;display:flex;gap:4px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:4px}
.wdg-zoom .wdg-b{border:none;padding:4px 9px}
.wdg-tip{position:absolute;left:12px;bottom:14px;font-size:12px;color:var(--muted);background:rgba(255,255,255,.85);border-radius:6px;padding:3px 8px;max-width:60%}
.wdg-empty{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);text-align:center;color:var(--muted);font-size:14px;line-height:1.6;pointer-events:none}
.wdg-empty div{pointer-events:auto;margin-top:12px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.wdg-in{position:absolute;box-sizing:border-box;border:none;outline:2px solid var(--indigo);border-radius:4px;background:rgba(255,255,255,.92);resize:none;overflow:hidden;padding:2px 4px;margin:0;color:#1F1D1B;line-height:1.3;font-family:var(--sans)}
.wdg-ov{position:fixed;inset:0;z-index:465;background:rgba(26,22,20,.45);display:flex;align-items:flex-start;justify-content:center;padding:4vh 16px;overflow:auto;font-family:var(--sans)}
.wdg-dlg{background:var(--card);color:var(--ink);border-radius:14px;width:100%;max-width:860px;padding:20px 22px 22px;box-shadow:0 20px 60px rgba(0,0,0,.25);box-sizing:border-box}
.wdg-dlg h3{margin:0;font-size:18px;font-weight:600}.wdg-dlg h4{margin:0 0 6px;font-size:14px;font-weight:600}.wdg-dlg p{margin:4px 0 0;font-size:13.5px;color:var(--muted);line-height:1.5}
.wdg-hd{display:flex;gap:12px;align-items:flex-start;margin-bottom:16px}.wdg-hd>div{flex:1}
.wdg-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.wdg-card{display:flex;flex-direction:column;border:1px solid var(--line);background:var(--card);border-radius:12px;padding:0;overflow:hidden;font:inherit;text-align:left;cursor:pointer;color:var(--ink)}
.wdg-card:hover{border-color:var(--indigo)}
.wdg-card .pv{height:130px;width:100%;flex:none;display:flex;align-items:center;justify-content:center;background:#FAFAFB;border-bottom:1px solid var(--line);padding:8px;box-sizing:border-box;font-size:34px}
.wdg-card .pv svg{max-width:100%;max-height:100%;width:100%;height:100%}
.wdg-card .tx{padding:9px 12px 11px;font-size:14px;font-weight:600}.wdg-card small{display:block;font-size:12.5px;font-weight:400;color:var(--muted);margin-top:1px}
.wdg-card.claude{border-color:var(--indigo)}.wdg-card.claude .pv{background:var(--indigo-soft)}
.wdg-ways{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:14px}
.wdg-ways>div{border:1px solid var(--line);border-radius:12px;padding:12px 14px;font-size:13.5px;line-height:1.5}
.wdg-ways ol{margin:0;padding-left:18px}.wdg-ways .wdg-b{margin-top:9px}
.wdg-ways kbd{font:600 12px var(--mono);background:#F3F4F6;border:1px solid #DDE0E5;border-radius:4px;padding:0 5px;white-space:nowrap}
.wdg-paste{display:block;width:100%;box-sizing:border-box;height:86px;border:2px dashed var(--line-strong);border-radius:12px;padding:12px 14px;font:13px/1.5 var(--mono);resize:vertical;background:#FCFBFA;color:var(--ink)}
.wdg-paste:focus{outline:none;border-color:var(--indigo)}
.wdg-pv{margin-top:12px;border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center;background:#fff}.wdg-pv svg{max-width:100%;max-height:44vh;height:auto}
.wdg-msg{margin-top:10px;border-radius:8px;padding:9px 12px;font-size:13.5px;line-height:1.45;background:#FFF4E0;border:1px solid #F3D9A4;color:#6B4A06}.wdg-msg.err{background:#FFECE8;border-color:#FFBDAD;color:#A32A1F}
.wdg-ft{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}
@media(max-width:760px){.wdg-main{flex-direction:column-reverse}.wdg-side{width:auto;display:flex;border-right:none;border-top:1px solid var(--line);padding:6px}.wdg-side hr{display:none}.wdg-tool{width:auto;flex-direction:column;touch-action:pan-x;gap:2px;font-size:11px;white-space:nowrap}
.wdg-ways{grid-template-columns:1fr}.wdg-tip{display:none}.wdg-top{flex-wrap:wrap;gap:5px;padding:7px 8px}.wdg-top b,.wdg-top .wdg-sp{display:none}.wdg-top .wdg-b{padding:5px 8px;font-size:12.5px}}`;
function css() { if (document.getElementById("wdg-css")) return; const s = document.createElement("style"); s.id = "wdg-css"; s.textContent = CSS; document.head.appendChild(s); }
function mk(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function btn(txt, fn, cls, title) { const b = mk("button", "wdg-b" + (cls ? " " + cls : ""), txt); b.type = "button"; if (title) { b.title = title; b.setAttribute("aria-label", title); } b.onclick = fn; return b; }
function modal(title, sub, onClose) {
  css();
  const back = document.activeElement, ov = mk("div", "wdg-ov"), d = mk("div", "wdg-dlg"), hd = mk("div", "wdg-hd"), t = mk("div");
  ov.setAttribute("data-plain", ""); d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", title);
  const close = () => { document.removeEventListener("keydown", key, true); ov.remove(); if (back && back.isConnected && back.focus) back.focus({ preventScroll: true }); };
  const cancel = () => { close(); if (onClose) onClose(); };
  const key = e => { if (e.key === "Escape" && ov === [...document.querySelectorAll(".wdg-ov")].pop()) { e.preventDefault(); e.stopImmediatePropagation(); cancel(); } };
  t.append(mk("h3", "", title), mk("p", "", sub)); hd.append(t, btn("✕", cancel, "", "Close")); d.appendChild(hd); ov.appendChild(d);
  ov.addEventListener("mousedown", e => { if (e.target === ov) cancel(); });
  document.addEventListener("keydown", key, true); document.body.appendChild(ov);
  return { d, close };
}

/* ------------------------------------------------------------ choose how to start */
function gallery(o) {
  const m = modal("Add a diagram", "Start from a ready-made one, draw your own, or bring in one made in Claude.", o.onCancel), g = mk("div", "wdg-cards");
  const card = (cls, pv, name, hint, fn) => { const b = mk("button", "wdg-card " + cls), v = mk("div", "pv"), t = mk("div", "tx", name); b.type = "button"; v.innerHTML = pv; t.appendChild(mk("small", "", hint)); b.append(v, t); b.onclick = () => { m.close(); fn(); }; g.appendChild(b); return b; };
  card("claude", "✨", "Import from Claude", "A board, a reply or a picture made in Claude", () => importer({ onDone: o.onPick, onCancel: o.onCancel })).focus();
  card("", "＋", "Blank", "Draw it yourself, box by box", () => o.onPick({ v: 1, els: [] }));
  TEMPLATES.forEach(t => { const els = t.els(); card("", svg({ els }), t.name, t.hint, () => o.onPick(ready(els))); });
  m.d.appendChild(g);
}
/* a new diagram's data; a broad one is shown on a wide page */
function ready(els) { const b = extent(els); return Object.assign({ v: 1, els }, b && b.w > 900 ? { wide: true } : {}); }

/* ------------------------------------------------------------ import from Claude */
function importer(o) {
  const m = modal("Import from Claude", "Boxes, arrows and words stay editable. A picture comes in as one image you can draw on top of.", o.onCancel);
  let got = null;
  const ways = mk("div", "wdg-ways"), way = (title, fill) => { const w = mk("div"); w.appendChild(mk("h4", "", title)); fill(w); ways.appendChild(w); };
  way("You have a board in Claude", w => {
    const l = mk("ol"); l.innerHTML = `<li>Open the board in Claude and click an empty spot on it</li><li>Press <kbd>${KEY} A</kbd>, then <kbd>${KEY} C</kbd></li><li>Come back here and press <kbd>${KEY} V</kbd></li>`; w.appendChild(l);
  });
  way("Claude hasn't made it yet", w => {
    w.append("Copy this request, say what you want in it, and send it to Claude. Then paste the reply here.");
    const b = btn("Copy request for Claude", () => { const ok = () => { b.textContent = "✓ Copied"; setTimeout(() => { b.textContent = "Copy request for Claude"; }, 2500); }; (navigator.clipboard ? navigator.clipboard.writeText(PROMPT) : Promise.reject()).then(ok, () => window.prompt("Copy this:", PROMPT)); }); w.append(mk("br"), b);
  });
  way("You only have a picture", w => {
    w.append("In Claude, use Share › Export › PNG on the board. Then upload the file.");
    w.append(mk("br"), btn("Upload a picture", () => { const i = mk("input"); i.type = "file"; i.accept = "image/*"; i.onchange = () => { if (i.files[0]) fileEl(i.files[0], pic); }; i.click(); }));
  });
  const box = mk("textarea", "wdg-paste"), out = mk("div"), ft = mk("div", "wdg-ft"), go = btn(o.go || "Add diagram", () => { if (!got) return; m.close(); o.onDone(ready(got.els), got.title); }, "pri");
  box.setAttribute("data-plain", ""); box.setAttribute("data-nodictate", ""); box.placeholder = `Click here and press ${KEY}+V. A copied board, Claude's reply, a Mermaid flow chart and SVG code all work.`; box.setAttribute("aria-label", "Paste the diagram here"); go.disabled = true;
  const show = r => {
    out.innerHTML = ""; got = r && r.els ? r : null; go.disabled = !got;
    if (!r) return;
    if (r.error) { out.appendChild(mk("div", "wdg-msg err", r.error)); return; }
    const p = mk("div", "wdg-pv"); p.innerHTML = svg({ els: r.els }); out.appendChild(p);
    if (r.note) out.appendChild(mk("div", "wdg-msg", r.note));
    go.focus(); go.scrollIntoView({ block: "nearest" });
  };
  const pic = e => show(e ? { els: [e] } : { error: "That picture couldn't be read. Try a PNG or JPG." });
  const take = r => { if (r && r.svg) imageEl("data:image/svg+xml;charset=utf-8," + encodeURIComponent(/xmlns=/.test(r.svg) ? r.svg : r.svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"')), pic); else show(r); };
  m.d.addEventListener("paste", e => {
    const c = e.clipboardData; if (!c) return;
    const html = c.getData("text/html"), text = c.getData("text/plain"), file = [...(c.files || [])].find(f => /^image\//.test(f.type));
    if (file && !isBoard(html)) { e.preventDefault(); fileEl(file, pic); return; }
    e.preventDefault(); box.value = isBoard(html) ? "" : text; take(read(html, text));
  });
  box.addEventListener("input", () => take(read("", box.value)));
  m.d.addEventListener("dragover", e => e.preventDefault());
  m.d.addEventListener("drop", e => { const f = [...(e.dataTransfer.files || [])].find(x => /^image\//.test(x.type)); e.preventDefault(); if (f) fileEl(f, pic); });
  ft.append(btn("Cancel", () => { m.close(); if (o.onCancel) o.onCancel(); }), go);
  m.d.append(ways, box, out, ft); box.focus();
}

/* ------------------------------------------------------------ the editor (and the full-screen viewer) */
let shut = null;                                        // closes the one that's open
const NEW = { rounded: [220, 80, "gray"], rect: [220, 80, "white"], pill: [200, 64, "green"], diamond: [240, 130, "yellow"], ellipse: [140, 140, "blue"], parallelogram: [220, 80, "gray"], hexagon: [220, 80, "gray"], document: [200, 100, "gray"], database: [160, 110, "gray"] };
const OPP = { top: "bottom", bottom: "top", left: "right", right: "left" };
function icon(kind) {
  const f = 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"', w = s => `<svg width="24" height="18" viewBox="0 0 24 18" ${f} aria-hidden="true">${s}</svg>`;
  if (kind === "select") return w('<path d="M8 2l9 7-4 .6 2.2 4.6-1.8.9-2.2-4.7L8 12z"/>');
  if (kind === "arrow") return w('<path d="M3 13h9V5h7M16 2l3 3-3 3"/>');
  if (kind === "text") return w('<path d="M6 4h12M12 4v11"/>');
  if (kind === "note") return w('<path d="M5 2h14v9l-4 5H5zM19 11h-4v5"/>');
  if (kind === "container") return w('<rect x="3" y="5" width="18" height="11" rx="2"/><path d="M4 2h8"/>');
  const e = { kind, x: kind === "ellipse" ? 5 : 2, y: 2, w: kind === "ellipse" ? 14 : 20, h: 14 };
  return w(outline(e) + "/>" + (lid(e) ? `<path d="${lid(e)}"/>` : ""));
}
function open(o) {
  css(); if (shut) shut();
  const edit = !!o.edit, data = copy(o.data || {}), back = document.activeElement;
  let els = cleanEls(data.els).els, sel = new Set(), tool = null, V = { x: 0, y: 0, z: 1 }, undo = [], redo = [], over = null, typing = null, drag = null, R = new Map(), saveT = null, lastTap = null, guides = [], space = false;
  const get = id => els.find(e => e.id === id), chosen = () => els.filter(e => sel.has(e.id));

  /* ---- the page ---- */
  const root = mk("div"); root.id = "wdg"; root.tabIndex = -1; root.setAttribute("data-plain", ""); root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Diagram");
  const top = mk("div", "wdg-top"), main = mk("div", "wdg-main"), side = mk("div", "wdg-side"), stage = mk("div", "wdg-stage");
  const bU = btn("↶", () => step(undo, redo), "", "Undo (" + KEY + "+Z)"), bR = btn("↷", () => step(redo, undo), "", "Redo (" + KEY + "+Shift+Z)");
  top.append(btn("← Back", close), mk("b", "", o.title || "Diagram"), mk("span", "wdg-sp"));
  if (edit) top.append(bU, bR, btn("✨ Import from Claude", () => importer({ go: "Add to this diagram", onDone: d => add(d.els, !els.length) })), btn("Ready-made", () => gallery({ onPick: d => add(d.els, !els.length) })));
  top.append(btn("⬇ Picture", () => { endText(); png(payload(), o.title); }, "", "Download as a PNG picture"));
  if (edit) top.append(btn("Done", close, "pri"));
  const S0 = document.createElementNS("http://www.w3.org/2000/svg", "svg"), world = document.createElementNS(S0.namespaceURI, "g"), marks = document.createElementNS(S0.namespaceURI, "g");
  S0.append(world, marks); stage.appendChild(S0);
  const props = mk("div", "wdg-props"), tip = mk("div", "wdg-tip"), zoom = mk("div", "wdg-zoom"), pc = btn("100%", () => zoomTo(1), "", "Back to 100%"), empty = mk("div", "wdg-empty");
  zoom.append(btn("−", () => zoomTo(V.z / 1.2), "", "Zoom out"), pc, btn("+", () => zoomTo(V.z * 1.2), "", "Zoom in"), btn("Fit", fitAll, "", "Show the whole diagram"));
  stage.append(zoom, tip); if (edit) { stage.append(props, empty); main.append(side); }
  main.append(stage); root.append(top, main);
  empty.append("Pick a shape on the left, or double-click anywhere.");
  { const r = mk("div"); r.append(btn("✨ Import from Claude", () => importer({ onDone: d => add(d.els, true) }), "pri"), btn("Ready-made", () => gallery({ onPick: d => add(d.els, true) }))); empty.appendChild(r); }

  /* ---- shapes to add: click one, then click the canvas — or drag it there ---- */
  const tools = {};
  if (edit) [["select", "Select"], null, ["rounded"], ["diamond"], ["pill"], ["rect"], ["ellipse"], ["parallelogram"], ["document"], ["database"], null, ["arrow", "Arrow"], ["text", "Text"], ["note", "Sticky note"], ["container", "Section"]].forEach(t => {
    if (!t) { side.appendChild(mk("hr")); return; }
    const b = mk("button", "wdg-tool"), id = t[0]; b.type = "button"; b.innerHTML = icon(id); b.appendChild(mk("span", "", t[1] || KIND_NAME[id])); tools[id] = b; side.appendChild(b);
    b.addEventListener("pointerdown", ev => {
      if (ev.button) return;
      const was = tool === id, x0 = ev.clientX, y0 = ev.clientY; let far = false;
      const mv = e => { if (!far && Math.hypot(e.clientX - x0, e.clientY - y0) > 8 && !["select", "arrow"].includes(id)) { far = true; endText(); arm(id); } };
      const up = e => { document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
        const r = stage.getBoundingClientRect(); if (far && e.type === "pointerup" && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { place(id, at(e)); b._drag = true; } else if (far) { arm(was ? id : null); b._drag = true; } };
      document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
    });
    b.onclick = () => { if (b._drag) { b._drag = false; return; } endText(); arm(id === "select" || tool === id ? null : id); root.focus({ preventScroll: true }); };
  });
  function arm(id) { tool = id; Object.keys(tools).forEach(k => { const on = k === (id || "select"); tools[k].classList.toggle("on", on); tools[k].setAttribute("aria-pressed", on); }); S0.style.cursor = !edit ? "grab" : id ? "crosshair" : "default"; hint(); }
  function hint() { tip.textContent = !edit ? "Drag to move around · scroll to zoom" : tool === "arrow" ? "Drag from one box to another" : tool ? "Click where it should go" : "Double-click to write or add a box · drag a round dot to connect boxes · Esc to let go"; }

  /* ---- drawing ---- */
  function look() {
    const t = `translate(${V.x} ${V.y}) scale(${V.z})`; world.setAttribute("transform", t); marks.setAttribute("transform", t);
    let g = 24 * V.z; while (g < 14) g *= 2; stage.style.backgroundSize = g + "px " + g + "px"; stage.style.backgroundPosition = V.x + "px " + V.y + "px"; pc.textContent = Math.round(V.z * 100) + "%";
    if (typing) typing.put();
  }
  function paint() {
    R = routes(els, APP_FONT);
    const hide = typing && typing.id, w = (e, s) => s ? `<g data-id="${e.id}">${s}</g>` : "";
    world.innerHTML = els.map(e => w(e, drawEl(e, R, APP_FONT, e.id === hide))).join("") + els.map(e => e.id === hide ? "" : w(e, labelSvg(e, R, APP_FONT))).join("");
    empty.style.display = els.length ? "none" : ""; bU.disabled = !undo.length; bR.disabled = !redo.length;
    decorate();
  }
  function decorate() {
    if (!edit) return;
    const u = 1 / V.z, box = (b, m, more) => `<rect x="${b.x - m}" y="${b.y - m}" width="${b.w + 2 * m}" height="${b.h + 2 * m}" fill="none" stroke="#E8622B" stroke-width="${1.6 * u}" ${more || ""} pointer-events="none"/>`;
    let s = "";
    const list = chosen(), one = list.length === 1 ? list[0] : null;
    list.forEach(e => {
      if (e.type !== "arrow") { s += box(boxOf(e), 3 * u); return; }
      const p = R.get(e.id); if (!p) return;
      s += `<path d="M${p.map(q => q.x + " " + q.y).join("L")}" fill="none" stroke="#E8622B" stroke-opacity=".35" stroke-width="${7 * u}" pointer-events="none"/>`;
      if (one && !typing) {
        for (let i = 1; i < p.length - 2; i++) { const x = (p[i].x + p[i + 1].x) / 2, y = (p[i].y + p[i + 1].y) / 2, v = Math.abs(p[i].x - p[i + 1].x) < 0.6; s += `<rect data-leg="${i}" x="${x - (v ? 4 : 9) * u}" y="${y - (v ? 9 : 4) * u}" width="${(v ? 8 : 18) * u}" height="${(v ? 18 : 8) * u}" rx="${4 * u}" fill="#fff" stroke="#E8622B" stroke-width="${1.6 * u}" style="cursor:${v ? "ew" : "ns"}-resize"/>`; }
        [["from", p[0]], ["to", p[p.length - 1]]].forEach(([k, q]) => { s += `<circle data-end="${k}" cx="${q.x}" cy="${q.y}" r="${6.5 * u}" fill="#fff" stroke="#E8622B" stroke-width="${2 * u}" style="cursor:move"/>`; });
      }
    });
    if (one && !typing && !["arrow", "stroke"].includes(one.type)) {
      const b = boxOf(one);
      (one.type === "text" ? ["e"] : ["nw", "ne", "se", "sw"]).forEach(h => { const x = /w/.test(h) ? b.x : b.x + b.w, y = h === "e" ? b.y + b.h / 2 : /n/.test(h) ? b.y : b.y + b.h; s += `<rect data-size="${h}" x="${x - 5 * u}" y="${y - 5 * u}" width="${10 * u}" height="${10 * u}" rx="${2 * u}" fill="#fff" stroke="#E8622B" stroke-width="${1.6 * u}" style="cursor:${h === "e" ? "ew" : /nw|se/.test(h) ? "nwse" : "nesw"}-resize"/>`; });
    }
    const dots = !drag && !typing && !tool && (over && get(over) || (one && one.type !== "arrow" ? one : null));
    if (dots && !["arrow", "stroke"].includes(dots.type)) {
      const b = boxOf(dots), [cx, cy] = mid(b), d = 17 * u;
      [["top", cx, b.y - d], ["right", b.x + b.w + d, cy], ["bottom", cx, b.y + b.h + d], ["left", b.x - d, cy]].forEach(([k, x, y]) => { s += `<g data-dot="${k}" data-for="${dots.id}" style="cursor:crosshair"><circle cx="${x}" cy="${y}" r="${13 * u}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${6 * u}" fill="#E8622B" stroke="#fff" stroke-width="${1.5 * u}"/></g>`; });
    }
    if (drag) {
      if (drag.rect) { const q = drag.rect; s += `<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="#E8622B" fill-opacity=".08" stroke="#E8622B" stroke-width="${u}"/>`; }
      if (drag.wire) s += `<path d="M${drag.wire[0].x} ${drag.wire[0].y}L${drag.wire[1].x} ${drag.wire[1].y}" stroke="#E8622B" stroke-width="${2 * u}" stroke-dasharray="${6 * u} ${4 * u}" fill="none"/>`;
      if (drag.goal && get(drag.goal.id)) s += box(boxOf(get(drag.goal.id)), 5 * u, `rx="${8 * u}"`);
    }
    guides.forEach(g => { s += `<path d="M${g.join(" ")}" stroke="#2F7CC4" stroke-width="${u}" stroke-dasharray="${4 * u} ${3 * u}" fill="none"/>`; });
    marks.innerHTML = s;
  }
  function payload() { const d = Object.assign({}, data, { v: 1, els: copy(els) }); if (d.wide === undefined && els.length) { const b = extent(els); if (b && b.w > 900) d.wide = true; } return d; }
  function flush() { if (saveT) { clearTimeout(saveT); saveT = null; if (o.onChange) o.onChange(payload()); } }
  function soon() { clearTimeout(saveT); saveT = setTimeout(flush, 500); }
  function snap() { undo.push(JSON.stringify(els)); if (undo.length > 150) undo.shift(); redo = []; }
  function changed() { paint(); bar(); soon(); }
  function step(from, to) { endText(); if (!from.length) return; to.push(JSON.stringify(els)); els = JSON.parse(from.pop()); sel = new Set([...sel].filter(get)); changed(); }

  /* ---- where the view is ---- */
  const at = ev => { const r = stage.getBoundingClientRect(); return { x: (ev.clientX - r.left - V.x) / V.z, y: (ev.clientY - r.top - V.y) / V.z }; };
  function zoomTo(z, px0, py0) { const r = stage.getBoundingClientRect(); if (px0 === undefined) { px0 = r.width / 2; py0 = r.height / 2; } z = Math.min(4, Math.max(0.08, z)); V.x = px0 - (px0 - V.x) * z / V.z; V.y = py0 - (py0 - V.y) * z / V.z; V.z = z; look(); decorate(); }
  function fitAll() {
    const r = stage.getBoundingClientRect(), b = extent(els) || { x: 0, y: 0, w: 600, h: 400 }, t = edit ? 64 : 24;
    V.z = Math.min(1.25, Math.max(0.08, Math.min((r.width - 60) / Math.max(1, b.w), (r.height - t - 60) / Math.max(1, b.h)))); V.x = (r.width - b.w * V.z) / 2 - b.x * V.z; V.y = t + (r.height - t - 40 - b.h * V.z) / 2 - b.y * V.z; look(); decorate();
  }
  stage.addEventListener("wheel", e => { if (e.target.closest(".wdg-in,select")) return; e.preventDefault(); const r = stage.getBoundingClientRect(), k = e.deltaMode ? 20 : 1;
    if (e.ctrlKey || e.metaKey || !edit) zoomTo(V.z * Math.exp(-Math.max(-25, Math.min(25, e.deltaY * k)) * 0.01), e.clientX - r.left, e.clientY - r.top);
    else { V.x -= (e.shiftKey ? e.deltaY : e.deltaX) * k; V.y -= (e.shiftKey ? 0 : e.deltaY) * k; look(); } }, { passive: false });

  /* ---- adding things ---- */
  const mates = id => { const e = get(id), g = e && e.groups && e.groups[e.groups.length - 1]; return g ? els.filter(x => (x.groups || []).includes(g)).map(x => x.id) : [id]; };
  function push(e) {                                    // a section goes behind everything but other sections
    if (e.type === "container") { let i = 0; els.forEach((x, n) => { if (x.type === "container") i = n + 1; }); els.splice(i, 0, e); } else els.push(e);
    return e;
  }
  function place(kind, p, w, h) {
    snap();
    let e; const n = NEW[kind];
    if (n) e = { type: "shape", kind, w: w || n[0], h: h || n[1], color: n[2], size: "body", text: "" };
    else if (kind === "note") e = { type: "note", w: w || 180, h: h || 160, color: "yellow", size: "body", text: "" };
    else if (kind === "container") e = { type: "container", w: w || 520, h: h || 300, color: "white", text: "" };
    else e = { type: "text", size: "body", color: "ink", text: "", wrap: w || undefined };
    e.id = uid(); e.x = Math.round(w ? p.x : p.x - (e.w || 0) / 2); e.y = Math.round(w ? p.y : p.y - (e.h || 20) / 2);
    push(e); sel = new Set([e.id]); arm(null); changed(); write(e.id, true);
  }
  function next(src, side, p) {                         // a new box joined to this one
    const b = boxOf(src), base = src.type === "shape" ? src : { kind: "rounded", w: 220, h: 80, color: "gray", size: "body" }, kind = ["diamond", "pill", "ellipse"].includes(base.kind) ? "rounded" : base.kind;
    const w = kind === base.kind ? base.w : 220, h = kind === base.kind ? base.h : 80, flat = FLAT[side], gap = flat ? 90 : 70, [cx, cy] = mid(b);
    let x = p ? p.x - w / 2 : side === "right" ? b.x + b.w + gap : side === "left" ? b.x - gap - w : cx - w / 2, y = p ? p.y - h / 2 : side === "bottom" ? b.y + b.h + gap : side === "top" ? b.y - gap - h : cy - h / 2;
    const taken = () => els.some(e => { if (["arrow", "container"].includes(e.type)) return false; const q = boxOf(e); return q.x < x + w + 10 && q.x + q.w > x - 10 && q.y < y + h + 10 && q.y + q.h > y - 10; });
    if (!p) for (let i = 0; i < 12 && taken(); i++) { if (flat) y += h + 30; else x += w + 30; }
    snap();
    const e = { id: uid(), type: "shape", kind, x: Math.round(x), y: Math.round(y), w, h, color: kind === base.kind ? base.color : "gray", size: base.size || "body", text: "" };
    if (kind === base.kind) ["stroke", "hollow", "textAlign"].forEach(k => { if (base[k] !== undefined) e[k] = base[k]; });
    els.push(e, { id: uid(), type: "arrow", from: src.id, to: e.id, fromSide: side, ...(p ? {} : { toSide: OPP[side] }), head: "end", color: "ink" });
    sel = new Set([e.id]); changed(); write(e.id, true);
  }
  function add(list, fresh, spot) {                           // pasted, imported or ready-made: put it in view, selected
    list = cleanEls(copy(list)).els; if (!list.length) return;
    snap();
    const ids = new Map(list.map(e => [e.id, uid()])), gs = new Map(), r = stage.getBoundingClientRect(), b = extent(list), c = at({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
    let dx = fresh ? 0 : Math.round(c.x - b.x - b.w / 2), dy = fresh ? 0 : Math.round(c.y - b.y - b.h / 2);
    if (spot) { dx = Math.round(spot[0] - b.x); dy = Math.round(spot[1] - b.y); }
    else if (!fresh) { const now = extent(els); if (now && b.w * b.h > 200000) { dx = Math.round(now.x - b.x); dy = Math.round(now.y + now.h + 80 - b.y); } }   // something big goes under what's there
    list.forEach(e => {
      e.id = ids.get(e.id); if (e.groups) e.groups = e.groups.map(g => gs.get(g) || gs.set(g, uid()).get(g));
      if (e.type === "arrow") ["from", "to"].forEach(k => { e[k] = Array.isArray(e[k]) ? [e[k][0] + dx, e[k][1] + dy] : ids.get(e[k]); }); else { e.x += dx; e.y += dy; }
    });
    if (fresh) els = list; else els = els.concat(list);
    sel = fresh ? new Set() : new Set(list.map(e => e.id)); changed(); if (fresh || (!spot && b.w * b.h > 200000)) fitAll(); root.focus({ preventScroll: true });
  }
  function remove() { if (!sel.size) return; snap(); els = els.filter(e => !sel.has(e.id) && !(e.type === "arrow" && (sel.has(e.from) || sel.has(e.to)))); sel.clear(); over = null; changed(); }
  function pickUp() { return copy(els.filter(e => sel.has(e.id) && (e.type !== "arrow" || [e.from, e.to].every(v => Array.isArray(v) || sel.has(v))))); }
  function twin() {                                     // a copy, a little to the side
    const l = pickUp(); if (!l.length) return; const b = extent(l); add(l, false, [b.x + 30, b.y + 30]);
  }

  /* ---- writing in a box ---- */
  function write(id, fresh) {
    const e = get(id); if (!e || e.type === "stroke" || e.type === "image") return;
    endText();
    const t = mk("textarea", "wdg-in"), arrow = e.type === "arrow", key = arrow ? "label" : "text", before = JSON.stringify(els);
    t.setAttribute("data-plain", ""); t.setAttribute("data-nodictate", ""); t.value = e[key] || ""; t.setAttribute("aria-label", "Text"); t.spellcheck = true;
    const put = () => {
      let b, s = px(e), al = e.textAlign || (["text", "container"].includes(e.type) ? "left" : "center");
      if (arrow) { const m = R.get(id) ? longest(R.get(id)) : { x: 0, y: 0 }; s = 14; b = { x: m.x - 80, y: m.y, w: 160, h: 0 }; }
      else if (e.type === "container") { s = 22; b = { x: e.x, y: e.y - 18, w: e.w, h: 0 }; }
      else if (e.type === "text") { const q = boxOf(e); b = { x: e.x - 4 / V.z, y: q.y, w: Math.max(q.w + 40, 240), h: q.h }; }
      else b = inner(e);
      t.style.fontSize = s * V.z + "px"; t.style.textAlign = al; t.style.width = b.w * V.z + "px"; t.style.left = b.x * V.z + V.x + "px"; t.style.height = "0"; const h = t.scrollHeight; t.style.height = h + "px";
      t.style.top = (e.type === "text" ? b.y * V.z + V.y - 2 : (b.y + b.h / 2) * V.z + V.y - h / 2) + "px";
    };
    typing = { id, t, put, fresh, before, key };
    t.addEventListener("input", () => { if (t.value) e[key] = t.value.slice(0, 4000); else if (arrow) delete e.label; else e[key] = ""; put(); soon(); });
    t.addEventListener("blur", () => setTimeout(() => { if (typing && typing.t === t && document.activeElement !== t && document.hasFocus()) endText(); }, 0));
    stage.appendChild(t); paint(); put(); t.focus({ preventScroll: true }); if (!fresh) t.select();
  }
  function endText() {
    if (!typing) return;
    const T = typing, e = get(T.id); typing = null; T.t.remove();
    if (e && e.type === "text" && !String(e.text).trim()) { els = els.filter(x => x !== e); sel.delete(T.id); }
    if (JSON.stringify(els) !== T.before) { if (!T.fresh) { undo.push(T.before); redo = []; } soon(); }
    paint(); bar(); if (root.isConnected) root.focus({ preventScroll: true });
  }
  function mark(m) {                                    // bold: the marked words while typing, else the whole text
    if (typing) { const t = typing.t, a = t.selectionStart, b = t.selectionEnd, v = t.value, on = v.slice(a - 2, a) === m && v.slice(b, b + 2) === m; if (a === b) return;
      t.value = on ? v.slice(0, a - 2) + v.slice(a, b) + v.slice(b + 2) : v.slice(0, a) + m + v.slice(a, b) + m + v.slice(b); t.selectionStart = on ? a - 2 : a + 2; t.selectionEnd = on ? b - 2 : b + 2; t.dispatchEvent(new Event("input")); return; }
    const l = chosen().filter(e => e.text && e.text.trim()), all = l.every(e => e.text.split("\n").every(x => !x.trim() || /^\*\*[^*]+\*\*$/.test(x))); if (!l.length) return;
    snap(); l.forEach(e => { e.text = e.text.replace(/\*\*/g, ""); if (!all) e.text = e.text.split("\n").map(x => x.trim() ? m + x.trim() + m : x).join("\n"); }); changed();
  }

  /* ---- the bar for what's selected ---- */
  function each(fn) { snap(); chosen().forEach(fn); changed(); }
  function bar() {
    props.innerHTML = ""; const l = chosen(); if (!l.length || !edit) return;
    const p = mk("div"), is = (...t) => l.filter(e => t.includes(e.type)), solid = is("shape", "note", "container"), wires = is("arrow"), said = is("shape", "note", "text"), sep = () => p.appendChild(mk("i")), keep = b => { b.onmousedown = e => e.preventDefault(); return b; };
    const pick = (label, opts, val, fn) => { const s = mk("select"); s.setAttribute("aria-label", label); s.title = label; opts.forEach(([v, n]) => { const q = mk("option", "", n); q.value = v; s.appendChild(q); }); s.value = val; s.onchange = () => { fn(s.value); root.focus({ preventScroll: true }); }; p.appendChild(s); return s; };
    const dots = (map, names, cur, fn, cls) => Object.keys(map).forEach(c => { const b = mk("button", "wdg-sw" + (cls || "") + (cur === c ? " on" : "")); b.type = "button"; b.style.background = map[c]; b.title = names ? names[c] : c[0].toUpperCase() + c.slice(1); b.setAttribute("aria-label", b.title); b.onclick = () => fn(c); p.appendChild(keep(b)); });
    if (solid.length) { dots(FILL, null, solid[0].color, c => each(e => { if (solid.includes(e)) { e.color = c; delete e.hollow; } })); sep(); }
    else if (wires.length || is("text", "stroke").length) { dots(LINE, LINE_NAME, l[0].color, c => each(e => { if (LINE[e.color] || HEX.test(e.color || "")) e.color = c; }), " line"); sep(); }
    const sh = is("shape"); if (sh.length) pick("Shape", KINDS.map(k => [k, KIND_NAME[k]]), sh[0].kind, v => each(e => { if (e.type === "shape") e.kind = v; }));
    if (solid.length) pick("Outline", [["", "Thin outline"]].concat(Object.keys(LINE).map(k => [k, LINE_NAME[k] + " outline"])), solid[0].stroke && LINE[solid[0].stroke] ? solid[0].stroke : "", v => each(e => { if (solid.includes(e)) { if (v) e.stroke = v; else { delete e.stroke; delete e.hollow; } } }));
    if (said.length) {
      const names = [["small", "Small text"], ["body", "Normal text"], [20, "Bigger text"], ["large", "Large text"], ["title", "Title"]], c = said[0].size || 15; if (!names.some(n => String(n[0]) === String(c))) names.push([c, c === "huge" ? "Huge" : c + " px"]);
      pick("Text size", names, String(c), v => each(e => { if (said.includes(e)) e.size = SIZES[v] ? v : +v; }));
      p.append(keep(btn("B", () => mark("**"), "", "Bold (" + KEY + "+B)"))); p.lastChild.style.fontWeight = 700;
      pick("Text position", [["left", "Left"], ["center", "Centre"], ["right", "Right"]], said[0].textAlign || (said[0].type === "text" ? "left" : "center"), v => each(e => { if (said.includes(e)) { if (v === (e.type === "text" ? "left" : "center")) delete e.textAlign; else e.textAlign = v; } }));
    }
    if (wires.length) {
      pick("Arrow heads", [["end", "One arrow →"], ["both", "Both ways ↔"], ["start", "Backwards ←"], ["none", "Plain line —"]], wires[0].head, v => each(e => { if (e.type === "arrow") e.head = v; }));
      p.append(btn("Dashed", () => { const on = !wires[0].dash; each(e => { if (e.type === "arrow") { if (on) e.dash = true; else delete e.dash; } }); }, wires[0].dash ? "on" : ""));
      if (l.length === 1) { p.append(btn(l[0].label ? "Edit label" : "Add label", () => write(l[0].id))); if (l[0].bends) p.append(btn("Straighten", () => each(e => { delete e.bends; }), "", "Let the arrow find its own way again")); }
    }
    const solids = l.filter(e => e.type !== "arrow");
    if (solids.length > 1) {
      pick("Line up", [["", "Line up…"], ["l", "Left edges"], ["c", "Centres, in a column"], ["r", "Right edges"], ["t", "Top edges"], ["m", "Middles, in a row"], ["b", "Bottom edges"], ["h", "Even gaps across"], ["v", "Even gaps down"]], "", v => {
        if (!v) return; const u = union(solids.map(e => boxOf(e)));
        snap();
        if (v === "h" || v === "v") { const h = v === "h", s = solids.slice().sort((a, b) => h ? a.x - b.x : a.y - b.y), used = s.reduce((n, e) => n + boxOf(e)[h ? "w" : "h"], 0), g = ((h ? u.w : u.h) - used) / (s.length - 1); let at0 = h ? u.x : u.y; s.forEach(e => { const b = boxOf(e); if (h) e.x += at0 - b.x; else e.y += at0 - b.y; at0 += (h ? b.w : b.h) + g; }); }
        else solids.forEach(e => { const b = boxOf(e); if (v === "l") e.x += u.x - b.x; if (v === "r") e.x += u.x + u.w - b.x - b.w; if (v === "c") e.x += u.x + u.w / 2 - b.x - b.w / 2; if (v === "t") e.y += u.y - b.y; if (v === "b") e.y += u.y + u.h - b.y - b.h; if (v === "m") e.y += u.y + u.h / 2 - b.y - b.h / 2; });
        changed();
      });
      const g = solids[0].groups && solids[0].groups.slice(-1)[0], tied = g && solids.every(e => (e.groups || []).includes(g));
      p.append(btn(tied ? "Ungroup" : "Group", () => { const id = uid(); each(e => { if (tied) { e.groups = e.groups.filter(x => x !== g); if (!e.groups.length) delete e.groups; } else e.groups = (e.groups || []).concat(id); }); }));
    }
    sep();
    p.append(btn("To front", () => { snap(); els = els.filter(e => !sel.has(e.id)).concat(l); changed(); }, "", "Bring to the front"), btn("To back", () => { snap(); els = l.concat(els.filter(e => !sel.has(e.id))); changed(); }, "", "Send to the back"),
      btn("Duplicate", twin, "", "Make a copy (" + KEY + "+D)"), btn("🗑", remove, "", "Delete"));
    props.appendChild(p);
  }

  /* ---- mouse, pen and touch ---- */
  const fingers = new Map(); let pinch = null;
  // what an arrow would join if it were dropped here
  function aim(p, not) {
    const u = 1 / V.z;
    for (let i = els.length - 1; i >= 0; i--) {
      const e = els[i]; if (["arrow", "stroke"].includes(e.type) || e.id === not) continue;
      const b = boxOf(e), m = 12 * u; if (p.x < b.x - m || p.x > b.x + b.w + m || p.y < b.y - m || p.y > b.y + b.h + m) continue;
      if (e.type === "container" && p.x > b.x + m && p.x < b.x + b.w - m && p.y > b.y + m && p.y < b.y + b.h - m) continue;   // inside a section, not on its edge
      const [cx, cy] = mid(b), near = [["top", cx, b.y], ["right", b.x + b.w, cy], ["bottom", cx, b.y + b.h], ["left", b.x, cy]].map(q => [q[0], Math.hypot(p.x - q[1], p.y - q[2])]).sort((q, r) => q[1] - r[1])[0];
      return { id: e.id, side: near[1] < 24 * u ? near[0] : undefined };
    }
    return null;
  }
  function down(ev) {
    if (ev.target.closest(".wdg-props,.wdg-zoom,.wdg-in,.wdg-empty button")) return;
    fingers.set(ev.pointerId, ev);
    if (fingers.size === 2) { const [a, b] = [...fingers.values()]; drag = null; guides = []; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: V.z, x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; return; }
    if (typing) endText(); else root.focus({ preventScroll: true });
    try { stage.setPointerCapture(ev.pointerId); } catch (_) { }
    const p = at(ev), T = ev.target, k = T.closest("[data-id]"), id = k && k.getAttribute("data-id"), e = id && get(id), a = { p, sx: ev.clientX, sy: ev.clientY, before: JSON.stringify(els), touch: ev.pointerType === "touch" };
    if (!edit || ev.button === 1 || space) { if (!edit && T.closest("a")) return; ev.preventDefault(); drag = Object.assign(a, { kind: "pan", vx: V.x, vy: V.y }); S0.style.cursor = "grabbing"; return; }
    if (ev.button) return;
    ev.preventDefault();
    const dot = T.closest("[data-dot]"), size = T.closest("[data-size]"), end = T.closest("[data-end]"), leg = T.closest("[data-leg]"), one = sel.size === 1 ? get([...sel][0]) : null;
    if (dot && !tool) { const s = get(dot.getAttribute("data-for")), sd = dot.getAttribute("data-dot"); drag = Object.assign(a, { kind: "wire", src: s.id, side: sd, start: touch(s, boxOf(s), sd, 0) }); return; }
    if (size && one) { drag = Object.assign(a, { kind: "size", h: size.getAttribute("data-size"), id: one.id, b: boxOf(one) }); return; }
    if (end && one) { drag = Object.assign(a, { kind: "end", id: one.id, k: end.getAttribute("data-end") }); return; }
    if (leg && one) { drag = Object.assign(a, { kind: "leg", id: one.id, i: +leg.getAttribute("data-leg"), pts: R.get(one.id).map(q => ({ x: q.x, y: q.y })) }); return; }
    if (tool === "arrow") { const g = aim(p); drag = Object.assign(a, { kind: "wire", src: g && g.id, side: g && g.side, start: g ? (([x, y]) => ({ x, y }))(mid(boxOf(get(g.id)))) : p, armed: true }); return; }
    if (tool) { drag = Object.assign(a, { kind: "new", what: tool }); return; }
    if (e && !(e.type === "container" && !sel.has(id) && T.closest("rect") && !edge(e, p))) {
      const m = mates(id);
      if (ev.shiftKey || ev.metaKey || ev.ctrlKey) { const on = sel.has(id); m.forEach(x => on ? sel.delete(x) : sel.add(x)); }
      else if (!sel.has(id)) sel = new Set(m);
      drag = Object.assign(a, { kind: "move", id }); start(); decorate(); bar(); return;
    }
    if (a.touch) { drag = Object.assign(a, { kind: "pan", vx: V.x, vy: V.y, tap: id || "" }); return; }
    drag = Object.assign(a, { kind: "area", was: ev.shiftKey ? new Set(sel) : new Set(), id });
    if (!ev.shiftKey) sel = new Set(); decorate(); bar();
  }
  const edge = (e, p) => { const m = 10 / V.z; return p.x < e.x + m || p.x > e.x + e.w - m || p.y < e.y + m || p.y > e.y + e.h - m; };
  function start() {                                    // what moves: the selection, and whatever stands inside a selected section
    const m = new Set(sel); chosen().filter(e => e.type === "container").forEach(c => els.forEach(e => { if (e.type === "arrow") return; const b = boxOf(e); if (b.x >= c.x && b.y >= c.y && b.x + b.w <= c.x + c.w && b.y + b.h <= c.y + c.h) m.add(e.id); }));
    drag.on = els.filter(e => m.has(e.id)).map(e => ({ id: e.id, x: e.x, y: e.y, from: e.from, to: e.to }));
    drag.box = union(els.filter(e => m.has(e.id) && e.type !== "arrow").map(e => boxOf(e))); drag.rest = els.filter(e => !m.has(e.id) && !["arrow", "stroke"].includes(e.type)).map(e => boxOf(e));
  }
  function stick(dx, dy) {                              // line up with neighbours, else keep to a grid of 10
    const b = drag.box, lim = 6 / V.z; guides = []; if (!b) return [dx, dy];
    const pull = (d, lo, len, k, n) => {
      let best = null; const mine = [lo + d, lo + d + len / 2, lo + d + len];
      drag.rest.forEach(q => [q[k], q[k] + q[n] / 2, q[k] + q[n]].forEach((t, i) => mine.forEach((v, j) => { if ((i === 1) !== (j === 1)) return; const g = t - v; if (Math.abs(g) < lim && (!best || Math.abs(g) < Math.abs(best.g))) best = { g, t, q }; })));
      return best;
    };
    const X = pull(dx, b.x, b.w, "x", "w"), Y = pull(dy, b.y, b.h, "y", "h");
    dx = X ? dx + X.g : Math.round(dx / 10) * 10; dy = Y ? dy + Y.g : Math.round(dy / 10) * 10;
    if (X) guides.push([X.t, Math.min(X.q.y, b.y + dy), "L", X.t, Math.max(X.q.y + X.q.h, b.y + dy + b.h)]); if (Y) guides.push([Math.min(Y.q.x, b.x + dx), Y.t, "L", Math.max(Y.q.x + Y.q.w, b.x + dx + b.w), Y.t]);
    return [dx, dy];
  }
  function move(ev) {
    if (fingers.has(ev.pointerId)) fingers.set(ev.pointerId, ev);
    if (pinch) { if (fingers.size < 2) return; const [a, b] = [...fingers.values()], r = stage.getBoundingClientRect(), x = (a.clientX + b.clientX) / 2, y = (a.clientY + b.clientY) / 2; V.x += x - pinch.x; V.y += y - pinch.y; pinch.x = x; pinch.y = y; zoomTo(pinch.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d, x - r.left, y - r.top); return; }
    const p = at(ev);
    if (!drag) {                                        // hovering: show the dots, and keep them while the mouse goes to one
      if (!edit || tool || typing) return;
      const k = ev.target.closest && ev.target.closest("[data-id]"), e = k && get(k.getAttribute("data-id")); let now = e && !["arrow", "stroke"].includes(e.type) && (e.type !== "container" || edge(e, p)) ? e.id : null;
      if (!now && over && get(over)) { const b = boxOf(get(over)), m = 34 / V.z; if (p.x > b.x - m && p.x < b.x + b.w + m && p.y > b.y - m && p.y < b.y + b.h + m) now = over; }
      if (now !== over) { over = now; decorate(); } return;
    }
    if (!drag.far && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 4) return;
    drag.far = true;
    const dx = p.x - drag.p.x, dy = p.y - drag.p.y, e = drag.id && get(drag.id);
    if (drag.kind === "pan") { V.x = drag.vx + ev.clientX - drag.sx; V.y = drag.vy + ev.clientY - drag.sy; look(); return; }
    if (drag.kind === "move") {
      const [x, y] = ev.altKey ? [dx, dy] : stick(dx, dy);
      drag.on.forEach(m => { const q = get(m.id); if (!q) return; if (q.type === "arrow") ["from", "to"].forEach(k => { if (Array.isArray(m[k])) q[k] = [m[k][0] + x, m[k][1] + y]; }); else { q.x = r1(m.x + x); q.y = r1(m.y + y); } }); paint(); return;
    }
    if (drag.kind === "size") {
      const b = drag.b, h = drag.h, g = v => ev.altKey ? Math.round(v) : Math.round(v / 10) * 10, L = /w/.test(h), T = /n/.test(h), min = 30;
      if (e.type === "text") { e.wrap = Math.max(40, g(b.w + dx)); paint(); return; }
      let w = Math.max(min, L ? b.x + b.w - g(b.x + dx) : g(b.x + b.w + dx) - b.x), H = Math.max(min, T ? b.y + b.h - g(b.y + dy) : g(b.y + b.h + dy) - b.y);
      if (e.type === "image" || ev.shiftKey) { const k = Math.max(w / b.w, H / b.h); w = b.w * k; H = b.h * k; }
      e.w = r1(w); e.h = r1(H); e.x = r1(L ? b.x + b.w - w : b.x); e.y = r1(T ? b.y + b.h - H : b.y); paint(); return;
    }
    if (drag.kind === "wire") { drag.goal = aim(p, drag.src); drag.wire = [drag.start, p]; decorate(); return; }
    if (drag.kind === "end") { const other = e[drag.k === "from" ? "to" : "from"]; drag.goal = aim(p, Array.isArray(other) ? null : other); delete e.bends; delete e[drag.k + "Side"]; if (drag.goal) { e[drag.k] = drag.goal.id; if (drag.goal.side) e[drag.k + "Side"] = drag.goal.side; } else e[drag.k] = [Math.round(p.x), Math.round(p.y)]; paint(); return; }
    if (drag.kind === "leg") {                          // write the whole route down, with this leg where the mouse is
      const q = drag.pts, n = q.length - 1, up = Math.abs(q[0].x - q[1].x) < 0.6, B = v => Array.isArray(v) ? v : mid(boxOf(get(v))), a = B(e.from), z = B(e.to), out = [up ? "v" : "h"];
      for (let i = 1; i < n - 1; i++) { const v = up === (i % 2 === 0), c = i - 1 < Math.ceil((n - 2) / 2) ? a : z, val = i === drag.i ? Math.round((v ? p.x : p.y) / 5) * 5 : (v ? q[i].x : q[i].y); out.push(r1(val - c[v ? 0 : 1])); }
      e.bends = out; paint(); return;
    }
    const q = { x: Math.min(p.x, drag.p.x), y: Math.min(p.y, drag.p.y), w: Math.abs(dx), h: Math.abs(dy) }; drag.rect = q;
    if (drag.kind === "area") { sel = new Set(drag.was); els.forEach(x => { let b = x.type === "arrow" ? null : boxOf(x); if (x.type === "arrow") { const r = R.get(x.id); if (!r) return; b = union(r.map(t => ({ x: t.x, y: t.y, w: 0, h: 0 }))); } if (b.x >= q.x && b.y >= q.y && b.x + b.w <= q.x + q.w && b.y + b.h <= q.y + q.h) sel.add(x.id); }); }
    decorate();
  }
  function up(ev) {
    fingers.delete(ev.pointerId); if (pinch) { if (!fingers.size) pinch = null; return; }
    const d = drag; if (!d) return; drag = null; guides = [];
    if (ev.type === "pointercancel") { els = JSON.parse(d.before); paint(); bar(); return; }
    const p = at(ev), tap = !d.far, twice = tap && lastTap && Date.now() - lastTap.t < 400 && Math.hypot(ev.clientX - lastTap.x, ev.clientY - lastTap.y) < 8;
    lastTap = tap && !twice ? { t: Date.now(), x: ev.clientX, y: ev.clientY } : null;
    if (d.kind === "pan") { S0.style.cursor = edit ? "default" : "grab"; if (!edit) return; if (tap) { sel = d.tap ? new Set([d.tap]) : new Set(); if (twice) { sel.clear(); place("rounded", p); return; } } decorate(); bar(); return; }
    if (d.kind === "wire") {
      if (d.goal && d.goal.id !== d.src) { undo.push(d.before); redo = []; const a = { id: uid(), type: "arrow", from: d.src || [Math.round(d.start.x), Math.round(d.start.y)], to: d.goal.id, head: "end", color: "ink" }; if (d.side) a.fromSide = d.side; if (d.goal.side) a.toSide = d.goal.side; els.push(a); sel = new Set([a.id]); arm(null); changed(); }
      else if (d.armed && d.far) { undo.push(d.before); redo = []; const a = { id: uid(), type: "arrow", from: d.src || [Math.round(d.start.x), Math.round(d.start.y)], to: [Math.round(p.x), Math.round(p.y)], head: "end", color: "ink" }; els.push(a); sel = new Set([a.id]); arm(null); changed(); }
      else if (!d.armed) next(get(d.src), d.side, d.far ? p : null); else decorate();
      return;
    }
    if (d.kind === "new") { const q = d.rect; if (q && q.w > 24 && q.h > 16) place(d.what, q, Math.round(q.w / 10) * 10, Math.round(q.h / 10) * 10); else place(d.what, p); return; }
    if (d.kind === "area") {
      if (twice && !d.id) { place("rounded", p); return; }
      if (tap && d.id) { sel = new Set([d.id]); if (twice) { sel.clear(); place("rounded", p); return; } }   // the inside of a section
      decorate(); bar(); return;
    }
    if (twice && d.id) { sel = new Set([d.id]); write(d.id); bar(); return; }
    if (JSON.stringify(els) !== d.before) { undo.push(d.before); redo = []; changed(); } else { decorate(); bar(); }
  }
  stage.addEventListener("pointerdown", down); stage.addEventListener("pointermove", move); stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  stage.addEventListener("click", e => { if (edit && e.target.closest("a")) e.preventDefault(); });   // links work in the document, not while drawing

  /* ---- keys and the clipboard ---- */
  const busy = e => !!document.querySelector(".wdg-ov") || (e.target.closest && e.target.closest("input,textarea,select"));
  function keys(e) {
    if (document.querySelector(".wdg-ov")) return;
    const K = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); e.stopPropagation();
    if (typing && e.target === typing.t) { if (k === "escape" || (K && k === "enter")) { e.preventDefault(); endText(); } else if (K && k === "b") { e.preventDefault(); mark("**"); } return; }
    if (e.target.tagName === "SELECT" || (e.target.tagName === "BUTTON" && (k === "enter" || k === " ") && !K)) return;
    if (k === "escape") { e.preventDefault(); if (tool) arm(null); else if (sel.size) { sel.clear(); decorate(); bar(); } else if (!edit) close(); return; }
    if (!edit) return;
    if (k === " ") { e.preventDefault(); space = true; S0.style.cursor = "grab"; return; }
    if (K && k === "z") { e.preventDefault(); if (e.shiftKey) step(redo, undo); else step(undo, redo); return; }
    if (K && k === "y") { e.preventDefault(); step(redo, undo); return; }
    if (K && k === "a") { e.preventDefault(); sel = new Set(els.map(x => x.id)); decorate(); bar(); return; }
    if (K && k === "d") { e.preventDefault(); twin(); return; }
    if (K && k === "b") { e.preventDefault(); mark("**"); return; }
    if (K && k === "s") { e.preventDefault(); flush(); return; }
    if (k === "delete" || k === "backspace") { e.preventDefault(); remove(); return; }
    if ((k === "enter" || k === "f2") && sel.size === 1) { e.preventDefault(); write([...sel][0]); return; }
    const go = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    if (go && sel.size) { e.preventDefault(); const s = e.shiftKey ? 1 : 10; each(x => { if (x.type !== "arrow") { x.x += go[0] * s; x.y += go[1] * s; } }); }
  }
  function keyUp(e) { if (e.key === " " && space) { space = false; S0.style.cursor = tool ? "crosshair" : "default"; } }
  function clip(e) {
    if (busy(e) || !edit) return;
    if (e.type !== "paste") {
      const l = pickUp(); if (!l.length) return; e.preventDefault(); e.stopPropagation();
      const w = words({ els: l }), by = new TextEncoder().encode(JSON.stringify({ appifact: 1, kind: "whiteboard-elements", data: l })); let b = ""; for (let i = 0; i < by.length; i += 8192) b += String.fromCharCode.apply(null, by.subarray(i, i + 8192));
      e.clipboardData.setData("text/plain", w || "Diagram"); e.clipboardData.setData("text/html", `<span data-appifact-object="${btoa(b)}">${esc(w)}</span>`); if (e.type === "cut") remove(); return;
    }
    e.preventDefault(); e.stopPropagation();
    const c = e.clipboardData, html = c.getData("text/html"), text = c.getData("text/plain").trim(), f = [...(c.files || [])].find(x => /^image\//.test(x.type));
    if (f && !isBoard(html)) { fileEl(f, x => x ? add([x]) : say("That picture couldn't be read")); return; }
    const r = read(html, text); if (!r) return;
    if (r.els) { add(r.els, !els.length); if (r.note) say(r.note); return; }
    if (r.svg || isBoard(html) || /^(```|[[{]|https?:\/\/(www\.)?claude\.)/.test(text)) { if (r.error) say(r.error); else imageEl("data:image/svg+xml;charset=utf-8," + encodeURIComponent(r.svg), x => x ? add([x]) : say("That picture couldn't be read")); return; }
    add([{ id: uid(), type: "text", x: 0, y: 0, text: text.slice(0, 4000), size: "body", ...(text.length > 60 ? { wrap: 420 } : {}) }]);   // plain words
  }
  document.addEventListener("keydown", keys, true); document.addEventListener("keyup", keyUp, true); ["copy", "cut", "paste"].forEach(t => document.addEventListener(t, clip, true));
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { if (typing) typing.put(); }) : null; if (ro) ro.observe(stage);

  function close() {
    if (shut !== close) return; endText(); flush(); shut = null;
    document.removeEventListener("keydown", keys, true); document.removeEventListener("keyup", keyUp, true); ["copy", "cut", "paste"].forEach(t => document.removeEventListener(t, clip, true)); if (ro) ro.disconnect();
    root.remove(); if (back && back.isConnected && back.focus) back.focus({ preventScroll: true }); if (o.onClose) o.onClose(payload());
  }
  shut = close; document.body.appendChild(root); arm(null); paint(); bar(); fitAll(); root.focus({ preventScroll: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (shut === close) paint(); });
}

window.WDia = { svg, words, png, gallery, importer, read, isBoard, ready, clean: cleanEls, open, close: () => { if (shut) shut(); }, templates: TEMPLATES, prompt: PROMPT };
})();
