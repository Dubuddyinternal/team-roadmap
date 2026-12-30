/* =====================================================================
   ✓ CHECKLIST — the first way My / Our To-do shows My timeline (📋 Board and
   ▤ Timeline are the other two, my-todo.js). White boxes with round ticks: tick
   a task and a line is drawn through it; it stays where it is, crossed out,
   while the bar on top fills up ("6 of 19 done") and a finished box says
   "All done".

   The boxes are the parts of what's open: Week → its days, Month → its weeks,
   Quarter → its months, Day → that day. A task sits in the box its dates fit in;
   one that runs over several sits in "Any day this week" (any week, any month)
   — drag it onto a day to fix it. A past box with nothing in it isn't shown.
   What's past its end and not done from before stands in today's box.

   Same tasks as the Board, nothing new is stored: a tick is t.done / t.doneOn
   (todoMoveTo), the four levels stay four separate lists (todoBoardTasks), the
   ring's colour is the task's tag. Uses my-todo.js and index.html globals.
   ===================================================================== */
(function () {
"use strict";

var adding = null;         // the box whose "＋ Add task…" is open (its key)
var ticked = null;         // { id, at, key }: just ticked — its line is being drawn; key: ticked by keyboard, so the cursor goes back to it
var lateOnly = false;      // ⚠ Overdue: everything past its end, from all four lists
var barWas = {};           // level + window → how full its bar was, so it grows from there
var MS = 480;              // how long the line takes

function iso(d) { return new Date(d + "T00:00:00Z"); }
function dayName(d) { return iso(d).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }) + ", " + iso(d).getUTCDate() + " " + mon(d); }
function mon(d, long) { return iso(d).toLocaleDateString("en-GB", { month: long ? "long" : "short", timeZone: "UTC" }); }

/* ------------------------------------------------------------ the boxes */
function boxes(W) {
  var out = [], today = todoToday(), d = W.from, add = function (from, to, label, now) { var on = from <= today && today <= to; out.push({ key: from, from: from, to: to, label: on ? now : label, sub: on && from !== to ? label : "", now: on, items: [] }); };
  if (todoLevel === "quarter") while (d <= W.to) { var m = d.slice(0, 7), e = monthEndISO(m); add(m + "-01", e, mon(d, true), "This month"); d = todoAddDays(e, 1); }
  else if (todoLevel === "month") while (d <= W.to) { var su = todoAddDays(todoMonday(d), 6), en = su > W.to ? W.to : su; add(d, en, iso(d).getUTCDate() + (en !== d ? " – " + iso(en).getUTCDate() : "") + " " + mon(d), "This week"); d = todoAddDays(en, 1); }
  else while (d <= W.to) { add(d, d, dayName(d), "Today"); d = todoAddDays(d, 1); }
  return out;
}
var ANY = { week: "Any day this week", month: "Any week this month", quarter: "Any month this quarter" };
/* the box a task belongs in; `any` = the one for what runs over several */
function boxOf(t, done, W, list, any) {
  var end = todoEnd(t, done), at = function (d) { return list.find(function (b) { return b.from <= d && d <= b.to; }); };
  if (end < W.from) return at(done && t.doneOn ? t.doneOn : todoToday()) || list[0];          // left over from before: today's; once ticked it stays there
  if (todoIsLog(t.group)) return at(end) || list[list.length - 1];
  return list.find(function (b) { return b.from <= t.start && end <= b.to; }) || any || list[0];
}
function late(t, done) { return !done && !todoIsLog(t.group) && t.end < todoToday(); }
function lateTasks(S) {
  var ids = {}; TODO.planner.tasks.forEach(function (t) { ids[t.id] = 1; });
  return TODO.planner.tasks.filter(function (t) { return !(t.parent && ids[t.parent]) && !t.arch && !todoGone(t, S) && (!todoTagFilter || t.group === todoTagFilter) && (late(t, todoInfo(t, S).done) || (ticked && ticked.late && ticked.late[t.id])); })
    .sort(function (a, b) { return a.end < b.end ? -1 : a.end > b.end ? 1 : 0; });
}

