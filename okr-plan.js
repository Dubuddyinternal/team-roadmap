/* =====================================================================
   OKR PLAN — OKRs → Objectives → Plan: from strategy to weekly tasks, on one
   table. Left to right: the company with its North Star metric (OKRS.northStar, the same
   one as on the Org tree), one tall card; the company's own OKRs, in columns of their
   own; and in front of them the departments, one below the other. The company never
   stands in a department's row or column. A department's objectives → key results →
   initiatives follow, and next to
   each initiative what it does in every month of the cycle: a short plan, a
   target, and one task a week (W1 to W4). Above and below it, the loop the team
   works in: strategy → OKRs → initiatives → monthly planning → weekly check-in
   → month-end review → (quarter finished?) → quarter review.

   Objectives, key results and initiatives are the same ones the Org tree and the
   Board show (index.html). The only new data is on an initiative:
     plan = { m1:{ do:"one line per step", target:"…", w1:"…", …, w4:"…",
                   s1:"done"|"block", …, needs:{ <initiative id>:true } }, m2:…, m3:… }
     m1 = the cycle's first month.   s1…s4 = how that week's task went (none = to do).
     needs = initiatives whose previous month has to be finished first (orange arrows).
   A cycle's first month is read from its name ("Q1 2027", "Jan–Mar 2027"); it can be
   set by hand (cycle.start = "2027-01") when the name doesn't say.

   Who can write: whoever can edit the objective, the key result's owners, and the
   initiative's own owners. Uses index.html globals (OKRS, okr*, kr*, saveOkrs, openDialog…).
   ===================================================================== */
