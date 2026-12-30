/* =====================================================================
   WIKI DOCUMENTS — write documents right inside Our Wiki, instead of
   linking out to Google Docs every time.

   A wiki document is a DOCLIB link with kind:"page": it has everything a
   link has (title, section, department, owner, "why", Official, access,
   review date, Start-here reading order) plus the document itself:
     html      the content (cleaned by WD.clean before it is stored or shown)
     text      plain text, for search
     updated   YYYY-MM-DD, editedBy = email of the last person to save it
     diagrams  { id: diagram } — flow charts etc. (wiki-diagram.js); the content
               marks each one's place with <figure class="wd-dia" data-dia="id">

   The editor works like a light Google Docs: "/" opens a menu to insert anything, "# ", "- ", "1. ", "[] " and "> "
   at the start of a line turn it into a heading, list, checklist or quote, a small bar stands above selected text,
   links and pictures have their own cards (pictures are dragged to size). Undo / redo, paragraph styles
   (headings, quote, code), bold / italic / underline / strike, text colour
   and highlight, links, alignment, bullet / numbered / check lists, indent,
   tables (rows and columns added and deleted from the buttons above the table, the
   ＋ on its edges, or Tab in the last cell), images (uploaded or pasted, shrunk to fit), diagrams (drawn, ready-made
   or imported from Claude), dividers, clear formatting, an outline of the headings, word count, autosave, and
   print / save as PDF. Pasting from Google Docs or Word keeps the
   formatting but drops anything unsafe.

   Who can edit: the same people who can edit the link (its creator, its
   owner, admins). Everyone it is shared with can read it.
   Saved with the rest of the wiki (team_data section "doclib").
   Uses index.html globals: DOCLIB, dlCanEdit, dlCanSee, dlSave, dlToday,
   dlOpenDialog, renderDocLib, openDocLib, ppMemName, mtEsc, toast, TEAM.
   ===================================================================== */
