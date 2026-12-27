/* =====================================================================
   📋 KANBAN BOARD — a plain board as a space (＋ Add space → Kanban board)

   Columns (To do · In progress · Done to start with) and cards you drag
   between them. ＋ on a column writes cards one after another; click a card
   for its note, assignee, due date, priority and labels; ⋯ on a column
   renames, moves or deletes it; ＋ Add column adds one.

   Data: the space's own entry in CSPACES —
     cs.kb = { cols: [{ id, name }],
               cards: [{ id, title, note, col, ord, assignee, duedate,
                         priority, labels, comments }] }
   The first column is made with id "todo" and the last with id "done": that
   is how the rest of the app reads a card's state (effStatus), also after
   they're renamed. Cards can be picked in To-do (＋ From boards) and on
   timelines, and one assigned to me is in To-do → 📥 Assigned to me.

   Uses index.html globals: CSPACES, renderAll, pushAll, openDialog,
   openRowMenu, applyCardFields, placeByDrop, makeCardDraggable … and the
   look of the To-do board (.td-board).
   ===================================================================== */
var kbAdd = null;   // { space, col, text } — the column whose "write a card" box is open
function kbId(p) { return p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function kbNew() { return { cols: [{ id: "todo", name: "To do" }, { id: "progress", name: "In progress" }, { id: "done", name: "Done" }], cards: [] }; }
function kbNormalize(cs) {
  var kb = cs.kb = cs.kb && typeof cs.kb === "object" ? cs.kb : {};
  kb.cols = (Array.isArray(kb.cols) ? kb.cols : []).filter(function (c) { return c && c.id; });
  if (!kb.cols.length) kb.cols = kbNew().cols;
  kb.cols.forEach(function (c) { c.name = String(c.name || "Untitled"); });
  kb.cards = (Array.isArray(kb.cards) ? kb.cards : []).filter(function (c) { return c && c.id; });
  kb.cards.forEach(function (c) { c.title = String(c.title || "(untitled)"); if (!kb.cols.some(function (k) { return k.id === c.col; })) c.col = kb.cols[0].id; });   // its column was deleted meanwhile
}
function currentKanban() { return ((CSPACES && CSPACES.list) || []).find(function (x) { return x.id === activeCspace && x.type === "kanban"; }) || null; }
function kbEl(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function kbCards(cs, col) { return cs.kb.cards.filter(function (c) { return c.col === col; }).sort(function (a, b) { return (a.ord || 0) - (b.ord || 0); }); }
function kbMove(cs, card, col, refId, after) {
  placeByDrop(cs.kb.cards, card, col, refId, after, function (x) { return x.col; }, function (x, c) { x.col = c; }, function (x) { return x.id; });
  pushAll();
}
function kbEditCard(cs, c) {
  openDialog("Edit card", c, function (v) {
    c.title = v.title;
    if (v.note) c.note = v.note; else delete c.note;
    applyCardFields(c, v); pushAll();
  }, { noOwner: true, assignee: true, duedate: true, priority: true, labels: true });
}
function kbDelCard(cs, c) {
  if (!confirm("Delete “" + c.title + "”?")) return;
  cs.kb.cards = cs.kb.cards.filter(function (x) { return x !== c; }); pushAll(); toast("Deleted");
}
function kbColMenu(cs, col, btn) {
  var cols = cs.kb.cols, i = cols.indexOf(col), n = kbCards(cs, col.id).length, items = [
    { label: "Rename", onClick: function () { openDialog("Rename column", { title: col.name }, function (v) { col.name = v.title; pushAll(); }, { hideExtras: true, titleLabel: "Column name" }); } }];
  var shift = function (d) { return function () { cols.splice(i, 1); cols.splice(i + d, 0, col); pushAll(); }; };
  if (i > 0) items.push({ label: "← Move left", onClick: shift(-1) });
  if (i < cols.length - 1) items.push({ label: "Move right →", onClick: shift(1) });
  if (cols.length > 1) items.push({ label: "Delete column", danger: true, onClick: function () {
    var to = cols[i ? i - 1 : 1];
    if (!confirm("Delete the column “" + col.name + "”?" + (n ? " Its " + n + " card" + (n === 1 ? " moves" : "s move") + " to “" + to.name + "”." : ""))) return;
    kbCards(cs, col.id).forEach(function (c) { placeByDrop(cs.kb.cards, c, to.id, null, false, function (x) { return x.col; }, function (x, k) { x.col = k; }, function (x) { return x.id; }); });
    cols.splice(i, 1); pushAll();
  } });
  openRowMenu(btn, items);
}
// "write a card": Enter keeps it and stays open for the next one; Esc, or leaving it empty, closes it
function kbAddBox(cs, col) {
  var inp = kbEl("input", "rml-qadd"); inp.type = "text"; inp.placeholder = "Write a card, press Enter…"; inp.value = kbAdd.text || "";
  var close = function () { kbAdd = null; renderAll(); };
  inp.oninput = function () { if (kbAdd) kbAdd.text = inp.value; };
  inp.onkeydown = function (ev) {
    if (ev.key === "Escape") { close(); return; }
    if (ev.key !== "Enter" || ev.isComposing) return;
    var t = inp.value.trim(); if (!t) return;
    var last = kbCards(cs, col.id).pop();
    cs.kb.cards.push({ id: kbId("kc"), title: t, col: col.id, ord: (last ? last.ord || 0 : 0) + 100 });
    kbAdd.text = ""; pushAll();
  };
  inp.addEventListener("blur", function () { setTimeout(function () { if (inp.isConnected && !inp.value.trim() && document.activeElement !== inp && kbAdd && kbAdd.col === col.id) close(); }, 200); });
  setTimeout(function () { if (inp.isConnected) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } }, 0);
  return inp;
}
function kbCard(cs, c, col) {
  var e = kbEl("div", "td-kcard" + (col.id === "done" ? " done" : "")); e.dataset.card = c.id;
  var top = kbEl("div", "td-kc-top"); top.appendChild(kbEl("div", "td-kc-t", c.title)); e.appendChild(top);
  if (c.note) e.appendChild(kbEl("div", "td-kc-sub kb-note", window.RT ? RT.plain(c.note) : c.note));
  var bot = kbEl("div", "td-kc-bot");
  if (c.priority) bot.appendChild(priorityBadge(c.priority));
  (c.labels || []).forEach(function (l) { bot.appendChild(labelChip(l)); });
  if (c.duedate) bot.appendChild(col.id !== "done" && c.duedate < todoToday() ? kbEl("span", "td-kc-late", "Was due " + fmtD(c.duedate)) : dueChip(c.duedate));
  bot.appendChild(kbEl("span", "spacer"));
  bot.appendChild(commentChip(c, function () { pushAll(); }));
  if (c.assignee) bot.appendChild(assigneeAvatar(c.assignee));
  e.appendChild(bot);
  if (!editMode) { e.style.cursor = "default"; return e; }
  var mv = kbEl("button", "td-kc-mv", "⋯"); mv.title = "Move, edit or delete";
  mv.onclick = function (ev) {
    ev.stopPropagation();
    openRowMenu(mv, cs.kb.cols.filter(function (k) { return k !== col; }).map(function (k) { return { label: "Move to " + k.name, onClick: function () { kbMove(cs, c, k.id, null, false); } }; })
      .concat([{ label: "Edit", onClick: function () { kbEditCard(cs, c); } }, { label: "Delete", danger: true, onClick: function () { kbDelCard(cs, c); } }]));
  };
  top.appendChild(mv);
  e.onclick = function () { kbEditCard(cs, c); };
  makeCardDraggable(e, c.id, col.id, function (id, toCol, refId, after) { kbMove(cs, c, toCol, refId, after); });
  return e;
}
function renderContentKanban() {
  var cs = currentKanban(), wrap = $("content"), old = wrap.querySelector(".kb-board"), left = old && old.dataset.space === cs.id ? old.scrollLeft : 0;
  wrap.innerHTML = "";
  ensureOrd(cs.kb.cards);
  var board = kbEl("div", "td-board kb-board"); board.dataset.space = cs.id;
  cs.kb.cols.forEach(function (col) {
    var list = kbCards(cs, col.id), k = kbEl("div", "td-kcol"); k.dataset.col = col.id;
    makeColumnDroppable(k, col.id);
    var hd = kbEl("div", "td-kcol-h");
    hd.append(kbEl("span", "td-kcol-n", col.name), kbEl("span", "td-kcol-c", String(list.length)), kbEl("span", "spacer"));
    if (editMode) {
      var add = kbEl("button", "td-kcol-add", "＋"); add.title = "Add a card to " + col.name;
      add.onclick = function () { kbAdd = { space: cs.id, col: col.id, text: "" }; renderAll(); };
      var more = kbEl("button", "td-kcol-add td-kcol-more", "⋯"); more.title = "Rename, move or delete this column"; more.onclick = function () { kbColMenu(cs, col, more); };
      hd.append(add, more);
    }
    k.appendChild(hd);
    var body = kbEl("div", "td-kcol-b"), adding = editMode && kbAdd && kbAdd.space === cs.id && kbAdd.col === col.id;
    list.forEach(function (c) { body.appendChild(kbCard(cs, c, col)); });
    if (adding) body.appendChild(kbAddBox(cs, col));
    else if (!list.length) body.appendChild(kbEl("div", "td-kcol-none", "No cards"));
    k.appendChild(body); board.appendChild(k);
  });
  if (editMode) {
    var ac = kbEl("button", "kb-addcol", "＋ Add column");
    ac.onclick = function () { openDialog("New column", {}, function (v) { cs.kb.cols.push({ id: /^(done|completed?|finished)$/i.test(v.title.trim()) && !cs.kb.cols.some(function (k) { return k.id === "done"; }) ? "done" : kbId("col"), name: v.title }); pushAll(); }, { hideExtras: true, titleLabel: "Column name (e.g. In review)" }); };
    board.appendChild(ac);
  }
  wrap.appendChild(board);
  board.scrollLeft = left;   // a wide board stays where it was scrolled to
}