(function () {
"use strict";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKS = [1, 2, 3, 4], DAYS = ["1–7", "8–14", "15–21", "22–end"];
let ED = null;                                         // the cell being written in: { id, m, f, draft, sel }
let POS = { cyc: null, x: 0, y: 0 };                   // where the table is scrolled to, kept over redraws
let full = false, drawing = false, askStart = false;
let PLAN = null;                                       // the company initiative whose months are open (they have no row in the table)
const pref = (k, v) => { try { if (v === undefined) return localStorage.getItem("okrplan-" + k); localStorage.setItem("okrplan-" + k, v); } catch (_) { } return null; };
const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const act = (cls, txt, title, fn) => { const b = h("button", cls, txt); b.type = "button"; if (title) { b.title = title; b.setAttribute("aria-label", title); } b.onclick = e => { e.stopPropagation(); fn(); }; return b; };

/* ------------------------------------------------------------ the cycle's months */
function months(cyc) {
  const name = String(cyc.name || ""), half = /\bH([12])\b/i.exec(name), q = /\bQ([1-4])\b/i.exec(name), yr = /\b(20\d\d)\b/.exec(name);
  const mo = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i.exec(name);
  const set = /^(20\d\d)-(\d\d)$/.exec(cyc.start || "");
  let y = yr ? +yr[1] : null, m = null;
  if (set) { y = +set[1]; m = +set[2] - 1; }
  else if (mo) m = MONTHS.findIndex(x => x.slice(0, 3).toLowerCase() === mo[1].slice(0, 3).toLowerCase());
  else if (q) m = (q[1] - 1) * 3;
  else if (half) m = (half[1] - 1) * 6;
  if (m !== null && y === null) {                      // "January-March": the one nearest to today, so in December it's next year's
    const now = new Date(), far = Y => Math.abs(new Date(Y, m + (half ? 3 : 1), 15) - now), Y = now.getFullYear(); y = [Y - 1, Y, Y + 1].sort((a, b) => far(a) - far(b))[0];
  }
  const list = [];
  for (let i = 0; i < (half ? 6 : 3); i++) list.push(m === null ? { k: "m" + (i + 1), name: "Month " + (i + 1) } : { k: "m" + (i + 1), name: MONTHS[(m + i) % 12], y: y + Math.floor((m + i) / 12), m: (m + i) % 12 });
  return list;
}
/* today's month and week in this cycle, if it's running now */
function nowIn(list) {
  const d = new Date(), i = list.findIndex(x => x.m === d.getMonth() && x.y === d.getFullYear());
  return i < 0 ? null : { i, k: list[i].k, name: list[i].name, w: Math.min(4, Math.ceil(d.getDate() / 7)) };
}

/* ------------------------------------------------------------ what's in the table */
/* the department an objective belongs to: its own unit's, or that of the objective it rolls up to */
function deptOf(ob, byId) {
  let cur = ob, n = 0;
  while (cur && n++ < 20) {
    const u = okrUnitById(cur.orgUnit);
    if (u) { const id = u.p1 || u.id, d = okrUnitById(id); return { id, name: d ? d.name : u.name, unit: u }; }
    if ((cur.area || "").trim()) return { id: "area:" + cur.area.trim().toLowerCase(), name: cur.area.trim() };
    cur = cur.alignsTo ? byId[cur.alignsTo] : null;
  }
  return /^company/i.test((ob.level || "").trim()) ? { id: "company", name: "Company" } : { id: "none", name: "No department yet" };
}
function table(cyc) {
  const byId = {}; cyc.objectives.forEach(o => { byId[o.id] = o; });
  okrUnitFPrune();
  const pick = okrUnitPick ? okrUnitSubtree(okrUnitPick) : null, me = SESSION && SESSION.email, groups = new Map();
  const under = o => { let c = o, n = 0; while (c && n++ < 20) { if (c.orgUnit && pick[c.orgUnit]) return true; c = c.alignsTo ? byId[c.alignsTo] : null; } return false; };
  const seen = new Set(), order = [];                  // each objective is followed by the ones under it
  const walk = o => { if (seen.has(o)) return; seen.add(o); order.push(o); cyc.objectives.forEach(c => { if (c.alignsTo === o.id) walk(c); }); };
  cyc.objectives.filter(o => !byId[o.alignsTo]).forEach(walk); cyc.objectives.forEach(walk);
  const nums = new Map(), above = o => { let c = byId[o.alignsTo], n = 0; while (c && n++ < 20) { if (nums.has(c.id)) return nums.get(c.id); c = byId[c.alignsTo]; } return null; };
  order.forEach(o => {
    const d = deptOf(o, byId);
    if (!groups.has(d.id)) groups.set(d.id, { id: d.id, name: d.name, objs: [] });
    const g = groups.get(d.id), num = g.n = (g.n || 0) + 1;                                  // O1, O2… stay the same under a filter
    if (d.id === "company") nums.set(o.id, { num, title: o.title });
    if (pick && d.id !== "company" && !under(o)) return;                                    // the company's OKRs stay: the departments work towards them
    if (okrBoardMine && me && okrOwners(o).indexOf(me) < 0 && !okrOwnsKr(o)) return;
    g.objs.push({ ob: o, num, up: d.id === "company" ? null : above(o), unit: d.unit && d.unit.tier > 1 && d.unit.id === o.orgUnit ? d.unit.name : "" });
  });
  if (!okrBoardMine) okrOrg().forEach(d => { if (!groups.has(d.id) && (!pick || okrUnitPick === d.id)) groups.set(d.id, { id: d.id, name: d.name, objs: [] }); });   // a department with nothing yet is listed too
  const listed = g => g.objs.length || (!okrBoardMine && (!pick || okrUnitPick === g.id) && okrOrg().some(d => d.id === g.id));
  const rank = new Map(okrOrg().map((d, i) => [d.id, i + 1])), at = g => g.id === "company" ? 0 : g.id === "none" ? 1e6 : rank.get(g.id) || 1e5;
  return [...groups.values()].filter(listed).sort((a, b) => at(a) - at(b));
}
function findInit(id) {
  for (const c of OKRS.cycles || []) for (const ob of c.objectives || []) for (const kr of ob.krs || []) { const it = okrInits(kr).find(x => x.id === id); if (it) return { c, ob, kr, ki: ob.krs.indexOf(kr), it }; }
  return null;
}
const canPlan = (ob, kr, it) => okrInitCanEdit(ob, kr) || (okrInList(it.owners) && okrMaySave());
const monthOf = (it, k) => (it.plan && it.plan[k]) || {};
const steps = t => String(t || "").split("\n").map(x => x.replace(/^\s*[-•*]\s+/, "").trim()).filter(Boolean);

/* ------------------------------------------------------------ writing */
/* change one month of an initiative; empty things are taken out again */
function setMonth(id, k, fn) {
  const f = findInit(id); if (!f) { toast("That initiative no longer exists"); return false; }
  const was = JSON.stringify(f.it.plan || null), p = Object.assign({}, f.it.plan), m = Object.assign({}, p[k]);
  fn(m);
  WEEKS.forEach(w => { if (!m["w" + w]) delete m["s" + w]; });
  if (m.needs && !Object.keys(m.needs).length) delete m.needs;
  Object.keys(m).forEach(x => { if (m[x] === "" || m[x] == null) delete m[x]; });
  if (Object.keys(m).length) p[k] = m; else delete p[k];
  if (JSON.stringify(Object.keys(p).length ? p : null) === was) return false;
  if (Object.keys(p).length) f.it.plan = p; else delete f.it.plan;
  okrKrIds(f.ob); return true;
}
/* close the open cell and keep what was written; `next` opens another one */
function commit(next) {
  const e = ED; ED = next || null;
  if (!e) { if (next) renderAll(); return; }
  const changed = setMonth(e.id, e.m, m => {
    if (e.f === "plan") { m.do = steps(e.draft.do).join("\n"); m.target = e.draft.target.trim(); if (e.draft.needs) m.needs = e.draft.needs; }
    else m[e.f] = e.draft.trim();
  });
  if (changed) saveOkrs(); else renderAll();
}
function edit(id, k, f) {
  const x = findInit(id); if (!x) return; const m = monthOf(x.it, k);
  const to = { id, m: k, f, draft: f === "plan" ? { do: m.do || "", target: m.target || "", needs: Object.assign({}, m.needs) } : m[f] || "" };
  if (ED) commit(to); else { ED = to; renderAll(); }
}
function addFor(cyc, g) { okrAddOwned(cyc, null, { level: okrLevelsList().find(x => okrTierForLevel(x) === 1) || "", orgUnit: g.id }); }
function addKr(ob) {
  openDialog("New key result", { current: 0, target: 100, unit: "%" }, v => {
    const kr = { title: v.title, current: Number(v.current) || 0, target: Number(v.target) || 0, unit: v.unit };
    if (v.owners && v.owners.length) kr.owners = v.owners.slice();
    if (v.note) kr.note = v.note;
    if (v.invert) { kr.invert = true; kr.start = Number(v.current) || 0; }
    ob.krs.push(kr); saveOkrs(); toast("Key result added");
  }, { metric: true, owners: true });
}
function updateKr(kr) {
  openDialog("Update: " + kr.title, kr, v => { if (kr.start === undefined) kr.start = Number(kr.current) || 0; kr.current = Number(v.current) || 0; saveOkrs(); toast("Updated"); }, { hideTitle: true, metric: true, simple: true });
}
function delObj(cyc, ob) {
  if (!confirm("Delete objective “" + ob.title + "” with its " + ob.krs.length + " key result" + (ob.krs.length === 1 ? "" : "s") + "? Objectives under it are kept, but unlinked.")) return;
  cyc.objectives.splice(cyc.objectives.indexOf(ob), 1); cyc.objectives.forEach(o => { if (o.alignsTo === ob.id) delete o.alignsTo; }); saveOkrs(); toast("Deleted");
}
function delInit(kr, it) {
  if (!confirm("Delete initiative “" + it.title + "”" + (it.plan ? " and its monthly plan" : "") + "?")) return;
  kr.inits = okrInits(kr).filter(y => y !== it); if (!kr.inits.length) delete kr.inits; saveOkrs(); toast("Initiative deleted");
}

/* ------------------------------------------------------------ the cells */
function people(list) { const t = list.map(okrOwnerName).filter(Boolean).join(", "); return t ? h("div", "okp-who", t) : null; }
function tools(td, list) { const l = list.filter(Boolean); if (!l.length) return; const d = h("div", "okp-acts"); l.forEach(x => d.appendChild(act(x[3] || "", x[0], x[1], x[2]))); td.appendChild(d); }
/* the company: one tall card, top to bottom, with the North Star metric. Its words stay in view while the table scrolls */
function companyCard(cyc) {
  const ns = OKRS.northStar || {}, td = h("div", "okp-co"), d = h("div", "okp-ns"), cur = Number(ns.current) || 0, tgt = Number(ns.target) || 0;
  d.appendChild(h("div", "okp-nsl", "★ North Star metric"));
  if (ns.title) {
    d.appendChild(h("div", "okp-nst", ns.title));
    if (tgt || cur) {
      const p = tgt ? Math.max(0, Math.min(100, Math.round(cur / tgt * 100))) : 0;
      if (tgt) { const bar = h("div", "okp-bar"), i = h("i"); i.style.width = p + "%"; i.style.background = scoreColor(p); bar.appendChild(i); d.appendChild(bar); }
      d.appendChild(h("div", "okp-fig", fmt(cur) + (tgt ? " / " + fmt(tgt) : "") + (ns.unit ? " " + ns.unit : "") + (tgt ? " · " + p + "%" : "")));
    }
    if (ns.note) d.appendChild(h("div", "okp-nsn", window.RT ? RT.plain(ns.note) : ns.note));
  } else if (!editMode) d.appendChild(h("div", "okp-nsn", "Not written yet"));
  if (editMode) {
    d.appendChild(act("okp-nsb", ns.title ? "✎ Edit" : "＋ Write it here", ns.title ? "Edit the North Star metric" : "Write the one number the whole company works towards", okrNorthStarEdit));
    d.appendChild(act("okp-nsb", "＋ Company objective", "Add an objective for the whole company", () => okrAddOwned(cyc, null, { level: okrLevelsList().find(x => /^company/i.test(x)) || "Company" })));
    td.classList.add("can"); td.addEventListener("click", e => { if (!e.target.closest("button")) okrNorthStarEdit(); });
  }
  td.appendChild(d); return td;
}
/* the company's own OKRs: a small table of their own, so they share no row or column with the departments.
   A key result's initiatives stand under it; their months open in a window (monthsOf) */
function companyTable(cyc, objs, list) {
  const tb = h("table", "okp-cot"), hd = h("thead"), r = h("tr"), body = h("tbody"); ["Company objective", "Key result"].forEach(t => r.appendChild(h("th", "hd", t))); hd.appendChild(r);
  objs.forEach(o => {
    const n = Math.max(1, o.ob.krs.length);
    for (let i = 0; i < n; i++) {
      const tr = h("tr"), kr = o.ob.krs[i], td = h("td", "okp-stack");
      if (!i) { const c = objCell(cyc, o); c.classList.remove("st2"); c.rowSpan = n; tr.appendChild(c); }
      if (!kr) { if (okrCanEdit(o.ob)) td.appendChild(act("okp-big", "＋ Add key result", "", () => addKr(o.ob))); else td.appendChild(h("div", "okp-none", "No key results yet")); }
      else {
        const k = krCell(o, kr, i, "div"); k.classList.remove("st3"); td.appendChild(k);
        okrInits(kr).forEach(it => {
          const c = initCell(o, kr, i, it, "div"), m = list.filter(x => { const y = monthOf(it, x.k); return y.do || y.target || WEEKS.some(w => y["w" + w]); }).length; c.classList.remove("st4");
          c.appendChild(act("okp-months", m ? "Plan: " + m + " of " + list.length + " months" : canPlan(o.ob, kr, it) ? "＋ Plan its months" : "No plan yet", "Open the monthly and weekly plan", () => { PLAN = it.id; renderAll(); })); td.appendChild(c);
        });
      }
      tr.appendChild(td); body.appendChild(tr);
    }
  });
  tb.append(hd, body); return tb;
}
/* the months of one company initiative: a row per month, with the same cells as the table's */
function monthsOf(row, list, now, all) {
  const back = h("div", "okp-back"), w = h("div", "okp-win"), hd = h("div", "okp-winh"), t = h("div"), tb = h("table"), h1 = h("tr"), shut = () => { PLAN = null; if (ED) commit(); else renderAll(); };
  w.setAttribute("role", "dialog"); w.setAttribute("aria-label", "Plan for " + row.it.title);
  t.append(h("b", "", row.it.title), h("div", "okp-who", "Company O" + row.o.num + " · KR" + row.o.num + "." + (row.ki + 1) + " " + row.kr.title)); hd.append(t, act("okrb-unitf", "Done", "Close", shut)); w.appendChild(hd);
  ["", "Plan and target", "W1", "W2", "W3", "W4"].forEach(x => h1.appendChild(h("th", x ? "w" : "", x))); tb.appendChild(h1);
  const open = list.map(m => Object.assign({}, m, { open: true }));
  open.forEach((m, i) => { const tr = h("tr"); tr.appendChild(h("td", "okp-mn" + (now && now.i === i ? " now" : ""), m.name)); tr.appendChild(planCell(row, m, i, open, all)); WEEKS.forEach(k => tr.appendChild(weekCell(row, m, k, open, now))); tb.appendChild(tr); });
  const sc = h("div", "okp-wins"); sc.appendChild(tb); w.appendChild(sc); back.appendChild(w); back.addEventListener("mousedown", e => { if (e.target === back) { e.preventDefault(); shut(); } }); return back;
}
function objCell(cyc, o) {
  const ob = o.ob, td = h("td", "okp-obj st2"), can = okrCanEdit(ob), p = objRollupPct(ob); td.id = "obj-" + ob.id;
  const t = h("div", "okp-t"); t.append(h("b", "", "O" + o.num + ": "), ob.title); td.appendChild(t);
  if (o.unit) td.appendChild(h("span", "okp-unit", o.unit));
  if (o.up) { const u = h("span", "okp-unit", "↑ Company O" + o.up.num); u.title = "Works towards: " + o.up.title; td.appendChild(u); }
  if (ob.note) { const n = h("div", "okp-note", window.RT ? RT.plain(ob.note) : ob.note); n.title = n.textContent; td.appendChild(n); }
  const w = people(okrOwners(ob)); if (w) td.appendChild(w);
  if (ob.krs.length) { const s = h("span", "okp-pct " + scoreClass(p), p + "%"); s.title = "Average of its key results"; td.appendChild(s); }
  tools(td, [can && ["＋ KR", "Add a key result", () => addKr(ob)], can && ["✎", "Edit objective", () => okrEditNode(ob, cyc)], can && ["⚙", "Permissions", () => okrPermOpen(ob)], okrCanDelete(ob) && ["×", "Delete objective", () => delObj(cyc, ob), "x"]]);
  return td;
}
function krCell(o, kr, ki, tag) {
  const td = h(tag || "td", "okp-kr st3"), can = okrCanEdit(o.ob), p = krPct(kr);
  const t = h("div", "okp-t"); t.append(h("b", "", "KR" + o.num + "." + (ki + 1) + ": "), kr.title); if (kr.note) t.title = window.RT ? RT.plain(kr.note) : kr.note; td.appendChild(t);
  const bar = h("div", "okp-bar"), i = h("i"); i.style.width = p + "%"; i.style.background = scoreColor(p); bar.appendChild(i); td.appendChild(bar);
  const fig = fmt(kr.current) + " / " + fmt(kr.target) + (kr.unit ? " " + kr.unit : "") + " · " + p + "%";
  td.appendChild(can ? act("okp-fig", fig, "Update the number", () => updateKr(kr)) : h("div", "okp-fig", fig));
  const w = people(krOwners(kr)); if (w) td.appendChild(w);
  tools(td, [okrInitCanEdit(o.ob, kr) && ["＋ Initiative", "Add an initiative", () => okrInitDialog(o.ob, kr, ki, null)], can && ["✎", "Edit key result", () => okrEditKr(kr, o.ob)], can && ["×", "Delete key result", () => okrDelKr(o.ob, ki), "x"]]);
  return td;
}
function initCell(o, kr, ki, it, tag) {
  const td = h(tag || "td", "okp-init st4"), can = okrInitCanEdit(o.ob, kr), st = it.st === "done" ? "done" : it.st === "progress" ? "progress" : "todo"; td.dataset.init = it.id; td.classList.add(st);
  const names = { todo: "To do", progress: "In progress", done: "Done" }, nx = { todo: "progress", progress: "done", done: "todo" }[st], tick = canPlan(o.ob, kr, it);
  const r = h("div", "okp-ir okri-r " + st), b = act("okri-s", st === "done" ? "✓" : "", names[st] + (tick ? " — click for " + names[nx] : ""), () => { if (nx === "todo") delete it.st; else it.st = nx; saveOkrs(); }); b.disabled = !tick;
  r.append(b, h("div", "okp-t", it.title)); if (it.note) r.lastChild.title = window.RT ? RT.plain(it.note) : it.note; td.appendChild(r);
  const w = people(it.owners || []); if (w) td.appendChild(w);
  if (it.due) td.appendChild(h("div", "okp-who" + (st !== "done" && it.due < todoToday() ? " late" : ""), "due " + fmtD(it.due)));
  tools(td, [can && ["✎", "Edit initiative", () => okrInitDialog(o.ob, kr, ki, it)], can && ["×", "Delete initiative", () => delInit(kr, it), "x"]]);
  return td;
}
/* the box a cell turns into while it's written in. Tab goes to the next cell, Esc leaves it as it was */
function box(tag, val, label, ph, onIn) { const t = h(tag); t.value = val; t.placeholder = ph; t.setAttribute("aria-label", label); t.setAttribute("data-plain", ""); t.setAttribute("data-nodictate", ""); const grow = () => { if (tag === "textarea") { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; } }; t.addEventListener("input", () => { onIn(t.value); grow(); }); t._grow = grow; return t; }
function keys(td, id, k, f, list) {
  const cells = []; list.forEach(m => { cells.push([m.k, "plan"]); if (m.open) WEEKS.forEach(w => cells.push([m.k, "w" + w])); });
  const go = d => { const n = cells[cells.findIndex(c => c[0] === k && c[1] === f) + d]; if (n) edit(id, n[0], n[1]); else commit(); };
  td.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); ED = null; renderAll(); return; }
    if (e.key === "Tab") {
      const b = [...td.querySelectorAll("textarea,input,select")], at = b.indexOf(document.activeElement); if (e.shiftKey ? at > 0 : at < b.length - 1) return;
      e.preventDefault(); go(e.shiftKey ? -1 : 1);
    } else if (e.key === "Enter" && !e.shiftKey && (f !== "plan" || e.target.tagName === "INPUT" || e.metaKey || e.ctrlKey)) { e.preventDefault(); if (e.metaKey || e.ctrlKey) commit(); else go(1); }
  });
  td.addEventListener("focusout", () => setTimeout(() => { if (!drawing && ED && ED.id === id && ED.m === k && ED.f === f && td.isConnected && !td.contains(document.activeElement) && document.hasFocus()) commit(); }, 0));
}
function planCell(row, mo, i, list, all) {
  const it = row.it, m = monthOf(it, mo.k), td = h("td", "okp-plan"), can = canPlan(row.o.ob, row.kr, it), name = it.title + ", " + mo.name; td.dataset.cell = it.id + "|" + mo.k + "|plan";
  const label = id => { const x = all.find(r => r.it && r.it.id === id) || findInit(id); return x ? x.it.title : null; };
  if (ED && ED.id === it.id && ED.m === mo.k && ED.f === "plan") {
    td.classList.add("ed");
    const a = box("textarea", ED.draft.do, "Plan for " + name, "One step per line", v => { ED.draft.do = v; }), t = box("input", ED.draft.target, "Target for " + name, "Target, e.g. 500 sign-ups", v => { ED.draft.target = v; }); a.rows = 3;
    td.append(a, t);
    if (i > 0) {                                       // what has to be ready from the month before
      const n = ED.draft.needs || (ED.draft.needs = {}), s = h("select"); s.setAttribute("aria-label", "Needs first"); s.appendChild(new Option("＋ Needs first, from " + list[i - 1].name + "…", ""));
      const gs = {}; table(row.cyc).forEach(g => g.objs.forEach(o => o.ob.krs.forEach(kr => okrInits(kr).forEach(x => { if (x.id === it.id || n[x.id]) return; if (!gs[g.id]) { gs[g.id] = h("optgroup"); gs[g.id].label = g.name; s.appendChild(gs[g.id]); } gs[g.id].appendChild(new Option(x.title, x.id)); }))));
      Object.keys(n).forEach(id => { const l = label(id); if (!l) return; const c = h("div", "okp-need", "↳ after " + l + " "); c.appendChild(act("", "×", "Take “" + l + "” out", () => { delete n[id]; renderAll(); })); td.appendChild(c); });
      s.onchange = () => { if (s.value) { n[s.value] = true; renderAll(); } }; td.appendChild(s);
    }
    keys(td, it.id, mo.k, "plan", list); td._focus = [a, t]; return td;
  }
  const l = steps(m.do);
  if (l.length) { const u = h("ul"); l.forEach(x => u.appendChild(h("li", "", x))); td.appendChild(u); }
  if (m.target) { const t = h("div", "okp-target"); t.append(h("b", "", "Target: "), m.target); td.appendChild(t); }
  if (i > 0) Object.keys(m.needs || {}).forEach(id => { const x = label(id); if (x) td.appendChild(h("div", "okp-need", "↳ after " + x)); });
  if (can) open(td, l.length || m.target ? "" : "＋ Plan and target", name, () => edit(it.id, mo.k, "plan"));
  return td;
}
function weekCell(row, mo, w, list, now) {
  const it = row.it, m = monthOf(it, mo.k), f = "w" + w, s = m["s" + w] || "", td = h("td", "okp-wk" + (s ? " " + s : "") + (now && now.k === mo.k && now.w === w ? " now" : "")), can = canPlan(row.o.ob, row.kr, it), name = it.title + ", " + mo.name + " week " + w; td.dataset.cell = it.id + "|" + mo.k + "|" + f;
  if (ED && ED.id === it.id && ED.m === mo.k && ED.f === f) {
    td.classList.add("ed"); const a = box("textarea", ED.draft, "Task for " + name, "This week's task", v => { ED.draft = v; }); a.rows = 2; td.appendChild(a); keys(td, it.id, mo.k, f, list); td._focus = [a]; return td;
  }
  if (m[f]) {
    const names = { "": "To do", done: "Done", block: "Blocked" }, nx = { "": "done", done: "block", block: "" }[s];
    td.appendChild(h("div", "okp-t", m[f]));
    const b = act("okp-s", s === "done" ? "✓" : s === "block" ? "!" : "", names[s] + (can ? " — click for " + names[nx] : ""), () => { if (setMonth(it.id, mo.k, x => { x["s" + w] = nx; })) saveOkrs(); }); b.disabled = !can; td.appendChild(b);
    if (s === "block") td.appendChild(h("div", "okp-block", "Blocked"));
  }
  if (can) open(td, m[f] ? "" : "＋", name, () => edit(it.id, mo.k, f));
  return td;
}
/* a cell that opens for writing: by a click anywhere in it, or by keyboard */
function open(td, hint, name, fn) { td.classList.add("can"); if (hint) td.appendChild(h("span", "okp-add", hint)); td.tabIndex = 0; td.setAttribute("aria-label", "Write in: " + name); td.addEventListener("click", e => { if (!e.target.closest("button,a")) fn(); }); td.addEventListener("keydown", e => { if (e.target === td && (e.key === "Enter" || e.key === "F2")) { e.preventDefault(); fn(); } }); }