/* ------------------------------------------------------------ one task */
function tick(t, S, done, small) {
  var b = todoEl("button", "tdk-tick" + (done ? " on" : "") + (small ? " small" : "")), name = todoInfo(t, S).title;
  b.type = "button"; b.setAttribute("role", "checkbox"); b.setAttribute("aria-checked", done ? "true" : "false"); b.setAttribute("aria-label", name); b.title = done ? "Done — click if it isn't" : "Tick it off";
  if (!done) b.style.borderColor = todoGroupColor(t.group);
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg>';
  b.onclick = function (ev) {
    ev.stopPropagation();
    var keep = lateOnly ? Object.assign({}, ticked && ticked.late) : null; if (keep) keep[t.id] = 1;     // stays in view, crossed out, until I leave the overdue list
    ticked = { id: done ? null : t.id, at: Date.now(), key: ev.detail === 0 ? t.id : null, late: keep };
    todoMoveTo(t, done ? "todo" : "done", S);
  };
  if (ticked && ticked.key === t.id && Date.now() - ticked.at < 1500) setTimeout(function () { if (b.isConnected && (!document.activeElement || document.activeElement === document.body)) b.focus({ preventScroll: true }); }, 0);
  return b;
}
function item(t, S, box, sub) {
  var i = todoInfo(t, S), li = todoEl("li", "tdk-item" + (i.done ? " done" : "") + (sub ? " sub" : "")), tx = todoEl("div", "tdk-tx"), nm = todoEl("button", "tdk-name"), ln = todoEl("span", "", i.title);
  li.dataset.id = t.id; nm.type = "button"; nm.title = "Open: dates, tag, note"; nm.appendChild(ln); nm.onclick = function () { todoEditTask(t, S); };
  if (ticked && ticked.id === t.id && Date.now() - ticked.at < MS + 200) { li.classList.add("just"); li.style.setProperty("--late", (ticked.at - Date.now()) + "ms"); }   // drawn on from where it was, if the page redraws meanwhile
  tx.appendChild(nm);
  var meta = todoEl("div", "tdk-meta"), bit = function (txt, cls) { if (meta.childNodes.length) meta.appendChild(document.createTextNode(" · ")); meta.appendChild(todoEl("span", cls || "", txt)); };
  var day = box && box.from === box.to ? box.from : "", sl = day && todoSlot(t, day), ty = todoType(t), kids = sub ? [] : todoKids(t).filter(function (k) { return !k.arch; });
  if (sl) bit(todoHM12(sl.at) + " · " + todoMins(sl.dur));
  if (late(t, i.done)) bit("Was due " + fmtD(t.end), "tdk-late"); else if (!sub && (todoIsLog(t.group) || !(day && t.start === day && t.end === day))) bit(todoSpan(t, i.done));
  if (!i.done && t.prog) bit("In progress", "tdk-prog");
  if (lateOnly && !sub) bit(TODO_LEVELS.find(function (L) { return L[0] === todoTaskLvl(t); })[1]);
  if (ty) bit(ty.l);
  if (i.src) bit(i.src);
  if (kids.length) bit(todoKidsDone(t, S));
  if (meta.childNodes.length) tx.appendChild(meta);
  li.append(tick(t, S, i.done, sub), tx);
  if (!sub) {
    var mv = todoEl("button", "tdk-more", "⋯"); mv.type = "button"; mv.title = "Move, add a subtask or delete"; mv.onclick = function (ev) { ev.stopPropagation(); todoCardMenu(t, S, todoCol(t, S)); }; li.appendChild(mv);
    if (kids.length || todoSubAdd === t.id) {
      var ul = todoEl("ul", "tdk-subs"); if (!t.fold) kids.forEach(function (k) { ul.appendChild(item(k, S, null, true)); });
      if (kids.length > 1 || t.fold) { var f = todoEl("button", "tdk-fold", t.fold ? "Show " + kids.length + " subtasks" : "Hide subtasks"); f.type = "button"; f.onclick = function () { if (t.fold) delete t.fold; else t.fold = true; todoSave(); }; var fl = todoEl("li", "tdk-foldl"); fl.appendChild(f); ul.appendChild(fl); }
      if (todoSubAdd === t.id) { var al = todoEl("li", "tdk-addl"); al.appendChild(todoSubInput(t)); ul.appendChild(al); }
      tx.appendChild(ul);
    }
    li.draggable = true;
    li.addEventListener("dragstart", function (ev) { ev.dataTransfer.setData("text/plain", t.id); ev.dataTransfer.effectAllowed = "move"; li.classList.add("drag"); });
    li.addEventListener("dragend", function () { li.classList.remove("drag"); });
  }
  return li;
}

