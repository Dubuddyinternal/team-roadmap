/* Our Wiki: the front page (the page a document is found on; writing one is wiki-docs.js).

   It works like the home of Google Docs: a big search, "New", a row to start a document from a template, and the
   documents of a section as cards with a small picture of the page, or as a list. Everything that can be done with a
   document is in its ⋮ menu. While searching, a line of the text where the words were found is shown.

   What is shown is decided in index.html (dlVisible, dlView, dlFilter, dlDept, dlCanSee, dlCanEdit); this file draws it.
   Uses from index.html: DOCLIB, DL_SECTIONS, dl… helpers, dlOpenDialog, dlSave, dlPlay, ppMemName, mtEsc, toast.
   From wiki-docs.js: WD.icon, WD.menu, WD.pop, WD.clean, WD.when, WD.templates. */
(function () {
"use strict";
var $id = function (id) { return document.getElementById(id); };
function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function btn(cls, html, tip, fn) { var b = el("button", cls); b.type = "button"; b.innerHTML = html; if (tip) { b.setAttribute("aria-label", tip); b.setAttribute("data-tip", tip); } b.onclick = fn; return b; }

var CSS = "\
#dl-page{background:#F7F8FA;color:#1F1F1F;font-family:var(--sans)}\
#dl-page button:focus-visible,#dl-page a:focus-visible{outline:2px solid var(--indigo);outline-offset:2px}\
.wh-top{position:sticky;top:0;z-index:6;display:grid;grid-template-columns:236px minmax(0,1fr) 236px;align-items:center;gap:20px;padding:10px 20px 10px 10px;background:#fff;border-bottom:1px solid #E6E8EB}\
.wh-brand{display:flex;align-items:center;gap:10px;min-width:0}.wh-brand h1{font:500 20px/1.2 var(--sans);margin:0;white-space:nowrap}\
.wh-q{display:flex;align-items:center;gap:12px;width:100%;max-width:760px;box-sizing:border-box;margin:0 auto;height:50px;padding:0 10px 0 18px;background:#EBEFF5;border:1px solid transparent;border-radius:99px;cursor:text;color:#5F6368}\
.wh-q:hover{background:#E6EAF1}.wh-q:focus-within{background:#fff;border-color:#D5DAE1;box-shadow:0 2px 10px rgba(32,33,36,.14)}\
.wh-q input{flex:1;min-width:0;height:100%;border:0;outline:none;background:none;padding:0;font:400 16.5px var(--sans);color:#1F1F1F;text-overflow:ellipsis}.wh-q input::placeholder{color:#5F6368}\
.wh-q .wd-ib{width:34px;height:34px}\
.wh-body{display:grid;grid-template-columns:236px minmax(0,1fr);gap:28px;max-width:1500px;margin:0 auto;padding:20px 28px 90px 14px;align-items:start}\
.wh-side{position:sticky;top:91px}\
.wh-new{display:inline-flex;align-items:center;gap:10px;border:none;border-radius:16px;background:var(--indigo);color:#fff;padding:15px 24px 15px 17px;font:600 15px var(--sans);cursor:pointer;margin:0 0 18px 4px;box-shadow:0 1px 3px rgba(32,33,36,.2)}.wh-new:hover{filter:brightness(.95);box-shadow:0 3px 10px rgba(32,33,36,.22)}.wh-new .wd-i{width:22px;height:22px;stroke-width:2.2}\
.wh-nav{display:flex;flex-direction:column;gap:2px}\
.wh-ni{display:flex;align-items:center;gap:12px;width:100%;border:none;background:none;border-radius:99px;padding:9px 14px;font:500 14px var(--sans);color:#3C4043;text-align:left;cursor:pointer;white-space:nowrap}.wh-ni:hover{background:#ECEEF1}.wh-ni.on{background:#FBDCCB;color:#8A330D;font-weight:600}.wh-ni b{margin-left:auto;font-weight:500;font-size:12.5px;opacity:.75}.wh-ni.warn b{color:#A15C00;opacity:1;font-weight:700}\
.wh-nav hr{width:calc(100% - 28px);border:none;border-top:1px solid #DFE2E7;margin:10px 14px}\
#dl-page .dl-vhead{margin:4px 0 18px}#dl-page .dl-vhead h2{font:600 24px/1.25 var(--sans);letter-spacing:-.01em;margin:0 0 4px}#dl-page .dl-vhead p{margin:0;font-size:14px;color:#5F6368}\
.wh-start{background:#ECEFF4;border-radius:14px;padding:14px 18px 16px;margin-bottom:22px}.wh-start h3{font:500 14.5px var(--sans);margin:0 0 11px;color:#3C4043}\
.wh-tpls{display:flex;align-items:flex-start;gap:16px;overflow-x:auto;padding:2px 2px 4px;margin:-2px}\
.wh-tpl{flex:0 0 128px;border:none;background:none;padding:0;text-align:left;cursor:pointer;font:500 13px/1.3 var(--sans);color:#1F1F1F}.wh-tpl>span{display:block;position:relative;height:104px;background:#fff;border:1px solid #D8DCE2;border-radius:7px;overflow:hidden;margin-bottom:8px}.wh-tpl:hover>span{border-color:var(--indigo)}.wh-tpl>span>.wd-i{position:absolute;inset:0;margin:auto;width:42px;height:42px;stroke-width:1.5;color:var(--indigo)}\
.wh-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}\
.wh-seg{display:flex;gap:6px}.wh-seg button,.wh-dept{height:34px;border:1px solid #CDD2D9;background:#fff;border-radius:9px;padding:0 13px;font:500 13.5px var(--sans);color:#3C4043;cursor:pointer;white-space:nowrap}.wh-seg button:hover,.wh-dept:hover{background:#F0F2F5}.wh-seg button.on{background:#FBDCCB;border-color:#FBDCCB;color:#8A330D;font-weight:600}.wh-dept{max-width:230px;padding:0 8px}.wh-dept.on{border-color:var(--indigo)}\
.wh-n{margin-left:auto;font-size:13px;color:#5F6368}.wh-vw{display:flex;border:1px solid #CDD2D9;border-radius:9px;background:#fff}.wh-vw button{width:38px;height:32px;border:none;background:none;border-radius:8px;display:grid;place-items:center;color:#5F6368;cursor:pointer;position:relative}.wh-vw button.on{background:#FBDCCB;color:#8A330D}\
.wh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(236px,1fr));gap:18px}\
.wh-card{position:relative;display:flex;flex-direction:column;background:#fff;border:1px solid #DDE1E6;border-radius:12px;overflow:hidden}.wh-card:hover{border-color:var(--indigo);box-shadow:0 2px 10px rgba(32,33,36,.1)}\
.wh-pv{position:relative;height:196px;overflow:hidden;border-bottom:1px solid #E9ECF0;background:#fff}\
.wh-pg{position:absolute;left:0;top:0;width:640px;box-sizing:border-box;padding:44px 52px;transform-origin:0 0;transform:scale(var(--k,.4));pointer-events:none;user-select:none}\
.wh-big{position:absolute;inset:0;display:grid;place-items:center;align-content:center;gap:9px;font:600 13.5px var(--sans)}.wh-big span{width:62px;height:62px;border-radius:17px;display:grid;place-items:center;color:#fff}.wh-big .wd-i{width:32px;height:32px}\
.wh-ft{display:flex;gap:10px;padding:12px 6px 0 13px}.wh-ic{width:24px;height:24px;border-radius:6px;display:grid;place-items:center;color:#fff;flex:none}.wh-ic .wd-i{width:15px;height:15px;stroke-width:2.1}\
.wh-tx{flex:1;min-width:0}.wh-tx .wh-t{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\
.wh-t{border:none;background:none;padding:0;margin:0;font:600 14.5px/1.35 var(--sans);color:#1F1F1F;text-align:left;text-decoration:none;cursor:pointer;overflow-wrap:anywhere}.wh-t:after{content:\"\";position:absolute;inset:0;border-radius:inherit}#dl-page .wh-t:focus-visible{outline:none}.wh-t:focus-visible:after{outline:2px solid var(--indigo);outline-offset:-2px}\
.wh-why{font-size:13px;line-height:1.4;color:#5F6368;margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}\
.wh-by{display:flex;align-items:center;gap:7px;margin-top:auto;padding:11px 13px 12px;font-size:12.5px;color:#5F6368;min-width:0}.wh-by>span:nth-child(2){overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\
.wh-av{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font:600 11px var(--sans);flex:none;color:#3C4043}\
.wh-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}.wh-tags:empty{display:none}\
.wh-tag{position:relative;z-index:1;display:inline-flex;align-items:center;gap:4px;border:none;border-radius:6px;padding:3px 7px;font:600 11.5px/1.2 var(--sans);background:#EDF0F3;color:#474C52}button.wh-tag{cursor:pointer}button.wh-tag:hover{background:#DFE3E8}.wh-tag .wd-i{width:13px;height:13px;stroke-width:2.2}.wh-tag.ok{background:#DDF3E6;color:#14663F}.wh-tag.old{background:#FFF0C7;color:#7A4B00}\
.wh-more{position:relative;z-index:2;width:32px;height:32px;margin-top:-5px;flex:none;border:none;background:none;border-radius:50%;display:grid;place-items:center;color:#5F6368;cursor:pointer}.wh-more .wd-i{stroke-width:3}.wh-more:hover{background:#E9ECF0;color:#1F1F1F}\
.wh-list{background:#fff;border:1px solid #DDE1E6;border-radius:12px;overflow:hidden}\
.wh-row,.wh-lh{display:grid;grid-template-columns:minmax(0,1fr) 170px 140px 130px 36px;gap:16px;align-items:center;padding:11px 10px 11px 16px}.wh-lh{font:600 12.5px var(--sans);color:#5F6368;padding-top:10px;padding-bottom:10px;border-bottom:1px solid #E6E8EB}\
.wh-row{position:relative;border-bottom:1px solid #EEF0F2}.wh-row:last-child{border-bottom:none}.wh-row:hover{background:#F6F7F9}.wh-row .wh-more{margin:0}.wh-row .wh-n1{display:flex;gap:13px;min-width:0}.wh-row .wh-ic{width:28px;height:28px;margin-top:1px}.wh-row .wh-ic .wd-i{width:17px;height:17px}.wh-row .wh-why{-webkit-line-clamp:1}.wh-row.found .wh-why{-webkit-line-clamp:2}\
.wh-c{font-size:13.5px;color:#5F6368;display:flex;align-items:center;gap:8px;min-width:0;white-space:nowrap}.wh-c .wd-i{width:16px;height:16px}.wh-c span:last-child{overflow:hidden;text-overflow:ellipsis}.wh-lm{display:none;font-size:12.5px;color:#5F6368;margin-top:4px}\
#dl-page mark{background:#FFE58A;color:inherit;border-radius:3px;padding:0 1px}\
.wh-none{text-align:center;padding:52px 20px;color:#5F6368;font-size:14.5px}.wh-none>.wd-i{width:46px;height:46px;stroke-width:1.3;margin:0 auto 12px;color:#9AA0A6}.wh-none b{display:block;font:600 16.5px var(--sans);color:#1F1F1F;margin-bottom:5px}.wh-none div{display:flex;justify-content:center;gap:10px;margin-top:18px}.wh-none button{border:1px solid #CDD2D9;background:#fff;border-radius:99px;padding:9px 18px;font:600 13.5px var(--sans);color:#3C4043;cursor:pointer}.wh-none button.pri{background:var(--indigo);border-color:var(--indigo);color:#fff}\
@media(max-width:1100px){.wh-top{grid-template-columns:auto minmax(0,1fr)}.wh-row,.wh-lh{grid-template-columns:minmax(0,1fr) 150px 130px 36px}.wh-acc{display:none}}\
@media(max-width:820px){.wh-top{gap:10px;padding:8px 12px 10px 6px}.wh-brand .wd-logo,.wh-brand h1{display:none}.wh-q{height:46px;padding-left:14px;gap:9px}.wh-q input{font-size:16px}\
.wh-body{display:block;padding:12px 14px 100px}.wh-side{position:static;margin-bottom:16px}.wh-nav{flex-direction:row;overflow-x:auto;margin:0 -14px;padding:2px 14px}.wh-nav hr{display:none}.wh-ni{width:auto;flex:none;background:#ECEEF1;padding:8px 14px;gap:8px}.wh-new{position:fixed;right:18px;bottom:20px;z-index:7;margin:0;box-shadow:0 4px 16px rgba(32,33,36,.3)}\
.wh-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.wh-pv{height:130px}.wh-ft{padding:10px 2px 0 10px;gap:8px}.wh-card .wh-ic{display:none}.wh-card .wh-why{display:none}.wh-by{padding:8px 10px 10px}.wh-n{display:none}.wh-vw{margin-left:auto}\
.wh-lh{display:none}.wh-row{grid-template-columns:minmax(0,1fr) 36px}.wh-row .wh-c{display:none}.wh-lm{display:block}.wh-start{padding:12px 14px}.wh-tpl{flex-basis:108px}.wh-tpl>span{height:88px}}";

/* ---------------------------------------------------------- words and pictures for one document */
var KIND_ICON = { Doc: "list", Sheet: "table", Slides: "slides", Form: "check", Loom: "play", Video: "play", Drive: "folder", Notion: "list", Figma: "diagram", Wiki: "list", Code: "code", PDF: "list", Link: "link" };
var KIND_NAME = { Doc: "Google Doc", Sheet: "Google Sheet", Slides: "Google Slides", Form: "Google Form", Loom: "Loom video", Video: "YouTube video", Drive: "Drive file", Notion: "Notion page", Figma: "Figma file", Wiki: "Confluence page", Code: "GitHub", PDF: "PDF", Link: "Link" };
function kind(l) { if (l.kind === "page") return l.fmt === "diagram" ? { n: "Diagram", i: "diagram", c: "#7C5CBF" } : { n: "Document", i: "list", c: "#E8622B" }; var k = dlKind(l.url); return { n: KIND_NAME[k[0]], i: KIND_ICON[k[0]], c: k[1] }; }
function mine(l) { return (l.owner || l.by) === dlMe(); }
function ownerName(l) { var o = l.owner || l.by; return mine(l) ? "You" : o ? ppMemName(o) : "No owner"; }
var SOFT = ["#FBDCCB", "#D9E8FB", "#DDF3E6", "#EADFFA", "#FFF0C7", "#FBDDE7", "#D5F0F0"];
function face(l) { var o = l.owner || l.by || "?", h = 0; for (var i = 0; i < o.length; i++) h = (h * 31 + o.charCodeAt(i)) >>> 0; var a = el("span", "wh-av", (ppMemName(o) || "?").charAt(0).toUpperCase()); a.style.background = SOFT[h % SOFT.length]; a.setAttribute("aria-hidden", "true"); return a; }
function edited(l) { return l.updated ? "Edited " + WD.when(l.updated) : "Added " + WD.when(l.at); }
function access(l) { return l.access === "me" ? ["lock", mine(l) || l.by === dlMe() ? "Only you" : "Only the owner"] : l.access === "people" ? ["share", l.people.length + (l.people.length === 1 ? " person" : " people")] : ["globe", "Everyone"]; }
function icon(l) { var k = kind(l), s = el("span", "wh-ic"); s.style.background = k.c; s.title = k.n; s.innerHTML = WD.icon(k.i); return s; }
function openIt(l) { if (l.kind === "page") WD.open(l.id); else if (dlEmbedUrl(l.url)) dlPlay(l); else window.open(l.url, "_blank", "noopener"); }
function marked(node, text, q) {        // the words searched for stand out
  var low = text.toLowerCase(), i = 0, at; if (q && low.length === text.length) while ((at = low.indexOf(q, i)) >= 0) { if (at > i) node.append(text.slice(i, at)); node.appendChild(el("mark", "", text.slice(at, at + q.length))); i = at + q.length; }
  node.append(text.slice(i)); return node;
}
function titleOf(l, q) {                // the whole card is its click area
  var t; if (l.kind === "page" || dlEmbedUrl(l.url)) { t = el("button", "wh-t dl-title"); t.type = "button"; t.onclick = function () { openIt(l); }; }
  else { t = el("a", "wh-t dl-title"); t.href = l.url; t.target = "_blank"; t.rel = "noopener noreferrer"; }
  return marked(t, l.title, q);
}
function whyOf(l, q) {                  // why it exists; in a search, where the words stand in the text
  var text = l.why || "", body = (l.text || "").replace(/\s+/g, " "), at = q ? body.toLowerCase().indexOf(q) : -1;
  if (at >= 0 && (l.title + " " + text).toLowerCase().indexOf(q) < 0) { var a = Math.max(0, at - 50); if (a) a = body.indexOf(" ", a) + 1; if (a > at) a = at; text = (a ? "\u2026" : "") + body.slice(a, at + q.length + 110) + (body.length > at + q.length + 110 ? "\u2026" : ""); }
  var w = el("div", "wh-why"); if (!text) return null; w.title = l.why ? "Why this exists: " + l.why : ""; return marked(w, text, q);
}
function tagsOf(l, everywhere) {
  var w = el("div", "wh-tags"), T = function (cls, ic, txt, tip) { var s = el("span", "wh-tag " + cls); s.innerHTML = (ic ? WD.icon(ic) : "") + "<span></span>"; s.lastChild.textContent = txt; if (tip) s.title = tip; w.appendChild(s); return s; };
  if (l.official) T("ok", "tick", "Official", "This is how we work");
  if (dlIsStale(l)) T("old", "clock", "May be outdated", "Last reviewed " + (l.reviewed || "never"));
  if (everywhere) T("", "", dlSec(l.section)[2]);
  var u = dlUnit(l.unit); if (u) { if (dlCanEdit(l)) { var b = btn("wh-tag", "", "", function () { pickDept(l, b); }); b.textContent = u.name; b.title = u.path + " \u2014 click to change"; w.appendChild(b); } else T("", "", u.name, u.path); }
  if ((l.cat || "").trim()) T("", "", l.cat.trim());
  return w;
}
function more(l) { var b = btn("wh-more", WD.icon("more"), "", function () { menuFor(l, b); }); b.setAttribute("aria-label", "What you can do with \u201C" + l.title + "\u201D"); b.setAttribute("aria-haspopup", "menu"); return b; }

/* ---------------------------------------------------------- the small picture of a page */
var CLEAN = {}, seer = null;
function pageHtml(key, html) {          // the start of the document, cleaned; kept until the text changes
  var c = CLEAN[key]; if (c && c.src === html) return c.out;
  var d = new DOMParser().parseFromString(html, "text/html").body; while (d.childNodes.length > 24) d.removeChild(d.lastChild);
  return (CLEAN[key] = { src: html, out: WD.clean(d.innerHTML, true) }).out;
}
function drawPage(box, key, html, diagrams) {
  var pg = el("div", "wh-pg wd-view"); pg.innerHTML = pageHtml(key, html || ""); pg.setAttribute("inert", ""); pg.setAttribute("aria-hidden", "true");
  Array.prototype.forEach.call(pg.querySelectorAll("figure.wd-dia"), function (f) { var d = diagrams && diagrams[f.getAttribute("data-dia")]; if (!d || !d.els || !d.els.length || !window.WDia) { f.remove(); return; } f.textContent = ""; var r = f.appendChild(el("div")).attachShadow({ mode: "open" }); r.innerHTML = "<style>svg{display:block;width:100%;height:auto}</style>" + WDia.svg(d); });
  box.insertBefore(pg, box.firstChild); fit(box);
}
function fit(box) { if (box.clientWidth) box.style.setProperty("--k", box.clientWidth / 640); }
function later(box, draw) {             // drawn when it comes near the screen
  if (!("IntersectionObserver" in window)) { setTimeout(draw, 0); return; }
  if (!seer) seer = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && e.target._draw) { var f = e.target._draw; e.target._draw = null; seer.unobserve(e.target); f(); } }); }, { root: $id("dl-page"), rootMargin: "400px 200px" });
  box._draw = draw; seer.observe(box);
}
window.addEventListener("resize", function () { Array.prototype.forEach.call(document.querySelectorAll("#dl-page .wh-pv,#dl-page .wh-tpl>span"), fit); });