/* ------------------------------------------------------------ the loop around the table */
function step(cls, title, when, text, tip, fn) {
  const b = h(fn ? "button" : "div", "okp-step " + cls); if (fn) { b.type = "button"; b.onclick = fn; } b.title = tip;
  const t = h("div"); t.appendChild(h("b", "", title)); if (when) t.append(" " + when); b.append(t, h("span", "", text)); return b;
}
const arrow = txt => { const a = h("div", "okp-arr"); if (txt) a.appendChild(h("span", "", txt)); return a; };
function loop(rows, objs, list, now) {
  const its = rows.filter(r => r.it), krs = objs.reduce((n, o) => n + o.ob.krs.length, 0), avg = objs.length ? Math.round(objs.reduce((n, o) => n + objRollupPct(o.ob), 0) / objs.length) : 0;
  const span = list.length === 6 ? "(half-year)" : "(quarter)", n1 = (n, w) => n + " " + w + (n === 1 ? "" : "s"), mo = now ? list[now.i] : list[0], planned = its.filter(r => { const m = monthOf(r.it, mo.k); return m.do || m.target; }).length;
  let wk = "Is this week's task done? Any blockers?";
  if (now) { const t = its.map(r => monthOf(r.it, now.k)).filter(m => m["w" + now.w]), d = t.filter(m => m["s" + now.w] === "done").length, x = t.filter(m => m["s" + now.w] === "block").length; if (t.length) wk = "This week: " + d + " of " + t.length + " done" + (x ? ", " + x + " blocked" : ""); }
  const top = h("div", "okp-flow"), bot = h("div", "okp-flow back"), check = typeof okrOpenCheckin === "function" ? () => okrOpenCheckin() : null;
  top.append(step("", "Strategy", "(1 year)", "Where we are going", "Where the company is going: its North Star metric is the first card of the table"), arrow(),
    step("y a-okr", "OKRs", span, objs.length ? n1(objs.length, "objective") + ", " + n1(krs, "key result") + " · " + avg + "%" : "Goals and how we measure them", "Goals and how we measure them"), arrow(),
    step("g", "Initiatives", span, its.length ? n1(its.length, "initiative") + ", " + its.filter(r => r.it.st === "done").length + " done" : "Projects that move the numbers", "Projects that move the numbers"), arrow(),
    step("b a-plan", "Monthly planning", "(1 hour)", its.length ? mo.name + ": " + planned + " of " + its.length + " planned" : "Heads agree plans together", "Heads agree the month's plans together"));
  const dia = h("div", "okp-dia a-dia"); dia.appendChild(h("span", "", (list.length === 6 ? "Half-year" : "Quarter") + " finished?"));
  bot.append(step("a-rev", list.length === 6 ? "Half-year review" : "Quarter review", "", "Score the OKRs, set the next ones", "Score the OKRs, set the next quarter's"), arrow("Yes"), dia, arrow(), step("", "Month-end review", "", "Key results: continue, stop or change", "Update the key results, then decide what to continue, stop or change", check), arrow(), step("a-week", "Weekly check-in", "(15 to 30 min)", wk, "Is this week's task done? Any blockers?"));
  return { top, bot };
}