/* ------------------------------------------------------------ adding and moving */
function put(title, from, to) {
  var gid = todoTagFilter || (TODO.planner.groups.find(function (g) { return g.kind !== "log"; }) || TODO.planner.groups[0]).id, t = todoNewTask(title, gid, from, todoIsLog(gid) ? from : to);
  t.lvl = todoLevel;
}
/* a new task in a box runs from today (or the box's first day) to the box's last */
function starts(b) { var d = todoToday(); return b.from < d && d <= b.to ? d : b.from; }
function drop(t, b) {
  var one = b.from === b.to, days = Math.round((iso(t.end) - iso(t.start)) / 864e5);
  if (todoIsLog(t.group)) { toast("An ongoing log keeps its own days"); return; }
  if (one) { t.start = b.from; t.end = b.from; }
  else if (days && t.start >= b.from && t.end <= b.to) return;
  else { t.start = starts(b); t.end = b.to; }
  t.lvl = todoLevel; todoSave();
}
function boxEl(b, S) {
  var el = todoEl("section", "tdk-box" + (b.now ? " now" : "") + (b.any ? " any" : "")), hd = todoEl("div", "tdk-bh"), n = b.items.length, dn = b.items.filter(function (t) { return todoInfo(t, S).done; }).length, h = todoEl("h3", "", b.label);
  if (b.sub) h.appendChild(todoEl("small", "", b.sub));
  hd.appendChild(h);
  if (n) hd.appendChild(todoEl("span", "tdk-n" + (dn === n ? " all" : ""), dn === n ? "All done" : dn + " of " + n + " done"));
  el.appendChild(hd);
  var ul = todoEl("ul", "tdk-list"); b.items.forEach(function (t) { ul.appendChild(item(t, S, b)); }); el.appendChild(ul);
  if (b.key === "late") { if (!n) el.appendChild(todoEl("div", "tdk-none", "Nothing is overdue.")); return el; }
  if (adding === b.key) {
    var a = todoEl("div", "tdk-add open"); a.appendChild(todoClosable(todoQuickInput("box:" + b.key, function (v) { put(v, starts(b), b.to); }, "Write a task and press Enter"), function () { adding = null; })); el.appendChild(a);
  } else {
    var p = todoEl("button", "tdk-add", "＋ Add task"); p.type = "button"; p.onclick = function () { addTo(b.key); }; el.appendChild(p);
  }
  el.addEventListener("dragover", function (ev) { ev.preventDefault(); el.classList.add("over"); });
  el.addEventListener("dragleave", function (ev) { if (!el.contains(ev.relatedTarget)) el.classList.remove("over"); });
  el.addEventListener("drop", function (ev) { ev.preventDefault(); el.classList.remove("over"); var t = todoGroupTask(ev.dataTransfer.getData("text/plain")); if (t && b.items.indexOf(t) < 0) drop(t, b); });
  return el;
}
function addTo(key) {
  adding = key; lateOnly = false; if (ticked) ticked.key = null;                                // the cursor belongs in the new box now
  todoQuickFocus = { key: todoLevel + ":box:" + key, until: Date.now() + 2000 }; renderAll();
  var i = document.querySelector(".tdk-add.open input"); if (i) i.focus();                    // at once, so the first letters aren't lost
}