/* ---------------------------------------------------------- the ⋮ menu */
function saveAnd(msg) { dlSave(); renderDocLib(); if (msg) toast(msg); }
function menuFor(l, b) {
  var page = l.kind === "page", can = dlCanEdit(l), link = page ? WD.link(l.id) : l.url, vid = !page && dlEmbedUrl(l.url);
  WD.menu(b, [
    page ? [can ? "edit" : "list", can ? "Open and edit" : "Open", function () { openIt(l); }] : vid ? ["play", "Play it here", function () { openIt(l); }] : ["open", "Open in a new tab", function () { openIt(l); }],
    ["link", "Copy link", function () { try { navigator.clipboard.writeText(link); toast("Link copied"); } catch (_) { window.prompt("Copy this link:", link); } }],
    page && dlMe() ? ["copy", "Make a copy", function () { copyOf(l); }] : 0,
    can ? null : 0,
    can ? ["pen", "Rename", function () { rename(l, b); }] : 0,
    can ? ["share", "Details and sharing", function () { dlOpenDialog(l.id); }] : 0,
    can ? ["folder", "Move to another section", function () { pickSection(l, b); }] : 0,
    can && dlUnits().length ? ["team", "Department", function () { pickDept(l, b); }] : 0,
    can ? ["tick", "Mark as reviewed", function () { l.reviewed = dlToday(); l.reviewedBy = dlMe(); saveAnd("Marked as reviewed"); }, "", "Last: " + (l.reviewed ? WD.when(l.reviewed) : "never")] : 0,
    can ? null : 0,
    can ? ["trash", page ? "Delete" : "Remove from the wiki", function () { remove(l, b); }, "x"] : 0
  ].filter(function (x) { return x !== 0; }));
}
function pickSection(l, b) { WD.menu(b, DL_SECTIONS.map(function (s) { return [s[0] === l.section ? "tick" : "", s[2], function () { if (s[0] === l.section) return; l.section = s[0]; saveAnd("Moved to " + s[2]); }]; })); }
function pickDept(l, b) { WD.menu(b, [[l.unit ? "" : "tick", "Whole company", function () { delete l.unit; saveAnd(); }]].concat(dlUnits().map(function (u) { return [u.id === l.unit ? "tick" : "", u.path, function () { l.unit = u.id; saveAnd(); }]; }))); }
function copyOf(l) {
  var n = JSON.parse(JSON.stringify(l)), me = dlMe(), d = dlToday(); n.id = "dl-" + Math.random().toString(36).slice(2, 9); n.title = "Copy of " + l.title; n.by = n.owner = n.editedBy = n.reviewedBy = me; n.at = n.updated = n.reviewed = d; n.official = false;
  DOCLIB.links.push(n); saveAnd("Copy made");
}
function form(b, words, input, yes, cls, done) {        // a small question under the ⋮
  var f = el("form", "wd-lf"), d = el("div"), no = el("button", "", "Cancel"), ok = el("button", "pri" + (cls ? " " + cls : ""), yes); no.type = "button"; no.onclick = function () { WD.closePop(); };
  if (words) f.appendChild(el("p", "wd-say", words)); if (input) f.appendChild(input); d.append(no, ok); f.appendChild(d);
  f.onsubmit = function (e) { e.preventDefault(); done(); }; f.onkeydown = function (e) { if (e.key === "Escape") { e.stopPropagation(); WD.closePop(); b.focus(); } }; WD.pop(b, f); (input || ok).focus();
}
function rename(l, b) { var i = el("input"); i.value = l.title; i.setAttribute("aria-label", "Title"); form(b, "", i, "Rename", "", function () { var t = i.value.trim(); if (!t) { i.focus(); return; } WD.closePop(); if (t !== l.title) { l.title = t; saveAnd("Renamed"); } }); i.select(); }
function remove(l, b) {
  form(b, l.kind === "page" ? "Delete \u201C" + l.title + "\u201D? What\u2019s written in it is deleted too. This can\u2019t be undone." : "Remove \u201C" + l.title + "\u201D from the wiki? The document itself is not touched.", null, l.kind === "page" ? "Delete" : "Remove", "x",
    function () { WD.closePop(); DOCLIB.links = DOCLIB.links.filter(function (x) { return x.id !== l.id; }); saveAnd(l.kind === "page" ? "Deleted" : "Removed"); });
}