/* ------------------------------------------------------------ lines: the loop's two long arrows, and what needs what */
const NS = "http://www.w3.org/2000/svg";
function line(svg, pts, color, w) {
  let d = "M" + pts[0]; const q = pts.map(p => p.slice());
  for (let i = 1; i < q.length - 1; i++) { const [a, b, c] = [q[i - 1], q[i], q[i + 1]], r = Math.min(8, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2, Math.hypot(c[0] - b[0], c[1] - b[1]) / 2), to = (p, o) => { const L = Math.hypot(o[0] - p[0], o[1] - p[1]) || 1; return [p[0] + (o[0] - p[0]) * r / L, p[1] + (o[1] - p[1]) * r / L]; }; d += "L" + to(b, a) + "Q" + b + " " + to(b, c); }
  const e = q[q.length - 1], f = q[q.length - 2], L = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1, u = [(e[0] - f[0]) / L, (e[1] - f[1]) / L], k = [e[0] - u[0] * 7, e[1] - u[1] * 7];
  d += "L" + k;
  const p = document.createElementNS(NS, "path"), t = document.createElementNS(NS, "path");
  p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", color); p.setAttribute("stroke-width", w);
  t.setAttribute("d", "M" + e + "L" + [k[0] - u[1] * 4, k[1] + u[0] * 4] + "L" + [k[0] + u[1] * 4, k[1] - u[0] * 4] + "Z"); t.setAttribute("fill", color); svg.append(p, t);
}
/* the orange arrows stop at the columns that stay put, instead of showing through the gaps between their cells */
function trim(root) {
  const inn = root.querySelector(".okp-in"), sv = inn && inn.querySelector(":scope > svg"), th = root.querySelector("th.st4"); if (!sv || !th) return;
  sv.style.clipPath = "inset(0 0 0 " + Math.max(0, th.getBoundingClientRect().right - inn.getBoundingClientRect().left + 5) + "px)";
}
function lines(root) {
  const at = (el, base) => { const r = el.getBoundingClientRect(), b = base.getBoundingClientRect(); return { l: r.left - b.left, r: r.right - b.left, t: r.top - b.top, b: r.bottom - b.top, x: (r.left + r.right) / 2 - b.left, y: (r.top + r.bottom) / 2 - b.top }; };
  const out = root.querySelector(":scope > svg"), size = (s, el) => { s.setAttribute("width", el.offsetWidth); s.setAttribute("height", el.offsetHeight); s.innerHTML = ""; };
  if (out) {
    size(out, root); const f = c => root.querySelector(c), W = root.offsetWidth;
    if (f(".a-dia") && W > 760) {
      const rev = at(f(".a-rev"), root), okr = at(f(".a-okr"), root), dia = at(f(".a-dia"), root), plan = at(f(".a-plan"), root);
      line(out, [[rev.l, rev.y], [7, rev.y], [7, okr.t - 15], [okr.x, okr.t - 15], [okr.x, okr.t - 1]], "#3A3633", 1.6);
      line(out, [[dia.x, dia.b], [dia.x, dia.b + 13], [W - 7, dia.b + 13], [W - 7, plan.y], [plan.r + 1, plan.y]], "#3A3633", 1.6);
      const no = f(".okp-no"); if (no) { no.style.left = (dia.x + W) / 2 - 12 + "px"; no.style.top = dia.b + 4 + "px"; }
    }
  }
  const inn = root.querySelector(".okp-in"), sv = inn && inn.querySelector(":scope > svg"); if (!sv) return;
  size(sv, inn); trim(root); const used = {};
  inn.querySelectorAll("td[data-cell$='|plan']").forEach(td => {
    const [id, k] = td.dataset.cell.split("|"), f = findInit(id), i = +k.slice(1), need = f && Object.keys(monthOf(f.it, k).needs || {});
    if (!need || !need.length) return;
    need.map(n => { const c = [...inn.querySelectorAll(`td[data-cell^="${CSS.escape(n)}|m${i - 1}|"]`)].pop(); return c && at(c, inn); }).filter(Boolean).sort((a, b) => a.y - b.y).forEach((a, j, l) => {
      const z = at(td, inn), y = z.y + (j - (l.length - 1) / 2) * 12, n = used[k] = (used[k] || 0) + 1, x = Math.min(z.l - 11, a.r + 5 + ((n - 1) % 4) * 4);
      line(sv, Math.abs(a.y - y) < 2 ? [[a.r, a.y], [z.l, a.y]] : [[a.r, a.y], [x, a.y], [x, y], [z.l, y]], "#D9622B", 1.8);
    });
  });
}