(function () {
"use strict";

/* ---------------------------------------------------------- templates */
var TEMPLATES = [
  { id: "blank", name: "Blank document", html: "<p><br></p>" },
  { id: "meeting", name: "Meeting notes (MoM)", html:
    "<p><b>Date:</b> &nbsp;·&nbsp; <b>Attendees:</b> </p><h2>Agenda</h2><ol><li><br></li></ol><h2>Notes</h2><p><br></p>" +
    "<h2>Decisions</h2><ul><li><br></li></ul><h2>Action items</h2>" +
    "<ul class=\"wd-tasks\"><li><input type=\"checkbox\" class=\"wd-tk\"> Who · what · by when</li></ul>" },
  { id: "playbook", name: "Playbook / SOP", html:
    "<h2>Purpose</h2><p>Why this process exists, in one or two lines.</p><h2>When to use it</h2><p><br></p>" +
    "<h2>Steps</h2><ol><li><br></li></ol><h2>Who owns it</h2><p><br></p><h2>Common questions</h2><p><br></p>" },
  { id: "decision", name: "Decision record", html:
    "<h2>Context</h2><p>What's happening and why we need to decide.</p><h2>Options we looked at</h2><ol><li><br></li></ol>" +
    "<h2>Decision</h2><p><br></p><h2>Why</h2><p><br></p><h2>What we chose not to do</h2><p><br></p><h2>Follow-ups</h2>" +
    "<ul class=\"wd-tasks\"><li><input type=\"checkbox\" class=\"wd-tk\"> <br></li></ul>" },
  { id: "brief", name: "Project brief / PRD", html:
    "<h2>Problem</h2><p><br></p><h2>Goal and how we'll measure it</h2><p><br></p><h2>Scope</h2><p><b>In:</b> </p><p><b>Out:</b> </p>" +
    "<h2>Plan and milestones</h2><table class=\"wd-tbl\"><tbody><tr><th>Milestone</th><th>Owner</th><th>Date</th></tr><tr><td><br></td><td><br></td><td><br></td></tr></tbody></table>" +
    "<h2>Risks</h2><ul><li><br></li></ul><h2>Open questions</h2><ul><li><br></li></ul>" },
];
var SECTION_TEMPLATE = { meet: "meeting", decide: "decision", how: "playbook", plan: "brief" };

/* ---------------------------------------------------------- cleaning */
var ALLOWED = { P:1, BR:1, H1:1, H2:1, H3:1, H4:1, B:1, STRONG:1, I:1, EM:1, U:1, S:1, STRIKE:1, DEL:1, SUB:1, SUP:1, A:1,
  UL:1, OL:1, LI:1, BLOCKQUOTE:1, PRE:1, CODE:1, HR:1, TABLE:1, THEAD:1, TBODY:1, TR:1, TH:1, TD:1, IMG:1, SPAN:1, DIV:1, INPUT:1, FIGURE:1 };
var DROP = { SCRIPT:1, STYLE:1, IFRAME:1, OBJECT:1, EMBED:1, FORM:1, SVG:1, MATH:1, LINK:1, META:1, TITLE:1, HEAD:1, NOSCRIPT:1, TEMPLATE:1, BUTTON:1, SELECT:1, TEXTAREA:1, VIDEO:1, AUDIO:1 };
var CLASSES = { "wd-tasks":1, "wd-tk":1, "wd-tbl":1 };
var DIA_ID = /^d-[a-z0-9]{4,20}$/;
var STYLE_OK = { "color":1, "background-color":1, "text-align":1, "margin-left":1, "padding-left":1, "font-weight":1, "font-style":1, "text-decoration":1, "text-decoration-line":1 };
function safeStyle(s) {
  var out = [];
  String(s || "").split(";").forEach(function (part) {
    var i = part.indexOf(":"); if (i < 0) return;
    var k = part.slice(0, i).trim().toLowerCase(), v = part.slice(i + 1).trim();
    if (!STYLE_OK[k]) return;
    if (/url\s*\(|expression|javascript:|[<>"\\]/i.test(v)) return;
    if (!/^[#\w\s.,%()-]+$/.test(v)) return;
    if ((k === "background-color" || k === "color") && /^(transparent|initial|inherit|rgba?\(0,\s*0,\s*0,\s*0\))$/i.test(v)) return;
    out.push(k + ":" + v);
  });
  return out.join(";");
}
function safeUrl(u, img) {
  u = String(u || "").trim();
  if (img) return /^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(u) || /^https:\/\//i.test(u) ? u : "";
  return /^(https?:|mailto:|#)/i.test(u) ? u : (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(u) ? "https://" + u : "");
}
function cleanNode(node, doc) {
  Array.prototype.slice.call(node.childNodes).forEach(function (c) {
    if (c.nodeType === 3) return;                                   // text
    if (c.nodeType !== 1) { c.parentNode.removeChild(c); return; }  // comments etc.
    var tag = c.nodeName.toUpperCase();
    if (DROP[tag]) { c.parentNode.removeChild(c); return; }
    var dia = tag === "FIGURE" && DIA_ID.test(c.getAttribute("data-dia") || "") ? c.getAttribute("data-dia") : "";
    if (dia) {                                                      // a diagram's place: only its id is kept
      while (c.attributes.length) c.removeAttribute(c.attributes[0].name);
      c.className = "wd-dia"; c.setAttribute("data-dia", dia); c.textContent = ""; return;
    }
    if (!ALLOWED[tag] || tag === "FIGURE") {                        // unknown wrapper (FONT, SECTION…): keep its contents
      cleanNode(c, doc);
      while (c.firstChild) c.parentNode.insertBefore(c.firstChild, c);
      c.parentNode.removeChild(c); return;
    }
    if (tag === "INPUT" && (c.getAttribute("type") || "").toLowerCase() !== "checkbox") { c.parentNode.removeChild(c); return; }
    Array.prototype.slice.call(c.attributes).forEach(function (a) {
      var n = a.name.toLowerCase(), v = a.value, keep = null;
      if (n === "style") keep = safeStyle(v) || null;
      else if (n === "class") keep = v.split(/\s+/).filter(function (x) { return CLASSES[x]; }).join(" ") || null;
      else if (tag === "A" && n === "href") keep = safeUrl(v) || null;
      else if (tag === "IMG" && n === "src") keep = safeUrl(v, true) || null;
      else if (tag === "IMG" && (n === "alt" || n === "width")) keep = n === "width" ? (/^\d{1,4}$/.test(v) ? v : null) : v.slice(0, 200);
      else if ((tag === "TD" || tag === "TH") && (n === "colspan" || n === "rowspan")) keep = /^\d{1,2}$/.test(v) ? v : null;
      else if ((tag === "TD" || tag === "TH") && n === "width") keep = /^\d{2,4}$/.test(v) ? v : null;      // a column dragged to size
      else if (tag === "INPUT" && (n === "type" || n === "checked")) keep = n === "type" ? "checkbox" : "checked";
      else if (tag === "OL" && n === "start") keep = /^\d{1,4}$/.test(v) ? v : null;
      if (keep == null) c.removeAttribute(a.name); else if (keep !== v) c.setAttribute(a.name, keep);
    });
    if (tag === "A") { if (!c.getAttribute("href")) { while (c.firstChild) c.parentNode.insertBefore(c.firstChild, c); c.parentNode.removeChild(c); return; } c.setAttribute("target", "_blank"); c.setAttribute("rel", "noopener noreferrer"); }
    if (tag === "IMG" && !c.getAttribute("src")) { c.parentNode.removeChild(c); return; }
    cleanNode(c, doc);
  });
}
/* a table (or a paragraph, list, diagram…) that got inside a heading takes the heading's size and turns up in the
   outline: put it after the heading, where it belongs */
function outOfHeadings(root) {
  var BLOCK = /^(TABLE|P|UL|OL|DIV|FIGURE|BLOCKQUOTE|PRE|HR|H[1-4])$/, blank = function (n) { return n.nodeName === "BR" || (n.nodeType === 3 && !n.nodeValue.trim()); };
  Array.prototype.slice.call(root.querySelectorAll("h1,h2,h3,h4")).reverse().forEach(function (h) {
    var kids = Array.prototype.slice.call(h.childNodes), i = kids.findIndex(function (n) { return BLOCK.test(n.nodeName); }); if (i < 0) return;
    var after = h, p = null, put = function (n) { after.parentNode.insertBefore(n, after.nextSibling); after = n; };
    kids.slice(i).forEach(function (n) {
      if (BLOCK.test(n.nodeName)) { p = null; put(n); return; }
      if (!p) { if (blank(n)) { h.removeChild(n); return; } p = root.ownerDocument.createElement("p"); put(p); }   // loose words between blocks: a paragraph
      p.appendChild(n);
    });
    while (h.firstChild && blank(h.firstChild)) h.removeChild(h.firstChild);
    while (h.lastChild && blank(h.lastChild)) h.removeChild(h.lastChild);
    if (!h.firstChild) h.parentNode.removeChild(h);
  });
}
function clean(html, whole) {
  var doc = new DOMParser().parseFromString("<body>" + String(html || "") + "</body>", "text/html");
  cleanNode(doc.body, doc); outOfHeadings(doc.body);
  Array.prototype.forEach.call(doc.body.querySelectorAll("p"), function (p) { if (!p.firstChild) p.parentNode.removeChild(p); });
  if (whole) { var run = null; Array.prototype.slice.call(doc.body.childNodes).forEach(function (n) {      // words with no paragraph of their own get one
    if (n.nodeType === 1 && !/^(BR|B|STRONG|I|EM|U|S|STRIKE|DEL|SUB|SUP|SPAN|A|CODE|IMG|FONT|MARK|INPUT)$/.test(n.nodeName)) { run = null; return; }
    if (!run) { if (n.nodeType === 3 && !n.nodeValue.trim()) return; run = doc.createElement("p"); doc.body.insertBefore(run, n); } run.appendChild(n);
  }); }
  return doc.body.innerHTML;
}
function plainText(html) {
  html = String(html || "").replace(/<\/(p|h\d|li|div|tr|td|th|blockquote|pre)>/gi, "$& ").replace(/<br\s*\/?>/gi, " ");   // keep words of separate blocks apart
  var d = new DOMParser().parseFromString("<body>" + html + "</body>", "text/html");
  return (d.body.textContent || "").replace(/\s+/g, " ").trim();
}

/* ---------------------------------------------------------- helpers */
function $id(id) { return document.getElementById(id); }
function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function rec(id) { return (DOCLIB.links || []).find(function (l) { return l.id === id && l.kind === "page"; }) || null; }
function me() { return (typeof SESSION !== "undefined" && SESSION && SESSION.email) || ""; }
function who(email) { if (!email) return ""; if (email === me()) return "you"; try { return ppMemName(email); } catch (_) { return email; } }
function docLink(id) { return location.origin + location.pathname + "?team=" + encodeURIComponent(TEAM) + "#wiki=" + encodeURIComponent(id); }

/* ---------------------------------------------------------- icons (24 × 24, drawn with lines) */
var ICONS = {
  back: "M15 5l-7 7 7 7", undo: "M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3", redo: "M16 5l4 4-4 4M20 9H10a5.5 5.5 0 0 0 0 11h3", print: "M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z",
  bold: "M7.5 5H13a3.4 3.4 0 0 1 0 6.9H7.5zM7.5 11.9H14a3.5 3.5 0 0 1 0 7.1H7.5z", italic: "M10 5h8M6 19h8M14.5 5l-5 14", underline: "M7 4v7a5 5 0 0 0 10 0V4M5 20h14", strike: "M4 12h16M16.5 7.5C16 5.8 14.3 5 12 5c-2.6 0-4.4 1.2-4.4 3 0 1.4.9 2.2 2.4 2.8M7.3 16c.5 1.9 2.3 3 4.8 3 2.7 0 4.6-1.200 4.600-3.200 0-.7-.2-1.300-.6-1.800",
  color: "M6.500 16L12 4l5.500 12M8.400 12h7.200", marker: "M14 4l6 6-8.500 8.500H6.500v-5zM11.500 6.500l6 6", link: "M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1", image: "M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 17M15.500 9.500h.01",
  table: "M4 5h16v14H4zM4 10h16M4 14.500h16M10 5v14", diagram: "M4 4h7v5H4zM13 15h7v5h-7zM7.500 9v4.500a4 4 0 0 0 4 4H13", left: "M4 6h16M4 10.500h10M4 15h16M4 19.500h10", center: "M4 6h16M7 10.500h10M4 15h16M7 19.500h10", right: "M4 6h16M10 10.500h10M4 15h16M10 19.500h10",
  check: "M4 6l1.500 1.500L8 5M4 13l1.500 1.500L8 12M12 6.500h8M12 13.500h8M4 19.500h16", bullets: "M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01", numbers: "M10 6h10M10 12h10M10 18h10M4 5l1.500-1v4.500M4 15.500c.5-1.300 2.800-1.200 2.800.2 0 1-1.400 1.600-2.800 3.300h3",
  outdent: "M4 5h16M11 10h9M11 14h9M4 19h16M7.500 9L4.500 12l3 3", indent: "M4 5h16M11 10h9M11 14h9M4 19h16M4.500 9l3 3-3 3", clear: "M6 5h12M12 5l-2.500 9M8 19h5M15.500 14.500l5 5M20.500 14.500l-5 5", hr: "M4 12h16", quote: "M5 6v12M9 8h10M9 12h10M9 16h6", code: "M8.500 7l-5 5 5 5M15.500 7l5 5-5 5",
  h1: "M4 6v12M12 6v12M4 12h8M16 10l3-2v10", h2: "M4 6v12M11 6v12M4 12h7M15 10.200c.3-2.700 5-2.700 5 .1 0 2.200-3.300 3.700-5 7.700h5", h3: "M4 6v12M11 6v12M4 12h7M15 9c1.200-1.800 4.700-1.300 4.700 1 0 1.500-1.200 2.200-2.500 2.200 1.500 0 2.800.9 2.800 2.700 0 2.900-4 3.400-5.200 1.200", text: "M5 6h14M12 6v13",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1", share: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.500 19c.4-3.400 2.500-5 5.500-5s5.100 1.600 5.500 5M16 5.500a3 3 0 0 1 0 5.500M17.500 14.300c1.800.7 2.800 2.300 3 4.700", down: "M7 10l5 5 5-5", trash: "M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13", open: "M13 5h6v6M19 5l-8 8M17 14v5H5V7h5", edit: "M5 19l1-4L16 5l3 3L9 18zM14 7l3 3", saved: "M7 18.500a4 4 0 0 1-.5-8A5.500 5.500 0 0 1 17 9.700a4.400 4.400 0 0 1 .3 8.800zM9.500 13.500l2 2 3.500-3.500",
  more: "M12 5.500h.01M12 12h.01M12 18.500h.01", plus: "M12 5v14M5 12h14", search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4", grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", rows: "M4 6h16M4 12h16M4 18h16", tick: "M5 12.500l4.500 4.500L19 7.500", clock: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.500l3 1.500", pen: "M4 20h16M6 16l1-4 8-8 3 3-8 8z",
  book: "M12 6.500C10.500 5 8 4.500 4 4.500V18c4 0 6.500.5 8 2 1.500-1.500 4-2 8-2V4.500c-4 0-6.500.5-8 2zM12 6.500V20", play: "M4 5h16v14H4zM10.500 9v6l4.500-3z", calendar: "M4 6h16v14H4zM4 10.500h16M8.500 3.500V8M15.500 3.500V8", folder: "M4 6h6l2 2.500h8V19H4z", slides: "M4 5h16v11H4zM12 16v4M8.500 20h7", lock: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3", globe: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM4 12h16M12 4c5 5 5 11 0 16M12 4c-5 5-5 11 0 16", team: "M9 4h6v5H9zM3 15h6v5H3zM15 15h6v5h-6zM12 9v3M6 15v-3h12v3",
  rowadd: "M4 4h16v7H4zM12 14v7M8.500 17.500h7", coladd: "M4 4h7v16H4zM14 12h7M17.500 8.500v7", fill: "M11 4l7 7-6.500 6.500a2 2 0 0 1-2.800 0L5 13.800a2 2 0 0 1 0-2.800zM19.500 15c1 1.500 1.500 2.300 1.500 3a1.500 1.500 0 0 1-3 0c0-.7.5-1.500 1.500-3z", list: "M4 6h10M4 12h16M4 18h13"
};
function ico(n) { return "<svg class=\"wd-i\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"" + ICONS[n] + "\"/></svg>"; }
var MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
function keys(k) { return MAC ? k.replace("Ctrl+", "\u2318").replace("Alt+", "\u2325").replace("Shift+", "\u21E7") : k; }
// a button that keeps the text's selection; its name shows as a small tooltip
function btn(cls, html, tip, fn, key) {
  var b = el("button", cls); b.type = "button"; b.innerHTML = html;
  if (tip) { b.setAttribute("aria-label", tip); b.setAttribute("data-tip", tip + (key ? "  " + keys(key) : "")); }
  b.onmousedown = function (e) { e.preventDefault(); }; b.onclick = function (e) { fn(e.currentTarget); }; return b;
}

/* ---------------------------------------------------------- styles */
var CSS = "\
#wd-page{position:fixed;inset:0;z-index:450;background:#F7F8FA;display:flex;flex-direction:column;font-family:var(--sans);color:#1F1F1F}\
.wd-i{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;flex:none;display:block}\
.wd-top{display:flex;align-items:center;gap:10px;padding:9px 16px 7px 10px;background:#fff}\
.wd-ib{width:38px;height:38px;flex:none;border:none;background:none;border-radius:50%;display:grid;place-items:center;color:#444746;cursor:pointer;position:relative}.wd-ib:hover{background:#F0F1F3}\
.wd-logo{width:34px;height:40px;flex:none;border-radius:5px;background:var(--indigo);color:#fff;display:grid;place-items:center}.wd-logo .wd-i{width:22px;height:22px;stroke-width:2}\
.wd-tt1{flex:1;min-width:0;display:flex;flex-direction:column}\
.wd-titlein{width:100%;box-sizing:border-box;border:1px solid transparent;border-radius:5px;padding:2px 7px;font:500 18px/1.3 var(--sans);background:none;color:#1F1F1F;text-overflow:ellipsis}\
.wd-titlein:not([readonly]):hover{border-color:#C7CBD1}.wd-titlein:not([readonly]):focus{border-color:var(--indigo);outline:1px solid var(--indigo)}\
.wd-sub{display:flex;align-items:center;gap:8px;padding:1px 8px 0;font-size:12.5px;color:#5F6368;white-space:nowrap;overflow:hidden}\
.wd-status{display:inline-flex;align-items:center;gap:5px;color:#5F6368}.wd-status .wd-i{width:16px;height:16px}\
.wd-share{display:inline-flex;align-items:center;gap:8px;border:none;background:var(--indigo);color:#fff;border-radius:99px;padding:9px 20px 9px 16px;font:600 14px var(--sans);cursor:pointer;white-space:nowrap}.wd-share:hover{filter:brightness(.94)}.wd-share .wd-i{width:18px;height:18px}\
.wd-barw{background:#fff;padding:0 14px 8px;border-bottom:1px solid #E6E8EB}\
.wd-bar{display:flex;flex-wrap:wrap;align-items:center;gap:1px;padding:4px 10px;background:#EFF2F7;border-radius:24px;min-height:32px}\
.wd-b{min-width:32px;height:30px;border:none;background:none;border-radius:6px;font:500 13.5px var(--sans);cursor:pointer;color:#3C4043;padding:0 6px;display:inline-flex;align-items:center;justify-content:center;gap:5px;position:relative;white-space:nowrap}\
.wd-b:hover{background:#E1E5EB}.wd-b.on{background:#FBDCCB;color:#9A3A10}.wd-b .wd-dn{width:14px;height:14px;margin-left:-2px}\
.wd-b.st{min-width:118px;justify-content:space-between;padding:0 6px 0 10px}\
.wd-b u{position:absolute;left:8px;right:8px;bottom:4px;height:3px;border-radius:2px;text-decoration:none}\
.wd-sep{width:1px;height:20px;background:#C7CDD6;margin:0 6px}.wd-hint{margin-left:auto;padding:0 8px;font-size:12.5px;color:#747A82}.wd-hint kbd{font:600 11.5px var(--mono);background:#fff;border:1px solid #D5DAE1;border-radius:4px;padding:1px 6px;margin:0 2px}\
[data-tip]:hover:after,[data-tip]:focus-visible:after{content:attr(data-tip);position:absolute;left:50%;top:calc(100% + 7px);transform:translateX(-50%);background:#2B2D30;color:#fff;font:500 11.5px/1 var(--sans);padding:6px 8px;border-radius:5px;white-space:pre;z-index:9;pointer-events:none;animation:wd-tip .12s .35s both}\
@keyframes wd-tip{from{opacity:0}to{opacity:1}}\
#wd-page button:focus-visible,.wd-pop button:focus-visible{outline:2px solid var(--indigo);outline-offset:1px}\
.wd-body{flex:1;display:flex;overflow:hidden}\
.wd-outline{width:236px;flex:none;overflow:auto;padding:26px 8px 20px 20px;box-sizing:border-box;font-size:13.5px}\
.wd-outline h4{font:600 13px var(--sans);color:#444746;margin:0 0 10px 10px}\
.wd-oi{display:block;width:100%;text-align:left;border:none;border-left:3px solid transparent;background:none;padding:6px 8px 6px 10px;font:inherit;line-height:1.35;color:#444746;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\
button.wd-oi:hover{background:#EDEFF2;border-radius:0 6px 6px 0}.wd-oi.on{border-left-color:var(--indigo);color:#B5450F;font-weight:600}.wd-oi.l2{padding-left:22px}.wd-oi.l3{padding-left:36px;color:#747A82}.wd-oi.no{white-space:normal;color:#80868B;cursor:default}\
.wd-scroll{flex:1;overflow:auto;padding:20px 16px 90px}\
.wd-sheet{max-width:816px;margin:0 auto;background:#fff;border:1px solid #E1E4E8;border-radius:4px;padding:64px 84px 90px;min-height:1000px;box-sizing:border-box}\
.wd-meta{display:flex;align-items:center;gap:9px;font-size:13px;color:#5F6368;margin-bottom:6px}.wd-av{width:26px;height:26px;border-radius:50%;background:#F6D3C2;color:#9A3A10;display:grid;place-items:center;font-weight:600;font-size:12px;flex:none}\
.wd-why{font-size:14px;color:#5F6368;line-height:1.5;margin:0 0 22px;padding-bottom:18px;border-bottom:1px solid #ECEEF1}\
.wd-area{outline:none;font-size:15.5px;line-height:1.6;color:#1F1F1F;min-height:600px;overflow-wrap:break-word;caret-color:#1F1F1F}\
.wd-area ::selection{background:#FBDCCB}\
.wd-area p.wd-here:before,.wd-area div.wd-here:before{content:attr(data-ph);position:absolute;color:#A3A8AF;pointer-events:none}\
.wd-area:empty:before{content:attr(data-ph);color:#9AA0A6}\
.wd-area h1{font-size:30px;font-weight:650;letter-spacing:-.015em;margin:30px 0 10px;line-height:1.22}.wd-area h2{font-size:22.5px;font-weight:650;letter-spacing:-.01em;margin:28px 0 8px;line-height:1.28}.wd-area>:first-child{margin-top:0}\
.wd-area h3{font-size:18px;font-weight:650;margin:22px 0 6px}.wd-area h4{font-size:15px;margin:14px 0 6px}\
.wd-area p{margin:0 0 9px}.wd-area li{margin:3px 0}.wd-area>p:empty{display:none}.wd-area div:not([class]){margin:0 0 9px}.wd-area ul,.wd-area ol{margin:0 0 10px;padding-left:28px}\
.wd-area blockquote{border-left:3px solid var(--indigo);margin:14px 0;padding:3px 0 3px 18px;color:#444746}\
.wd-area pre{background:#F8F9FA;border:1px solid #E8EAED;border-radius:6px;padding:10px 12px;font-family:var(--mono);font-size:13px;white-space:pre-wrap}\
.wd-area code{font-family:var(--mono);font-size:.92em;background:#F1F3F4;border-radius:4px;padding:1px 4px}\
.wd-area a{color:#1A63C9;text-underline-offset:2px;cursor:pointer}.wd-area hr{border:none;border-top:1px solid #DADCE0;margin:18px 0}\
.wd-area img{max-width:100%;height:auto;border-radius:6px}.wd-area[contenteditable] img{cursor:pointer}\
.wd-area table{border-collapse:collapse;width:100%;margin:8px 0 26px}.wd-area th,.wd-area td{border:1px solid #D5D9DE;padding:8px 11px;vertical-align:top;min-width:40px;line-height:1.5}.wd-area td p,.wd-area th p{margin:0}\
.wd-area th{background:#F3F5F8;font-weight:600;text-align:left}\
.wd-area ul.wd-tasks{list-style:none;padding-left:2px}.wd-area ul.wd-tasks>li{position:relative;padding-left:28px;margin:5px 0}.wd-area ul.wd-tasks>li:has(>input:checked){text-decoration:line-through;color:#80868B}\
.wd-area input.wd-tk{position:absolute;left:0;top:.2em;margin:0;width:18px;height:18px;accent-color:var(--done);cursor:pointer}\
.wd-foot{position:fixed;right:18px;bottom:12px;font-size:12px;color:var(--muted);background:var(--card);border:1px solid var(--line);border-radius:99px;padding:4px 12px}\
.wd-pop{position:fixed;z-index:460;background:#fff;color:#1F1F1F;border:1px solid #E1E4E8;border-radius:10px;box-shadow:0 6px 24px rgba(32,33,36,.18);padding:8px;font-family:var(--sans)}\
.wd-sw{display:grid;grid-template-columns:repeat(8,22px);gap:4px}.wd-sw button{width:22px;height:22px;border-radius:50%;border:1px solid rgba(0,0,0,.12);cursor:pointer}\
.wd-grid{display:grid;grid-template-columns:repeat(8,18px);gap:3px}.wd-grid span{width:18px;height:18px;border:1px solid var(--line);border-radius:3px;cursor:pointer}.wd-grid span.hot{background:#D2E3FC;border-color:#1A73E8}\
.wd-gl{font-size:12px;color:var(--muted);text-align:center;margin-top:6px}\
.wd-menu{display:flex;flex-direction:column;min-width:230px;max-width:330px;max-height:min(440px,72vh);overflow:auto}.wd-menu button{display:flex;align-items:center;gap:13px;text-align:left;border:none;background:none;padding:9px 12px;border-radius:7px;font:500 14px/1.35 var(--sans);color:#1F1F1F;cursor:pointer;flex:none}.wd-menu button:hover,.wd-menu button:focus{background:#F0F2F5;outline:none}.wd-menu .wd-i{color:#5F6368}.wd-menu button.x,.wd-menu button.x .wd-i{color:#B3261E}.wd-menu>i{height:1px;background:#E6E8EB;margin:5px 0;flex:none}\
.wd-menu small{display:block;color:#6B7178;font-weight:400;font-size:12.5px}.wd-lf p.wd-say{color:#1F1F1F;font-size:14px;line-height:1.45}.wd-lf button.pri.x{background:#B3261E}\
.wd-stl{display:flex;flex-direction:column;min-width:240px}.wd-stl button{display:flex;align-items:center;justify-content:space-between;gap:18px;border:none;background:none;border-radius:6px;padding:7px 12px;text-align:left;cursor:pointer;color:#1F1F1F;font-family:var(--sans)}.wd-stl button:hover,.wd-stl button.on{background:#F0F2F5}.wd-stl small{font:500 12px var(--sans);color:#80868B}\
.wd-row{display:flex;gap:2px}\
.wd-ins{width:296px;max-height:330px;overflow:auto;padding:6px}.wd-ins h5{margin:6px 10px 4px;font:600 11.5px var(--sans);color:#80868B}.wd-ins button{display:flex;align-items:center;gap:12px;width:100%;border:none;background:none;border-radius:8px;padding:6px 8px;text-align:left;cursor:pointer;color:#1F1F1F;font:500 14px/1.3 var(--sans)}.wd-ins button.on{background:#F0F2F5}.wd-ins button>span:first-child{width:34px;height:34px;border:1px solid #E1E4E8;border-radius:7px;display:grid;place-items:center;flex:none;background:#fff;color:#444746}.wd-ins small{display:block;font:400 12.5px var(--sans);color:#80868B}\
.wd-bub{position:fixed;z-index:455;display:flex;align-items:center;gap:1px;background:#2B2D30;border-radius:9px;padding:4px;box-shadow:0 6px 20px rgba(32,33,36,.28)}.wd-bub .wd-b{color:#E8EAED;height:30px}.wd-bub .wd-b:hover{background:#45484D}.wd-bub .wd-b.on{background:#5B3A2B;color:#FFC7AB}.wd-bub .wd-sep{background:#55585E;margin:0 3px}\
.wd-card{display:flex;align-items:center;gap:2px;font-size:13.5px;max-width:min(460px,90vw)}.wd-card a{color:#1A63C9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 8px;max-width:290px}\
.wd-lf{display:grid;gap:9px;width:320px;padding:6px}.wd-lf label{font:600 12px var(--sans);color:#5F6368;display:grid;gap:4px}.wd-lf input{border:1px solid #C7CBD1;border-radius:7px;padding:8px 10px;font:14px var(--sans);color:#1F1F1F;background:#fff}.wd-lf input:focus{outline:2px solid var(--indigo);outline-offset:-1px;border-color:transparent}.wd-lf p{margin:0;font-size:12.5px;color:#B3261E}.wd-lf div{display:flex;justify-content:flex-end;gap:8px}.wd-lf button{border:none;border-radius:99px;padding:8px 18px;font:600 13.5px var(--sans);cursor:pointer;background:none;color:#444746}.wd-lf button.pri{background:var(--indigo);color:#fff}\
.wd-im{position:absolute;z-index:3;outline:2px solid var(--indigo);border-radius:4px;pointer-events:none}.wd-im i{position:absolute;right:-7px;bottom:-7px;width:13px;height:13px;border-radius:50%;background:var(--indigo);border:2px solid #fff;cursor:nwse-resize;pointer-events:auto;touch-action:none}.wd-im div{position:absolute;left:0;top:calc(100% + 10px);display:flex;gap:1px;background:#fff;border:1px solid #E1E4E8;border-radius:9px;padding:3px;box-shadow:0 3px 14px rgba(32,33,36,.18);pointer-events:auto;white-space:nowrap}.wd-im div button{font-size:13px;height:28px}\
.wd-cr{position:absolute;z-index:3;width:3px;background:var(--indigo);pointer-events:none}.wd-area.colr,.wd-area.colr *{cursor:col-resize!important}\
.wd-sheet.wide{max-width:1280px;padding:56px 60px}\
.wd-sheet{position:relative}.wd-body{position:relative}.wd-tbw{position:absolute;z-index:3;left:236px;right:0;top:8px;display:flex;justify-content:center;pointer-events:none;padding:0 10px}.wd-tb{pointer-events:auto;display:flex;flex-wrap:wrap;align-items:center;gap:2px;background:var(--card);border:1px solid var(--line);border-radius:9px;padding:3px;box-shadow:0 3px 12px rgba(60,64,67,.2);width:max-content}\
.wd-tb button{display:inline-flex;align-items:center;gap:5px;border:none;background:none;border-radius:6px;padding:4px 8px;font:500 12.5px/1.2 var(--sans);color:#3C4043;cursor:pointer;white-space:nowrap;position:relative}.wd-tb .wd-i{width:17px;height:17px}.wd-tb button:nth-child(2) .wd-i{transform:scaleY(-1)}.wd-tb button:nth-child(4) .wd-i{transform:scaleX(-1)}.wd-tb button:hover{background:#F0F2F5}.wd-tb button.x:hover{background:#FCE8E6;color:#C5221F}.wd-area td,.wd-area th{scroll-margin:64px 30px 40px}.wd-tb i{width:1px;height:16px;background:var(--line);margin:0 3px}\
.wd-te{position:absolute;z-index:2;border:none;border-radius:5px;background:#EDF0F3;color:#5F6368;font:600 13px/1 var(--sans);padding:0;cursor:pointer;opacity:.75}.wd-te:hover{background:var(--indigo);color:#fff;opacity:1}.wd-te.r{width:17px}.wd-te.b{height:17px}\
.wd-area figure.wd-dia{display:block;margin:14px 0;padding:0}\
@media(hover:none){[data-tip]:after{display:none!important}}@media(max-width:1150px){.wd-hint{display:none}}@media(max-width:900px){.wd-tbw{left:0}.wd-tb{flex-wrap:nowrap!important;overflow-x:auto;width:auto!important;max-width:100%}.wd-tb button{flex:none}.wd-bar{flex-wrap:nowrap;overflow-x:auto;border-radius:12px}.wd-share span{display:none}.wd-share{padding:10px}.wd-logo{display:none}.wd-tt1{flex:1}.wd-outline{display:none}.wd-sheet,.wd-sheet.wide{padding:28px 20px}.wd-scroll{padding:10px 6px 80px}}\
@media print{body>*:not(#wd-print){display:none!important}}";
function injectCss() { if ($id("wd-css")) return; var s = el("style"); s.id = "wd-css"; s.textContent = CSS.replace(/\.wd-area/g, ":is(.wd-area,.wd-view)");      /* .wd-view: a document shown small on the front page */ document.head.appendChild(s); }

/* ---------------------------------------------------------- the editor page */
var cur = null, area = null, editable = false, saveT = null, pop = null, titled = false;
function closePop() { if (pop) { pop.remove(); pop = null; document.removeEventListener("mousedown", popOutside, true); } }
function popOutside(e) { if (pop && !pop.contains(e.target)) closePop(); }
function openPop(anchor, node) {
  closePop(); pop = el("div", "wd-pop"); pop.appendChild(node); document.body.appendChild(pop);
  var r = anchor.getBoundingClientRect(), below = r.bottom + 6 + pop.offsetHeight < window.innerHeight || r.top < pop.offsetHeight + 12;
  pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pop.offsetWidth - 8)) + "px"; pop.style.top = (below ? r.bottom + 6 : r.top - pop.offsetHeight - 6) + "px";
  setTimeout(function () { document.addEventListener("mousedown", popOutside, true); }, 0);
}
function cmd(c, v) { area.focus(); try { document.execCommand("styleWithCSS", false, c === "foreColor" || c === "hiliteColor"); } catch (_) { } document.execCommand(c, false, v == null ? null : v); if (/^insert(Un)?orderedList$/i.test(c)) listOut(); changed(); }
/* the browser puts a new list inside the paragraph it was made from: move it out, and leave the (hidden) empty
   paragraph where it is, so undo still finds it */
function listOut() {
  var s = window.getSelection(), n = s && s.anchorNode, l = null; for (var x = n; x && x !== area; x = x.parentNode) if (x.nodeName === "UL" || x.nodeName === "OL") l = x;
  if (!l) return; var a = [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset], moved = false;
  while (/^(P|DIV)$/.test(l.parentNode.nodeName) && l.parentNode !== area && l.parentNode.childNodes.length === 1) { l.parentNode.parentNode.insertBefore(l, l.parentNode.nextSibling); moved = true; }
  if (moved && area.contains(a[0]) && area.contains(a[2])) s.setBaseAndExtent(a[0], a[1], a[2], a[3]);
}
function block(tag) { area.focus(); document.execCommand("formatBlock", false, "<" + tag + ">"); changed(); }
/* a table, picture or diagram gets a line of its own under the heading the cursor is in, not a place inside it */
function ownLine() {
  area.focus(); var s = window.getSelection(), n = s && s.anchorNode; while (n && n !== area && !/^H[1-6]$/.test(n.nodeName)) n = n.parentNode;
  if (!n || n === area) return;
  if (n.textContent.trim()) { var r = document.createRange(); r.selectNodeContents(n); r.collapse(false); s.removeAllRanges(); s.addRange(r); document.execCommand("insertParagraph"); }
  document.execCommand("formatBlock", false, "<p>");
}
function insertHTML(h) { area.focus(); document.execCommand("insertHTML", false, h); changed(); }

function setStatus(t) { var s = $id("wd-status"); if (s) { s.textContent = t; if (/^All/.test(t)) { s.textContent = "Saved"; s.innerHTML = ico("saved") + s.innerHTML; } } }
function changed() {
  if (!editable || !cur) return;
  setStatus("Saving\u2026");
  clearTimeout(saveT);
  saveT = setTimeout(save, 900);
  fixTasks(); showDiagrams(); outline(); counts(); tableTools(); hereHint(); states();
}
/* the team's data is loaded afresh now and then (coming back to the tab, a teammate's save): the open document must
   then go into the new copy, or everything written from there on would be saved nowhere */
function useLive() {
  var l = rec(cur.id); if (l === cur) return;
  if (l) { if (titled) l.title = cur.title; cur = l; } else DOCLIB.links.push(cur);   // gone there but being written here: keep it
}
function save() {
  if (!cur || !area) return;
  useLive(); titled = false;
  var html = clean(area.innerHTML, true);
  cur.html = html;
  keepDiagrams();
  cur.text = plainText(html).slice(0, 4000);
  var dw = Object.keys(cur.diagrams || {}).map(function (k) { return WDia.words(cur.diagrams[k]); }).join(" ").slice(0, 4000); if (dw) cur.text += " " + dw;   // found by the wiki's search too
  cur.updated = dlToday(); cur.editedBy = me();
  cur.reviewed = dlToday(); cur.reviewedBy = me();     // editing it counts as a review
  var size = html.length + (cur.diagrams ? JSON.stringify(cur.diagrams).length : 0);
  dlSave();
  setStatus(size > 1500000 ? "Saved \u2014 this document is very large; use fewer or smaller images" : "All changes saved");
}
function counts() {
  var f = $id("wd-foot"); if (!f || !area) return;
  var w = (area.innerText || "").trim().split(/\s+/).filter(Boolean).length;
  f.textContent = w + " word" + (w === 1 ? "" : "s");
}
function outline() {
  var o = $id("wd-outline-list"); if (!o || !area) return;
  o.innerHTML = "";
  var hs = Array.prototype.filter.call(area.querySelectorAll("h1,h2,h3"), function (h) { return h.textContent.trim(); });
  if (!hs.length) { o.appendChild(el("div", "wd-oi no", "Headings you add show up here.")); return; }
  hs.forEach(function (h) {
    var b = el("button", "wd-oi l" + h.nodeName.slice(1), h.textContent.trim()); b.type = "button"; b.title = h.textContent.trim(); b._h = h;
    b.onclick = function () { h.scrollIntoView({ behavior: "smooth", block: "start" }); };
    o.appendChild(b);
  });
  outlineAt();
}
function outlineAt() {
  var o = $id("wd-outline-list"), sc = area && area.parentNode && area.parentNode.parentNode; if (!o || !sc) return;
  var y = sc.getBoundingClientRect().top + 90, on = null;
  Array.prototype.forEach.call(o.children, function (b) { if (b._h && b._h.getBoundingClientRect().top <= y) on = b; });
  if (!on) on = o.querySelector("button");
  Array.prototype.forEach.call(o.children, function (b) { b.classList.toggle("on", b === on); });
}
var COLORS = ["#000000", "#434343", "#666666", "#999999", "#B7B7B7", "#D9D9D9", "#EFEFEF", "#FFFFFF",
  "#980000", "#FF0000", "#FF9900", "#FFFF00", "#00FF00", "#00FFFF", "#4A86E8", "#0000FF",
  "#9900FF", "#FF00FF", "#E6B8AF", "#F4CCCC", "#FCE5CD", "#FFF2CC", "#D9EAD3", "#D0E0E3",
  "#C9DAF8", "#CFE2F3", "#D9D2E9", "#EAD1DC", "#CC4125", "#E69138", "#6AA84F", "#3C78D8"];
function colorPop(anchor, which) {
  var saved = saveSel();
  var g = el("div", "wd-sw");
  COLORS.forEach(function (c) {
    var b = el("button"); b.style.background = c; b.title = c;
    b.onmousedown = function (e) { e.preventDefault(); };
    b.onclick = function () { closePop(); restoreSel(saved); cmd(which, c); };
    g.appendChild(b);
  });
  var wrap = el("div"); wrap.appendChild(g);
  var none = el("button", "wd-b", which === "hiliteColor" ? "No highlight" : "Default colour"); none.style.width = "100%"; none.style.marginTop = "6px";
  none.onmousedown = function (e) { e.preventDefault(); };
  none.onclick = function () { closePop(); restoreSel(saved); cmd(which, which === "hiliteColor" ? "transparent" : "#202124"); };
  wrap.appendChild(none);
  openPop(anchor, wrap);
}
function saveSel() { var s = window.getSelection(); return s && s.rangeCount ? s.getRangeAt(0).cloneRange() : null; }
function restoreSel(r) { if (!r) return; area.focus(); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
/* ---------------------------------------------------------- a table's rows and columns */
function cellOf(n) { while (n && n !== area && !/^T[HD]$/.test(n.nodeName)) n = n.parentNode; return n && n !== area && area && area.contains(n) ? n : null; }
function curCell() { var s = window.getSelection(); return area && editable && s && s.rangeCount ? cellOf(s.anchorNode) : null; }
// the table that's selected as a whole (that's how undo leaves it)
function selTable() { var s = window.getSelection(); if (!area || !editable || !s || !s.rangeCount) return null; var r = s.getRangeAt(0), n = r.startContainer; n = n.nodeType === 1 ? n.childNodes[r.startOffset] : null; return n && n.nodeName === "TABLE" && area.contains(n) ? n : null; }
function tableOf(c) { while (c && c.nodeName !== "TABLE") c = c.parentNode; return c; }
// grid[row][column] = the cell there; a merged cell stands in every place it covers
function gridOf(t) {
  var g = [], R = t.rows.length; for (var i = 0; i < R; i++) g.push([]);
  Array.prototype.forEach.call(t.rows, function (tr, r) {
    var c = 0;
    Array.prototype.forEach.call(tr.cells, function (x) { while (g[r][c]) c++; var w = x.colSpan || 1, h = Math.min(x.rowSpan || R, R - r); for (var i = 0; i < h; i++) for (var j = 0; j < w; j++) g[r + i][c + j] = x; c += w; });
  });
  return g;
}
function placeOf(g, cell) { for (var r = 0; r < g.length; r++) { var c = g[r].indexOf(cell); if (c >= 0) return { r: r, c: c }; } return { r: 0, c: 0 }; }
function widthOf(g) { return Math.max.apply(null, g.map(function (r) { return r.length; })); }
function newCell(t, tag) { var x = t.ownerDocument.createElement(tag); x.innerHTML = "<br>"; return x; }
// put a cell into a row, before the first one of that row that stands at column c or later
function seat(t, g, r, c, x) { var tr = t.rows[r], at = null; for (var k = c; k < g[r].length && !at; k++) if (g[r][k] && g[r][k] !== x && g[r][k].parentNode === tr) at = g[r][k]; tr.insertBefore(x, at); }
var allHead = function (row) { return row.length > 0 && row.every(function (x) { return x.nodeName === "TH"; }); };
function addCol(t, c) {           // a new column at c
  var g = gridOf(t), wide = [];
  g.forEach(function (row, r) {
    var a = row[c - 1], b = row[c];
    if (a && a === b) { if (wide.indexOf(a) < 0) { wide.push(a); a.colSpan++; } return; }     // inside a merged cell: it gets wider
    seat(t, g, r, c, newCell(t, (b || a || { nodeName: "TD" }).nodeName));
  });
}
function addRow(t, r) {           // a new row at r
  var g = gridOf(t), n = widthOf(g), up = g[r - 1], dn = g[r], like = dn && !allHead(dn) ? dn : up && !allHead(up) ? up : null, tr = t.ownerDocument.createElement("tr"), tall = [];
  for (var c = 0; c < n; c++) {
    if (up && dn && up[c] && up[c] === dn[c]) { if (tall.indexOf(up[c]) < 0) { tall.push(up[c]); up[c].rowSpan++; } continue; }
    tr.appendChild(newCell(t, like && like[c] && like[c].nodeName === "TH" ? "TH" : "TD"));    // a first column of headings goes on; the top row's doesn't
  }
  var next = t.rows[r], last = t.rows[r - 1];
  if (next) next.parentNode.insertBefore(tr, next);
  else if (last.parentNode.nodeName === "THEAD") t.appendChild(t.ownerDocument.createElement("tbody")).appendChild(tr);
  else last.parentNode.appendChild(tr);
}
function delRow(t, r) {
  var g = gridOf(t), seen = [];
  g[r].forEach(function (x, c) { if (seen.indexOf(x) >= 0) return; seen.push(x); if (x.rowSpan > 1) { x.rowSpan--; if (x.parentNode === t.rows[r] && t.rows[r + 1]) seat(t, g, r + 1, c, x); } });
  t.rows[r].parentNode.removeChild(t.rows[r]);
}
function delCol(t, c) { var seen = []; gridOf(t).forEach(function (row) { var x = row[c]; if (!x || seen.indexOf(x) >= 0) return; seen.push(x); if (x.colSpan > 1) x.colSpan--; else x.parentNode.removeChild(x); }); }
function caretIn(x) { if (!x) return; area.focus({ preventScroll: true }); var r = document.createRange(), s = window.getSelection(); r.selectNodeContents(x); r.collapse(true); s.removeAllRanges(); s.addRange(r); x.scrollIntoView({ block: "nearest", inline: "nearest" }); }
/* change a table: `fn` works on a copy and says where the cursor goes; the copy then takes the table's place as one
   step of the editor's own undo */
function editTable(t, fn) {
  if (!t || !area.contains(t)) return;
  var all = function () { return area.querySelectorAll("table"); }, i = Array.prototype.indexOf.call(all(), t), n = all().length, k = t.cloneNode(true), to = fn(k), html = k.rows.length && widthOf(gridOf(k)) ? clean(k.outerHTML) : "";
  area.focus({ preventScroll: true }); var r = document.createRange(), s = window.getSelection(); r.selectNode(t); s.removeAllRanges(); s.addRange(r);
  if (!html) { document.execCommand("delete"); if (area.contains(t)) t.parentNode.removeChild(t); changed(); tableTools(); return; }
  document.execCommand("insertHTML", false, html);
  var now = all()[i], same = now && all().length === n && !area.contains(t) && now.rows.length === k.rows.length && widthOf(gridOf(now)) === widthOf(gridOf(k)) && now.textContent === k.textContent;
  if (!same) { document.execCommand("undo"); var old = all()[i]; if (old) { old.parentNode.replaceChild(k, old); now = k; } }     // the browser made something else of it: put it in directly
  if (now && to) caretIn((gridOf(now)[to.r] || [])[to.c]);
  changed(); tableTools();
}
var TABLE_DO = {
  below: function (t, p, x) { var r = p.r + (x ? Math.max(1, x.rowSpan) : 1); addRow(t, r); return { r: r, c: p.c }; },
  above: function (t, p) { addRow(t, p.r); return p; },
  right: function (t, p, x) { var c = p.c + (x ? Math.max(1, x.colSpan) : 1); addCol(t, c); return { r: p.r, c: c }; },
  left: function (t, p) { addCol(t, p.c); return p; },
  delrow: function (t, p) { delRow(t, p.r); return { r: Math.min(p.r, t.rows.length - 1), c: p.c }; },
  delcol: function (t, p) { delCol(t, p.c); return { r: p.r, c: Math.max(0, Math.min(p.c, t.rows.length ? widthOf(gridOf(t)) - 1 : 0)) }; },
  del: function (t) { while (t.rows.length) t.rows[0].parentNode.removeChild(t.rows[0]); return null; },
  color: function (t, p, x, v) { (v.at || [p]).forEach(function (q) { var c = (gridOf(t)[q.r] || [])[q.c]; if (c) { c.style.backgroundColor = v.c || ""; if (!c.getAttribute("style")) c.removeAttribute("style"); } }); return p; },
  widths: function (t, p, x, v) { Array.prototype.forEach.call(t.rows, function (tr) { Array.prototype.forEach.call(tr.cells, function (c) { c.removeAttribute("width"); }); }); gridOf(t)[0].forEach(function (c, i, row) { if (row.indexOf(c) === i) c.setAttribute("width", String(Math.round(v.slice(i, i + (c.colSpan || 1)).reduce(function (a, b) { return a + b; }, 0)))); }); return p; },
  lastrow: function (t) { var r = t.rows.length; addRow(t, r); return { r: r, c: 0 }; },
  lastcol: function (t) { var c = widthOf(gridOf(t)); addCol(t, c); return { r: 0, c: c }; }
};
var TABLE_BTNS = [["below", "Row below", "rowadd"], ["above", "Row above", "rowadd"], ["right", "Column right", "coladd"], ["left", "Column left", "coladd"], null, ["delrow", "Delete row"], ["delcol", "Delete column"], ["del", "Delete table"]];
function tableDo(what, t, v) {
  var x = curCell(); if (!t) { t = tableOf(x) || selTable(); if (!t) return; }
  if (what === "del" && t.textContent.trim() && !window.confirm("Delete the whole table?")) return;
  var p = x && tableOf(x) === t ? placeOf(gridOf(t), x) : { r: 0, c: 0 };
  editTable(t, function (k) { return TABLE_DO[what](k, p, x && tableOf(x) === t ? x : null, v); });
}
/* the buttons for the table the cursor is in, docked under the toolbar (so they hide nothing and stay put), and a ＋ on its right and bottom edge (also when the mouse is over it) */
var tools = null, tbar = null, hoverT = null;
function tableTools() {
  if (!tools || !area) return;
  var ct = tableOf(curCell()) || selTable(), t = ct || (hoverT && area.contains(hoverT) ? hoverT : null), er = tools.children[0], eb = tools.children[1];
  tbar.style.display = ct ? "" : "none"; tools.style.display = t ? "" : "none"; if (!t) return;
  var o = tools.parentNode.getBoundingClientRect(), b = t.getBoundingClientRect(), x = b.left - o.left, y = b.top - o.top;
  er.style.cssText = "left:" + (x + b.width + 3) + "px;top:" + y + "px;height:" + b.height + "px"; eb.style.cssText = "left:" + x + "px;top:" + (y + b.height + 3) + "px;width:" + b.width + "px";
  er._t = eb._t = t;
}
function tableToolsIn(sheet, sc, body) {
  tools = el("div", "wd-tt"); tbar = el("div", "wd-tbw"); var bar = el("div", "wd-tb");
  TABLE_BTNS.forEach(function (x) { bar.appendChild(x ? btn(/^del/.test(x[0]) ? "x" : "", (x[2] ? ico(x[2]) : "") + mtEsc(x[1]), "", function () { tableDo(x[0]); }) : el("i")); });
  bar.insertBefore(btn("", ico("fill") + "Colour", "", cellColor), bar.querySelector(".x")); bar.insertBefore(el("i"), bar.querySelector(".x"));
  tbar.appendChild(bar); body.appendChild(tbar);
  tools.append(btn("wd-te r", "\uFF0B", "", function (b) { tableDo("lastcol", b._t); }), btn("wd-te b", "\uFF0B", "", function (b) { tableDo("lastrow", b._t); }));
  tools.children[0].title = "Add a column"; tools.children[1].title = "Add a row"; colDrag(sheet);
  sheet.appendChild(tools); hoverT = null;
  sc.addEventListener("mousemove", function (e) {
    var c = cellOf(e.target), t = c && tableOf(c);
    if (!t && hoverT) { var b = hoverT.getBoundingClientRect(); if (e.clientX > b.left - 6 && e.clientX < b.right + 26 && e.clientY > b.top - 6 && e.clientY < b.bottom + 26) t = hoverT; }
    if (t !== hoverT) { hoverT = t; tableTools(); }
  });
  tableTools();
}
document.addEventListener("selectionchange", function () { if (tools) tableTools(); });
window.addEventListener("resize", function () { if (tools) tableTools(); if (pic) picAt(); hideBub(); closeSlash(); });
/* a soft background for the cell the cursor is in, or for all that are selected */
var SOFT = ["", "#FDE7DC", "#FFF4CC", "#E2F3E5", "#DDEBFB", "#ECE4FA", "#FBE2EA", "#EEF0F3"], SOFT_NAME = ["None", "Orange", "Yellow", "Green", "Blue", "Purple", "Pink", "Grey"];
function cellColor(anchor) {
  var x = curCell(), t = tableOf(x), s = window.getSelection(); if (!x) return;
  var g = gridOf(t), at = [], r = s.getRangeAt(0); g.forEach(function (row, i) { row.forEach(function (c, j) { if ((c === x || (!s.isCollapsed && r.intersectsNode(c))) && placeOf(g, c).r === i && placeOf(g, c).c === j) at.push({ r: i, c: j }); }); });
  var w = el("div", "wd-row"); SOFT.forEach(function (c, i) { var b = btn("wd-b", "", SOFT_NAME[i], function () { closePop(); tableDo("color", null, { c: c, at: at }); }), d = el("span"); d.style.cssText = "width:20px;height:20px;border-radius:50%;border:1px solid #C7CBD1;background:" + (c || "linear-gradient(135deg,#fff 46%,#D93025 46% 54%,#fff 54%)"); b.appendChild(d); w.appendChild(b); }); openPop(anchor, w);
}
/* drag the line between two columns to make them wider or narrower */
function colDrag(sheet) {
  var line = el("div", "wd-cr"), hot = null, drag = null; line.style.display = "none"; sheet.appendChild(line);
  var near = function (e) { var c = cellOf(e.target); if (!c) return null; var b = c.getBoundingClientRect(), t = tableOf(c), g = gridOf(t), p = placeOf(g, c); if (b.right - e.clientX < 6 && p.c + c.colSpan < widthOf(g)) return { t: t, i: p.c + c.colSpan - 1 }; if (e.clientX - b.left < 5 && p.c > 0) return { t: t, i: p.c - 1 }; return null; };
  var show = function (x, t) { var o = sheet.getBoundingClientRect(), b = t.getBoundingClientRect(); line.style.cssText = "left:" + (x - o.left - 1.5) + "px;top:" + (b.top - o.top) + "px;height:" + b.height + "px"; };
  area.addEventListener("pointermove", function (e) { if (drag || e.buttons) return; var h = near(e); area.classList.toggle("colr", !!h); hot = h; });
  area.addEventListener("pointerdown", function (e) {
    if (e.button || !hot || !near(e)) return; e.preventDefault(); e.stopPropagation();
    var g = gridOf(hot.t), n = widthOf(g), w = []; for (var i = 0; i < n; i++) { var one = null; g.forEach(function (row) { if (!one && row[i] && row[i].colSpan === 1) one = row[i]; }); w.push(one ? one.getBoundingClientRect().width : 60); }
    drag = { t: hot.t, i: hot.i, w: w, x: e.clientX, d: 0 }; show(e.clientX, hot.t); area.setPointerCapture(e.pointerId);
  }, true);
  area.addEventListener("pointermove", function (e) { if (!drag) return; drag.d = Math.max(44 - drag.w[drag.i], Math.min(drag.w[drag.i + 1] - 44, e.clientX - drag.x)); show(drag.x + drag.d, drag.t); });
  var end = function (ok) { if (!drag) return; var d = drag; drag = hot = null; line.style.display = "none"; area.classList.remove("colr"); if (!ok || Math.abs(d.d) < 3) return; d.w[d.i] += d.d; d.w[d.i + 1] -= d.d; tableDo("widths", d.t, d.w); };
  area.addEventListener("pointerup", function () { end(true); }); area.addEventListener("pointercancel", function () { end(false); });
}
/* Tab: the next cell, and a new row after the last one. Shift+Tab: back */
function tableTab(e) {
  var x = curCell(); if (!x) return false; e.preventDefault();
  var t = tableOf(x), cells = Array.prototype.filter.call(t.querySelectorAll("th,td"), function (c) { return tableOf(c) === t; }), n = cells[cells.indexOf(x) + (e.shiftKey ? -1 : 1)];
  if (n) caretIn(n); else if (!e.shiftKey) tableDo("lastrow", t);
  return true;
}
function tablePop(anchor) {
  if (curCell()) {                                                // in a table already: change this one
    var m = el("div", "wd-menu"); TABLE_BTNS.forEach(function (x) { if (!x) return; m.appendChild(btn("", mtEsc(x[1]), "", function () { closePop(); tableDo(x[0]); })); }); openPop(anchor, m); return;
  }
  var saved = saveSel();
  var g = el("div", "wd-grid"), lbl = el("div", "wd-gl", "Pick a size");
  for (var r = 1; r <= 8; r++) for (var c = 1; c <= 8; c++) (function (r, c) {
    var s = el("span");
    s.onmouseover = function () { Array.prototype.forEach.call(g.children, function (x, i) { x.classList.toggle("hot", Math.floor(i / 8) < r && i % 8 < c); }); lbl.textContent = c + " \u00d7 " + r; };
    s.onmousedown = function (e) { e.preventDefault(); };
    s.onclick = function () { closePop(); restoreSel(saved); putTable(r, c); };
    g.appendChild(s);
  })(r, c);
  var w = el("div"); w.append(g, lbl); openPop(anchor, w);
}
/* ---------------------------------------------------------- links: a small form, and a card on the link you click */
function linkAt() { var s = window.getSelection(), n = s && s.anchorNode; while (n && n !== area && n.nodeName !== "A") n = n.parentNode; return n && n !== area && area && area.contains(n) ? n : null; }
function rectOfSel() { var s = window.getSelection(), r = s && s.rangeCount ? s.getRangeAt(0) : null, b = r && r.getBoundingClientRect(); if (!b || (!b.width && !b.height && !b.top)) { var n = r && (r.startContainer.nodeType === 1 ? r.startContainer.childNodes[r.startOffset] || r.startContainer : r.startContainer.parentNode); b = n && n.getBoundingClientRect ? n.getBoundingClientRect() : area.getBoundingClientRect(); } return { getBoundingClientRect: function () { return b; } }; }
function addLink() {
  hideBub(); var a = linkAt(), saved = saveSel(), txt = a ? a.textContent : String(window.getSelection() || ""), where = a || rectOfSel(), f = el("form", "wd-lf"), err = el("p"), L = function (name, v, ph) { var l = el("label", "", name), i = el("input"); i.value = v; i.placeholder = ph; l.appendChild(i); f.appendChild(l); return i; };
  var t = L("Text", txt, "Words to show"), u = L("Link", a ? a.getAttribute("href") : "", "Paste a link"), d = el("div"), no = el("button", "", "Cancel"), ok = el("button", "pri", a ? "Save" : "Add link"); no.type = "button"; no.onclick = function () { closePop(); restoreSel(saved); }; d.append(no, ok); f.append(err, d);
  f.onsubmit = function (e) {
    e.preventDefault(); var url = safeUrl(u.value); if (!url) { err.textContent = u.value.trim() ? "That doesn't look like a web link." : "Paste a link first."; u.focus(); return; }
    var words = t.value.trim() || u.value.trim(); closePop(); restoreSel(saved);
    if (a && area.contains(a)) { var r = document.createRange(), s = window.getSelection(); r.selectNode(a); s.removeAllRanges(); s.addRange(r); }
    if (!a && txt && words === txt.trim()) { cmd("createLink", url); window.getSelection().collapseToEnd(); }      // the selected words keep their look
    else insertHTML("<a href=\"" + url.replace(/"/g, "&quot;") + "\" target=\"_blank\" rel=\"noopener noreferrer\">" + mtEsc(words) + "</a>" + (a || txt ? "" : "&nbsp;"));
  };
  f.onkeydown = function (e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); no.onclick(); } };
  openPop(where, f); (txt ? u : t.value ? u : u).focus(); u.select();
}
function linkCard(a) {
  var c = el("div", "wd-card"), l = el("a", "", a.getAttribute("href").replace(/^https?:\/\/(www\.)?/, "")); l.href = a.href; l.target = "_blank"; l.rel = "noopener noreferrer"; c.appendChild(l);
  c.append(btn("wd-b", ico("open"), "Open", function () { window.open(a.href, "_blank", "noopener"); }), btn("wd-b", ico("copy"), "Copy link", function () { try { navigator.clipboard.writeText(a.href); toast("Link copied"); } catch (_) { } closePop(); }));
  if (editable) c.append(btn("wd-b", ico("edit"), "Change it", function () { caretIn(a); closePop(); addLink(); }), btn("wd-b", ico("trash"), "Take the link off", function () { closePop(); var r = document.createRange(), s = window.getSelection(); r.selectNodeContents(a); s.removeAllRanges(); s.addRange(r); cmd("unlink"); window.getSelection().collapseToEnd(); }));
  openPop(a, c);
}
// images: shrink to at most 1200px wide, as JPEG/PNG, so the wiki stays light
function imageToData(file, cb) {
  if (!file || !/^image\//.test(file.type)) return;
  var fr = new FileReader();
  fr.onload = function () {
    var img = new Image();
    img.onload = function () {
      var max = 1200, w = img.width, h = img.height;
      if (w > max) { h = Math.round(h * max / w); w = max; }
      var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      var cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
      var png = /png|gif/.test(file.type) && w * h < 400000;
      cb(cv.toDataURL(png ? "image/png" : "image/jpeg", 0.82));
    };
    img.src = fr.result;
  };
  fr.readAsDataURL(file);
}
function pickImage() {
  var saved = saveSel();
  var inp = el("input"); inp.type = "file"; inp.accept = "image/*";
  inp.onchange = function () { imageToData(inp.files[0], function (d) { restoreSel(saved); ownLine(); insertHTML("<img src=\"" + d + "\" alt=\"\"><p><br></p>"); }); };
  inp.click();
}
function newTick() { var cb = document.createElement("input"); cb.type = "checkbox"; cb.className = "wd-tk"; return cb; }
function ulAt() { var s = window.getSelection(), n = s && s.anchorNode; while (n && n !== area && n.nodeName !== "UL") n = n.parentNode; return n && n !== area ? n : null; }
function liAt() { var s = window.getSelection(), n = s && s.anchorNode; while (n && n !== area && n.nodeName !== "LI") n = n.parentNode; return n && n !== area && n.parentNode.classList.contains("wd-tasks") ? n : null; }
function taskList() {
  area.focus(); var u = ulAt();
  if (u && u.classList.contains("wd-tasks")) { offTasks(); return; }                     // again: ordinary lines
  if (!u) { document.execCommand("insertUnorderedList"); listOut(); u = ulAt(); }
  if (u) { u.classList.add("wd-tasks"); fixTasks(); }
  changed();
}
function offTasks() { var u = ulAt(); if (!u) return; Array.prototype.forEach.call(u.querySelectorAll("input.wd-tk"), function (x) { x.remove(); }); u.classList.remove("wd-tasks"); document.execCommand("insertUnorderedList"); changed(); }
/* every line of a checklist has one box, in front: also the line Enter has just made, and one put together by Backspace */
function fixTasks() {
  if (!area || !editable) return;
  Array.prototype.forEach.call(area.querySelectorAll("ul.wd-tasks>li"), function (li) {
    var b = li.querySelectorAll(":scope>input.wd-tk"); for (var i = 1; i < b.length; i++) b[i].remove();
    if (b[0]) { if (li.firstChild !== b[0]) li.insertBefore(b[0], li.firstChild); return; }
    var s = window.getSelection(), here = s && s.rangeCount && s.isCollapsed && (s.anchorNode === li || li.contains(s.anchorNode)), n = s && s.anchorNode, o = s && s.anchorOffset;
    li.insertBefore(newTick(), li.firstChild);
    if (here && n === li) { var r = document.createRange(); r.setStart(li, o + 1); r.collapse(true); s.removeAllRanges(); s.addRange(r); }
  });
  Array.prototype.forEach.call(area.querySelectorAll("input.wd-tk"), function (x) { if (!x.parentNode.parentNode.classList || !x.parentNode.parentNode.classList.contains("wd-tasks")) x.remove(); });
}
function atStart(li) { var s = window.getSelection(); if (!s.isCollapsed) return false; var r = document.createRange(); r.setStart(li, 0); r.setEnd(s.anchorNode, s.anchorOffset); return !r.toString().trim(); }
/* Backspace in front of a line's words, or Enter on an empty line, takes it out of the checklist */
function leaveTask(li) {
  var x = li.querySelector(":scope>input.wd-tk"); if (x) x.remove(); document.execCommand("outdent");
  var n = window.getSelection().anchorNode; while (n && n !== area && n.parentNode !== area) n = n.parentNode;
  if (n && (n === area || n.nodeType === 3 || !/^(P|H\d|UL|OL)$/.test(n.nodeName))) document.execCommand("formatBlock", false, "<p>");
  changed();
}

/* ---------------------------------------------------------- "/": insert anything · "# ", "- "…: a line that turns into something */
function setBlock(tag) { return function () { block(tag); }; }
var INSERT = [
  ["Text", "Plain paragraph", "text", "normal paragraph", setBlock("p")], ["Heading 1", "Big section title", "h1", "title h1 #", setBlock("h1")], ["Heading 2", "Section title", "h2", "h2 ##", setBlock("h2")], ["Heading 3", "Small title", "h3", "h3 ###", setBlock("h3")],
  ["Checklist", "Things to tick off", "check", "todo task checkbox []", function () { taskList(); }], ["Bulleted list", "A simple list", "bullets", "bullet points ul -", function () { cmd("insertUnorderedList"); }], ["Numbered list", "Steps, in order", "numbers", "ol steps 1.", function () { cmd("insertOrderedList"); }],
  ["Table", "Rows and columns", "table", "grid sheet", function () { putTable(3, 3); }], ["Picture", "Upload an image", "image", "photo image screenshot", function () { pickImage(); }], ["Diagram", "Flow chart, org chart, from Claude", "diagram", "flowchart flow chart claude board", function () { addDiagram(); }],
  ["Link", "To a page, doc or video", "link", "url web", function () { addLink(); }], ["Quote", "Make a line stand out", "quote", "blockquote callout >", setBlock("blockquote")], ["Divider", "A line across the page", "hr", "line separator ---", function () { putRule(); }], ["Code", "For code or exact text", "code", "pre monospace", setBlock("pre")]
];
var slash = null;       // { node, at, box, list, i }: the "/" that was typed and the menu under it
function closeSlash() { if (slash) { slash.box.remove(); slash = null; } }
function slashOpen() {
  var s = window.getSelection(); if (!s.isCollapsed || s.anchorNode.nodeType !== 3) return; var n = s.anchorNode, o = s.anchorOffset;
  if (n.nodeValue[o - 1] !== "/" || (o > 1 && !/\s/.test(n.nodeValue[o - 2])) || inCode()) return;                 // "and/or" stays "and/or"
  slash = { node: n, at: o - 1, box: el("div", "wd-pop wd-ins"), i: 0 }; slash.box.setAttribute("role", "listbox"); $id("wd-page").appendChild(slash.box); slashDraw("");
}
function slashDraw(q) {
  q = q.toLowerCase().trim(); var words = function (x) { return (x[0] + " " + x[3]).toLowerCase(); };
  slash.list = INSERT.filter(function (x) { return (window.WDia || x[2] !== "diagram") && (!q || words(x).split(" ").some(function (w) { return w.indexOf(q) === 0; }) || x[0].toLowerCase().indexOf(q) >= 0); });
  if (!slash.list.length) { closeSlash(); return; }
  slash.i = Math.min(slash.i, slash.list.length - 1); slash.box.innerHTML = ""; slash.box.appendChild(el("h5", "", "Insert"));
  slash.list.forEach(function (x, i) { var b = btn(i === slash.i ? "on" : "", "<span>" + ico(x[2]) + "</span><span>" + x[0] + "<small>" + x[1] + "</small></span>", "", function () { slashDo(i); }); b.setAttribute("role", "option"); b.onmousemove = function () { if (slash && slash.i !== i) { slash.i = i; Array.prototype.forEach.call(slash.box.querySelectorAll("button"), function (y, j) { y.className = j === i ? "on" : ""; }); } }; slash.box.appendChild(b); });
  var r = document.createRange(); r.setStart(slash.node, slash.at); r.setEnd(slash.node, slash.at + 1); var b = r.getBoundingClientRect(), H = slash.box.offsetHeight;
  slash.box.style.left = Math.max(8, Math.min(b.left, window.innerWidth - 312)) + "px"; slash.box.style.top = (b.bottom + 8 + H < window.innerHeight ? b.bottom + 8 : Math.max(8, b.top - H - 8)) + "px";
  var on = slash.box.querySelector(".on"); if (on) on.scrollIntoView({ block: "nearest" });
}
function slashType() {        // what's typed after the "/" narrows the list
  if (!slash) { slashOpen(); return; }
  var s = window.getSelection(), n = slash.node; if (!s.isCollapsed || s.anchorNode !== n || s.anchorOffset <= slash.at || n.nodeValue[slash.at] !== "/") { closeSlash(); return; }
  var q = n.nodeValue.slice(slash.at + 1, s.anchorOffset); if (/^\s|\s\s/.test(q) || q.length > 20) { closeSlash(); return; } slash.i = 0; slashDraw(q);
}
function slashDo(i) {
  var x = slash.list[i], s = window.getSelection(), r = document.createRange(); area.focus(); r.setStart(slash.node, slash.at); r.setEnd(slash.node, Math.max(slash.at + 1, s.anchorNode === slash.node ? s.anchorOffset : slash.at + 1)); s.removeAllRanges(); s.addRange(r); closeSlash();
  document.execCommand("delete"); x[4](); changed();
}
function slashKey(e) {
  if (!slash) return false; var n = slash.list.length;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { slash.i = (slash.i + (e.key === "ArrowDown" ? 1 : n - 1)) % n; var q = slash.node.nodeValue.slice(slash.at + 1, window.getSelection().anchorOffset); slashDraw(q); }
  else if (e.key === "Enter" || e.key === "Tab") slashDo(slash.i); else if (e.key === "Escape") { e.stopPropagation(); closeSlash(); } else return false;
  e.preventDefault(); return true;
}
function blockAt() { var s = window.getSelection(), n = s && s.anchorNode; while (n && n !== area && !/^(P|DIV|H[1-6]|BLOCKQUOTE|PRE|LI|TD|TH)$/.test(n.nodeName)) n = n.parentNode; return n && area && (n === area || area.contains(n)) ? n : null; }
function inCode() { var n = blockAt(); return !!n && n.nodeName === "PRE"; }
var LINE = { "#": setBlock("h1"), "##": setBlock("h2"), "###": setBlock("h3"), "-": function () { cmd("insertUnorderedList"); }, "*": function () { cmd("insertUnorderedList"); }, "1.": function () { cmd("insertOrderedList"); }, "1)": function () { cmd("insertOrderedList"); }, "[]": function () { taskList(); }, "[ ]": function () { taskList(); }, ">": setBlock("blockquote") };
function lineStart() {        // the words between the start of the line and the cursor
  var s = window.getSelection(), b = blockAt(); if (!s.isCollapsed || !b || /^(LI|PRE|H\d)$/.test(b.nodeName)) return null; var r = document.createRange(); r.setStart(b, 0); r.setEnd(s.anchorNode, s.anchorOffset);
  if (b === area || b.nodeName === "TD" || b.nodeName === "TH") { if (s.anchorNode.nodeType !== 3) return null; r.setStart(s.anchorNode, 0); if (s.anchorNode.previousSibling && !/^(BR|P|DIV|UL|OL|TABLE|FIGURE)$/.test(s.anchorNode.previousSibling.nodeName)) return null; }
  return r;
}
function lineTurns(e) {
  var r = lineStart(); if (!r) return false; var w = r.toString().replace(/\u00a0/g, " "), fn = e.key === " " ? LINE[w] : null;
  if (e.key === "Enter" && w === "---") fn = putRule; if (!fn) return false;
  e.preventDefault(); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand("delete"); fn(); changed(); return true;
}
function putRule() { ownLine(); insertHTML("<hr><p><br></p>"); }
function putTable(r, c) {
  var rows = ""; for (var i = 0; i < r; i++) { var cells = ""; for (var j = 0; j < c; j++) cells += i === 0 ? "<th><br></th>" : "<td><br></td>"; rows += "<tr>" + cells + "</tr>"; }
  ownLine(); var was = Array.prototype.slice.call(area.querySelectorAll("table")); insertHTML("<table class=\"wd-tbl\"><tbody>" + rows + "</tbody></table><p><br></p>");
  var t = Array.prototype.find.call(area.querySelectorAll("table"), function (x) { return was.indexOf(x) < 0; }); if (t) caretIn(t.rows[0].cells[0]); tableTools();
}
/* the empty line the cursor is on says what can be done there */
function hereHint() {
  if (!area) return; var b = editable && document.activeElement === area ? blockAt() : null; if (b && (b === area || !/^(P|DIV)$/.test(b.nodeName) || b.parentNode !== area || b.textContent || b.querySelector("img,input,figure"))) b = null;
  Array.prototype.forEach.call(area.querySelectorAll(".wd-here"), function (x) { if (x !== b) { x.classList.remove("wd-here"); x.removeAttribute("data-ph"); if (!x.className) x.removeAttribute("class"); } });
  if (b) { b.classList.add("wd-here"); b.setAttribute("data-ph", "Write, or type / to insert"); }
}

/* ---------------------------------------------------------- the small bar above selected text */
var bub = null;
function hideBub() { if (bub) { bub.remove(); bub = null; } }
function showBub() {
  var s = window.getSelection(); if (!area || !editable || !s.rangeCount || s.isCollapsed || !area.contains(s.anchorNode) || !area.contains(s.focusNode) || !s.toString().trim() || pop || slash) { hideBub(); return; }
  if (!bub) {
    bub = el("div", "wd-bub"); bub.append(btn("wd-b", ico("bold"), "Bold", function () { cmd("bold"); }), btn("wd-b", ico("italic"), "Italic", function () { cmd("italic"); }), btn("wd-b", ico("underline"), "Underline", function () { cmd("underline"); }), btn("wd-b", ico("strike"), "Cross out", function () { cmd("strikeThrough"); }), el("span", "wd-sep"),
      btn("wd-b", ico("marker"), "Highlight", function (b) { colorPop(b, "hiliteColor"); }), btn("wd-b", ico("link"), "Link", addLink), el("span", "wd-sep"), btn("wd-b", ico("h2"), "Heading", function () { block(blockName() === "h2" ? "p" : "h2"); }), btn("wd-b", ico("quote"), "Quote", function () { block(blockName() === "blockquote" ? "p" : "blockquote"); }));
    ["bold", "italic", "underline", "strikeThrough"].forEach(function (q, i) { bub.children[i]._q = q; }); $id("wd-page").appendChild(bub);
  }
  var b = s.getRangeAt(0).getBoundingClientRect(), v = area.parentNode.parentNode.getBoundingClientRect(), up = b.top - bub.offsetHeight - 10; if (b.bottom < v.top || b.top > v.bottom) { hideBub(); return; }
  bub.style.left = Math.max(8, Math.min(b.left + b.width / 2 - bub.offsetWidth / 2, window.innerWidth - bub.offsetWidth - 8)) + "px"; bub.style.top = (up > v.top + 4 ? up : Math.min(b.bottom + 10, v.bottom - 50)) + "px"; states();
}

/* ---------------------------------------------------------- pictures: click one to size it */
var pic = null;         // { img, box }
function picOff() { if (pic) { pic.box.remove(); pic = null; } }
function picAt() { if (!pic || !area || !area.contains(pic.img)) { picOff(); return; } var o = pic.box.parentNode.getBoundingClientRect(), b = pic.img.getBoundingClientRect(); pic.box.style.left = b.left - o.left + "px"; pic.box.style.top = b.top - o.top + "px"; pic.box.style.width = b.width + "px"; pic.box.style.height = b.height + "px"; }
function picOn(img) {
  picOff(); var box = el("div", "wd-im"), grip = el("i"), bar = el("div"), full = function () { return img.parentNode.getBoundingClientRect().width || area.offsetWidth; }; pic = { img: img, box: box };
  [["Small", .33], ["Medium", .6], ["Full width", 1]].forEach(function (z) { bar.appendChild(btn("wd-b", z[0], "", function () { picSize(Math.round(full() * z[1])); })); });
  bar.append(btn("wd-b", ico("left"), "Left", function () { picDo("justifyLeft"); }), btn("wd-b", ico("center"), "Centre", function () { picDo("justifyCenter"); }), btn("wd-b", ico("trash"), "Delete", function () { picSel(); picOff(); cmd("delete"); }));
  grip.addEventListener("pointerdown", function (e) {
    e.preventDefault(); grip.setPointerCapture(e.pointerId); var x = e.clientX, w = img.getBoundingClientRect().width, max = full(), n = w;
    grip.onpointermove = function (ev) { n = Math.max(60, Math.min(max, w + ev.clientX - x)); img.style.width = n + "px"; picAt(); };
    grip.onpointerup = grip.onpointercancel = function () { grip.onpointermove = grip.onpointerup = grip.onpointercancel = null; img.style.width = ""; if (Math.abs(n - w) > 2) picSize(Math.round(n)); else picAt(); };
  });
  box.append(grip, bar); area.parentNode.appendChild(box); picAt();
}
function picSel() { var r = document.createRange(), s = window.getSelection(); area.focus({ preventScroll: true }); r.selectNode(pic.img); s.removeAllRanges(); s.addRange(r); }
function picDo(c) { var img = pic.img; picSel(); cmd(c); if (area.contains(img)) picOn(img); }
function picSize(w) {        // through the editor, so undo takes it back
  var i = Array.prototype.indexOf.call(area.querySelectorAll("img"), pic.img), k = pic.img.cloneNode(); k.removeAttribute("style"); k.setAttribute("width", String(w)); picSel(); insertHTML(clean(k.outerHTML)); var n = area.querySelectorAll("img")[i]; if (n) picOn(n); else picOff();
}
/* ---------------------------------------------------------- diagrams (wiki-diagram.js) */
var SEEN = {};     // every diagram shown in this visit: undo, and copy-paste between documents, bring one back from here
var DRAWN = {};    // ids changed here since the last save
function diaOf(id) { return (cur.diagrams && cur.diagrams[id] && !DRAWN[id] ? cur.diagrams[id] : SEEN[id]) || null; }
function newDiaId() { return "d-" + Math.random().toString(36).slice(2, 10); }
/* the record keeps the diagrams that are in the document: the ones changed here from here, the rest as they are saved */
function keepDiagrams() {
  var out = {}, n = 0;
  Array.prototype.forEach.call(area.querySelectorAll("figure.wd-dia"), function (f) { var id = f.getAttribute("data-dia"), d = diaOf(id); if (d) { out[id] = d; n++; } });
  if (n) cur.diagrams = out; else delete cur.diagrams;
  DRAWN = {};
}
var DIA_CSS = ":host{display:block}.b{position:relative;border:1px solid transparent;border-radius:10px;padding:4px;cursor:pointer}.b:hover,.b:focus-within{border-color:#DADCE0}" +
  "svg{display:block;max-width:100%;height:auto;margin:0 auto}.t{position:absolute;right:8px;top:8px;display:flex;gap:4px;opacity:0;transition:opacity .12s}.b:hover .t,.b:focus-within .t{opacity:1}" +
  "button{border:1px solid #DADCE0;background:#fff;color:#202124;border-radius:8px;padding:5px 10px;font:500 12.5px/1.3 Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.08)}button:hover{background:#F1F3F4}" +
  ".n{color:#80868B;font:14px/1.5 Inter,system-ui,sans-serif;text-align:center;padding:34px 12px;border:1px dashed #DADCE0;border-radius:8px}@media(hover:none){.t{opacity:1;position:static;justify-content:flex-end;margin-bottom:6px}}";
function drawFig(f) {
  var id = f.getAttribute("data-dia"), d = diaOf(id);
  if (!f._root || f.firstChild !== f._root.host) { f.textContent = ""; f._root = f.appendChild(el("div")).attachShadow({ mode: "open" }); }   // apart from the text: not typed in, counted or copied as words
  var root = f._root; f.contentEditable = "false"; root.innerHTML = "";
  var st = el("style"); st.textContent = DIA_CSS; var b = el("div", "b"); root.append(st, b);
  if (d) SEEN[id] = d;
  if (d && d.els && d.els.length) b.innerHTML = WDia.svg(d);
  else b.appendChild(el("div", "n", d ? (editable ? "Empty diagram \u2014 click to draw" : "Empty diagram") : "This diagram isn't available any more"));
  var t = el("div", "t"), T = function (label, title, fn) { var x = el("button", "", label); x.type = "button"; x.title = title; x.onclick = function (e) { e.stopPropagation(); fn(); }; t.appendChild(x); };
  if (d) T(editable ? "\u270E Edit" : "\u26F6 Open", editable ? "Edit this diagram" : "See it full screen", function () { openDia(f); });
  if (d && d.els && d.els.length) {
    if (editable) T(d.wide ? "Normal width" : "Wider", d.wide ? "Fit it to the page" : "Use a wide page, so the words are easier to read", function () { var c = JSON.parse(JSON.stringify(diaOf(id))); c.wide = !c.wide; SEEN[id] = c; DRAWN[id] = 1; drawFig(f); wideSheet(); changed(); });
    T("\u2B07 Picture", "Download as a PNG picture", function () { WDia.png(diaOf(id), cur.title); });
  }
  if (editable) T("Remove", "Take it out of the document (undo brings it back)", function () { dropFig(f); });
  b.appendChild(t);
  b.onclick = function (e) { if (d && !(e.target.closest && e.target.closest("a"))) openDia(f); };
  f._wd = id;
}
function wideSheet() { var s = area && area.parentNode; if (s) s.classList.toggle("wide", Array.prototype.some.call(area.querySelectorAll("figure.wd-dia"), function (f) { var d = diaOf(f.getAttribute("data-dia")); return !!(d && d.wide); })); }
/* draws the ones that aren't yet: just opened, pasted, or brought back by undo */
function showDiagrams() {
  if (!area || !window.WDia) return;
  var ids = {};
  Array.prototype.forEach.call(area.querySelectorAll("figure.wd-dia"), function (f) {
    var id = f.getAttribute("data-dia");
    if (ids[id]) { var c = diaOf(id), n = newDiaId(); if (c) { SEEN[n] = JSON.parse(JSON.stringify(c)); DRAWN[n] = 1; } f.setAttribute("data-dia", id = n); }   // a pasted copy becomes its own diagram
    ids[id] = 1;
    if (f._wd !== id || !f._root || f.firstChild !== f._root.host) drawFig(f);
  });
  wideSheet();
}
function dropFig(f) {
  area.focus(); var r = document.createRange(); r.selectNode(f); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
  document.execCommand("delete"); if (f.isConnected) f.remove(); changed();
}
function openDia(f) {
  if (editable) useLive();                            // a teammate may have changed it since
  var id = f.getAttribute("data-dia"), d = diaOf(id); if (!d) return;
  WDia.open({ data: d, title: cur.title, edit: editable,
    onChange: function (x) { SEEN[id] = x; DRAWN[id] = 1; if (area && area.contains(f)) { drawFig(f); wideSheet(); } changed(); },
    onClose: function (x) { if (editable && area && area.contains(f)) { if (!x.els.length) dropFig(f); else f.scrollIntoView({ block: "nearest" }); } } });
}
/* puts a diagram where the cursor is (or at the end), and opens the editor on it when `draw` */
function insertDiagram(d, draw, sel) {
  var id = newDiaId(); SEEN[id] = d; DRAWN[id] = 1;
  if (sel && area.contains(sel.startContainer)) restoreSel(sel); else { area.focus(); var r = document.createRange(); r.selectNodeContents(area); r.collapse(false); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
  ownLine(); insertHTML("<figure class=\"wd-dia\" data-dia=\"" + id + "\" contenteditable=\"false\">\u00a0</figure><p><br></p>");
  var f = area.querySelector("figure[data-dia=\"" + id + "\"]");
  if (!f) { f = el("figure", "wd-dia"); f.setAttribute("data-dia", id); area.append(f, el("p")); changed(); }
  if (draw) openDia(f); else f.scrollIntoView({ behavior: "smooth", block: "center" });
}
function addDiagram() {
  if (!cur || !editable || !window.WDia) return;
  var sel = saveSel();
  WDia.gallery({ onPick: function (d) { insertDiagram(d, true, sel); } });
}
/* a board copied in Claude and pasted straight into the document */
function pasteBoard(html, text) {
  if (!window.WDia || !(WDia.isBoard(html) || /^```(mermaid|json)\b/.test(text || ""))) return false;
  var r = WDia.read(html, text);
  if (r && r.els) { insertDiagram(WDia.ready(r.els), false, saveSel()); toast(r.note || "Diagram added \u2014 click it to edit"); return true; }
  if (WDia.isBoard(html)) { if (r && r.error) toast(r.error); return true; }
  return false;
}
function printHtml() {
  var d = new DOMParser().parseFromString("<body>" + clean(cur.html || "") + "</body>", "text/html");
  Array.prototype.forEach.call(d.querySelectorAll("figure.wd-dia"), function (f) { var x = diaOf(f.getAttribute("data-dia")); if (x && window.WDia) f.innerHTML = WDia.svg(x, { file: true }); else f.remove(); });
  return d.body.innerHTML;
}
function printDoc() {
  var w = window.open("", "_blank");
  if (!w) { toast("Allow pop-ups to print"); return; }
  w.document.write("<!doctype html><html><head><meta charset=\"utf-8\"><title>" + mtEsc(cur.title) + "</title><style>body{font-family:Arial,sans-serif;max-width:760px;margin:40px auto;color:#202124;line-height:1.6}img{max-width:100%}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:6px 8px}blockquote{border-left:3px solid #ccc;margin:8px 0;padding:2px 14px;color:#555}pre{background:#f5f5f5;padding:10px;white-space:pre-wrap}ul.wd-tasks{list-style:none;padding-left:4px}figure{margin:16px 0;break-inside:avoid}figure svg{max-width:100%;height:auto}</style></head><body><h1>" + mtEsc(cur.title) + "</h1>" + printHtml() + "</body></html>");
  w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 300);
}

var STYLES = [["p", "Normal text", "font-size:15px", "Ctrl+Alt+0"], ["h1", "Heading 1", "font-size:23px;font-weight:650", "Ctrl+Alt+1"], ["h2", "Heading 2", "font-size:19px;font-weight:650", "Ctrl+Alt+2"], ["h3", "Heading 3", "font-size:16px;font-weight:650", "Ctrl+Alt+3"], ["blockquote", "Quote", "font-size:15px;color:#5F6368;border-left:3px solid var(--indigo);padding-left:10px", ""], ["pre", "Code block", "font:13px var(--mono)", ""]];
function blockName() { var s = window.getSelection(), n = s && s.anchorNode; while (n && n !== area) { if (/^(H[1-4]|BLOCKQUOTE|PRE)$/.test(n.nodeName)) return n.nodeName.toLowerCase(); n = n.parentNode; } return "p"; }
function stylePop(anchor) {
  var saved = saveSel(), now = blockName(), w = el("div", "wd-stl");
  STYLES.forEach(function (x) { w.appendChild(btn(x[0] === now ? "on" : "", "<span style=\"" + x[2] + "\">" + x[1] + "</span><small>" + keys(x[3]) + "</small>", "", function () { closePop(); restoreSel(saved); block(x[0]); })); }); openPop(anchor, w);
}
function alignPop(anchor) { var saved = saveSel(), w = el("div", "wd-row"); [["left", "Left", "justifyLeft"], ["center", "Centre", "justifyCenter"], ["right", "Right", "justifyRight"]].forEach(function (x) { w.appendChild(btn("wd-b", ico(x[0]), x[1], function () { closePop(); restoreSel(saved); cmd(x[2]); })); }); openPop(anchor, w); }
var bar = null;
function toolbar() {
  var w = el("div", "wd-barw"); bar = el("div", "wd-bar"); w.appendChild(bar);
  var B = function (icon, tip, fn, key, q) { var b = btn("wd-b", ICONS[icon] ? ico(icon) : icon, tip, fn, key); if (q) b._q = q; bar.appendChild(b); return b; }, sep = function () { bar.appendChild(el("span", "wd-sep")); }, dn = "<svg class=\"wd-i wd-dn\" viewBox=\"0 0 24 24\"><path d=\"" + ICONS.down + "\"/></svg>";
  B("undo", "Undo", function () { cmd("undo"); }, "Ctrl+Z"); B("redo", "Redo", function () { cmd("redo"); }, MAC ? "Ctrl+Shift+Z" : "Ctrl+Y"); B("print", "Print or save as PDF", printDoc); sep();
  var st = B("<span>Normal text</span>" + dn, "Styles", stylePop); st.classList.add("st"); bar._st = st.firstChild; sep();
  B("bold", "Bold", function () { cmd("bold"); }, "Ctrl+B", "bold"); B("italic", "Italic", function () { cmd("italic"); }, "Ctrl+I", "italic"); B("underline", "Underline", function () { cmd("underline"); }, "Ctrl+U", "underline"); B("strike", "Cross out", function () { cmd("strikeThrough"); }, "Ctrl+Shift+X", "strikeThrough");
  B(ico("color") + "<u style=\"background:#D93025\"></u>", "Text colour", function (b) { colorPop(b, "foreColor"); }); B(ico("marker") + "<u style=\"background:#FFD94A\"></u>", "Highlight", function (b) { colorPop(b, "hiliteColor"); }); sep();
  B("link", "Link", addLink, "Ctrl+K"); B("image", "Picture", pickImage); B("table", "Table", tablePop); if (window.WDia) B(ico("diagram") + "Diagram", "Flow chart or other diagram, also from Claude", addDiagram); sep();
  B("check", "Checklist", taskList, "Ctrl+Shift+9")._q = "tasks"; B("bullets", "Bulleted list", function () { cmd("insertUnorderedList"); }, "Ctrl+Shift+8", "insertUnorderedList"); B("numbers", "Numbered list", function () { cmd("insertOrderedList"); }, "Ctrl+Shift+7", "insertOrderedList");
  B(ico("left") + dn, "Align", alignPop); B("outdent", "Less indent", function () { cmd("outdent"); }); B("indent", "More indent", function () { cmd("indent"); }); sep();
  B("clear", "Clear formatting", function () { cmd("removeFormat"); cmd("unlink"); });
  var hint = el("span", "wd-hint"); hint.innerHTML = "Type <kbd>/</kbd> to insert"; bar.appendChild(hint); return w;
}
/* which buttons are on where the cursor is */
function states() {
  if (!bar || !area) return; var u = ulAt(), tasks = !!u && u.classList.contains("wd-tasks"), q = function (c) { try { return document.queryCommandState(c); } catch (_) { return false; } }, n = blockName();
  [bar, bub].forEach(function (w) { if (w) Array.prototype.forEach.call(w.children, function (b) { if (!b._q) return; var on = b._q === "tasks" ? tasks : b._q === "insertUnorderedList" ? !tasks && q(b._q) : b._q === "bold" ? /^h/.test(n) ? false : q("bold") : q(b._q); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); });
  bar._st.textContent = STYLES.find(function (x) { return x[0] === n || (x[0] === "h3" && n === "h4"); })[1];
}
var selT = 0;
document.addEventListener("selectionchange", function () { if (!area || !editable || selT) return; selT = requestAnimationFrame(function () { selT = 0; if (!area) return; states(); hereHint(); if (!mouseDown) showBub(); if (slash) { var s = window.getSelection(); if (s.anchorNode !== slash.node) closeSlash(); } }); });
var mouseDown = false;
document.addEventListener("mousedown", function (e) { mouseDown = !!(area && area.contains(e.target)); if (mouseDown) hideBub(); if (pic && !pic.box.contains(e.target) && e.target !== pic.img) picOff(); if (slash && !slash.box.contains(e.target)) closeSlash(); }, true);
document.addEventListener("mouseup", function () { if (mouseDown) { mouseDown = false; setTimeout(function () { if (area) showBub(); }, 0); } }, true);
function when(d) { if (!d) return ""; var n = dlDaysSince(d); return n === 0 ? "today" : n === 1 ? "yesterday" : n > 1 && n < 7 ? n + " days ago" : typeof fmtD === "function" ? "on " + fmtD(d) : d; }

function open(id) {
  var r = rec(id);
  if (!r) { toast("That document isn't in the wiki any more"); return; }
  if (!dlCanSee(r)) { toast("You don't have access to that document"); return; }
  injectCss();
  close(true);
  cur = r; editable = dlCanEdit(r); titled = false; DRAWN = {};
  var pg = el("div"); pg.id = "wd-page";
  // top bar: back, title with where it lives and whether it's saved, and sharing
  var top = el("div", "wd-top"), logo = el("div", "wd-logo"), mid = el("div", "wd-tt1"), sub = el("div", "wd-sub"); logo.innerHTML = ico("list");
  var ti = el("input", "wd-titlein"); ti.value = r.title || ""; ti.placeholder = "Untitled document"; ti.setAttribute("aria-label", "Title");
  if (editable) { ti.oninput = function () { cur.title = ti.value.trim() || "Untitled document"; titled = true; changed(); }; ti.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); area.focus(); } }; }
  else ti.readOnly = true;
  var stt = el("span", "wd-status", editable ? "" : "View only"); stt.id = "wd-status"; if (editable) stt.innerHTML = ico("saved") + "Saved";
  var sec = typeof dlSec === "function" ? dlSec(r.section) : null, unit = typeof dlUnit === "function" ? dlUnit(r.unit) : null;
  sub.append(el("span", "", "Our Wiki" + (sec ? " \u203A " + sec[2] : "") + (unit ? " \u203A " + unit.name : "")), stt); mid.append(ti, sub);
  top.append(btn("wd-ib", ico("back"), "Back to the wiki", function () { close(); }), logo, mid,
    btn("wd-ib", ico("link"), "Copy a link to this document", function () { var u = docLink(r.id); try { navigator.clipboard.writeText(u); toast("Link copied"); } catch (_) { window.prompt("Copy this link:", u); } }));
  if (editable) top.appendChild(btn("wd-share", ico("share") + "<span>Share</span>", "Who can see it, title, department, owner", function () { save(); dlOpenDialog(r.id); }));
  else top.appendChild(btn("wd-ib", ico("print"), "Print or save as PDF", printDoc));
  pg.appendChild(top);
  if (editable) pg.appendChild(toolbar());
  // body: outline + sheet
  var body = el("div", "wd-body");
  var ol = el("aside", "wd-outline"); ol.appendChild(el("h4", "", "Outline")); var oll = el("div"); oll.id = "wd-outline-list"; ol.appendChild(oll);
  var sc = el("div", "wd-scroll"), sheet = el("div", "wd-sheet");
  var own = who(r.owner || r.by), meta = el("div", "wd-meta"); meta.append(el("span", "wd-av", ((r.owner || r.by) === me() && typeof ppMemName === "function" ? String(ppMemName(me()) || own) : own).charAt(0).toUpperCase()), el("span", "", (own === "you" ? "You own this" : "Owner: " + own) + " \u00b7 " + (r.updated ? "Edited " + when(r.updated) + (r.editedBy ? " by " + who(r.editedBy) : "") : "New document")));
  var why = el("div", "wd-why", r.why || ""); if (!r.why) why.style.paddingBottom = "4px";
  area = el("div", "wd-area"); area.setAttribute("data-ph", editable ? "Start writing\u2026" : "This document is empty.");
  area.innerHTML = clean(r.html || "", true);
  if (!area.innerHTML.replace(/<p><br><\/p>/g, "").trim()) area.innerHTML = editable ? "<p><br></p>" : "";
  if (editable) {
    area.contentEditable = "true"; area.spellcheck = true;
    area.addEventListener("focus", function () { document.execCommand("defaultParagraphSeparator", false, "p"); });      // Enter makes a paragraph (a setting of the whole page: put back on leaving)
    area.addEventListener("blur", function () { document.execCommand("defaultParagraphSeparator", false, "div"); setTimeout(hereHint, 0); });
    area.addEventListener("input", function () { slashType(); changed(); if (pic) picAt(); });
    area.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a"); if (a && area.contains(a)) { e.preventDefault(); if (e.ctrlKey || e.metaKey) window.open(a.href, "_blank", "noopener"); else if (window.getSelection().isCollapsed) linkCard(a); return; }
      if (e.target.nodeName === "IMG") picOn(e.target);
    });
    area.addEventListener("change", function (e) { var t = e.target; if (t && t.classList && t.classList.contains("wd-tk")) { if (t.checked) t.setAttribute("checked", "checked"); else t.removeAttribute("checked"); changed(); } });
    area.addEventListener("keydown", function (e) {
      if (slashKey(e)) return;
      var K = (e.ctrlKey || e.metaKey), li = !K && (e.key === "Enter" || e.key === "Backspace") && liAt();
      if (li && !e.shiftKey && (e.key === "Enter" ? !li.textContent.trim() : atStart(li))) { e.preventDefault(); leaveTask(li); return; }
      if (!K && !e.altKey && (e.key === " " || e.key === "Enter") && lineTurns(e)) return;
      if (K && e.altKey && /^Digit[0-3]$/.test(e.code)) { e.preventDefault(); block(["p", "h1", "h2", "h3"][+e.code.slice(5)]); return; }
      if (K && e.shiftKey && /^(Digit[789]|KeyX)$/.test(e.code)) { e.preventDefault(); ({ Digit7: function () { cmd("insertOrderedList"); }, Digit8: function () { cmd("insertUnorderedList"); }, Digit9: taskList, KeyX: function () { cmd("strikeThrough"); } })[e.code](); return; }
      if (e.key === "Tab" && !e.ctrlKey && !e.metaKey && !e.altKey && tableTab(e)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); addLink(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); clearTimeout(saveT); save(); }
    });
    area.addEventListener("paste", function (e) {
      var cd = e.clipboardData; if (!cd) return;
      if (pasteBoard(cd.getData("text/html"), cd.getData("text/plain"))) { e.preventDefault(); return; }
      var file = Array.prototype.find.call(cd.files || [], function (f) { return /^image\//.test(f.type); });
      if (file) { e.preventDefault(); imageToData(file, function (d) { insertHTML("<img src=\"" + d + "\" alt=\"\">"); }); return; }
      var url = cd.getData("text/plain").trim();
      if (/^https?:\/\/\S+$/.test(url) && safeUrl(url)) {                    // a link pasted over words links them; on its own it's a link right away
        e.preventDefault(); if (!window.getSelection().isCollapsed && !linkAt()) { cmd("createLink", url); window.getSelection().collapseToEnd(); } else insertHTML("<a href=\"" + url.replace(/"/g, "&quot;") + "\" target=\"_blank\" rel=\"noopener noreferrer\">" + mtEsc(url) + "</a>&nbsp;"); return;
      }
      var h = cd.getData("text/html");
      if (h) { e.preventDefault(); insertHTML(clean(h)); }
    });
    area.addEventListener("drop", function (e) {
      var f = e.dataTransfer && Array.prototype.find.call(e.dataTransfer.files || [], function (x) { return /^image\//.test(x.type); });
      if (f) { e.preventDefault(); imageToData(f, function (d) { insertHTML("<img src=\"" + d + "\" alt=\"\">"); }); }
    });
  } else {
    Array.prototype.forEach.call(area.querySelectorAll("input.wd-tk"), function (c) { c.disabled = true; });
  }
  // diagrams with no place in the text: a page still open on an older version of the app saved the document without them
  Object.keys(r.diagrams || {}).forEach(function (id) { if (DIA_ID.test(id) && !area.querySelector("figure[data-dia=\"" + id + "\"]")) { var f = el("figure", "wd-dia"); f.setAttribute("data-dia", id); area.appendChild(f); if (editable) area.appendChild(el("p")).appendChild(el("br")); } });
  sheet.append(meta, why, area); sc.appendChild(sheet); showDiagrams(); tools = tbar = null; if (editable) tableToolsIn(sheet, sc, body);
  sc.addEventListener("scroll", function () { outlineAt(); hideBub(); closeSlash(); }, { passive: true });
  body.append(ol, sc); pg.appendChild(body);
  var ft = el("div", "wd-foot"); ft.id = "wd-foot"; pg.appendChild(ft);
  document.body.appendChild(pg);
  document.body.style.overflow = "hidden";
  outline(); counts(); if (editable) { fixTasks(); states(); }
  if (editable) setTimeout(function () { if (!r.text && (r.title === "Untitled document")) { ti.focus(); ti.select(); } else if (area) area.focus(); }, 50);
  try { history.replaceState(null, "", location.pathname + location.search + "#wiki=" + encodeURIComponent(r.id)); } catch (_) { }
}
function close(quiet) {
  closePop(); closeSlash(); hideBub(); picOff(); bar = null; if (window.WDia) WDia.close();
  if (cur && editable && saveT) { clearTimeout(saveT); save(); }
  saveT = null;
  var pg = $id("wd-page"); if (pg) pg.remove();
  document.body.style.overflow = "";
  cur = null; area = null; tools = tbar = hoverT = null;
  try { if (/^#wiki=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); } catch (_) { }
  if (!quiet && typeof renderDocLib === "function" && $id("dl-page") && $id("dl-page").style.display === "block") renderDocLib();
}

/* ---------------------------------------------------------- menus: under a button, and the ＋ New one */
/* items: [icon, words, what it does, class, a small line under it], or null for a line between them */
function menu(anchor, items) {
  injectCss(); var m = el("div", "wd-menu"); m.setAttribute("role", "menu");
  items.forEach(function (x) { if (!x) { m.appendChild(el("i")); return; } var b = btn(x[3] || "", (x[0] ? ico(x[0]) : "<span class=\"wd-i\"></span>") + "<span>" + mtEsc(x[1]) + (x[4] ? "<small>" + mtEsc(x[4]) + "</small>" : "") + "</span>", "", function () { closePop(); x[2](); }); b.setAttribute("role", "menuitem"); m.appendChild(b); });
  m.onkeydown = function (e) {
    var all = Array.prototype.slice.call(m.querySelectorAll("button")), i = all.indexOf(document.activeElement);
    if (e.key === "Escape") { e.stopPropagation(); closePop(); anchor.focus(); } else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); all[(i + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length].focus(); }
  };
  openPop(anchor, m); m.querySelector("button").focus({ preventScroll: true });
}
function addMenu(anchor) {
  menu(anchor, [["list", "New document", function () { dlOpenDialog(null, true); }, "", "Write it right here: headings, lists, tables, pictures"]].concat(window.WDia ? [["diagram", "New diagram", function () { dlOpenDialog(null, true, true); }, "", "Flow chart, org chart, who does what. Draw it, or import it from Claude"]] : [],
    [["link", "Add a link", function () { dlOpenDialog(null, false); }, "", "Google Doc, Sheet, Loom, YouTube, Notion\u2026"]]));
}

/* ---------------------------------------------------------- deep links (…#wiki=<id>) */
function openFromHash() {
  var m = /^#wiki=([\w-]+)/.exec(location.hash || ""); if (!m) return;
  var id = decodeURIComponent(m[1]), tries = 0;
  var t = setInterval(function () {
    tries++;
    if (typeof DOCLIB !== "undefined" && me() && rec(id)) {
      clearInterval(t);
      if (typeof openDocLib === "function") openDocLib();
      open(id);
    } else if (tries > 40) clearInterval(t);   // ~20 s: not loaded, signed out, or no longer there
  }, 500);
}
window.addEventListener("load", openFromHash);
window.addEventListener("hashchange", openFromHash);

window.WD = { open: open, close: close, clean: clean, plainText: plainText, addMenu: addMenu, addDiagram: addDiagram, templates: TEMPLATES, sectionTemplate: SECTION_TEMPLATE, link: docLink, css: injectCss, icon: ico, menu: menu, pop: openPop, closePop: closePop, when: when };
})();