/* ---------------------------------------------------------- the page */
var view = "grid"; try { view = localStorage.getItem("cf-wiki-view") === "list" ? "list" : "grid"; } catch (_) { }
var SEC_ICON = { how: "book", video: "play", meet: "calendar" };
function go(v) { dlView = v; $id("dl-q").value = ""; renderDocLib(); $id("dl-page").scrollTop = 0; }
function drawNav(q) {
  var nav = $id("dl-nav"), vis = DOCLIB.links.filter(dlCanSee).filter(dlPassesFilter); nav.innerHTML = "";
  var item = function (ic, label, n, on, v, cls) { var b = btn("wh-ni" + (on && !q ? " on" : "") + (cls || ""), WD.icon(ic) + "<span></span><b></b>", "", function () { go(v); }); b.children[1].textContent = label; b.lastChild.textContent = n || ""; if (on && !q) b.setAttribute("aria-current", "page"); nav.appendChild(b); };
  DL_SECTIONS.forEach(function (s) { item(SEC_ICON[s[0]] || "list", s[2], vis.filter(function (l) { return l.section === s[0]; }).length, dlView.kind === "sec" && dlView.id === s[0], { kind: "sec", id: s[0] }); });
  var old = vis.filter(dlIsStale), utm = typeof utmHead === "function", up = old.length && (dlIsAdmin() || old.some(function (l) { return l.owner === dlMe(); }));
  if (utm || up) nav.appendChild(el("hr"));
  if (up) item("clock", "Needs review", old.length, dlView.kind === "review", { kind: "review" }, " warn");
  if (utm) item("link", "UTM builder", (typeof UTM_LINKS !== "undefined" && UTM_LINKS.links.length) || "", dlView.kind === "utm", { kind: "utm" });
}
function drawHead(q) {
  var h = $id("dl-vhead"), s = dlSec(dlView.id), t = s[2], p = s[3]; if (!q && dlView.kind === "utm" && typeof utmHead === "function") { utmHead(h); return; }
  if (q) { t = "Search results"; p = "Everything that matches \u201C" + $id("dl-q").value.trim() + "\u201D, in all sections."; } else if (dlView.kind === "review") { t = "Needs review"; p = "Not reviewed in over " + DL_STALE_DAYS + " days. Open it, fix what is out of date, then choose \u201CMark as reviewed\u201D in its \u22EE menu."; }
  h.innerHTML = "<h2></h2><p></p>"; h.firstChild.textContent = t; h.lastChild.textContent = p;
}
function drawStart(q) {                 // a row to start a document from
  var w = $id("dl-start"), show = !q && dlView.kind === "sec" && dlView.id !== "video" && !!dlMe(); w.style.display = show ? "" : "none"; if (w._for === dlView.id || !show) return; w._for = dlView.id;
  w.innerHTML = "<h3>Start a new document</h3>"; var row = el("div", "wh-tpls"); w.appendChild(row);
  var card = function (name, fn) { var b = el("button", "wh-tpl"); b.type = "button"; b.append(el("span"), name); b.onclick = fn; row.appendChild(b); return b.firstChild; };
  var first = WD.sectionTemplate[dlView.id]; WD.templates.slice().sort(function (a, b) { var r = function (t) { return t.id === "blank" ? 0 : t.id === first ? 1 : 2; }; return r(a) - r(b); }).forEach(function (t) {
    var box = card(t.name, function () { dlOpenDialog(null, true); $id("dl-f-tpl").value = t.id; }); if (t.id === "blank") box.innerHTML = WD.icon("plus"); else later(box, function () { drawPage(box, "tpl-" + t.id, t.html); });
  });
  if (window.WDia) card("Diagram", function () { dlOpenDialog(null, true, true); }).innerHTML = WD.icon("diagram"); card("Add a link", function () { dlOpenDialog(null, false); }).innerHTML = WD.icon("link");
}
function drawBar(q, n) {
  var bar = $id("dl-bar"); bar.style.display = !q && dlView.kind === "utm" ? "none" : ""; bar.innerHTML = "";
  var seg = el("div", "wh-seg"); seg.id = "dl-seg"; [["all", "All"], ["mine", "Mine"], ["shared", "Shared with me"]].forEach(function (m) { var b = btn(dlFilter === m[0] ? "on" : "", m[1], "", function () { dlFilter = m[0]; renderDocLib(); }); b.setAttribute("aria-pressed", dlFilter === m[0]); seg.appendChild(b); }); bar.appendChild(seg);
  var units = dlUnits(); if (dlDept && dlDept !== "none" && !units.some(function (u) { return u.id === dlDept; })) dlDept = "";
  if (units.length) { var s = el("select", "wh-dept" + (dlDept ? " on" : "")); s.id = "dl-dept"; s.setAttribute("aria-label", "Department"); [["", "All departments"], ["none", "Whole company only"]].concat(units.map(function (u) { return [u.id, u.path]; })).forEach(function (o) { var x = el("option", "", o[1]); x.value = o[0]; s.appendChild(x); }); s.value = dlDept; s.onchange = function () { dlDept = s.value; renderDocLib(); }; bar.appendChild(s); }
  bar.appendChild(el("span", "wh-n", n === 1 ? "1 item" : n + " items")); if (q) return;                     // a search is always a list: it shows where the words were found
  var vw = el("div", "wh-vw"); [["grid", "Cards with a preview"], ["rows", "List"]].forEach(function (v, i) { var on = (view === "list") === !!i, b = btn(on ? "on" : "", WD.icon(v[0]), v[1], function () { view = i ? "list" : "grid"; try { localStorage.setItem("cf-wiki-view", view); } catch (_) { } renderDocLib(); }); b.setAttribute("aria-pressed", on); vw.appendChild(b); }); bar.appendChild(vw);
}
function cardOf(l) {
  var c = el("article", "wh-card"), pv = el("div", "wh-pv"), ft = el("div", "wh-ft"), tx = el("div", "wh-tx"), by = el("div", "wh-by"), a = access(l), k = kind(l); c.dataset.id = l.id;
  if (l.kind === "page") later(pv, function () { drawPage(pv, l.id, l.html, l.diagrams); }); else { var g = el("div", "wh-big"), s = el("span"); s.style.background = k.c; s.innerHTML = WD.icon(k.i); g.append(s, k.n); g.style.color = "#5F6368"; pv.style.background = k.c + "14"; pv.appendChild(g); }
  tx.appendChild(titleOf(l)); var w = whyOf(l); if (w) tx.appendChild(w); tx.appendChild(tagsOf(l, dlView.kind !== "sec")); ft.append(icon(l), tx, more(l));
  by.append(face(l), el("span", "", ownerName(l) + " \u00b7 " + edited(l))); by.title = "Owner: " + ownerName(l) + ". Last reviewed " + (l.reviewed ? WD.when(l.reviewed) : "never"); if (l.access !== "all") { var x = el("span", "wh-tag"); x.innerHTML = WD.icon(a[0]); x.title = a[1]; x.style.marginLeft = "auto"; x.setAttribute("aria-label", "Can be seen by: " + a[1]); by.appendChild(x); }
  c.append(pv, ft, by); return c;
}
function rowOf(l, q) {
  var r = el("article", "wh-row" + (q ? " found" : "")), n = el("div", "wh-n1"), tx = el("div", "wh-tx"), a = access(l), C = function (cls, first, txt, tip) { var c = el("div", "wh-c " + cls); if (first) c.appendChild(first); c.appendChild(el("span", "", txt)); if (tip) c.title = tip; return c; }, ai = el("span"); r.dataset.id = l.id; ai.innerHTML = WD.icon(a[0]);
  tx.appendChild(titleOf(l, q)); var w = whyOf(l, q); if (w) tx.appendChild(w); tx.append(el("div", "wh-lm", ownerName(l) + " \u00b7 " + edited(l)), tagsOf(l, q || dlView.kind !== "sec")); n.append(icon(l), tx);
  r.append(n, C("", face(l), ownerName(l)), C("", null, l.updated ? WD.when(l.updated).replace(/^on /, "").replace(/^./, function (x) { return x.toUpperCase(); }) : edited(l), "Last reviewed " + (l.reviewed || "never")), C("wh-acc", ai, a[1], l.access === "people" ? l.people.map(ppMemName).join(", ") : ""), more(l)); return r;
}
function drawList(q, rows) {
  var list = $id("dl-list"); list.innerHTML = ""; if (!q && dlView.kind === "utm" && typeof utmBody === "function") { utmBody(list); return; }
  if (!rows.length) {
    var e = el("div", "wh-none"), any = dlFilter !== "all" || dlDept, S = function (ic, t, p) { e.innerHTML = WD.icon(ic) + "<b></b><span></span>"; e.children[1].textContent = t; e.children[2].textContent = p; };
    if (q) S("search", "Nothing found", "Try fewer or other words. The search looks at titles, reasons, departments and the text itself."); else if (dlView.kind === "review") S("tick", "Everything is up to date", "Nothing needs a review right now."); else if (any) S("list", "Nothing here with this filter", "Choose \u201CAll\u201D and \u201CAll departments\u201D to see everything.");
    else { var v = dlView.id === "video", d = el("div"); S(v ? "play" : "list", v ? "No videos yet" : "No documents yet", v ? "Add a Loom or YouTube link and it plays right here." : "Write the first one, or add a link to a Google Doc."); if (!v) d.appendChild(btn("pri", "New document", "", function () { dlOpenDialog(null, true); })); d.appendChild(btn(v ? "pri" : "", v ? "Add a video" : "Add a link", "", function () { dlOpenDialog(null, false); })); if (dlMe()) e.appendChild(d); }
    list.appendChild(e); return;
  }
  var asList = q || view === "list", w = el("div", asList ? "wh-list" : "wh-grid"); if (asList) { var h = el("div", "wh-lh"); h.append(el("span", "", "Name"), el("span", "", "Owner"), el("span", "", "Last edited"), el("span", "wh-acc", "Who can see it"), el("span")); w.appendChild(h); }
  rows.forEach(function (l) { w.appendChild(asList ? rowOf(l, q) : cardOf(l)); }); list.appendChild(w); if (seer && !asList) Array.prototype.forEach.call(w.querySelectorAll(".wh-pv"), fit);
}
window.renderDocLib = function () {
  if (!$id("wh-css")) { var s = el("style"); s.id = "wh-css"; s.textContent = CSS; document.head.appendChild(s); WD.css(); var pg = $id("dl-page"), at = 0; pg.addEventListener("click", function () { at = pg.scrollTop; }, true); pg.addEventListener("scroll", function () { if (Math.abs(pg.scrollTop - at) > 40) WD.closePop(); }, { passive: true });      // a menu goes away when its card has moved, not at the last bit of a scroll
    $id("dl-qx").onclick = function () { $id("dl-q").value = ""; renderDocLib(); $id("dl-q").focus(); }; }
  if (seer) { seer.disconnect(); seer = null; $id("dl-start")._for = $id("dl-start").querySelector(".wh-pg") ? $id("dl-start")._for : ""; }
  var q = dlQuery(), rows = !q && dlView.kind === "utm" ? [] : dlVisible(); $id("dl-qx").style.visibility = $id("dl-q").value ? "" : "hidden";
  drawNav(q); drawHead(q); drawStart(q); drawBar(q, rows.length); drawList(q, rows);
};
})();