/* ------------------------------------------------------------ the page */
function render(cyc, wrap) {
  css(); drawing = true;
  const groups = table(cyc), list = months(cyc), now = nowIn(list), weeks = pref("weeks") || "all", flow = pref("flow") !== "off", root = h("div", "okp" + (full ? " full" : ""));
  root.setAttribute("data-plain", "");
  list.forEach((m, i) => { m.open = weeks === "all" || (weeks === "now" && i === (now ? now.i : 0)); });
  const rows = [], objs = [], co = groups.find(g => g.id === "company"), deps = groups.filter(g => g !== co);
  const spread = g => g.objs.forEach(o => { objs.push(o); if (!o.ob.krs.length) rows.push({ g, o, cyc }); o.ob.krs.forEach((kr, ki) => { const l = okrInits(kr); if (!l.length) rows.push({ g, o, kr, ki, cyc }); l.forEach(it => rows.push({ g, o, kr, ki, it, cyc })); }); });
  if (co) spread(co); const all = rows.splice(0); deps.forEach(g => { if (g.objs.length) spread(g); else rows.push({ g, cyc }); }); all.push(...rows);   // rows = the departments', all = with the company's

  const bar = h("div", "okp-top"), sel = okrBandFilter(cyc); if (sel) bar.appendChild(sel);
  const pick = h("select", "okrb-unitf"); [["all", "Every week"], ["now", "Weeks of " + (now ? "this month" : list[0].name)], ["none", "Months only"]].forEach(o => pick.appendChild(new Option(o[1], o[0]))); pick.value = weeks; pick.title = "How much of each month to show"; pick.onchange = () => { pref("weeks", pick.value); POS.cyc = null; renderAll(); }; bar.appendChild(pick);
  if ((askStart && editMode) || list[0].m === undefined) { const l = h("label", "okp-start", "First month "), i = h("input"); i.type = "month"; if (list[0].m !== undefined) i.value = list[0].y + "-" + String(list[0].m + 1).padStart(2, "0"); i.disabled = !editMode; i.title = editMode ? "The first month of this cycle" : "Someone who can edit OKRs can set this"; i.onchange = () => { if (/^20\d\d-\d\d$/.test(i.value)) cyc.start = i.value; else delete cyc.start; askStart = false; saveOkrs(); }; l.appendChild(i); bar.appendChild(l); }
  if (all.some(r => r.it && Object.keys(r.it.plan || {}).some(k => r.it.plan[k].needs))) bar.appendChild(h("span", "okp-key", "Orange arrow: needs this first"));
  const to = now || { k: list[0].k, name: list[0].name };
  if (rows.length) bar.appendChild(act("okrb-unitf", "Go to " + to.name + " →", "Scroll to the monthly plans", () => { const sc = root.querySelector(".okp-scroll"), x = root.querySelector(`th[data-m="${to.k}"]`), l = root.querySelector("th.st4"); sc.scrollTo({ left: sc.scrollLeft + x.getBoundingClientRect().left - sc.getBoundingClientRect().left - (l.offsetLeft - root.querySelector("th.st1").offsetLeft + l.offsetWidth) - 36, behavior: "smooth" }); }));
  bar.appendChild(h("span", "okp-sp"));
  const mine = wrap.querySelector(".okrb-toolbar"); if (mine) { bar.appendChild(mine.firstChild); mine.remove(); }   // All OKRs / My OKRs, in the same row
  bar.append(act("okrb-unitf", flow ? "Hide the steps" : "Show the steps", "The loop around the table: strategy, planning, reviews", () => { pref("flow", flow ? "off" : "on"); renderAll(); }), act("okrb-unitf" + (full ? " on" : ""), full ? "✕ Close full screen" : "⤢ Full screen", "Use the whole window, e.g. in the monthly planning meeting", () => { full = !full; renderAll(); }));
  root.appendChild(bar);

  const L = flow ? loop(all, objs, list, now) : null; if (L) root.appendChild(L.top);
  if (!all.length) {
    const e = h("div", "empty", okrBoardMine ? "Nothing owned by you in this cycle." : okrUnitPick ? "No objectives here in this cycle yet." : "No objectives in this cycle yet."); root.appendChild(e);
  } else {
    const sc = h("div", "okp-scroll"), inn = h("div", "okp-in"), cc = h("div", "okp-coc"), tb = h("table", "okp-main"), hd = h("thead"), r1 = h("tr"), r2 = h("tr"), body = h("tbody");
    const th = (r, cls, t, c, rs) => { const x = h("th", cls, t); if (c > 1) x.colSpan = c; if (rs) x.rowSpan = rs; r.appendChild(x); return x; };
    cc.append(h("div", "okp-coh", "Company"), companyCard(cyc)); inn.appendChild(cc); if (co) inn.appendChild(companyTable(cyc, co.objs, list)); inn.appendChild(h("div", "okp-div"));
    [["Department", "st1"], ["Objective", "st2"], ["Key result", "st3"], ["Initiative", "st4 g"]].forEach(x => th(r1, "hd " + x[1], x[0], 1, 2));
    list.forEach((m, i) => {
      th(r1, "gap", i ? "→" : "", 1, 2); const x = th(r1, "mo" + (now && now.i === i ? " now" : ""), m.name + (now && now.i === i ? " · now" : ""), m.open ? 5 : 1); x.dataset.m = m.k;
      if (!i && editMode && m.m !== undefined) x.appendChild(act("okp-ms", "✎", "Change the first month of this cycle", () => { askStart = !askStart; renderAll(); }));
      th(r2, "w p", "Plan and target");
      if (m.open) WEEKS.forEach(w => { const c = th(r2, "w" + (now && now.i === i && now.w === w ? " now" : ""), "W" + w); c.appendChild(h("small", "", m.m === undefined ? "" : w === 4 ? "22–" + new Date(m.y, m.m + 1, 0).getDate() : DAYS[w - 1])); });
    });
    hd.append(r1, r2); let g0, o0, k0;
    rows.forEach(r => {
      const tr = h("tr");
      if (r.g !== g0) {
        if (g0) { const s = h("tr", "sp"); s.appendChild(h("td")).colSpan = 4 + list.reduce((x, m) => x + (m.open ? 6 : 2), 0); body.appendChild(s); }
        const g = g0 = r.g, td = h("td", "okp-dep st1"); td.rowSpan = rows.filter(x => x.g === g).length; td.appendChild(h("div", "okp-t", g.name));
        if (g.id === "none") td.title = "Edit an objective (✎) and pick its level and department";
        if (editMode && g.id !== "none" && !/^area:/.test(g.id)) tools(td, [["＋ Objective", "Add an objective for " + g.name, () => addFor(cyc, g)]]);
        tr.appendChild(td);
      }
      if (!r.o) { const g = r.g, td = h("td", "okp-none st2"); td.colSpan = 3; if (editMode) td.appendChild(act("okp-big", "＋ Add objective", "Add the first objective for " + g.name, () => addFor(cyc, g))); else td.textContent = "No objectives yet"; tr.appendChild(td); }
      else if (r.o !== o0) { o0 = r.o; const td = objCell(cyc, r.o); td.rowSpan = rows.filter(x => x.o === o0).length; tr.appendChild(td); k0 = null; }
      if (!r.o) { /* the whole row is its one button */ }
      else if (!r.kr) { const td = h("td", "okp-none st3"); td.colSpan = 2; if (okrCanEdit(r.o.ob)) td.appendChild(act("okp-big", "＋ Add key result", "", () => addKr(r.o.ob))); else td.textContent = "No key results yet"; tr.appendChild(td); }
      else {
        if (r.kr !== k0) { k0 = r.kr; const td = krCell(r.o, r.kr, r.ki); td.rowSpan = rows.filter(x => x.kr === k0).length; tr.appendChild(td); }
        if (r.it) tr.appendChild(initCell(r.o, r.kr, r.ki, r.it));
        else { const td = h("td", "okp-none st4"); if (okrInitCanEdit(r.o.ob, r.kr)) td.appendChild(act("okp-big", "＋ Add initiative", "", () => okrInitDialog(r.o.ob, r.kr, r.ki, null))); else td.textContent = "No initiatives yet"; tr.appendChild(td); }
      }
      list.forEach((m, i) => { tr.appendChild(h("td", "gap")); if (r.it) { tr.appendChild(planCell(r, m, i, list, all)); if (m.open) WEEKS.forEach(w => tr.appendChild(weekCell(r, m, w, list, now))); } else { const x = h("td", "okp-off"); if (m.open) x.colSpan = 5; tr.appendChild(x); } });
      body.appendChild(tr);
    });
    tb.append(hd, body); inn.append(rows.length ? tb : h("div", "okp-nodep", okrBoardMine ? "None of the departments' objectives are yours." : "No department objectives here yet."), document.createElementNS(NS, "svg")); sc.appendChild(inn); root.appendChild(sc);
  }
  if (L) { root.appendChild(L.bot); root.append(h("span", "okp-no", "No"), document.createElementNS(NS, "svg")); }
  if (editMode) root.appendChild(act("addline okp-newob", "＋ Add objective", "", () => okrAddOwned(cyc, null)));
  const pl = PLAN && all.find(r => r.it && r.it.id === PLAN && r.g === co); if (pl) root.appendChild(monthsOf(pl, list, now, all)); else PLAN = null;
  wrap.appendChild(root); drawing = false;

  const sc = root.querySelector(".okp-scroll");
  if (sc) {
    const mt = sc.querySelector(".okp-main"), ct = sc.querySelector(".okp-cot"), top = mt ? mt.tBodies[0].getBoundingClientRect().top - mt.getBoundingClientRect().top : 60;
    root.style.setProperty("--hh", top + "px");                                              // the company's columns start level with the departments'
    if (ct) ct.classList.toggle("pin", ct.offsetHeight < sc.clientHeight);                   // short enough to stay in view beside a long list of departments
    root.classList.toggle("slim", root.clientWidth < 960);
    if (POS.cyc === cyc.key) { sc.scrollLeft = POS.x; sc.scrollTop = POS.y; }
    POS = { cyc: cyc.key, x: sc.scrollLeft, y: sc.scrollTop };
    sc.addEventListener("scroll", () => { if (sc.isConnected) { POS.x = sc.scrollLeft; POS.y = sc.scrollTop; trim(root); } }, { passive: true });
  }
  const td = root.querySelector("td.ed");
  if (td) {                                            // the cell being written in: put the cursor back where it was
    td.querySelectorAll("textarea").forEach(t => t._grow()); const b = td._focus, t = b[ED.sel ? ED.sel.i : 0] || b[0]; t.focus({ preventScroll: true });
    if (ED.sel) t.setSelectionRange(ED.sel.a, ED.sel.b); else { t.setSelectionRange(t.value.length, t.value.length); td.scrollIntoView({ block: "nearest", inline: "nearest" }); }
    const keep = () => { const i = b.indexOf(document.activeElement); if (ED && i >= 0) ED.sel = { i, a: b[i].selectionStart, b: b[i].selectionEnd }; }; ["keyup", "input", "mouseup", "focusin"].forEach(x => td.addEventListener(x, keep));
  } else if (ED) ED = null;                            // it isn't on screen any more (filtered out, deleted)
  lines(root);
}
// leaving the tab while writing: keep what's written (registered before index.html's own listeners, which then send it)
document.addEventListener("visibilitychange", () => { if (document.hidden && ED) commit(); });
window.addEventListener("beforeunload", () => { if (ED) commit(); });
window.addEventListener("resize", () => { const r = document.querySelector(".okp"); if (r) { r.classList.toggle("slim", r.clientWidth < 960); lines(r); } });
document.addEventListener("keydown", e => { if (e.key === "Escape" && PLAN && !ED && document.querySelector(".okp-win") && !document.querySelector(".overlay.show")) { PLAN = null; renderAll(); return; } if (e.key === "Escape" && full && !ED && document.querySelector(".okp.full") && !document.querySelector(".overlay.show")) { full = false; renderAll(); } });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { const r = document.querySelector(".okp"); if (r) lines(r); });