/* ------------------------------------------------------------ the page */
window.todoChecklist = function (S) {
  css();
  var W = todoWindow(), today = todoToday(), root = todoEl("div", "tdk"), top = todoEl("div", "tdk-top"), here = W.from <= today && today <= W.to;
  if (todoTagFilter && !todoGroup(todoTagFilter)) todoTagFilter = "";
  var list = boxes(W), any = ANY[todoLevel] ? { key: "any", any: true, from: W.from, to: W.to, label: here ? ANY[todoLevel] : ANY[todoLevel].replace("this", "that"), items: [] } : null, tasks = todoBoardTasks(S, W), nLate = lateTasks(S).filter(function (t) { return !todoInfo(t, S).done; }).length;
  tasks.forEach(function (t) { boxOf(t, todoInfo(t, S).done, W, list, any).items.push(t); });
  // by time of day, then by when it's due; ticking one doesn't move it
  list.concat(any || []).forEach(function (b) { var slot = function (t) { var s = b.from === b.to && todoSlot(t, b.from); return s ? s.at : "~"; }; b.items.sort(function (x, y) { var a = slot(x) + x.end, c = slot(y) + y.end; return a < c ? -1 : a > c ? 1 : TODO.planner.tasks.indexOf(x) - TODO.planner.tasks.indexOf(y); }); });

  // tags, overdue, add
  top.append(todoTagFilterEl(), todoTagEditBtn());
  if (nLate || lateOnly) { var lb = todoEl("button", "tdk-latebtn" + (lateOnly ? " on" : ""), "Overdue"); lb.type = "button"; lb.appendChild(todoEl("b", "", String(nLate))); lb.title = lateOnly ? "Back to the checklist" : "Everything past its date, from Quarter, Month, Week and Day"; lb.onclick = function () { lateOnly = !lateOnly; ticked = null; renderAll(); }; top.appendChild(lb); }
  top.appendChild(todoEl("span", "spacer"));
  var ab = todoEl("button", "tdk-new", "＋ Add task"), cur = list.find(function (b) { return b.now; }); ab.type = "button";
  // for the time that's open: today for Day and Week, this month for Quarter, this week for Month
  ab.onclick = function () { addTo((cur || list[0]).key); }; top.appendChild(ab);
  root.appendChild(top);

  var card = todoEl("div", "tdk-card"), hd = todoEl("div", "tdk-h"), grid = todoEl("div", "tdk-grid"); card.appendChild(hd);
  if (lateOnly) {
    hd.appendChild(todoEl("h2", "", "Overdue")); var items = lateTasks(S);
    grid.classList.add("one"); grid.appendChild(boxEl({ key: "late", from: "", to: "~", label: "Past their date", items: items }, S)); card.appendChild(grid); root.appendChild(card); return root;
  }
  var nav = function (txt, tip, fn) { var b = todoEl("button", "tdk-nav", txt); b.type = "button"; b.title = tip; b.setAttribute("aria-label", tip); b.onclick = fn; return b; };
  var title = todoLevel === "week" ? fmtSpan(W.from, W.to) : W.label;
  hd.append(nav("‹", "Previous " + todoLevel, function () { adding = null; todoStep(-1); }), todoEl("h2", "", title), nav("›", "Next " + todoLevel, function () { adding = null; todoStep(1); }));
  if (!here) { var bk = todoEl("button", "tdk-back", "Back to today"); bk.type = "button"; bk.onclick = function () { delete todoAt[todoLevel]; renderAll(); }; hd.appendChild(bk); }
  hd.appendChild(todoEl("span", "spacer"));
  var tags = todoEl("div", "tdk-tags"); TODO.planner.groups.forEach(function (g) { if (!tasks.some(function (t) { return t.group === g.id; })) return; var s = todoEl("span", "", g.name), d = todoEl("i"); d.style.background = todoGroupColor(g.id); s.insertBefore(d, s.firstChild); tags.appendChild(s); }); hd.appendChild(tags);

  if (tasks.length) {
    var done = tasks.filter(function (t) { return todoInfo(t, S).done; }), pc = done.length / tasks.length * 100, k = todoLevel + W.from + todoTagFilter, bar = todoEl("div", "tdk-bar"), tr = todoEl("div", "tdk-track"), fill = todoEl("i"), n = todoEl("button", "tdk-count" + (done.length === tasks.length ? " all" : ""), done.length === tasks.length ? "All " + tasks.length + " done 🎉" : done.length + " of " + tasks.length + " done");
    fill.style.width = (barWas[k] === undefined ? pc : barWas[k]) + "%"; if (barWas[k] !== undefined && barWas[k] !== pc) requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = pc + "%"; }); }); barWas[k] = pc;
    tr.setAttribute("role", "progressbar"); tr.setAttribute("aria-valuenow", Math.round(pc)); tr.setAttribute("aria-valuemin", 0); tr.setAttribute("aria-valuemax", 100); tr.setAttribute("aria-label", "Done"); tr.appendChild(fill);
    n.type = "button"; n.title = "Clear what's done, or see everything I've done"; n.onclick = function () { todoDoneMenu(done, S); }; bar.append(tr, n); card.appendChild(bar);
  }
  var show = list.filter(function (b) { return b.items.length || b.to >= today || adding === b.key; });
  if (any && any.items.length) show.unshift(any);
  if (todoLevel === "day") grid.classList.add("one");
  if (!show.length) card.appendChild(todoEl("div", "tdk-none big", "Nothing was planned here."));
  show.forEach(function (b) { grid.appendChild(boxEl(b, S)); });
  card.appendChild(grid); root.appendChild(card); return root;
};
// "28 Dec – 3 Jan 2027"
function fmtSpan(a, b) { var y = b.slice(0, 4); return iso(a).getUTCDate() + (a.slice(0, 7) === b.slice(0, 7) ? "" : " " + mon(a)) + " – " + iso(b).getUTCDate() + " " + mon(b) + " " + y; }