const CSS_TEXT = `
.okp{position:relative;padding:0 22px}
.okp>svg,.okp-in>svg{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.okp.full{position:fixed;inset:0;z-index:90;background:var(--paper);overflow:auto;padding:14px 26px 20px}
.okp-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:24px}.okp-top select.okrb-unitf{max-width:152px}.okp-sp{flex:1}
.okp-start{font-size:12px;color:var(--muted)}.okp-start input{border:1px solid var(--line-strong);border-radius:99px;padding:5px 10px;font:inherit;background:var(--card);color:var(--ink)}
.okp-key{font-size:12px;color:#B84E1C}
.okp-flow{display:flex;align-items:center;margin:0 0 18px}.okp-flow.back{margin:20px 0 26px}
.okp-step{flex:0 1 215px;min-width:0;box-sizing:border-box;border:1px solid rgba(0,0,0,.1);border-radius:10px;background:#E8EAEE;color:#1F1D1B;padding:9px 10px;text-align:center;font-family:var(--disp);font-size:12.5px;line-height:1.35}
button.okp-step{cursor:pointer}button.okp-step:hover{border-color:var(--indigo)}
.okp-step span{display:block;font-size:11.5px;color:#3F3B38;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.okp-step.y{background:#FFE38A}.okp-step.g{background:#A6DFB4}.okp-step.b{background:#8EC3F8}
.okp-arr{flex:1 1 20px;min-width:20px;height:0;border-top:1.6px solid #3A3633;position:relative;margin:0 9px 0 2px;text-align:center}
.okp-arr:after{content:"";position:absolute;right:-7px;top:-5px;border:4px solid transparent;border-left:7px solid #3A3633}
.back .okp-arr{margin:0 2px 0 9px}.back .okp-arr:after{right:auto;left:-7px;border:4px solid transparent;border-right:7px solid #3A3633}
.okp-arr span{position:relative;top:-9px;background:var(--paper);padding:0 5px;font-size:11.5px}
.okp-dia{flex:0 0 170px;height:76px;display:flex;align-items:center;justify-content:center;font-size:12px;position:relative;z-index:0;color:#1F1D1B}
.okp-dia:before{content:"";position:absolute;inset:0;background:#E8EAEE;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);z-index:-1}
.okp-no{position:absolute;z-index:1;background:var(--paper);padding:0 5px;font-size:11.5px;line-height:18px}
.okp-scroll{overflow:auto;max-height:calc(100vh - 70px);border:1.5px solid #8A8680;border-radius:12px;background:var(--card);overscroll-behavior-x:contain}
.okp-in{position:relative;width:max-content;min-width:100%;display:flex;align-items:stretch}.okp-in>*{flex:none}.okp-in>table{align-self:flex-start}
.okp table{border-collapse:separate;border-spacing:5px;font-size:12px;line-height:1.38;color:#1F1D1B}
.okp th{position:sticky;top:0;z-index:4;background:var(--card);font-weight:600;font-size:12px;text-align:left;padding:4px 6px;white-space:nowrap}
.okp th.mo,.okp th.w{background:#8EC3F8;border-radius:99px;text-align:center;box-shadow:0 0 0 5px var(--card)}
.okp th.w{top:32px;font-weight:500}.okp th.w small{margin-left:5px;font-size:10px;opacity:.7}.okp th.now{background:#2F7CC4;color:#fff}
.okp-ms{border:none;background:none;color:inherit;cursor:pointer;opacity:.6;font:inherit;padding:0 0 0 6px}.okp-ms:hover{opacity:1}
.okp th.g{background:#A6DFB4;border-radius:14px;text-align:center;box-shadow:0 0 0 5px var(--card)}
.okp th.gap{text-align:center;font-size:15px;padding:0;vertical-align:top;line-height:26px}
.okp td{position:relative;vertical-align:middle;border-radius:9px;padding:8px 9px;box-sizing:border-box;border:1px solid rgba(0,0,0,.07)}
.okp td.gap,.okp tr.sp td{background:none;border:none;padding:0}.okp td.gap,.okp th.gap{min-width:22px;width:22px}.okp tr.sp td{height:9px}
.okp .st1,.okp .st2,.okp .st3,.okp .st4{position:sticky;z-index:3;box-shadow:0 0 0 5px var(--card)}.okp th.st1,.okp th.st2,.okp th.st3,.okp th.st4{z-index:6}
.okp .st1{left:5px;width:96px;min-width:96px;max-width:96px;padding-left:5px;padding-right:5px}.okp .st2{left:106px;width:132px;min-width:132px;max-width:132px}.okp .st3{left:243px;width:138px;min-width:138px;max-width:138px}.okp .st4{left:386px;width:134px;min-width:134px;max-width:134px}
.okp td[colspan].st3,.okp td[colspan].st2{max-width:none}
.okp.slim .st1,.okp.slim .st2,.okp.slim .st3{position:relative;left:auto;z-index:1}.okp.slim th.st1,.okp.slim th.st2,.okp.slim th.st3{position:sticky;left:auto;z-index:4}.okp.slim .st4{left:0}
.okp-coc{width:134px;padding:0 0 5px 5px;box-sizing:border-box;display:flex;flex-direction:column}.okp-in>.okp-coc{flex:none}
.okp-coh{position:sticky;top:0;z-index:5;height:var(--hh,60px);flex:none;display:flex;align-items:center;justify-content:center;background:var(--card);font-weight:600;font-size:12px}
.okp-co{flex:1;background:var(--indigo-soft);border:1.5px solid #F0B99C;border-radius:9px;padding:16px 8px;text-align:center;font-size:12px;line-height:1.38;color:#1F1D1B}.okp-co.can{cursor:pointer}.okp-co.can:hover{border-color:var(--indigo)}
.okp-div{width:1.5px;background:#C9C4BD;margin:8px 5px}
.okp-cot th{height:calc(var(--hh,60px) - 10px);box-sizing:border-box;box-shadow:0 0 0 5px var(--card)}.okp-cot.pin{position:sticky;top:0}
.okp-cot td{width:132px;min-width:132px;max-width:132px}.okp-cot td.okp-stack{width:168px;min-width:168px;max-width:168px;padding:0;border:none;background:none;vertical-align:top}
.okp-stack>div{position:relative;border:1px solid rgba(0,0,0,.07);border-radius:9px;padding:8px 9px}.okp-stack>.okp-kr{min-height:58px}.okp-stack>.okp-init{margin:4px 0 0 12px}.okp-stack>div:hover>.okp-acts,.okp-stack>div:focus-within>.okp-acts{opacity:1;pointer-events:auto}
.okp-months{display:block;margin:6px 0 0 22px;border:none;background:none;padding:0;font:600 11px var(--disp);color:#A83E12;cursor:pointer;text-align:left}.okp-months:hover{text-decoration:underline}
.okp-nodep{align-self:center;padding:40px;font-size:13px;color:var(--muted)}
.okp-back{position:fixed;inset:0;z-index:96;background:rgba(26,22,20,.42);display:flex;align-items:center;justify-content:center;padding:16px}
.okp-win{background:var(--card);border-radius:14px;padding:16px 18px 14px;max-width:100%;max-height:92vh;box-sizing:border-box;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.25)}.okp-winh{display:flex;gap:14px;align-items:flex-start;justify-content:space-between;font-size:15px;margin-bottom:8px}.okp-winh>div{min-width:0;max-width:640px}
.okp-wins{overflow:auto}.okp-win th{top:0!important}.okp-mn{font-weight:600;background:#CFE4FB;text-align:center;min-width:84px}.okp-mn.now{background:#2F7CC4;color:#fff}
.okp-ns{position:sticky;top:80px}.okp-nsl{font-size:10.5px;font-weight:600;color:#A83E12}
.okp-nst{font-size:17px;line-height:1.3;font-weight:700;margin-top:6px;overflow-wrap:anywhere}.okp-nsn{font-size:11.5px;color:#5A544F;margin-top:7px;overflow-wrap:anywhere}.okp-ns .okp-fig{text-align:center}
.okp-nsb+.okp-nsb{margin-top:6px}.okp-nsb{margin-top:10px;border:1px solid var(--line-strong);background:var(--card);color:#A83E12;border-radius:7px;font:600 11.5px var(--disp);padding:5px 9px;cursor:pointer}.okp-nsb:hover{border-color:var(--indigo)}
.okp-dep{background:#E8EAEE;text-align:center;font-weight:600}.okp-obj{background:#FFE9A6}.okp-kr{background:#E8EAEE}.okp-init{background:#B9E6C4}
.okp-init.done{background:#D9F0DF}.okp-init.done .okp-t{text-decoration:line-through;color:#5B6B60}
.okp-t{overflow-wrap:anywhere}.okp-who{font-size:10.5px;color:#5A544F;margin-top:3px;overflow-wrap:anywhere}.okp-who.late{color:var(--blocked);font-weight:600}
.okp-note{font-size:10.5px;color:#6B5A2A;margin-top:4px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.okp-unit{display:inline-block;margin-top:4px;font-size:10px;background:rgba(255,255,255,.6);border-radius:5px;padding:1px 6px}
.okp-pct{display:inline-block;margin-top:5px;font-size:11px;font-weight:700}
.okp-bar{height:4px;border-radius:9px;background:rgba(0,0,0,.12);margin-top:7px;overflow:hidden}.okp-bar i{display:block;height:100%}
.okp-fig{display:block;border:none;background:none;padding:0;margin-top:4px;font:10.5px var(--mono);color:#4A4541;text-align:left}button.okp-fig{cursor:pointer;text-decoration:underline dotted;text-underline-offset:2px}button.okp-fig:hover{color:var(--indigo)}
.okp-acts{display:flex;flex-wrap:wrap;gap:3px;justify-content:center;position:absolute;left:4px;right:4px;bottom:4px;opacity:0;pointer-events:none;transition:opacity .1s;z-index:2}
.okp-kr>.okp-acts,.okp-stack .okp-init>.okp-acts{bottom:auto;top:4px;justify-content:flex-end}   /* not over the number and the plan button, which are clicked */
.okp td:hover>.okp-acts,.okp td:focus-within>.okp-acts{opacity:1;pointer-events:auto}
.okp-acts button{border:1px solid var(--line-strong);background:var(--card);color:var(--ink);border-radius:6px;font:600 10.5px/1.2 var(--disp);padding:4px 6px;cursor:pointer;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.12)}.okp-acts button:hover{border-color:var(--indigo);color:var(--indigo)}.okp-acts .x:hover{border-color:#C9372C;color:#C9372C}
.okp-ir{margin:0;gap:7px}.okp-ir .okp-t{flex:1;min-width:0}
.okp-plan{background:#F1F2F5;width:206px;min-width:206px;max-width:206px;height:84px}.okp-wk{background:#F1F2F5;width:112px;min-width:112px;max-width:112px;text-align:center}
.okp-plan ul{margin:0;padding-left:15px}.okp-plan li{margin:0}.okp-target{margin-top:3px}.okp-need{font-size:11px;color:#B84E1C;margin-top:3px}.okp-need button{border:none;background:none;color:inherit;cursor:pointer;padding:0 3px;font:inherit}
.okp-off{background:repeating-linear-gradient(135deg,#F8F7F5 0 6px,#F2F0ED 6px 12px)}.okp-none{background:#FAF9F7;text-align:center;color:var(--muted);font-size:11.5px}
.okp-big{border:1px dashed var(--line-strong);background:none;border-radius:8px;padding:9px 6px;width:100%;font:600 11.5px var(--disp);color:var(--indigo);cursor:pointer}
.okp td.can{cursor:text}.okp td.can:hover{border-color:var(--indigo)}.okp td.can:focus-visible{outline:2px solid var(--indigo);outline-offset:0}
.okp-add{font-size:11.5px;color:#A29C95}.okp td.can:hover .okp-add{color:var(--indigo)}
.okp-wk.now{box-shadow:inset 0 0 0 1.5px #2F7CC4}.okp-wk.done{background:#D5EFDC}.okp-wk.done .okp-t{color:#3F6B4D}.okp-wk.block{background:#FBDAD3}.okp-block{font-size:10.5px;font-weight:600;color:#A32A1F;margin-top:2px}
.okp-wk .okp-t{padding:0 8px}
.okp-s{position:absolute;top:4px;right:4px;width:16px;height:16px;padding:0;border-radius:50%;border:1.5px solid #A9A49D;background:var(--card);color:#fff;font:700 10px/13px var(--disp);cursor:pointer;opacity:.55}.okp-s:disabled{cursor:default}.okp-s:not(:disabled):hover{opacity:1;border-color:var(--indigo)}
.done>.okp-s{background:var(--done);border-color:var(--done);opacity:1}.block>.okp-s{background:#C9372C;border-color:#C9372C;opacity:1}
.okp td.ed{background:#fff;padding:4px;border-color:var(--indigo);box-shadow:0 0 0 2px var(--indigo);z-index:2}
.okp td.ed textarea,.okp td.ed input,.okp td.ed select{display:block;width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:6px;padding:4px 6px;font:12px/1.4 var(--sans);color:var(--ink);background:#fff;resize:none;overflow:hidden}
.okp td.ed input,.okp td.ed select{margin-top:4px}.okp td.ed :focus{outline:none;border-color:var(--indigo)}
.okp-newob{padding:12px;width:100%;margin-top:4px}
@media(hover:none){.okp-acts{position:static;opacity:1;pointer-events:auto;margin-top:6px}}
@media(max-width:860px){.okp{padding:0}.okp-flow{flex-wrap:wrap;gap:6px}.okp-step{flex:1 1 45%}.okp-arr,.okp-no,.okp>svg{display:none}.okp-dia{display:none}}`;
function css() { if (document.getElementById("okp-css")) return; const s = h("style"); s.id = "okp-css"; s.textContent = CSS_TEXT; document.head.appendChild(s); }

window.renderOkrPlan = render;
})();