var CSS = "\
.tdk{margin:12px 0}.tdk .spacer{flex:1}\
.tdk-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:12px}\
.tdk-new{border:none;background:var(--indigo);color:#fff;border-radius:99px;padding:9px 18px;font:600 13.5px var(--disp);cursor:pointer}.tdk-new:hover{filter:brightness(.94)}\
.tdk-latebtn{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--line);background:var(--card);border-radius:99px;padding:6px 8px 6px 13px;font:600 13px var(--disp);color:var(--muted);cursor:pointer}.tdk-latebtn b{background:var(--indigo);color:#fff;border-radius:99px;min-width:19px;padding:0 5px;box-sizing:border-box;font-size:11.5px;line-height:19px;text-align:center}.tdk-latebtn.on{border-color:var(--indigo);color:var(--ink)}\
.tdk-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px 18px 20px}\
.tdk-h{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.tdk-h h2{margin:0 4px;font-size:18px;font-weight:650;letter-spacing:-.01em}\
.tdk-nav{width:34px;height:34px;border:1px solid var(--line);background:var(--card);border-radius:10px;font-size:18px;line-height:1;color:var(--ink);cursor:pointer}.tdk-nav:hover,.tdk-back:hover{border-color:var(--indigo);color:var(--indigo)}\
.tdk-back{border:1px solid var(--line);background:var(--card);border-radius:99px;padding:6px 12px;font:600 12.5px var(--disp);color:var(--muted);cursor:pointer}\
.tdk-tags{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:var(--muted)}.tdk-tags i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}\
.tdk-bar{display:flex;align-items:center;gap:14px;margin-top:14px}.tdk-track{flex:1;height:8px;border-radius:99px;background:#EDE6DE;overflow:hidden}.tdk-track i{display:block;height:100%;border-radius:99px;background:var(--done);transition:width .6s cubic-bezier(.2,.7,.2,1)}\
.tdk-count{border:none;background:none;padding:2px 0;font:500 13.5px var(--sans);color:#4F4640;cursor:pointer}.tdk-count:hover{text-decoration:underline}.tdk-count.all{color:var(--done);font-weight:600}\
.tdk-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:16px;align-items:start}.tdk-grid.one{grid-template-columns:minmax(0,680px)}\
.tdk-box{border:1px solid var(--line);border-radius:16px;padding:16px 16px 10px;background:var(--card);min-width:0}.tdk-box.now{border-color:var(--indigo)}.tdk-box.over{background:var(--indigo-soft)}\
.tdk-bh{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:12px}.tdk-bh h3{margin:0;font-size:15.5px;font-weight:650;min-width:0}.tdk-bh h3 small{font-weight:400;font-size:12.5px;color:var(--muted);margin-left:7px}.tdk-box.now h3{color:#C4501B}\
.tdk-n{flex:none;font-size:13px;color:var(--muted)}.tdk-n.all{color:var(--done);font-weight:600}\
.tdk-list,.tdk-subs{list-style:none;margin:0;padding:0}.tdk-item{display:flex;align-items:flex-start;gap:12px;padding:7px 0;position:relative}.tdk-item.drag{opacity:.4}\
.tdk-tx{flex:1;min-width:0}.tdk-name{display:block;width:100%;border:none;background:none;padding:0;margin:0;text-align:left;font:500 15px/1.42 var(--sans);color:var(--ink);cursor:pointer;overflow-wrap:anywhere}\
.tdk-name span{background:linear-gradient(currentColor,currentColor) no-repeat 0 56%/0 1.5px}.tdk-name:hover span{color:var(--indigo)}\
.tdk-item.done>.tdk-tx>.tdk-name{color:#857A71}.tdk-item.done>.tdk-tx>.tdk-name span{background-size:100% 1.5px}\
.tdk-meta{font-size:13px;color:var(--muted);line-height:1.4;margin-top:1px;overflow-wrap:anywhere}.tdk-late{color:var(--blocked);font-weight:600}.tdk-prog{color:var(--progress);font-weight:600}\
.tdk-tick{flex:none;width:24px;height:24px;margin:-1px 0 0;padding:0;border-radius:50%;border:2px solid var(--muted);background:var(--card);cursor:pointer;display:grid;place-items:center;transition:background .12s,transform .12s}.tdk-tick svg{width:18px;height:18px;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;opacity:0}\
.tdk-tick:hover svg{opacity:.55;stroke:var(--done)}.tdk-tick:active{transform:scale(.88)}.tdk-tick.on{background:var(--done);border-color:var(--done)}.tdk-tick.on svg,.tdk-tick.on:hover svg{opacity:1;stroke:#fff}\
.tdk-tick.small{width:18px;height:18px;margin-top:1px;border-width:1.6px}.tdk-tick.small svg{width:13px;height:13px}.tdk-item.sub{gap:9px;padding:4px 0}.tdk-item.sub .tdk-name{font-size:13.5px;font-weight:400}.tdk-subs{margin-top:5px}\
.tdk-tick:focus-visible,.tdk-name:focus-visible,.tdk-more:focus-visible,.tdk-add:focus-visible,.tdk-nav:focus-visible,.tdk-new:focus-visible{outline:2px solid var(--indigo);outline-offset:2px}\
.tdk-more{flex:none;border:none;background:none;border-radius:7px;padding:0 6px;font-size:16px;line-height:22px;color:var(--muted);cursor:pointer;opacity:0}.tdk-item:hover>.tdk-more,.tdk-more:focus-visible{opacity:1}.tdk-more:hover{background:var(--paper);color:var(--ink)}\
.tdk-fold{border:none;background:none;padding:2px 0;font:500 12px var(--sans);color:var(--muted);cursor:pointer}.tdk-fold:hover{color:var(--indigo)}\
.tdk-add{display:block;width:100%;border:none;background:none;border-radius:8px;padding:7px 2px;margin-top:2px;text-align:left;font:500 13px var(--sans);color:#9A8F86;cursor:pointer}.tdk-add:hover{color:var(--indigo)}.tdk-add.open{cursor:auto}.tdk .rml-qadd{width:100%;box-sizing:border-box}\
.tdk-none{color:var(--muted);font-size:13.5px;padding:4px 0 10px}.tdk-none.big{padding:26px 0 8px;text-align:center}\
@keyframes tdk-line{from{background-size:0 1.5px}to{background-size:100% 1.5px}}@keyframes tdk-pop{0%{transform:scale(.7)}55%{transform:scale(1.22)}100%{transform:scale(1)}}@keyframes tdk-check{from{stroke-dashoffset:22}to{stroke-dashoffset:0}}\
.tdk-item.just>.tdk-tx>.tdk-name span{animation:tdk-line .48s cubic-bezier(.4,0,.2,1) var(--late,0ms) both}.tdk-item.just>.tdk-tick{animation:tdk-pop .34s ease-out var(--late,0ms) both}.tdk-item.just>.tdk-tick svg path{stroke-dasharray:22;animation:tdk-check .26s ease-out calc(var(--late,0ms) + 60ms) both}\
@media(prefers-reduced-motion:reduce){.tdk *{animation:none!important;transition:none!important}}\
@media(hover:none){.tdk-more{opacity:.7}.tdk-tick:hover svg{opacity:0}.tdk-tick.on:hover svg{opacity:1}}\
@media(max-width:1180px){.tdk-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:760px){.tdk-grid,.tdk-grid.one{grid-template-columns:minmax(0,1fr)}.tdk-card{padding:14px 12px}}";
function css() { if (document.getElementById("tdk-css")) return; var s = todoEl("style"); s.id = "tdk-css"; s.textContent = CSS; document.head.appendChild(s); }
})();
