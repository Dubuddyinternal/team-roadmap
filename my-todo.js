/* =====================================================================
   MY TO-DO / OUR TO-DO — a planner, one per person per team (everyone in
   the team has one), that a person can share with chosen teammates (👥 Our To-do, further down:
   a co-founder and I can each open and change the other's plan, one shared ideas
   warehouse). Opens on ✓ Checklist — boxes with round ticks for the Quarter /
   Month / Week / Day (todo-checklist.js); 📋 Board shows the same tasks as To do ·
   In progress · Done, each card tagged with its group (see todoBoard); ▤ Timeline
   is the older chart below. 📝 List, its own tab, is one plain numbered page to
   write on, tied to nothing else (see todoPlainList). Plan top-down:

     🗓 Month / Quarter — a Gantt of everything I mean to get done: my own
        tasks, things assigned to me on the team's boards (📥 Assigned to
        me) and anything picked from any board (＋ From boards), in groups
        I name myself. Drag a bar to move it, its right end to stretch it,
        or onto another group to move it there.
     📅 Week — the same plan, only what runs in that week, one column per
        day, to fix the days.
     ✅ Day — the list of what runs on that day (and, on today, what's past
        its end and not done), with tick boxes.

   A group is "Planned" (tasks have start and done-by dates) or an
   "Ongoing log" (g.kind = "log") for things that come up and can't be
   planned — articles I'm reading, questions on my mind, where I'm stuck.
   I jot one down on the day; its bar runs from that day to today and keeps
   growing until I tick it done, then it ends on the day I finished, so the
   Week / Month / Quarter charts show what I actually did.

   🗺 From roadmaps: every task on the team's roadmap charts (Gantt,
   Swimlane, Lanes…), listed by roadmap › phase with owner and dates, mine
   first; placed with the chart's dates in a group named after the roadmap,
   linked (ref.map) so it shows "🗺 Roadmap › Phase" and its done state.

   A task can have subtasks (t.parent = the task's id, one level): "＋ Sub"
   on a task adds them; they sit indented under it, follow it to another
   group and go when it's removed. ▾ / ▸ folds them (t.fold).

   The Day view is the day's list next to an hour-by-hour timeline (from
   the wake-up target to bedtime): 🕘 on a task, or dragging it onto the
   timeline, gives it a time on that day (t.slots[day] = { at, dur });
   drag a block up / down to move it, its bottom edge to make it longer,
   click an empty time to write a new task there. A red line marks now.

   Task types (t.type) say what a task needs from me, so I can plan the
   right kind of time for it: 🔁 Follow-up, ✅ Approval, ⚖️ Decision,
   🔍 Research, 👀 Review, 👥 Meeting, 🛠 Do it, 📚 Learn. A small tag on
   each task (click to change), a line on the Day view adding up what the
   day needs, and a type's usual length when it goes on the timeline.

   The Day view starts with ⏰ Wake up and ends with 🌙 Go to bed: two small
   clocks with a target time (click to change), "I'm up" / "Going to bed"
   to log now (or ✎ to type the time), how early / late that was, hours
   slept, and live "awake for…" / "…till bed". TODO.clock = { wake, sleep }
   targets; TODO.sleepLog = { "YYYY-MM-DD": { wake, sleep } } (a bedtime
   after midnight counts for the evening before).

   🧭 Why I do what I do has its own tab, next to My plan: point 1 is 🇮🇳 Why do I exist?
   (the ladder), then my own points — a question and the answer (TODO.why.points).

   💭 Thoughts warehouse (second tab, was "Ideas warehouse"): one place for
   every idea, imagination, question, note, ⚖️ contention (a disagreement to
   settle) or 🔁 recurring issue (a problem that keeps coming back) — instead
   of writing them in a WhatsApp group. A recurring issue has "🔁 Again" to
   log each time it comes up (x.again: ISO times); both those kinds can be
   marked "✔ Solved" (x.solved: ISO time). Type (or speak, with the mic) and press Enter; each is kept with
   its time, newest first, grouped by day, pinned ones on top. Filter by
   kind, search, edit, pin, delete, or "→ Plan it" to put it on My plan.
   A ☑️ List is a thought with one thing per line, each with a tick box; ticked
   ones are struck through (the line is kept as "✓ …" in its text).
   Stored in data.ideas: [{ id, text, kind, at (ISO time), pin, task, again, solved }].

   A task: { id, title, group, start, end, done, note, ref }
     📥 Assigned to me also lists every row on a space's own 🗓 Timeline whose
   👤 Owner is me (Product Roadmap, process, marketing, Engineering…), with
   the row's dates — the owner, not the space's admins — and every 🎯 OKR
   initiative I own (under a key result, any cycle), in a group "OKRs".

   ref = { k:"asg", key } — an "assigned to me" card (todoAssigned keys)
         | { k:"tid", tid } — any item on a board (allTasks registry)
   A linked task shows its board's title and counts as done when it's done
   there (or ticked here). Ticking here never changes the board.

   Who sees it: everyone in the team — "✅ My To-do" (their own plan, with
   everything assigned to them and every 💬 comment they're @-tagged in), or
   "✅ Our To-do" for people in a circle (below).
   Data: public.my_todos, one row per person per team, written only by that
   person and read by them and the teammates in their Our To-do circle
   (supabase/stage20a_my_todos.sql, stage20b_our_todos.sql); falls back to
   this browser if the table can't be reached. The planner lives in data.planner; anything else in the
   row is kept as it was.
   Uses index.html globals (SUPA, TEAM, DEV, CSPACES, DATA, CONTENT, view,
   renderAll, rmlModal, rmlTreeLines, rmgColResizer, allTasks, effStatus,
   dNum, dISO, fmtD, toast …).
   ===================================================================== */
var TODO = { team: null, loaded: false, loading: false, local: false, why: null, whyMin: false, over: {}, planner: { groups: [], tasks: [] }, ideas: [], clock: { wake: "06:00", sleep: "22:00" }, sleepLog: {}, phase: null, temple: [], prayLog: {}, list: [], rest: {} };
var TODO_IDEA_KINDS = [["idea", "💡", "Idea"], ["imagine", "🌌", "Imagination"], ["question", "❓", "Question"], ["note", "📝", "Note"], ["list", "☑️", "List"], ["contention", "⚖️", "Contention"], ["recurring", "🔁", "Recurring issue"]];
var TODO_IDEA_SOLVABLE = ["contention", "recurring"];   // these two can be marked ✔ Solved
var todoIdeaKind = "idea";     // the kind picked for the next one I write
var todoIdeaFilter = "";       // "" = all, else a kind
var todoIdeaQ = "";            // search text
var todoIdeaEdit = null;       // id of the idea being edited in place
var todoIdeaDraft = "";        // what's in the write box but not kept yet (ticking a list redraws the page)
var todoTab = "plan";          // plan | list | ideas | why — the tabs at the top
var todoLevel = "quarter";     // quarter | month | week | day
var todoAt = {};               // level -> the ISO day it is looking at (unset = around today)
var todoQuickFocus = null;     // keep the cursor in a group's "＋ Add task…" box across the redraw
var todoSubAdd = null;         // id of the task whose "＋ Add subtask…" box is open
var todoAddIn = null;          // id of the group whose "＋ Add task…" box is open (opened by its ＋)
var TODO_LEVELS = [["quarter", "Quarter"], ["month", "Month"], ["week", "Week"], ["day", "Day"]];   // top-down: quarter first

// everyone in the team has their own My To-do; the "My To-do" permission or an Our To-do circle also opens it
function todoCan() {
  try {
    var u = currentUser();
    if (!u) return false;
    if (u.super || (typeof isMember === "function" && isMember(u, TEAM)) || hasPerm("my_todo")) return true;
    if (OUR.team !== TEAM && !OUR.loading) todoCircleLoad();
    return OUR.team === TEAM && !!OUR.circle;
  } catch (_) { return false; }
}
function todoEl(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function todoId() { return "td-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function todoAddDays(iso, n) { var d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function todoToday() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }   // local day, not UTC
function todoMonday(iso) { var w = (new Date(iso + "T00:00:00Z").getUTCDay() + 6) % 7; return todoAddDays(iso, -w); }

/* ---------- load / save ---------- */
// whose To-do is open: mine, or the teammate's I share Our To-do with (todoPeek) — both fully editable
function todoOwnerId() { return todoPeek || (currentUser() || {}).id || ""; }
function todoLocalKey() { return "cf-todo-" + TEAM + "-" + (todoOwnerId() || "anon"); }
function todoPlannerNorm(p) {
  p = p && typeof p === "object" ? p : {};
  var groups = Array.isArray(p.groups) ? p.groups.filter(function (g) { return g && g.id && g.name; }) : [];
  if (!groups.length) groups = [{ id: "g-mine", name: "My work" }];
  var t0 = todoToday();
  var tasks = Array.isArray(p.tasks) ? p.tasks.filter(function (t) { return t && t.id && (t.title || t.ref); }) : [];
  tasks.forEach(function (t) {
    if (!groups.some(function (g) { return g.id === t.group; })) t.group = groups[0].id;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.start || "")) t.start = t0;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.end || "") || t.end < t.start) t.end = t.start;
  });
  return { groups: groups, tasks: tasks };
}
function todoApply(d) {
  d = d && typeof d === "object" ? d : {};
  TODO.rest = {};
  Object.keys(d).forEach(function (k) { if (["why", "whyMin", "planner", "over", "ideas", "clock", "sleepLog", "phase", "temple", "prayLog", "list", "lists"].indexOf(k) < 0) TODO.rest[k] = d[k]; });   // older My To-do data: kept untouched
  TODO.why = todoWhyNorm(d.why);
  TODO.whyMin = !!d.whyMin;
  TODO.over = d.over && typeof d.over === "object" ? d.over : {};
  TODO.planner = todoPlannerNorm(d.planner);
  Object.assign(TODO, todoDayNorm(d));
  TODO.temple = todoTempleNorm(d.temple);
  // for a short while there was a list each for Quarter / Month / Week / Day (d.lists): what was written there joins the one list
  TODO.list = todoPlainNorm(TODO_LEVELS.reduce(function (all, L) { return all.concat((d.lists || {})[L[0]] || []); }, Array.isArray(d.list) ? d.list : []));
  TODO.prayLog = d.prayLog && typeof d.prayLog === "object" ? d.prayLog : {};
  TODO.ideas = Array.isArray(d.ideas) ? d.ideas.filter(function (x) { return x && x.id && x.text; }) : [];
}
// the parts of a plan the Day view draws besides tasks: wake / sleep targets and log, the phase banner
function todoDayNorm(d) {
  // wake / sleep: targets (older My To-do kept them in settings) and the log, which carries over
  var hm = function (v) { return /^\d{2}:\d{2}$/.test(v || "") ? v : ""; }, os = d.settings || {}, ck = d.clock || {};
  var ph = d.phase && typeof d.phase === "object" ? d.phase : null;
  return {
    clock: { wake: hm(ck.wake) || hm(os.wakeAt) || "06:00", sleep: hm(ck.sleep) || hm(os.sleepAt) || "22:00" },
    sleepLog: d.sleepLog && typeof d.sleepLog === "object" ? d.sleepLog : {},
    phase: ph && ph.text ? { text: String(ph.text), note: String(ph.note || ""), until: todoISO(ph.until) } : null,
  };
}
async function todoLoad() {
  if (TODO.loading) return;
  TODO.loading = true;
  TAGS.who = null;   // pick up new @-tags too
  var who = todoOwnerId(), d = null, local = false;
  try {
    if (!SUPA) throw new Error("no database");
    var r = await SUPA.from("my_todos").select("data,user_id").eq("team_slug", TEAM);
    if (r.error) throw r.error;
    // the rows I can read: mine and the people I share Our To-do with — take the one that's open
    var rows = r.data || [], row = rows.find(function (x) { return x.user_id === who; }) || (!todoPeek ? rows.find(function (x) { return !x.user_id; }) : null);
    d = row ? row.data : null;
  } catch (e) {
    local = true;   // table not reachable or offline: keep them in this browser
    try { d = JSON.parse(localStorage.getItem(todoLocalKey()) || "null"); } catch (_) { d = null; }
  }
  TODO.loading = false;
  if (who !== todoOwnerId()) { todoLoad(); return; }   // switched to the other person meanwhile
  if (TODO.loaded && TODO.team === TEAM && todoSaving()) return;   // I changed something while this was loading: mine is newer
  todoApply(d);
  TODO.local = local; TODO.team = TEAM; TODO.loaded = true;
  renderAll();   // the page and the sidebar count
  if (!OUR.loaded || OUR.team !== TEAM) todoCircleLoad();   // who I share Our To-do with, shared ideas
  todoInboxTake();
}
/* ---------- cards made in Slack (Edge Function slack-todo) ----------
   They wait in todo_inbox and are moved onto the open plan here: on load, once a
   minute, and when the tab comes back. Stamped as taken only after the plan is saved. */
var _todoInboxBusy = false;
function todoInboxHold() {   // not while I'm typing, dragging or have a dialog open
  var a = document.activeElement;
  return todoSaving() || !!(a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) || !!document.querySelector(".overlay.show, .td-kcard.drag, .tdk-item.drag");
}
async function todoInboxTake() {
  if (_todoInboxBusy || !SUPA || !TODO.loaded || TODO.loading || TODO.local || TODO.team !== TEAM || document.hidden || todoInboxHold()) return;
  var who = todoOwnerId(), team = TEAM;
  if (!who) return;
  _todoInboxBusy = true;
  try {
    var r = await SUPA.from("todo_inbox").select("id,task").eq("user_id", who).eq("team_slug", team).is("taken_at", null).order("created_at");
    if (r.error || !r.data || !r.data.length) return;   // also: stage28a not run yet
    var f = await SUPA.from("my_todos").select("data").eq("user_id", who).eq("team_slug", team).maybeSingle();   // the newest plan, maybe changed on my phone
    if (f.error || who !== todoOwnerId() || team !== TEAM || !TODO.loaded || TODO.loading || todoInboxHold()) return;
    if (f.data) todoApply(f.data.data);
    var n = 0;
    r.data.forEach(function (x) {
      var k = x.task || {}, id = "sl-" + x.id;
      if (!k.title || todoGroupTask(id)) return;
      if (k.thought) {   // 💭 for the Thoughts warehouse, not the plan
        if (!TODO.ideas.some(function (y) { return y.id === id; })) { TODO.ideas.unshift({ id: id, text: String(k.title), kind: todoIdeaKindOf(k.thought)[0], at: new Date().toISOString() }); n++; }
        return;
      }
      var g = TODO.planner.groups.find(function (y) { return k.tag && y.name === k.tag; }) || TODO.planner.groups.find(function (y) { return y.kind !== "log"; }) || TODO.planner.groups[0];
      var t = todoNewTask(String(k.title), g.id, todoISO(k.day) || todoToday());
      t.id = id; t.lvl = "day"; if (k.note) t.note = String(k.note);
      n++;
    });
    if (n) { todoSave(); await todoFlush(); if (TODO.local) return; }
    await SUPA.from("todo_inbox").update({ taken_at: new Date().toISOString() }).in("id", r.data.map(function (x) { return x.id; }));
    if (n) toast(n === 1 ? "1 added from Slack" : n + " added from Slack");
  } catch (_) { } finally { _todoInboxBusy = false; }
}
setInterval(todoInboxTake, 60000);
document.addEventListener("visibilitychange", function () { if (!document.hidden) todoInboxTake(); });
// saves wait 600ms (typing, dragging); one timer per person, so switching never mixes two plans
var _todoSaveT = {}, _todoSaveRun = {};
function todoSave(quiet) {   // quiet === true: don't redraw (someone is typing in the 📝 List)
  var who = todoOwnerId(), key = todoLocalKey();
  var data = Object.assign({}, TODO.rest, { why: TODO.why, whyMin: TODO.whyMin, over: TODO.over, planner: TODO.planner, ideas: TODO.ideas, clock: TODO.clock, sleepLog: TODO.sleepLog, phase: TODO.phase, temple: TODO.temple, prayLog: TODO.prayLog, list: todoPlainNorm(TODO.list) });
  clearTimeout(_todoSaveT[who]);
  var run = _todoSaveRun[who] = async function () {
    if (_todoSaveRun[who] !== run) return;
    delete _todoSaveRun[who]; delete _todoSaveT[who];
    if (!TODO.local && SUPA) {
      var r = await SUPA.from("my_todos").upsert({ user_id: who, team_slug: TEAM, data: data, updated_at: new Date().toISOString() }, { onConflict: "user_id,team_slug" });
      if (!r.error) return;
      TODO.local = true;
    }
    try { localStorage.setItem(key, JSON.stringify(data)); } catch (_) { }
  };
  _todoSaveT[who] = setTimeout(run, 600);
  if (quiet !== true) renderAll();
}
document.addEventListener("visibilitychange", function () { if (document.hidden) todoFlush(); });   // leaving the page: don't wait out the 600ms
function todoSaving() { return Object.keys(_todoSaveT).length > 0; }
async function todoFlush() {
  var runs = Object.keys(_todoSaveRun).map(function (k) { clearTimeout(_todoSaveT[k]); return _todoSaveRun[k]; });
  for (var i = 0; i < runs.length; i++) await runs[i]();
}

/* ---------- things assigned to me on the team's boards ---------- */
function todoMe() {   // the person whose To-do is open
  var u = (todoPeek ? todoPerson(todoPeek) : currentUser()) || {};
  var names = [u.name, u.username, typeof userDisplayName === "function" ? userDisplayName(u) : ""]
    .filter(Boolean).map(function (s) { return String(s).trim().toLowerCase(); });
  return { email: (u.email || "").toLowerCase(), id: u.id || "", names: names };
}
function todoNameIsMe(me, s) { return !!s && me.names.indexOf(String(s).trim().toLowerCase()) >= 0; }
// an owner field can name a few people ("Sumit, Shivam" / "Sumit & Shivam")
function todoOwners(s) { return String(s || "").split(/\s*(?:,|&|\/|\+|\band\b)\s*/i).map(function (x) { return x.trim(); }).filter(Boolean); }
function todoOwnerIsMe(me, s) { return todoOwners(s).some(function (n) { return todoNameIsMe(me, n); }); }
function todoOwnedByOther(me, s) { return todoOwners(s).length > 0 && !todoOwnerIsMe(me, s); }
function todoColFromKcol(c) { return c === "done" ? "done" : (c === "progress" || c === "review") ? "progress" : "todo"; }
function todoColFromStatus(s) { return s === "done" ? "done" : (s === "progress" || s === "blocked") ? "progress" : "todo"; }
function todoCanSee(cs) { try { return typeof canViewSpace !== "function" || canViewSpace(csRef(cs)); } catch (_) { return true; } }
function todoISO(d) { return d && /^\d{4}-\d{2}-\d{2}/.test(String(d)) ? String(d).slice(0, 10) : ""; }

/* each entry: { key, hat, src, icon, title, where, col (from the board), due, write(col) | null, open() } */
// the status a card is waiting in on its own board, in that board's words
function todoKLabel(k) { var c = (typeof KCOLS !== "undefined" ? KCOLS : []).find(function (x) { return x.key === k; }); return c ? c.label : String(k || "To do"); }
function todoCap(s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
function todoAssigned() {
  var me = todoMe(), out = [];
  if (!me.email && !me.id) return out;
  var spaces = (CSPACES && CSPACES.list) || [];

  // Development / scrum cards
  ((DEV && DEV.cards) || []).forEach(function (c) {
    if ((c.assignee || "").toLowerCase() !== me.email) return;
    var sp = (DEV.spaces || []).find(function (s) { return s.id === c.space; });
    out.push({ key: "dev:" + c.id, hat: "product", icon: "🛠️", src: "Dev", title: c.title, where: sp ? sp.name : "Development",
      board: "Engineering · " + (sp ? sp.name : "Development"), status: todoKLabel(c.col),
      col: todoColFromKcol(c.col), due: todoISO(c.duedate),
      write: hasPerm("edit") ? function (k) { c.col = k; saveDev(); } : null,
      open: function () { view = "dev"; devSpace = c.space || null; devSprint = c.sprint || null; renderAll(); } });
  });
  // dev cards waiting in In Review with me as the reviewer (set automatically when a card reaches review)
  ((DEV && DEV.cards) || []).forEach(function (c) {
    if (c.col !== "review" || (c.assignee || "").toLowerCase() === me.email) return;
    var ep = c.epic ? (DEV.cards || []).find(function (x) { return x.id === c.epic; }) : null;
    if (ep && ep.col === "review") return;   // the whole epic is in review: one card for it, not one per story
    var isEpic = c.type === "epic", kids = isEpic ? (DEV.cards || []).filter(function (x) { return x.epic === c.id; }) : [];
    var rv = c.reviewer || (typeof devReviewerEmail === "function" ? devReviewerEmail() : "");   // cards already in review before the rule: same reviewer
    if (rv.toLowerCase() !== me.email) return;
    var sp = (DEV.spaces || []).find(function (s) { return s.id === c.space; }), key = "devrev:" + c.id;
    out.push({ key: key, hat: "product", icon: isEpic ? "⚡" : "🛠️", src: "Review", title: (isEpic ? "Epic: " : "") + c.title, where: sp ? sp.name : "Development",
      board: "Engineering · " + (sp ? sp.name : "Development"), status: "👀 In review — waiting for you" + (isEpic && kids.length ? " (" + kids.length + " stories)" : ""),
      col: TODO.over[key] || "todo", boardCol: "todo", due: todoISO(c.duedate),
      write: hasPerm("edit") ? function (k) { if (k === "done") { if (isEpic && typeof devEpicSetCol === "function") { delete TODO.over[key]; devEpicSetCol(c, "done"); return; } c.col = "done"; delete TODO.over[key]; saveDev(); } else if (k === "todo") delete TODO.over[key]; else TODO.over[key] = k; } : null,
      open: function () { view = "dev"; devSpace = c.space || null; devSprint = c.sprint || null; renderAll(); } });
  });
  // sprints I own (Engineering → the sprint's 👤 owner): one bar for the whole sprint, its dates
  ((DEV && DEV.sprints) || []).forEach(function (sp) {
    if (!sp.owner || String(sp.owner).toLowerCase() !== me.email) return;
    var cards = (DEV.cards || []).filter(function (c) { return c.sprint === sp.id && (typeof devWork !== "function" || devWork(c)); });
    var done = cards.filter(function (c) { return c.col === "done"; }).length;
    var team = (DEV.spaces || []).find(function (x) { return x.id === sp.space; }), r = typeof devSprintRange === "function" ? devSprintRange(sp) : null;
    out.push({ key: "sprint:" + sp.id, hat: "product", icon: "🏃", src: "Sprint", title: "Sprint: " + sp.name, where: team ? team.name : "Development",
      board: "Engineering · " + (team ? team.name : "Development"), status: sp.completed ? "Completed" : "Sprint owner · " + done + "/" + cards.length + " done",
      col: sp.completed ? "done" : done ? "progress" : "todo", start: r ? r.start : "", due: r ? r.end : "", write: null,
      open: function () { view = "dev"; devSpace = sp.space; devSprint = sp.id; devView = "board"; renderAll(); } });
  });
  // bugs
  (typeof teamBugs === "function" ? teamBugs() : []).forEach(function (t) {
    if ((t.assignee || "").toLowerCase() !== me.email) return;
    var b = t.board ? spaces.find(function (x) { return x.id === t.board; }) : null;
    out.push({ key: "bug:" + t.id, hat: "product", icon: "🐞", src: "Bug", title: t.title, where: b ? b.name : "Bugs",
      board: b ? b.name : "Bugs", status: todoKLabel(t.col),
      col: todoColFromKcol(t.col), due: todoISO(t.duedate),
      write: hasPerm("edit") ? function (k) { t.col = k; saveBugs(); } : null,
      open: function () { if (b) { view = "cbugs"; activeCspace = b.id; } else view = "bugs"; renderAll(); } });
  });
  spaces.forEach(function (cs) {
    if (!todoCanSee(cs)) return;
    // Product Roadmap ideas — due = the end date of the phase it's in
    if (cs.type === "discovery") (cs.ideas || []).forEach(function (i) {
      if ((i.assignee || "").toLowerCase() !== me.email) return;
      var hand = typeof discWithEng === "function" ? discWithEng(cs, i) : null;
      // with engineering: off my list; in review it comes back as the 👀 dev review card (so only hide it when that card is mine)
      if (hand && (hand.state === "eng" || (hand.card && (hand.email || "").toLowerCase() === me.email))) return;
      var st = (typeof discStages === "function" ? discStages(cs) : []).find(function (x) { return x.key === i.stage; });
      var ph = (cs.tl && cs.tl.items || []).find(function (t) { return t.tid === i.id && t.phase === i.stage && !t.done; });
      out.push({ key: "idea:" + i.id, hat: "product", icon: "💡", src: "Product Roadmap", title: i.title, where: cs.name + (st ? " · " + st.label : ""),
        board: cs.name, status: st ? st.label : todoCap(i.stage),
        col: (i.stage === "done" || i.stage === "wont") ? "done" : ["primary", "implres", "building"].indexOf(i.stage) >= 0 ? "progress" : "todo",
        due: ph ? todoISO(ph.end) : "",
        write: null, open: function () { view = "disc"; activeCspace = cs.id; discView = "roadmap"; renderAll(); } });
    });
    // Product All in One items (owner typed as a name)
    if (cs.type === "pdt") (cs.items || []).forEach(function (it) {
      if (!todoOwnerIsMe(me, it.owner)) return;
      var done = (it.lane === "bugs" && it.col === "done") || (it.lane === "qa" && it.col === "passed") || (it.lane === "dev" && it.col === "qa");
      out.push({ key: "pdt:" + it.id, hat: "product", icon: "🧩", src: "Product", title: it.title, where: cs.name,
        board: cs.name + (it.lane ? " · " + todoCap(it.lane) : ""), status: todoCap(it.col),
        col: done ? "done" : ["progress", "review", "testing", "verify"].indexOf(it.col) >= 0 ? "progress" : "todo", due: todoISO(it.due),
        write: null, open: function () { view = "pdt"; activeCspace = cs.id; pdtView = it.lane; renderAll(); } });
    });
    // Campaign pieces
    if (cs.type === "campaign") (cs.items || []).forEach(function (it, n) {
      if (!it.ownerId || it.ownerId !== me.id) return;
      out.push({ key: "camp:" + cs.id + ":" + (it.id || n), hat: "ceo", icon: "📣", src: "Campaign", title: it.name || "(piece)", where: cs.name,
        board: cs.name, status: it.sentCardId ? "Sent" : "To make",
        col: it.sentCardId ? "done" : "todo", write: null,
        open: function () { view = "campaign"; activeCspace = cs.id; campView = "assign"; renderAll(); } });
    });
    // cards on a 📋 Kanban board (kanban-space.js)
    if (cs.type === "kanban") cs.kb.cards.forEach(function (c) {
      if ((c.assignee || "").toLowerCase() !== me.email) return;
      var k = cs.kb.cols.find(function (x) { return x.id === c.col; });
      out.push({ key: "kb:" + c.id, hat: "ceo", icon: "📋", src: "Board", title: c.title, where: cs.name,
        board: cs.name, status: k ? k.name : "", col: c.col === "done" ? "done" : c.col === "todo" ? "todo" : "progress", due: todoISO(c.duedate), write: null,
        open: function () { navToSpace(cs); } });
    });
    // Keep an Eye studies
    if (cs.type === "watch") (cs.companies || []).forEach(function (co, n) {
      if (!co.ownerId || co.ownerId !== me.id) return;
      out.push({ key: "watch:" + cs.id + ":" + (co.id || n), hat: "ceo", icon: "👀", src: "Keep an Eye", title: "Study " + (co.name || ""), where: cs.name,
        board: cs.name, status: "To study",
        col: "todo", due: todoISO(co.due), write: null,
        open: function () { view = "watch"; activeCspace = cs.id; watchView = "fill"; renderAll(); } });
    });
    // Widen our Horizon topics (answering or checking)
    if (cs.type === "horizon") (cs.topics || []).forEach(function (t, n) {
      var mine = t.ownerId && t.ownerId === me.id, check = t.checkerId && t.checkerId === me.id;
      if (!mine && !check) return;
      out.push({ key: "hz:" + cs.id + ":" + (t.id || n) + (mine ? "" : ":chk"), hat: "ceo", icon: "🔭", src: "Horizon", title: (mine ? "" : "Check: ") + (t.q || "(topic)"), where: cs.name,
        board: cs.name, status: mine ? "To answer" : "To check",
        col: "todo", write: null,
        open: function () { view = "horizon"; activeCspace = cs.id; horizonView = mine ? "fill" : "check"; renderAll(); } });
    });
  });
  // 🚀 OKR initiatives I own, any cycle (index.html okrInits). Objectives / key results are left out on purpose — they live on the OKRs page
  ((typeof OKRS !== "undefined" && OKRS && OKRS.cycles) || []).forEach(function (c) {
    (c.objectives || []).forEach(function (ob) {
      (ob.krs || []).forEach(function (k, n) {
        okrInits(k).forEach(function (x) {
          if (!me.email || !(x.owners || []).some(function (e) { return String(e).toLowerCase() === me.email; })) return;
          out.push({ key: "init:" + x.id, hat: "ceo", icon: "🎯", src: "OKRs", title: x.title, where: "KR" + (n + 1) + " " + k.title,
            board: "OKRs · " + ob.title + " · KR" + (n + 1), status: x.st === "done" ? "Done" : x.st === "progress" ? "In progress" : "To do",
            col: x.st === "done" ? "done" : x.st === "progress" ? "progress" : "todo", due: todoISO(x.due),
            write: null, open: function () { okrInitGoto(x.id); } });
        });
      });
    });
  });
  // roadmap module tasks (owner typed as a name) — product work
  var walkMod = function (m, path, label) {
    var leaf = function (t, trail) {
      if (t.items && t.items.length) { t.items.forEach(function (s, j) { leaf(s, trail + "." + j); }); return; }
      if (!todoOwnerIsMe(me, t.owner)) return;
      out.push({ key: "mod:" + path + ":" + (t.tid || trail), hat: "product", icon: "🗺️", src: "Roadmap", title: t.title, where: label,
        board: "Roadmap · " + label, status: todoCap(t.status || "planned"),
        col: todoColFromStatus(t.status), due: todoISO(t.deadline),
        write: hasPerm("edit") ? function (k) { t.status = k === "todo" ? "planned" : k; saveRoadmap(); } : null,
        open: function () { view = "roadmap"; navTo(path); } });
    };
    (m.items || []).forEach(function (t, i) { leaf(t, String(i)); });
    (m.subs || []).forEach(function (s) { walkMod(s, path + "::" + s.key, label + " › " + s.name); });
  };
  ((DATA && DATA.modules) || []).forEach(function (m) { walkMod(m, m.key, m.name); });
  // roadmap charts (Gantt) — the task's Owner is picked from the team's members
  var reg = {}; try { allTasks().forEach(function (x) { if (x.tid) reg[x.tid] = x; }); } catch (_) { }
  ((typeof RMAPS !== "undefined" && RMAPS.maps) || []).forEach(function (m) {
    (m.items || []).forEach(function (it) {
      if (!todoOwnerIsMe(me, it.owner)) return;
      var x = reg[it.tid], rm = todoRoadmapItem(m.id, it.tid); if (!x || !rm) return;
      var st = ""; try { st = effStatus(x.task); } catch (_) { }
      out.push({ key: "rmap:" + m.id + ":" + it.tid, hat: "product", icon: "🗺", src: "Roadmap", title: x.task.title || x.task.name || "(untitled)", where: rm.where,
        board: rm.where, status: todoCap(st || "planned"),
        col: todoColFromStatus(st), due: todoISO(it.end), write: null, open: rm.open });
    });
  });
  // every space's own Timeline (Product Roadmap, process, marketing, Engineering…) — the row's 👤 Owner, not the space's admins
  var have = {}; out.forEach(function (e) { have[e.key] = 1; });
  var tlSpaces = ((typeof DEV !== "undefined" && DEV.tlHost && DEV.tlHost.gantt) ? [DEV.tlHost] : []).concat(spaces);
  tlSpaces.forEach(function (cs) {
    if (!cs.gantt || (cs.id && !todoCanSee(cs))) return;
    (cs.gantt.items || []).forEach(function (it) {
      if (!it.tid || !todoOwnerIsMe(me, it.owner)) return;
      var x = reg[it.tid]; if (!x || !x.task) return;
      if (have["idea:" + it.tid]) {   // already on the list as my Product Roadmap idea: give it the row's dates
        var ie = out.find(function (e) { return e.key === "idea:" + it.tid; });
        if (ie && !ie.due && it.end) { ie.start = todoISO(it.start); ie.due = todoISO(it.end); }
        return;
      }
      var key = "tl:" + (cs.id || "eng") + ":" + it.tid; if (have[key]) return; have[key] = 1;
      var st = ""; try { st = effStatus(x.task); } catch (_) { }
      var done = it.done || st === "done" || x.task.stage === "done" || x.task.col === "done";
      var name = cs.name || "Engineering";
      out.push({ key: key, hat: "product", icon: "🗓", src: "Timeline", title: x.task.title || x.task.name || "(untitled)", where: name + " · Timeline",
        board: name + " · Timeline", status: done ? "Done" : todoCap(st || "planned"),
        col: done ? "done" : todoColFromStatus(st), start: todoISO(it.start), due: todoISO(it.end), write: null,
        open: function () { if (cs.id && typeof goSpace === "function") goSpace(cs, "timeline"); else { view = "dev"; renderAll(); } } });
    });
  });
  // Educational Content tasks (owner typed as a name)
  ((CONTENT && CONTENT.sections) || []).forEach(function (s) {
    var walk = function (t) {
      if (t.items && t.items.length) { t.items.forEach(walk); return; }
      if (!todoOwnerIsMe(me, t.owner)) return;
      out.push({ key: "edu:" + (t.tid || t.title), hat: "ceo", icon: "📚", src: "Content", title: t.title, where: s.name || "Educational Content",
        board: "Content · " + (s.name || "Educational Content"), status: todoCap(t.status || "planned"),
        col: todoColFromStatus(t.status), due: todoISO(t.deadline),
        write: hasPerm("edit") ? function (k) { t.status = k === "todo" ? "planned" : k; saveContent(); } : null,
        open: function () { view = "content"; activeSection = s.key; renderAll(); } });
    };
    (s.tasks || []).forEach(walk);
  });
  // 💬 comments I'm @-tagged in (last 30 days) — a thing to answer or do; ticking it here only changes my plan
  if (TAGS.who === me.id && TAGS.team === TEAM) TAGS.rows.forEach(function (c) {
    var snip = String(c.body || "").replace(/[*_`#>\[\]]/g, "").replace(/\s+/g, " ").trim().slice(0, 90);
    out.push({ key: "tag:" + c.id, hat: "ceo", icon: "🏷", src: "Tagged", title: (c.author_name || "A teammate") + ": " + (snip || "(a photo or file)"),
      where: c.place_label || "a comment", board: c.place_label || "Comments", status: "@ tagged you", col: "todo", due: "", write: null,
      open: function () { try { var b = btoa(unescape(encodeURIComponent(JSON.stringify(c.nav || {})))); if (window.cmtGo && c.nav && c.nav.view) window.cmtGo(b, c.id); else toast("Couldn't open that comment"); } catch (_) { toast("Couldn't open that comment"); } } });
  });
  else if (me.id && !TAGS.loading) todoTagsLoad(me.id);
  // where I put each one here (only for items whose board can't take the move); done on the board always wins
  out.forEach(function (e) {
    var o = TODO.over[e.key];
    e.boardCol = e.col;
    if (o && e.col !== "done" && !e.write) e.col = o;
  });
  return out;
}

// the 💬 comments that @-tag the person whose To-do is open (team_comments, stage19a); none if it can't be read
var TAGS = { who: null, team: null, loading: false, rows: [] };
async function todoTagsLoad(who) {
  if (TAGS.loading || !SUPA) return;
  TAGS.loading = true;
  var rows = [];
  try {
    var since = new Date(Date.now() - 30 * 864e5).toISOString();
    var r = await SUPA.from("team_comments").select("id,place_label,nav,author_id,author_name,body,created_at")
      .eq("team_slug", TEAM).contains("mentions", [who]).gte("created_at", since).order("created_at", { ascending: false }).limit(100);
    if (!r.error) rows = (r.data || []).filter(function (c) { return c.author_id !== who; });
  } catch (_) { }
  TAGS.who = who; TAGS.team = TEAM; TAGS.rows = rows; TAGS.loading = false;
  if (rows.length && typeof view !== "undefined" && view === "todo") renderAll();
}

/* a sprint someone is made owner of lands on their plan by itself (in "Sprints", with the sprint's dates) —
   once: if it's taken off, it stays off (TODO.over["auto:<key>"] remembers) */
function todoAutoPlace() {
  var on = todoOnPlan(), added = 0;
  todoAssigned().forEach(function (e) {
    if (e.key.indexOf("sprint:") !== 0 || e.col === "done" || on[e.key] || TODO.over["auto:" + e.key]) return;
    var st = e.start || todoToday(), en = e.due && e.due >= st ? e.due : todoAddDays(st, 13);
    todoNewTask(e.title, todoGroupFor("Sprints"), st, en, { k: "asg", key: e.key });
    TODO.over["auto:" + e.key] = 1; added++;
  });
  return added;
}
/* a small settings window */
function todoDialog(title, build, onSave) {
  var ov = todoEl("div", "overlay show"), dg = todoEl("div", "dialog td-setdlg");
  dg.setAttribute("role", "dialog"); dg.setAttribute("aria-modal", "true"); ov.appendChild(dg);
  dg.appendChild(todoEl("h3", "", title));
  var body = todoEl("div", "dlg-body"); dg.appendChild(body);
  var err = todoEl("div", "hint err"); err.style.cssText = "color:var(--blocked);min-height:16px";
  build(body);
  body.appendChild(err);
  var close = function () { if (ov.parentNode) ov.parentNode.removeChild(ov); };
  ov.onclick = function (e) { if (e.target === ov) close(); };
  var btns = todoEl("div", "btns"), cl = todoEl("button", "btn", "Cancel"), sv = todoEl("button", "btn save", "Save");
  cl.onclick = close;
  sv.onclick = function () { var msg = onSave(); if (msg) { err.textContent = msg; return; } close(); todoSave(); };
  btns.append(cl, sv); dg.appendChild(btns);
  document.body.appendChild(ov);
}
function todoField(label, input) { var f = todoEl("div", "field"); f.appendChild(todoEl("label", "", label)); f.appendChild(input); return f; }

/* ---------- why do I exist? ---------- */
// Sumit's own ladder: what plans got before each person wrote their own — now only used to spot
// those copies (saved as-is in others' rows) and clear them; everyone starts empty and writes theirs
var TODO_WHY = {
  goal: "Self-reliant India",
  steps: ["AI", "Semiconductors", "Defence", "Phones", "Missiles", "Rockets & space", "Drones & UAVs", "Fighter planes", "Aeroplanes"],
  from: "Dubuddy + Sumit",
  line: "Every dot will be something my country should do and isn't doing yet.",
};
function todoWhyIsCopy(w) {
  return String(w.goal || "") === TODO_WHY.goal && String(w.from || "") === TODO_WHY.from && String(w.line || "") === TODO_WHY.line
    && Array.isArray(w.steps) && w.steps.join("\n") === TODO_WHY.steps.join("\n");
}
function todoWhyNorm(w) {
  w = w && typeof w === "object" ? w : {};
  var mine = !todoWhyIsCopy(w);   // an untouched copy of Sumit's ladder → empty, for them to fill in
  return {
    goal: mine ? String(w.goal || "") : "",
    steps: mine && Array.isArray(w.steps) ? w.steps.map(String).filter(Boolean) : [],
    from: mine ? String(w.from || "") : "",
    line: mine && w.line != null ? String(w.line) : "",
    seen: String(w.seen || ""),
    // the other points under "Why I do what I do": a question and my answer
    points: Array.isArray(w.points) ? w.points.filter(function (x) { return x && x.id && x.q; }).map(function (x) { return { id: String(x.id), q: String(x.q), a: String(x.a || "") }; }) : [],
  };
}
// the ladder: goal at the top, me at the bottom, the dots in between
function todoWhyCard(inPop) {
  var W = TODO.why, box = todoEl("div", "td-why" + (inPop ? " pop" : ""));
  var hd = todoEl("div", "td-why-hd");
  hd.appendChild(todoEl("b", "", inPop ? "🇮🇳 Why do I exist?" : "1 · 🇮🇳 Why do I exist?"));
  if (!inPop) { var ed = todoEl("button", "td-act", "✏️ Edit"); ed.onclick = todoWhyEdit; hd.appendChild(ed); }
  box.appendChild(hd);
  if (!W.goal) {   // not written yet: their own answer, not anyone else's
    var e = todoEl("div", "td-whypt-a none", "Not written yet. Where does your work lead — the big thing you want to help happen? And what are the steps from you to there? ✏️ Edit to write your answer.");
    e.style.cursor = "pointer"; e.onclick = todoWhyEdit;
    box.appendChild(e);
    return box;
  }
  var lad = todoEl("ol", "td-why-lad");
  var dot = function (txt, cls) { lad.appendChild(todoEl("li", cls || "", txt)); };
  dot(W.goal, "top");
  W.steps.slice().reverse().forEach(function (t) { dot(t); });
  dot(W.from || todoFirstName(todoOwnerId()), "me");
  box.appendChild(lad);
  if (W.line) box.appendChild(todoEl("div", "td-why-line", W.line));
  return box;
}
function todoWhyEdit() {
  var W = TODO.why, goal, steps, from, line;
  todoDialog("🇮🇳 Why do I exist?", function (body) {
    goal = todoEl("input"); goal.value = W.goal; goal.placeholder = "e.g. Self-reliant India";
    steps = todoEl("textarea"); steps.rows = 9; steps.value = W.steps.join("\n"); steps.dataset.plain = "1";   // a plain list, no rich text
    from = todoEl("input"); from.value = W.from; from.placeholder = "e.g. Dubuddy + " + todoFirstName(todoOwnerId());
    line = todoEl("textarea"); line.rows = 2; line.value = W.line; line.dataset.plain = "1";
    body.append(todoField("Where it leads (top dot)", goal), todoField("The dots on the way — one per line", steps),
      todoField("Where it starts (bottom dot)", from), todoField("In my words", line));
  }, function () {
    if (!goal.value.trim()) return "Write where it leads.";
    W.goal = goal.value.trim(); W.from = from.value.trim(); W.line = line.value.trim();
    W.steps = steps.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
  });
}

/* the "Why I do what I do" tab: point 1 is Why do I exist? (the ladder), then my own points — a question and its answer */
function todoWhyPointEdit(x) {
  var q, a;
  todoDialog("✏️ Edit point", function (body) {
    q = todoEl("input"); q.value = x.q;
    a = todoEl("textarea"); a.rows = 5; a.value = x.a; a.dataset.plain = "1";
    body.append(todoField("Question", q), todoField("Answer", a));
  }, function () {
    var v = q.value.trim(); if (!v) return "Write the question.";
    x.q = v; x.a = a.value.trim();
  });
}
function todoWhyPage() {
  var W = TODO.why, box = todoEl("div", "td-whypage");
  box.appendChild(todoEl("h2", "td-whypage-h", "🧭 Why I do what I do"));
  box.appendChild(todoWhyCard(false));
  W.points.forEach(function (x, i) {
    var c = todoEl("section", "td-why td-whypt");
    var hd = todoEl("div", "td-why-hd");
    hd.appendChild(todoEl("b", "", (i + 2) + " · " + x.q));
    var acts = todoEl("span", "td-whypt-acts");
    var ed = todoEl("button", "td-act", "✏️ Edit"); ed.onclick = function () { todoWhyPointEdit(x); };
    var rm = todoEl("button", "td-act danger", "Remove");
    rm.onclick = function () { if (!confirm("Remove “" + x.q + "”?")) return; W.points = W.points.filter(function (y) { return y !== x; }); todoSave(); };
    acts.append(ed, rm); hd.appendChild(acts);
    c.appendChild(hd);
    c.appendChild(todoEl("div", "td-whypt-a" + (x.a ? "" : " none"), x.a || "No answer yet — ✏️ Edit to write it."));
    box.appendChild(c);
  });
  // ＋ another point: a question, and the answer in my words
  var add = todoEl("section", "td-why-add");
  add.appendChild(todoEl("b", "", "＋ Add a point"));
  var q = todoEl("input", "td-why-q"); q.placeholder = "A question — e.g. Why did I start Dubuddy?";
  var a = todoEl("textarea", "td-why-a"); a.rows = 3; a.dataset.plain = "1"; a.placeholder = "Your answer…";
  var go = todoEl("button", "btn save", "Add point");
  go.onclick = function () {
    var v = q.value.trim(); if (!v) { toast("Write the question"); q.focus(); return; }
    W.points.push({ id: todoId(), q: v, a: a.value.trim() }); todoSave();
  };
  add.append(q, a, go);
  box.appendChild(add);
  return box;
}

/* ---------- tasks: own or linked to a board ---------- */
// everything a linked task needs, built once per draw
function todoSources() {
  var S = { asg: {}, reg: {} };
  try { todoAssigned().forEach(function (e) { S.asg[e.key] = e; }); } catch (_) { }
  try { allTasks().forEach(function (x) { if (x.tid) S.reg[x.tid] = x; }); } catch (_) { }
  S.me = todoMe();
  return S;
}
// a task linked from a board or roadmap that's now someone else's (or no longer assigned to me) stays off My plan —
// kept in the data, so it comes back if it's handed back
function todoGone(t, S) {
  var r = t.ref;
  if (t.parent) { var p = todoGroupTask(t.parent); if (p && p !== t && todoGone(p, S)) return true; }
  if (!r) return false;
  if (r.k === "asg") return !S.asg[r.key];
  if (r.k === "tid") {
    var rm = r.map && todoRoadmapItem(r.map, r.tid);
    if (rm) return todoOwnedByOther(S.me, rm.it.owner);
    var x = S.reg[r.tid];
    return !!(x && x.task) && todoOwnedByOther(S.me, x.task.owner);
  }
  return false;
}
// already on My plan, whichever way it was added
function todoOnPlan() {
  var on = {};
  TODO.planner.tasks.forEach(function (t) { var r = t.ref; if (!r) return; if (r.k === "asg") on[r.key] = 1; else if (r.k === "tid") { on["tid:" + r.tid] = 1; if (r.map) on["rmap:" + r.map + ":" + r.tid] = 1; } });
  return on;
}
function todoInfo(t, S) {
  var r = t.ref, i = { title: t.title || "(untitled)", done: !!t.done, src: "", open: null };
  if (r && r.k === "asg") {
    var e = S.asg[r.key];
    if (e) { i.title = e.title || i.title; i.src = e.icon + " " + (e.board || e.where); i.done = i.done || e.col === "done"; i.open = e.open; }
    else i.src = "📥 no longer assigned";
  } else if (r && r.k === "tid") {
    var x = S.reg[r.tid];
    if (x) { i.title = x.task.title || x.task.name || i.title; i.src = "🔗 " + x.path; try { i.done = i.done || effStatus(x.task) === "done"; } catch (_) { } }
    var rm = r.map && todoRoadmapItem(r.map, r.tid);
    if (rm) { i.src = "🗺 " + rm.where; i.open = rm.open; }
    else i.src = "🔗 not on its board any more";
  }
  return i;
}
function todoTasksIn(gid, S) {
  return TODO.planner.tasks.filter(function (t) { return t.group === gid && !(S && todoGone(t, S)); })
    .sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : a.end < b.end ? -1 : 1; });
}
// a group's tasks in order, each followed by its subtasks: [{ t, depth, kids }]
function todoTree(list) {
  var ids = {}; list.forEach(function (t) { ids[t.id] = 1; });
  var out = [];
  list.filter(function (t) { return !t.parent || !ids[t.parent]; }).forEach(function (t) {
    var kids = list.filter(function (k) { return k.parent === t.id; });
    out.push({ t: t, depth: 0, kids: kids });
    if (!t.fold) kids.forEach(function (k) { out.push({ t: k, depth: 1, kids: [] }); });
  });
  return out;
}
function todoGroupTask(id) { return TODO.planner.tasks.find(function (x) { return x.id === id; }); }
function todoKids(t) { return TODO.planner.tasks.filter(function (k) { return k.parent === t.id; }); }
function todoKidsDone(t, S) { var ks = todoKids(t); return ks.length ? ks.filter(function (k) { return todoInfo(k, S).done; }).length + "/" + ks.length + " subtasks done" : ""; }
function todoNewSub(p, title) {
  var log = todoIsLog(p.group), st = log ? todoToday() : p.start;
  var k = todoNewTask(title, p.group, st, log ? st : (todoLevel === "week" || todoLevel === "day" ? st : p.end));
  k.parent = p.id; delete p.fold;
  return k;
}
function todoOpenSub(t) { todoSubAdd = t.id; delete t.fold; todoQuickFocus = { key: todoLevel + ":sub:" + t.id, until: Date.now() + 2000 }; renderAll(); }
// an add box that's only there once its ＋ is clicked: Esc, or leaving it empty, closes it
function todoClosable(inp, close) {
  var prev = inp.onkeydown;
  inp.onkeydown = function (ev) { if (ev.key === "Escape") { close(); renderAll(); return; } prev(ev); };
  inp.addEventListener("blur", function () { setTimeout(function () { if (inp.isConnected && !inp.value.trim() && document.activeElement !== inp) { close(); renderAll(); } }, 200); });
  return inp;
}
// the "＋ Add subtask…" box under a task
function todoSubInput(t) {
  return todoClosable(todoQuickInput("sub:" + t.id, function (v) { todoNewSub(t, v); }, "＋ Add subtask to “" + (t.title || "").slice(0, 40) + "”…"), function () { todoSubAdd = null; });
}
// ▾ / ▸ in front of a group's name: fold its tasks away (g.fold), the summary line stays
function todoGroupFold(g) {
  var b = todoEl("button", "td-fold td-gfold", g.fold ? "▸" : "▾"); b.title = g.fold ? "Show this group's tasks" : "Minimise this group";
  b.onclick = function (ev) { ev.stopPropagation(); if (g.fold) delete g.fold; else { g.fold = true; if (todoAddIn === g.id) todoAddIn = null; } todoSave(); };
  return b;
}
// the small ＋ in front of a group's name: opens its "＋ Add task…" box
function todoAddBtn(g) {
  var b = todoEl("button", "td-gadd", "＋"); b.title = g.kind === "log" ? "Jot something in “" + g.name + "”" : "Add a task to “" + g.name + "”";
  b.onclick = function (ev) { ev.stopPropagation(); todoAddIn = g.id; delete g.fold; todoQuickFocus = { key: todoLevel + ":" + g.id, until: Date.now() + 2000 }; renderAll(); };
  return b;
}
function todoGroup(gid) { return TODO.planner.groups.find(function (g) { return g.id === gid; }) || null; }
function todoIsLog(gid) { var g = todoGroup(gid); return !!g && g.kind === "log"; }
// the day a task's bar ends: an open log item runs up to today
function todoEnd(t, done) { if (todoIsLog(t.group) && !done) { var td = todoToday(); return td > t.start ? td : t.start; } return t.end; }
// "19 Oct → 25 Oct", or for a log item "since 19 Oct · ongoing" / "19 Oct → 21 Oct ✓"
function todoSpan(t, done) {
  if (todoIsLog(t.group) && !done) return "since " + fmtD(t.start) + " · ongoing";
  return fmtD(t.start) + (t.end !== t.start ? " → " + fmtD(t.end) : "") + (todoIsLog(t.group) ? " ✓" : "");
}
// tick / untick: a log item ends on the day it's finished
function todoSetDone(t, on, day) {
  if (on) { t.done = true; if (todoIsLog(t.group)) { var d = day && day < todoToday() ? day : todoToday(); t.end = d < t.start ? t.start : d; } }
  else { delete t.done; if (todoIsLog(t.group)) t.end = t.start; }
}
function todoGroupColor(gid) { var i = TODO.planner.groups.findIndex(function (g) { return g.id === gid; }); return RMG_COLORS[(i < 0 ? 0 : i) % RMG_COLORS.length]; }
function todoNewTask(title, gid, start, end, ref) {
  var t = { id: todoId(), title: title, group: gid, start: start, end: end || start };
  if (ref) t.ref = ref;
  TODO.planner.tasks.push(t);
  return t;
}
function todoGroupFor(name) {
  var g = TODO.planner.groups.find(function (x) { return x.name === name; });
  if (!g) { g = { id: todoId(), name: name }; TODO.planner.groups.push(g); }
  return g.id;
}
function todoEditTask(t, S) {
  var i = todoInfo(t, S), lvl0 = todoTaskLvl(t);
  var fields = [];
  if (!t.ref) fields.push({ k: "title", label: "Task", type: "text", value: t.title || "" });
  fields.push(
    { k: "group", label: todoLists() ? "Tag" : "Group", type: "select", value: t.group, opts: TODO.planner.groups.map(function (g) { return [g.id, g.name]; }), show: function () { return !t.parent; } },
    { k: "lvl", label: "List", type: "select", value: lvl0, opts: TODO_LEVELS, show: function () { return !t.parent; } },
    { k: "start", label: "Starts", type: "date", value: t.start, half: true },
    { k: "end", label: todoIsLog(t.group) ? "Finished on" : "Done by", type: "date", value: t.end, half: true },
    { k: "type", label: "Type — what it needs from you", type: "select", value: t.type || "", opts: [["", "— no type —"]].concat(TODO_TYPES.map(function (y) { return [y.k, y.i + " " + y.l + " — " + y.need]; })) },
    { k: "done", label: "Status", type: "select", value: t.done ? "done" : t.prog ? "progress" : "open", opts: [["open", "To do"], ["progress", "In progress"], ["done", "✓ Done"]] },
    { k: "note", label: "Note (optional)", type: "area", rows: 4, bar: true, value: t.note || "" }
  );
  var extra = [];
  if (i.open) extra.push(["Open ↗", "Open it on its board", function () { i.open(); }]);
  if (!t.parent) extra.push(["＋ Subtask", "Add subtasks under it", function () { todoOpenSub(t); }]);
  extra.push(["Remove", t.ref ? "Take it off my plan (the card on its board stays)" : "Delete this task", function () {
    var nk = todoKids(t).length;
    if (!confirm((t.ref ? "Take “" + i.title + "” off your plan?" : "Delete “" + i.title + "”?") + (nk ? " Its " + nk + " subtask(s) go too." : ""))) return false;
    TODO.planner.tasks = TODO.planner.tasks.filter(function (x) { return x !== t && x.parent !== t.id; });
    todoSave();
  }, true]);
  rmlModal(t.ref ? i.title : "Edit task", fields, function (v) {
    if (!t.ref) { var nm = (v.title || "").trim(); if (!nm) { toast("Give it a name"); return false; } t.title = nm; }
    if (!v.start || !v.end) { toast("Pick both dates"); return false; }
    if (v.end < v.start) { toast("“Done by” is before the start"); return false; }
    var wasDone = !!t.done;
    if (!t.parent && v.group) { t.group = v.group; todoKids(t).forEach(function (k) { k.group = t.group; }); }
    if (!t.parent && (todoLists() || v.lvl !== lvl0)) t.lvl = v.lvl;   // new dates don't move a card to another board; Board does
    t.start = v.start; t.end = v.end;
    if (v.type) t.type = v.type; else delete t.type;
    if (v.done === "progress") t.prog = true; else delete t.prog;
    if (v.done === "done") { t.done = true; if (!wasDone && todoIsLog(t.group) && v.end === t.start) todoSetDone(t, true); }
    else { delete t.done; if (todoIsLog(t.group)) t.end = t.start; }
    var n = (v.note || "").trim(); if (n) t.note = n; else delete t.note;
    todoSave();
  }, { sub: i.src || "My own task", extra: extra });
}
function todoEditGroup(g) {
  var fields = [
    { k: "name", label: "Group name", type: "text", value: g ? g.name : "", ph: "e.g. Product, Hiring, Reading, Questions on my mind" },
    { k: "kind", label: "Type", type: "select", value: g && g.kind === "log" ? "log" : "plan", opts: [
      ["plan", "Planned — tasks with start and done-by dates"],
      ["log", "Ongoing log — jot things as they come (reading, questions, stuck); ticking one done draws its bar"]] },
  ];
  var extra = [];
  var gs = TODO.planner.groups, idx = g ? gs.indexOf(g) : -1;
  if (idx > 0) extra.push(["↑ Move up", "Move this group up", function () { gs.splice(idx, 1); gs.splice(idx - 1, 0, g); todoSave(); }]);
  if (g && idx < gs.length - 1) extra.push(["↓ Move down", "Move this group down", function () { gs.splice(idx, 1); gs.splice(idx + 1, 0, g); todoSave(); }]);
  if (g && gs.length > 1) extra.push(["Delete group", "Its tasks move to the first other group", function () {
    var to = gs.find(function (x) { return x !== g; });
    if (!confirm("Delete the group “" + g.name + "”? Its tasks move to “" + to.name + "”.")) return false;
    TODO.planner.tasks.forEach(function (t) { if (t.group === g.id) t.group = to.id; });
    TODO.planner.groups = gs.filter(function (x) { return x !== g; });
    todoSave();
  }, true]);
  rmlModal(g ? "Edit group" : "New group", fields, function (v) {
    var nm = (v.name || "").trim(); if (!nm) { toast("Give the group a name"); return false; }
    if (!g) { g = { id: todoId(), name: nm }; gs.push(g); }
    g.name = nm;
    if (v.kind === "log") g.kind = "log"; else delete g.kind;
    TODO.planner.tasks.forEach(function (t) { if (t.group === g.id && v.kind === "log" && !t.done) t.end = t.start; });
    todoSave();
  }, { extra: extra });
}

/* ---------- pickers: assigned to me · from any board ---------- */
function todoPickDialog(title, sub, rows, onAdd, searchable, words) {
  words = words || {};   // { btn, on, none } — the dialog's words when it isn't placing tasks
  var ov = todoEl("div", "overlay show"), dg = todoEl("div", "dialog td-pick");
  dg.setAttribute("role", "dialog"); dg.setAttribute("aria-modal", "true"); ov.appendChild(dg);
  dg.appendChild(todoEl("h3", "", title));
  if (sub) dg.appendChild(todoEl("div", "hint", sub));
  var q = null;
  if (searchable) { q = todoEl("input", "td-pick-q"); q.placeholder = "Search…"; dg.appendChild(q); }
  var list = todoEl("div", "td-pick-list"); dg.appendChild(list);
  var picked = {};
  var draw = function () {
    list.innerHTML = "";
    var s = q ? q.value.trim().toLowerCase() : "";
    var shown = rows.filter(function (r) { return !s || (r.title + " " + r.sub).toLowerCase().indexOf(s) >= 0; }).slice(0, 80);
    if (!shown.length) list.appendChild(todoEl("div", "hint", rows.length ? "Nothing matches." : words.none || "Nothing to add — it's all on your plan already."));
    shown.forEach(function (r) {
      var row = todoEl("label", "td-pick-row" + (r.on ? " on" : ""));
      var cb = todoEl("input"); cb.type = "checkbox"; cb.checked = !!picked[r.id]; cb.disabled = !!r.on;
      cb.onchange = function () { if (cb.checked) picked[r.id] = r; else delete picked[r.id]; };
      var tx = todoEl("span", "td-pick-tx");
      tx.appendChild(todoEl("b", "", r.title));
      tx.appendChild(todoEl("small", "", r.sub + (r.on ? " · " + (r.onWhy || words.on || "already on your plan") : "")));
      row.append(cb, tx); list.appendChild(row);
    });
  };
  if (q) q.oninput = draw;
  draw();
  var close = function () { if (ov.parentNode) ov.parentNode.removeChild(ov); };
  ov.addEventListener("mousedown", function (e) { if (e.target === ov) close(); });
  var btns = todoEl("div", "btns"), cl = todoEl("button", "btn", "Cancel"), sv = todoEl("button", "btn save", words.btn || "Place on my plan");
  cl.onclick = close;
  sv.onclick = function () { var ps = Object.keys(picked).map(function (k) { return picked[k]; }); if (!ps.length) { toast("Tick what to add"); return; } close(); onAdd(ps); };
  btns.append(cl, sv); dg.appendChild(btns);
  document.body.appendChild(ov);
  if (q) setTimeout(function () { q.focus(); }, 30);
}
// new linked tasks start on the first day in view that isn't before today, and run to their due date (or a week)
function todoPlaceStart() { var t = todoToday(), w = todoWindow(); return w.from > t ? w.from : t; }
function todoPickAssigned() {
  var on = todoOnPlan();
  var rows = todoAssigned().filter(function (e) { return e.col !== "done"; }).map(function (e) {
    return { id: e.key, title: e.title || "(untitled)", sub: e.icon + " " + (e.board || e.where) + (e.status ? " · " + e.status : "") + (e.due ? " · due " + fmtD(e.due) : ""), on: !!on[e.key], e: e };
  });
  todoPickDialog("📥 Assigned to me", "Everything on the team's boards that's yours and not done. Tick and place them on your timeline.", rows, function (ps) {
    var st = todoPlaceStart();
    ps.forEach(function (p) {
      var a = p.e.start || st, en = p.e.due && p.e.due >= a ? p.e.due : todoAddDays(a, 6);   // a timeline row keeps its own dates
      todoOnBoard(todoNewTask(p.title, todoGroupFor(todoAsgSpace(p.e)), a, en, { k: "asg", key: p.id }));   // in a group named after its space
    });
    todoSave(); toast(ps.length + " placed on your plan — drag them to the right days");
  });
}
// a task on a roadmap chart: where it sits (roadmap › phase) and how to open the chart
function todoRoadmapItem(mapId, tid) {
  var m = ((typeof RMAPS !== "undefined" && RMAPS.maps) || []).find(function (x) { return x.id === mapId; });
  var it = m && (m.items || []).find(function (x) { return x.tid === tid; });
  if (!it) return null;
  var ln = (m.lanes || []).find(function (l) { return l.id === it.lane; }) || (m.lanes || [])[0];
  var ph = ln ? (typeof rmwLanePath === "function" ? rmwLanePath(m, ln) : ln.name) : "";
  return { m: m, it: it, where: m.name + (ph ? " › " + ph : ""), open: function () { view = "rmap"; activeRmap = m.id; renderAll(); } };
}
function todoPickRoadmaps() {
  var on = todoOnPlan();
  var reg = {}; try { allTasks().forEach(function (x) { if (x.tid) reg[x.tid] = x; }); } catch (_) { }
  var me = todoMe(), rows = [];
  ((typeof RMAPS !== "undefined" && RMAPS.maps) || []).forEach(function (m) {
    (m.items || []).forEach(function (it) {
      var x = reg[it.tid]; if (!x) return;
      try { if (effStatus(x.task) === "done") return; } catch (_) { }
      if (!todoOwnerIsMe(me, it.owner)) return;   // only the tasks you're the Owner of
      var rm = todoRoadmapItem(m.id, it.tid);
      rows.push({ id: it.tid, title: x.task.title || x.task.name || "(untitled)",
        sub: rm.where + (it.start ? " · " + fmtD(it.start) + (it.end && it.end !== it.start ? " → " + fmtD(it.end) : "") : "") + " · 👤 " + it.owner,
        on: !!(on["tid:" + it.tid] || on["rmap:" + m.id + ":" + it.tid]), m: m, it: it });
    });
  });
  todoPickDialog("🗺 From roadmaps", "Tasks on the team's roadmap charts where you're the Owner. They keep the chart's dates; search by name or phase.", rows, function (ps) {
    var st = todoPlaceStart();
    ps.forEach(function (p) {
      var gid = todoGroupFor(p.m.name), a = p.it.start || st, b = p.it.end && p.it.end >= a ? p.it.end : a;
      todoOnBoard(todoNewTask(p.title, gid, a, b, { k: "tid", tid: p.id, map: p.m.id }));
    });
    todoSave(); toast(ps.length + " placed on your plan with their roadmap dates");
  }, true);
}
function todoPickBoards() {
  var on = {}; TODO.planner.tasks.forEach(function (t) { if (t.ref && t.ref.k === "tid") on[t.ref.tid] = 1; });
  var reg = []; try { reg = allTasks(); } catch (_) { }
  var me = todoMe();
  var rows = reg.filter(function (x) { if (!x.tid || !(x.task.title || x.task.name)) return false; if (todoOwnedByOther(me, x.task.owner)) return false; try { return effStatus(x.task) !== "done"; } catch (_) { return true; } })
    .map(function (x) { return { id: x.tid, title: x.task.title || x.task.name, sub: x.path, on: !!on[x.tid] }; });
  todoPickDialog("＋ From boards", "Pick from any board, roadmap or space — yours or nobody's yet (tasks with someone else as Owner aren't listed). The card itself doesn't change.", rows, function (ps) {
    var gid = todoGroupFor("From boards"), st = todoPlaceStart();
    ps.forEach(function (p) { todoOnBoard(todoNewTask(p.title, gid, st, todoAddDays(st, 6), { k: "tid", tid: p.id })); });
    todoSave(); toast(ps.length + " placed on your plan — drag them to the right days");
  }, true);
}

/* ---------- what the chart covers ---------- */
function todoWindow() {
  var t = todoToday(), at = todoAt[todoLevel] || t, from, to, label;
  if (todoLevel === "month") { from = at.slice(0, 7) + "-01"; to = monthEndISO(at.slice(0, 7)); label = ymShort(at.slice(0, 7)); }
  else if (todoLevel === "quarter") {
    var y = +at.slice(0, 4), q = Math.floor((+at.slice(5, 7) - 1) / 3);
    from = y + "-" + String(q * 3 + 1).padStart(2, "0") + "-01"; to = monthEndISO(y + "-" + String(q * 3 + 3).padStart(2, "0"));
    label = "Q" + (q + 1) + " " + y + " · " + ymShort(from.slice(0, 7)) + " – " + ymShort(to.slice(0, 7));
  }
  else if (todoLevel === "week") { from = todoMonday(at); to = todoAddDays(from, 6); label = "Week of " + fmtD(from); }
  else { from = to = at; label = (at === t ? "Today · " : at === todoAddDays(t, 1) ? "Tomorrow · " : "") + new Date(at + "T00:00:00Z").toLocaleDateString(undefined, { weekday: "long", timeZone: "UTC" }) + " " + fmtD(at); }
  return { from: from, to: to, label: label };
}
function todoStep(dir) {
  var w = todoWindow(), at = w.from;
  if (todoLevel === "month") { var d = new Date(at + "T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + dir); at = d.toISOString().slice(0, 10); }
  else if (todoLevel === "quarter") { var q = new Date(at + "T00:00:00Z"); q.setUTCMonth(q.getUTCMonth() + 3 * dir); at = q.toISOString().slice(0, 10); }
  else at = todoAddDays(at, todoLevel === "week" ? 7 * dir : dir);
  todoAt[todoLevel] = at; renderAll();
}

/* ---------- the Gantt (month · quarter · week) ---------- */
function todoGantt(S) {
  var W = todoWindow(), today = todoToday();
  var week = todoLevel === "week";
  var d0 = dNum(week ? W.from : todoMonday(W.from)), dEnd = dNum(week ? W.to : todoAddDays(todoMonday(W.to), 6));
  var nD = dEnd - d0 + 1, nW = Math.round(nD / 7), tn = dNum(today);
  var dayOf = function (iso) { return dNum(iso) - d0; };
  var scroll = todoEl("div", "rmg-scroll td-gantt");
  var grid = todoEl("div", "rmg-grid rmg-days");
  var M = { id: "my-todo-" + todoLevel };   // per-level remembered name-column width
  var nameW = rmgNameW(M, 280), colsRest = "repeat(" + nD + ", minmax(" + (week ? 0 : todoLevel === "quarter" ? 9 : 0) + "px, 1fr))", minExtra = week ? 0 : todoLevel === "quarter" ? nD * 9 : 0;
  grid.style.gridTemplateColumns = nameW + "px " + colsRest;
  grid.style.minWidth = (nameW + minExtra) + "px";
  grid.appendChild(todoEl("div", "rmg-corner"));
  // header: days on the week chart, weeks on month / quarter
  if (week) {
    for (var i = 0; i < 7; i++) {
      var iso = dISO(d0 + i), c = todoEl("div", "rmg-wk" + (iso === today ? " now" : ""));
      c.style.gridColumn = String(2 + i);
      c.innerHTML = new Date(iso + "T00:00:00Z").toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" }) + "<small>" + fmtD(iso) + "</small>";
      grid.appendChild(c);
    }
  } else {
    for (var w = 0; w < nW; w++) {
      var wc = todoEl("div", "rmg-wk" + (tn >= d0 + w * 7 && tn < d0 + w * 7 + 7 ? " now" : ""));
      wc.style.gridColumn = (2 + w * 7) + " / span 7";
      wc.innerHTML = "Week " + (w + 1) + "<small>" + fmtD(dISO(d0 + w * 7)) + (nW <= 6 ? " – " + fmtD(dISO(d0 + w * 7 + 6)) : "") + "</small>";
      grid.appendChild(wc);
    }
  }
  var unit = week ? 1 : 7, nU = week ? 7 : nW;
  var cellsRow = function (row, gid, cls) {
    for (var u = 0; u < nU; u++) {
      var b = todoEl("div", "rmg-cell" + (cls ? " " + cls : "") + (tn >= d0 + u * unit && tn < d0 + u * unit + unit ? " now" : ""));
      b.dataset.lane = gid; b.style.gridRow = String(row); b.style.gridColumn = (2 + u * unit) + " / span " + unit;
      grid.appendChild(b);
    }
  };
  var rIdx = 2;
  TODO.planner.groups.forEach(function (g) {
    var log = g.kind === "log";
    var inView = function (t, end) { return !(dayOf(end) < 0 || dayOf(t.start) > nD - 1); };
    var rows = todoTree(todoTasksIn(g.id, S)).map(function (n) { var I = todoInfo(n.t, S), end = todoEnd(n.t, I.done); return { t: n.t, I: I, end: end, depth: n.depth, kids: n.kids, show: inView(n.t, end) }; });
    // a task stays when any of its subtasks is in view
    rows.forEach(function (r) { if (!r.show && !r.depth) r.show = r.kids.some(function (k) { return inView(k, todoEnd(k, todoInfo(k, S).done)); }); });
    rows = rows.filter(function (r) { return r.show; });
    var items = rows.map(function (r) { return r.t; });
    var lab = todoEl("div", "rmg-phase"); lab.style.gridRow = String(rIdx); lab.dataset.lane = g.id;
    lab.appendChild(todoGroupFold(g));
    lab.appendChild(todoAddBtn(g));
    lab.appendChild(todoEl("span", "rmg-pname", g.name));
    if (log) { var lg = todoEl("span", "td-logtag", "ongoing log"); lg.title = "Jot things as they come; a bar grows until you tick it done"; lab.appendChild(lg); }
    lab.appendChild(todoEl("span", "rmg-pct", items.length ? String(items.length) : ""));
    var ed = todoEl("button", "rml-mini", "✎"); ed.title = "Rename / move / delete group"; ed.onclick = function () { todoEditGroup(g); };
    lab.appendChild(ed);
    grid.appendChild(lab); cellsRow(rIdx, g.id, "phase");
    if (items.length) {
      var s0 = Math.max(0, Math.min.apply(null, items.map(function (t) { return dayOf(t.start); })));
      var e0 = Math.min(nD - 1, Math.max.apply(null, rows.map(function (r) { return dayOf(r.end); })));
      var sm = todoEl("div", "rmg-sum"); sm.style.gridRow = String(rIdx); sm.style.gridColumn = (s0 + 2) + " / " + (e0 + 3);
      grid.appendChild(sm);
    }
    rIdx++;
    var subRow = function (p) {   // "＋ Add subtask…" under a task
      var a = todoEl("div", "rmg-task rmg-add"); a.style.gridRow = String(rIdx); a.dataset.lane = g.id; a.style.paddingLeft = "44px";
      a.appendChild(todoSubInput(p)); rmlTreeLines(a, 2, [rows.slice(rows.indexOf(rows.filter(function (r) { return r.t === p || r.t.parent === p.id; }).pop()) + 1).some(function (r) { return !r.depth; }) || todoAddIn === g.id], true, 6, 18);
      grid.appendChild(a); cellsRow(rIdx, g.id, "addrow"); rIdx++;
    };
    if (g.fold) return;   // minimised: just the header and its summary line
    rows.forEach(function (R, ri) {
      var t = R.t, I = R.I, tEnd = R.end, open = log && !I.done, dep = R.depth;
      var nm = todoEl("div", "rmg-task" + (I.done ? " done" : "") + (dep ? " td-sub" : "")); nm.style.gridRow = String(rIdx); nm.dataset.lane = g.id;
      var tt = todoEl("span", "rmg-tt");
      if (!dep && R.kids.length) {
        var fo = todoEl("button", "td-fold", t.fold ? "▸" : "▾"); fo.title = t.fold ? "Show its subtasks" : "Hide its subtasks";
        fo.onclick = function (ev) { ev.stopPropagation(); if (t.fold) delete t.fold; else t.fold = true; todoSave(); };
        tt.appendChild(fo);
      }
      var ty = todoType(t);
      tt.appendChild(document.createTextNode((I.done ? "✓ " : "") + (ty ? ty.i + " " : "") + I.title));
      nm.appendChild(tt);
      var kd = !dep ? todoKidsDone(t, S) : "";
      nm.appendChild(todoEl("span", "rmg-td", todoSpan(t, I.done) + (kd ? " · " + kd : "") + (I.src ? " · " + I.src : "")));
      nm.title = I.title + (I.src ? "\n" + I.src : "") + (t.note ? "\n" + t.note : "");
      nm.onclick = function () { todoEditTask(t, S); }; nm.style.cursor = "pointer";
      if (!dep) { var sb = todoEl("button", "td-gadd td-subbtn", "＋"); sb.title = "Add a subtask"; sb.onclick = function (ev) { ev.stopPropagation(); todoOpenSub(t); }; nm.appendChild(sb); }
      if (dep) nm.style.paddingLeft = "44px";
      var moreTop = rows.slice(ri + 1).some(function (r) { return !r.depth; }) || todoAddIn === g.id;
      var lastKid = dep && !(rows[ri + 1] && rows[ri + 1].depth) && todoSubAdd !== t.parent;
      rmlTreeLines(nm, dep + 1, dep ? [moreTop] : [], dep ? lastKid : !moreTop && !(R.kids.length && !t.fold) && todoSubAdd !== t.id, 6, 18);
      grid.appendChild(nm); cellsRow(rIdx, g.id, "");
      var s = Math.max(0, dayOf(t.start)), e = Math.min(nD - 1, Math.max(s, dayOf(tEnd)));
      var bar = todoEl("div", "rmg-blk rmg-line" + (I.done ? " done" : "") + (open ? " td-open" : "") + (!I.done && !log && t.end < today ? " td-late" : ""));
      bar.style.gridRow = String(rIdx); bar.style.gridColumn = (s + 2) + " / " + (e + 3);
      bar.style.background = todoGroupColor(g.id);
      bar.title = nm.title + "\n" + todoSpan(t, I.done) + (open ? "\nStill going — tick it done (Day view or click) to end the bar" : "\nDrag to move · drag the right end to stretch");
      if (!open) bar.appendChild(todoEl("i", "td-grip"));
      if (dep) bar.classList.add("td-subbar");
      todoBarDrag(bar, grid, t, function () { todoEditTask(t, S); });
      grid.appendChild(bar);
      rIdx++;
      // after a task's last subtask: its "＋ Add subtask…" box, if open
      var nx = rows[ri + 1], pid = dep ? t.parent : t.id;
      if (todoSubAdd === pid && !(nx && nx.depth && nx.t.parent === pid)) subRow(dep ? todoGroupTask(pid) : t);
    });
    if (todoAddIn !== g.id) return;
    var add = todoEl("div", "rmg-task rmg-add"); add.style.gridRow = String(rIdx); add.dataset.lane = g.id;
    add.appendChild(todoClosable(todoQuickInput(g.id, function (v) {
      if (log) { todoNewTask(v, g.id, todoToday(), todoToday()); return; }   // a log item starts today and grows
      var st = todoPlaceStart();
      todoNewTask(v, g.id, st, week ? st : todoAddDays(st, 6));
    }, log ? "＋ Jot something…" : null), function () { todoAddIn = null; }));
    rmlTreeLines(add, 1, [], true, 6, 18);
    grid.appendChild(add); cellsRow(rIdx, g.id, "addrow");
    rIdx++;
  });
  rIdx = todoAsgRows(grid, rIdx, dayOf, nD, cellsRow, S);   // 📥 mine on the boards, not on my plan yet
  rIdx = todoHeadRows(grid, rIdx, dayOf, nD, cellsRow);   // 👑 the spaces I head, read-only, below my own groups
  if (tn >= d0 && tn <= dEnd) {
    var tl = todoEl("div", "rms-today"); tl.title = "Today";
    tl.style.gridRow = "1 / " + rIdx; tl.style.gridColumn = String(tn - d0 + 2);
    grid.appendChild(tl);
  }
  rmgColResizer(grid, M, nameW, 280, rIdx, colsRest, minExtra);
  scroll.appendChild(grid);
  return scroll;
}
// drag a bar sideways to move it (by day), its right end to stretch it, or onto another group's row
function todoBarDrag(bar, grid, t, onClick) {
  bar.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    e.preventDefault();
    var r0 = bar.getBoundingClientRect(), resize = !bar.classList.contains("td-open") && e.clientX > r0.right - 10;
    var sx = e.clientX, sy = e.clientY, moved = false, target = null;
    var dayPx = function () { var c = grid.querySelector(".rmg-cell"); var span = todoLevel === "week" ? 1 : 7; return c ? c.offsetWidth / span : 20; };
    var mark = function (id) { grid.querySelectorAll(".rmg-drop").forEach(function (x) { x.classList.remove("rmg-drop"); }); if (id) grid.querySelectorAll('[data-lane="' + id + '"]').forEach(function (x) { x.classList.add("rmg-drop"); }); };
    bar.setPointerCapture(e.pointerId);
    var mv = function (ev) {
      var dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!moved && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
      moved = true; bar.classList.add("drag");
      if (resize) bar.style.width = Math.max(8, r0.width + dx) + "px";
      else {
        bar.style.transform = "translate(" + dx + "px," + dy + "px)";
        bar.style.visibility = "hidden";
        var under = document.elementFromPoint(ev.clientX, ev.clientY);
        bar.style.visibility = "";
        target = under && under.closest ? under.closest("[data-lane]") : null;
        mark(target && target.dataset.lane);
      }
    };
    var up = function (ev) {
      bar.removeEventListener("pointermove", mv); bar.removeEventListener("pointerup", up);
      mark(null); bar.classList.remove("drag");
      if (!moved) { onClick(); return; }
      var dd = Math.round((ev.clientX - sx) / (dayPx() || 1));
      if (resize) t.end = dISO(Math.max(dNum(t.start), dNum(t.end) + dd));
      else {
        if (dd) { t.start = dISO(dNum(t.start) + dd); t.end = dISO(dNum(t.end) + dd); if (bar.classList.contains("td-open")) t.end = t.start; }
        var lane = target && target.dataset.lane;
        if (lane && lane !== t.group && !t.parent && TODO.planner.groups.some(function (g) { return g.id === lane; })) { t.group = lane; todoKids(t).forEach(function (k) { k.group = lane; }); }
      }
      todoSave();
    };
    bar.addEventListener("pointermove", mv); bar.addEventListener("pointerup", up);
  });
}
function todoQuickInput(gid, add, ph) {
  var inp = todoEl("input", "rml-qadd"); inp.type = "text"; inp.placeholder = ph || "＋ Add task…";
  inp.title = "Type a task and press Enter";
  inp.onkeydown = function (ev) {
    if (ev.key === "Escape") { inp.value = ""; inp.blur(); return; }
    if (ev.key !== "Enter") return;
    var v = inp.value.trim(); if (!v) return;
    add(v);
    todoQuickFocus = { key: todoLevel + ":" + gid, until: Date.now() + 2000 };
    todoSave();
  };
  if (todoQuickFocus && todoQuickFocus.key === todoLevel + ":" + gid && Date.now() < todoQuickFocus.until) setTimeout(function () { inp.focus(); }, 0);
  return inp;
}

/* ---------- 📋 Board: To do · In progress · Done (every level) ----------
   Quarter, Month, Week and Day are four separate boards, each with its own
   To do / In progress / Done: a card is on one of them only (todoTaskLvl), and
   "Board" in its edit window moves it to another. A board shows its cards that
   run in the window it's looking at, plus any still open from before. Groups
   are no longer rows — each card just carries its group as a coloured tag
   (CEO, Product, Learning…); click the tag to change it, filter by it above.
   Drag a card to another column (or use its ⋯) to move it; In progress is
   t.prog, Done is t.done. The old Gantt is one click away (▤ Timeline). */
// check | board | timeline. Kept under its own key: whoever had Board (the start until the checklist came) starts on the checklist, Timeline stays
var todoMode = (function () { try { var m = localStorage.getItem("cf-todo-view"); if (["check", "board", "timeline"].indexOf(m) >= 0) return m; return localStorage.getItem("cf-todo-mode") === "timeline" ? "timeline" : "check"; } catch (_) { return "check"; } })();
function todoLists() { return todoMode !== "timeline"; }   // Checklist and Board: four separate lists (Quarter, Month, Week, Day) and tags; the chart has groups
var todoTagFilter = "";        // "" = every tag, else a group id
var todoColAdd = null;         // which column's "＋ Add…" box is open
var TODO_COLS = [["todo", "To do"], ["progress", "In progress"], ["done", "Done"]];
function todoSetMode(m) { todoMode = m; try { localStorage.setItem("cf-todo-view", m); } catch (_) { } renderAll(); }
function todoCol(t, S) {
  var i = todoInfo(t, S);
  if (i.done) return "done";
  if (t.prog) return "progress";
  var r = t.ref, e = r && r.k === "asg" && S.asg[r.key];
  return e && e.col === "progress" ? "progress" : "todo";
}
function todoMoveTo(t, col, S) {
  var i = todoInfo(t, S);
  if (col === "done") { delete t.prog; todoSetDone(t, true); t.doneOn = todoToday(); }
  else {
    delete t.doneOn; delete t.arch;
    if (i.done && !t.done) { toast("It's done on its board — reopen it there"); return; }
    if (t.done) todoSetDone(t, false);
    if (col === "progress") t.prog = true; else delete t.prog;
  }
  todoSave();
}
// which board a task is on: the one it was added on or moved to (t.lvl), else by how long it runs —
// one day → day, up to a week → week, up to a month → month, longer → quarter
function todoTaskLvl(t) {
  if (TODO_LEVELS.some(function (L) { return L[0] === t.lvl; })) return t.lvl;
  var days = Math.round((new Date(t.end + "T00:00:00Z") - new Date(t.start + "T00:00:00Z")) / 864e5) + 1;
  return days <= 1 ? "day" : days <= 7 ? "week" : days <= 31 ? "month" : "quarter";
}
// something picked while a board is open goes on that board, whatever its dates
function todoOnBoard(t) { if (todoLists()) t.lvl = todoLevel; return t; }
// the tasks a window's board shows: that board's own top-level ones that run in it, and open ones left over from before
function todoBoardTasks(S, W) {
  var today = todoToday(), ids = {};
  TODO.planner.tasks.forEach(function (t) { ids[t.id] = 1; });
  return TODO.planner.tasks.filter(function (t) {
    if (t.parent && ids[t.parent]) return false;
    if (t.arch) return false;   // cleared off the board — still in 📜 Done history
    if (todoGone(t, S)) return false;
    if (todoTagFilter && t.group !== todoTagFilter) return false;
    if (todoTaskLvl(t) !== todoLevel) return false;   // four separate boards: a Day task is only on Day, a Quarter one only on Quarter
    var dn = todoInfo(t, S).done, end = todoEnd(t, dn);
    if (t.start <= W.to && end >= W.from) return true;
    if (dn && t.doneOn && t.doneOn >= W.from && t.doneOn <= W.to) return true;   // finished in this window
    return !dn && end < W.from && W.from <= today && t.start <= W.to;   // overdue, carried into the window holding today
  });
}
function todoTagChip(t) {
  var g = todoGroup(t.group), c = todoGroupColor(t.group);
  var b = todoEl("button", "td-tag", g ? g.name : "No tag");
  b.style.color = c; b.style.background = c + "1A"; b.style.borderColor = c + "40";
  b.title = "Tag — click to change";
  b.onclick = function (ev) {
    ev.stopPropagation();
    openChoice("Tag “" + (t.title || todoInfo(t, todoSources()).title).slice(0, 50) + "” as…",
      TODO.planner.groups.map(function (x) { return { label: (x.id === t.group ? "✓ " : "") + x.name, value: x.id }; }).concat([{ label: "＋ New tag…", value: "+" }]),
      function (gid) {
        if (gid === "+") { todoEditGroup(null); return; }
        t.group = gid; todoKids(t).forEach(function (k) { k.group = gid; }); todoSave();
      });
  };
  return b;
}
// the ⋯ on a task: move it, add a subtask, delete it
function todoCardMenu(t, S, col) {
  var i = todoInfo(t, S);
  openChoice("Move “" + i.title.slice(0, 50) + "” to…", TODO_COLS.filter(function (x) { return x[0] !== col; }).map(function (x) { return { label: x[1], value: x[0] }; })
    .concat([{ label: "＋ Add a subtask", value: "sub" }]).concat(i.open ? [{ label: "Open on its board ↗", value: "open" }] : [])
    .concat([{ label: t.ref ? "🗑 Remove from my plan" : "🗑 Delete", value: "del" }]),
    function (v) {
      if (v === "sub") todoOpenSub(t); else if (v === "open") i.open();
      else if (v === "del") {
        var nk = todoKids(t).length;
        if (!confirm((t.ref ? "Take “" + i.title + "” off your plan? The card on its board stays." : "Delete “" + i.title + "”?") + (nk ? " Its " + nk + " subtask(s) go too." : ""))) return;
        TODO.planner.tasks = TODO.planner.tasks.filter(function (x) { return x !== t && x.parent !== t.id; });
        todoSave(); toast(t.ref ? "Removed from your plan" : "Deleted");
      }
      else todoMoveTo(t, v, S);
    });
}
function todoCard(t, S, col) {
  var i = todoInfo(t, S), today = todoToday(), end = todoEnd(t, i.done);
  var c = todoEl("div", "td-kcard" + (col === "done" ? " done" : ""));
  c.draggable = true;
  c.ondragstart = function (ev) { ev.dataTransfer.setData("text/plain", t.id); ev.dataTransfer.effectAllowed = "move"; c.classList.add("drag"); };
  c.ondragend = function () { c.classList.remove("drag"); };
  c.onclick = function () { todoEditTask(t, S); };
  var top = todoEl("div", "td-kc-top");
  top.appendChild(todoEl("div", "td-kc-t", i.title));
  var mv = todoEl("button", "td-kc-mv", "⋯"); mv.title = "Move, add a subtask or delete";
  mv.onclick = function (ev) { ev.stopPropagation(); todoCardMenu(t, S, col); };
  top.appendChild(mv);
  c.appendChild(top);
  var meta = [];
  if (i.src) meta.push(i.src);
  meta.push(todoSpan(t, i.done));
  var sub = todoEl("div", "td-kc-sub", meta.join(" · "));
  c.appendChild(sub);
  var ks = todoKidsDone(t, S);
  if (ks) c.appendChild(todoEl("div", "td-kc-kids", "☑ " + ks));
  if (todoSubAdd === t.id) { var si = todoSubInput(t); si.onclick = function (ev) { ev.stopPropagation(); }; c.appendChild(si); }
  var bot = todoEl("div", "td-kc-bot");
  bot.appendChild(todoTagChip(t));
  if (col !== "done" && end < today) bot.appendChild(todoEl("span", "td-kc-late", "Overdue"));
  bot.appendChild(todoEl("span", "spacer"));
  bot.appendChild(todoTypeChip(t));
  c.appendChild(bot);
  return c;
}
function todoTagFilterEl() {
  var sel = todoEl("select", "td-board-tag");
  var o0 = todoEl("option", "", "All tags"); o0.value = ""; sel.appendChild(o0);
  TODO.planner.groups.forEach(function (g) { var o = todoEl("option", "", g.name); o.value = g.id; if (g.id === todoTagFilter) o.selected = true; sel.appendChild(o); });
  if (todoTagFilter && !todoGroup(todoTagFilter)) todoTagFilter = "";
  sel.onchange = function () { todoTagFilter = sel.value; renderAll(); };
  return sel;
}
function todoTagEditBtn() {
  var mt = todoEl("button", "tool sm", "✎ Tags"); mt.title = "Rename, reorder or delete a tag";
  mt.onclick = function () { openChoice("Edit which tag?", TODO.planner.groups.map(function (g) { return { label: g.name, value: g.id }; }).concat([{ label: "＋ New tag…", value: "+" }]), function (v) { todoEditGroup(v === "+" ? null : todoGroup(v)); }); };
  return mt;
}
function todoBoard(S) {
  var W = todoWindow(), box = todoEl("div", "td-board-wrap");
  // tag filter
  var bar = todoEl("div", "td-board-bar");
  bar.append(todoTagFilterEl(), todoTagEditBtn());
  box.appendChild(bar);
  var list = todoBoardTasks(S, W), by = { todo: [], progress: [], done: [] };
  list.forEach(function (t) { by[todoCol(t, S)].push(t); });
  by.todo.sort(function (a, b) { return a.end < b.end ? -1 : a.end > b.end ? 1 : a.start < b.start ? -1 : 1; });
  by.progress.sort(function (a, b) { return a.end < b.end ? -1 : 1; });
  by.done.sort(function (a, b) { return a.end > b.end ? -1 : 1; });
  var grid = todoEl("div", "td-board");
  TODO_COLS.forEach(function (C) {
    var col = todoEl("div", "td-kcol td-kcol-" + C[0]);
    var hd = todoEl("div", "td-kcol-h");
    hd.appendChild(todoEl("span", "td-kcol-n", C[1]));
    hd.appendChild(todoEl("span", "td-kcol-c", String(by[C[0]].length)));
    hd.appendChild(todoEl("span", "spacer"));
    var add = todoEl("button", "td-kcol-add", "＋"); add.title = "Add a task to " + C[1];
    add.onclick = function () { todoColAdd = C[0]; todoQuickFocus = { key: todoLevel + ":col:" + C[0], until: Date.now() + 2000 }; renderAll(); };
    hd.appendChild(add);
    if (C[0] === "done") {
      var dm = todoEl("button", "td-kcol-add td-kcol-more", "⋯"); dm.title = "Clear done tasks · history of everything done";
      dm.onclick = function () { todoDoneMenu(by.done, S); };
      hd.appendChild(dm);
    }
    col.appendChild(hd);
    var body = todoEl("div", "td-kcol-b");
    if (todoColAdd === C[0]) {
      body.appendChild(todoClosable(todoQuickInput("col:" + C[0], function (v) {
        var gid = todoTagFilter || (TODO.planner.groups.find(function (g) { return g.kind !== "log"; }) || TODO.planner.groups[0]).id;
        var st = todoPlaceStart(), en = todoLevel === "day" ? st : (W.to < st ? st : W.to);
        var t = todoOnBoard(todoNewTask(v, gid, st, todoIsLog(gid) ? st : en));
        if (C[0] === "progress") t.prog = true;
        if (C[0] === "done") { todoSetDone(t, true); t.doneOn = todoToday(); }
      }, "＋ Add to " + C[1] + "…"), function () { todoColAdd = null; }));
    }
    by[C[0]].forEach(function (t) { body.appendChild(todoCard(t, S, C[0])); });
    if (!by[C[0]].length && todoColAdd !== C[0]) body.appendChild(todoEl("div", "td-kcol-none", "No tasks"));
    col.ondragover = function (ev) { ev.preventDefault(); col.classList.add("over"); };
    col.ondragleave = function (ev) { if (!col.contains(ev.relatedTarget)) col.classList.remove("over"); };
    col.ondrop = function (ev) {
      ev.preventDefault(); col.classList.remove("over");
      var t = todoGroupTask(ev.dataTransfer.getData("text/plain"));
      if (t && todoCol(t, S) !== C[0]) todoMoveTo(t, C[0], S);
    };
    col.appendChild(body);
    grid.appendChild(col);
  });
  box.appendChild(grid);
  return box;
}

/* ---------- 📝 List: a plain numbered page ----------
   Its own tab: 1, 2, 3… and just keep writing. Enter makes the next point, Backspace at the
   start of one joins it to the one above, pasting several lines makes several points; the tick at the end of
   a line cuts it. One list per person, tied to no board, date or tag: TODO.list = [{ t, done }]. Typing saves
   without redrawing the page, and if the page redraws anyway the cursor goes back where it was (S.at).
   Search only hides the lines without the words; each keeps its number, and nothing joins a hidden line.
   The page itself is todoPlainPage: OKRs → 💡 Ideas (index.html, renderOkrIdeas) is the same page for the team. */
function todoPlainState() { return { at: null, q: "", qOn: false }; }   // at = { i, pos }: where I'm writing · q: the search box · qOn: the cursor is in it
var todoPlain = todoPlainState();
function todoPlainNorm(v) {   // what's kept: every point with words in it
  return (Array.isArray(v) ? v : []).filter(function (x) { return x && String(x.t || "").trim(); })
    .map(function (x) { return x.done ? { t: String(x.t), done: true } : { t: String(x.t) }; });
}
function todoPlainList() {
  var L = TODO.list;
  return todoPlainPage({ list: L, state: todoPlain, title: todoPeek ? todoFirstName(todoPeek) + "'s list" : "My list", save: function () { TODO.list = L; todoSave(true); } });
}
/* o = { list: [{ t, done }], changed in place · state: a todoPlainState · title · save(): keep it, without redrawing the page
         word: what a line is called ("Point") · search, first, next: grey words in the boxes
         del: a ✕ on each line · ro: only to read, empty: what it says then with nothing on it } */
function todoPlainPage(o) {
  var L = o.list, S = o.state, save = o.save, word = o.word || "Point";
  var box = todoEl("section", "td-pl"), hd = todoEl("div", "td-pl-h"), ol = todoEl("div", "td-pl-b");
  hd.appendChild(todoEl("span", "", o.title));
  var found = todoEl("span", "td-pl-f", ""), q = todoEl("input", "td-idea-q td-pl-q"), nomatch = todoEl("div", "td-idea-empty", "");
  q.type = "search"; q.placeholder = o.search || "Search the list…"; q.value = S.q; q.dataset.nodictate = "1";
  hd.append(found, q);
  q.oninput = function () { S.q = q.value; filter(); };
  q.onkeydown = function (ev) { if (ev.key === "Escape") { q.value = ""; q.oninput(); } };
  q.onfocus = function () { S.qOn = true; };
  q.onblur = function () { setTimeout(function () { if (q.isConnected && document.activeElement !== q) S.qOn = false; }, 0); };
  // show the lines with every word searched for (keep = the one I'm writing on)
  var filter = function (keep) {
    var words = S.q.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
    L.forEach(function (x, i) {
      var t = x.t.toLowerCase(), hit = !!x.t.trim() && words.every(function (w) { return t.indexOf(w) >= 0; }), r = ol.children[i];
      if (hit) n++;
      r.style.display = !words.length || hit || i === keep ? "" : "none";
      if (words.length && hit) grow(r.querySelector("textarea"));
    });
    found.textContent = words.length ? n + " found" : "";
    nomatch.textContent = words.length ? "Nothing in the list matches “" + S.q.trim() + "”." : o.empty || ""; nomatch.style.display = words.length ? (n ? "none" : "") : L.length ? "none" : "";
    clr.style.display = !o.ro && !words.length && L.some(function (x) { return x.done; }) ? "" : "none";   // it clears hidden lines too, so not while searching
  };
  var shown = function (n) { return !!ol.children[n] && ol.children[n].style.display !== "none"; };
  var clr = todoEl("button", "tool sm", ""); hd.appendChild(clr);
  clr.onclick = function () {
    var n = L.filter(function (x) { return x.done; }).length;
    if (!confirm("Remove the " + n + " cut " + (n === 1 ? "line" : "lines") + " from this list?")) return;
    for (var i = L.length - 1; i >= 0; i--) if (L[i].done) L.splice(i, 1);
    draw(); save();
  };
  var grow = function (ta) { if (window.CSS && CSS.supports && CSS.supports("field-sizing", "content")) return; ta.style.height = "auto"; ta.style.height = ta.scrollHeight + "px"; };
  var oneRow = function (ta) { return ta.offsetHeight < 2 * (parseFloat(getComputedStyle(ta).lineHeight) || 24); };
  // draw every line; at = { i, pos } puts the cursor there
  var draw = function (at) {
    var blank = function (n) { return L[n] && !L[n].t.trim(); };
    while (blank(L.length - 1) && blank(L.length - 2)) L.pop();
    if (o.ro) { if (blank(L.length - 1)) L.pop(); } else if (!blank(L.length - 1)) L.push({ t: "" });   // always one next number to write on
    var cut = L.filter(function (x) { return x.done; }).length;
    clr.textContent = "🧹 Clear done (" + cut + ")";
    ol.innerHTML = "";
    L.forEach(function (x, i) { ol.appendChild(line(x, i)); });
    filter(at ? at.i : -1);
    var put = function () {
      ol.querySelectorAll("textarea").forEach(grow);
      var ta = at && ol.children[at.i] && ol.children[at.i].querySelector("textarea"); if (!ta) return;
      ta.focus({ preventScroll: true }); ta.setSelectionRange(at.pos, at.pos); ta.scrollIntoView({ block: "nearest" });
    };
    if (ol.isConnected) put(); else setTimeout(put, 0);
  };
  var line = function (x, i) {
    var r = todoEl("div", "td-pl-r" + (x.done ? " done" : "") + (x.t.trim() ? "" : " blank"));
    r.appendChild(todoEl("span", "td-pl-n", (i + 1) + "."));
    var ta = todoEl("textarea", "td-pl-t"), pasted = false; ta.rows = 1; ta.dataset.plain = "1"; ta.value = x.t; ta.setAttribute("aria-label", word + " " + (i + 1)); r.appendChild(ta);
    if (o.ro) { ta.readOnly = true; return r; }
    if (i === L.length - 1) ta.placeholder = i ? o.next || "Keep writing…" : o.first || "Write here… Enter for the next point";
    var mark = function () { S.at = { i: i, pos: ta.selectionStart }; };
    ta.onfocus = ta.onkeyup = ta.onclick = mark;
    ta.onblur = function () { setTimeout(function () { if (ta.isConnected && document.activeElement !== ta) { if (S.at && S.at.i === i) S.at = null; } }, 0); };   // not when a redraw took it away
    ta.onpaste = function () { pasted = true; };
    ta.oninput = function () {
      var v = ta.value;
      if (!v.trim() && v.indexOf("\n") >= 0) { ta.value = x.t = ""; pasted = false; return; }   // Enter on an empty point does nothing
      if (v.indexOf("\n") >= 0) {   // Enter, or several lines pasted / dictated: one point each
        var head = v.slice(0, ta.selectionStart), pi = head.split("\n").length - 1, pos = head.length - head.lastIndexOf("\n") - 1, parts = v.split("\n");
        if (pasted) {   // "1. milk", "- milk" → milk
          parts = parts.map(function (p) { return p.replace(/^\s*(?:\d{1,3}[.)]|[-•*])\s+/, "").trim(); }).filter(Boolean);
          if (!parts.length) parts = [""];
          pi = parts.length - 1; pos = parts[pi].length;
        }
        S.q = q.value = "";   // a new point: back to the whole list
        var own = parts.findIndex(function (p) { return p.trim(); });   // the first part with words is still this point
        L.splice.apply(L, [i, 1].concat(parts.map(function (p, n) { if (n !== own) return { t: p }; var y = Object.assign({}, x, { t: p }); if (n) delete y.done; return y; })));
        draw({ i: i + pi, pos: pos });
      } else { x.t = v; r.classList.toggle("blank", !v.trim()); grow(ta); mark(); }
      pasted = false; save();
    };
    ta.onkeydown = function (ev) {
      if (ev.isComposing || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      var a = ta.selectionStart, none = a === ta.selectionEnd, go = function (n, pos) { ev.preventDefault(); var t = ol.children[n].querySelector("textarea"); t.focus(); t.setSelectionRange(pos, pos); };
      var up = i - 1, dn = i + 1; while (up >= 0 && !shown(up)) up--; while (dn < L.length && !shown(dn)) dn++;   // while searching: the next line in sight
      if (ev.key === "Backspace" && none && a === 0 && (i || (!ta.value && L.length > 1)) && (!i || shown(i - 1))) {   // join it to the one above (an empty first one just goes)
        ev.preventDefault(); L.splice(i, 1);
        var p = i ? L[i - 1] : null, at = p ? p.t.length : 0; if (p) p.t += x.t;
        draw({ i: Math.max(0, i - 1), pos: at }); save();
      } else if (ev.key === "Delete" && none && a === ta.value.length && shown(i + 1)) {
        ev.preventDefault(); x.t += L[i + 1].t; L.splice(i + 1, 1); draw({ i: i, pos: a }); save();
      } else if (ev.key === "ArrowUp" && none && !ev.shiftKey && up >= 0 && (a === 0 || oneRow(ta))) go(up, Math.min(a, L[up].t.length));
      else if (ev.key === "ArrowDown" && none && !ev.shiftKey && dn < L.length && (a === ta.value.length || oneRow(ta))) go(dn, Math.min(a, L[dn].t.length));
    };
    var ck = todoEl("button", "td-pl-c", x.done ? "✓" : ""); ck.title = x.done ? "Not done after all" : "Done — cut it"; ck.setAttribute("aria-label", ck.title + ": " + word.toLowerCase() + " " + (i + 1));
    ck.onclick = function () { if (!x.t.trim()) return; if (x.done) delete x.done; else x.done = true; draw(); save(); };
    r.appendChild(ck);
    if (o.del) {
      var rm = todoEl("button", "td-pl-x", "✕"); rm.title = "Delete"; rm.setAttribute("aria-label", "Delete " + word.toLowerCase() + " " + (i + 1));
      rm.onclick = function () { var t = x.t.trim(); if (!t || !confirm("Delete “" + (t.length > 120 ? t.slice(0, 120) + "…" : t) + "”?")) return; L.splice(L.indexOf(x), 1); draw(); save(); };
      r.appendChild(rm);
    }
    return r;
  };
  // the empty part of the page: carry on at the end
  box.onclick = function (ev) { if (o.ro || (ev.target !== box && ev.target !== ol) || S.q.trim()) return; draw({ i: L.length - (L[L.length - 1].t.trim() ? 0 : 1), pos: 0 }); };
  box.append(hd, ol, nomatch);
  draw(S.at);
  if (S.qOn) setTimeout(function () { if (q.isConnected) q.focus(); }, 0);
  return box;
}

/* ---------- Done: clear it now and then, and the 📜 history ----------
   Clearing doesn't delete: a cleared task gets t.arch (the day it was cleared)
   and leaves the board; 📜 History lists everything ever done, newest first,
   grouped by month, with ↩ Back to put one back on the board. */
function todoDoneDay(t) { return t.doneOn || t.end || t.start; }
function todoDoneMenu(shown, S) {
  var today = todoToday(), wk = todoAddDays(today, -7);
  var old = shown.filter(function (t) { return todoDoneDay(t) < wk; });
  var clear = function (list) {
    if (!list.length) { toast("Nothing to clear"); return; }
    list.forEach(function (t) { t.arch = today; todoKids(t).forEach(function (k) { if (todoInfo(k, S).done) k.arch = today; }); });
    todoSave(); toast(list.length + " cleared — they're in 📜 Done history");
  };
  openChoice("Done", [
    { label: "🧹 Clear all done here (" + shown.length + ")", value: "all" },
    { label: "🧹 Clear done before last week (" + old.length + ")", value: "old" },
    { label: "📜 History — everything I've done", value: "hist" }
  ], function (v) { if (v === "all") clear(shown); else if (v === "old") clear(old); else if (v === "hist") todoDoneHistory(); });
}
function todoDoneHistory() {
  var S = todoSources(), ids = {};
  TODO.planner.tasks.forEach(function (t) { ids[t.id] = 1; });
  var all = TODO.planner.tasks.filter(function (t) { return !(t.parent && ids[t.parent]) && todoInfo(t, S).done; })
    .sort(function (a, b) { return todoDoneDay(a) > todoDoneDay(b) ? -1 : 1; });
  var ov = todoEl("div", "overlay show"), dg = todoEl("div", "dialog td-pick td-hist");
  dg.setAttribute("role", "dialog"); dg.setAttribute("aria-modal", "true"); ov.appendChild(dg);
  dg.appendChild(todoEl("h3", "", "📜 Done history"));
  var q = todoEl("input", "td-pick-q"); q.placeholder = "Search…"; dg.appendChild(q);
  var tagSel = todoEl("select", "td-board-tag"), o0 = todoEl("option", "", "All tags"); o0.value = ""; tagSel.appendChild(o0);
  TODO.planner.groups.forEach(function (g) { var o = todoEl("option", "", g.name); o.value = g.id; tagSel.appendChild(o); });
  dg.appendChild(tagSel);
  var list = todoEl("div", "td-pick-list"); dg.appendChild(list);
  var close = function () { if (ov.parentNode) ov.parentNode.removeChild(ov); };
  var draw = function () {
    list.innerHTML = "";
    var w = q.value.trim().toLowerCase(), month = "", n = 0;
    all.forEach(function (t) {
      var i = todoInfo(t, S);
      if (tagSel.value && t.group !== tagSel.value) return;
      if (w && i.title.toLowerCase().indexOf(w) < 0) return;
      var d = todoDoneDay(t), m = d.slice(0, 7);
      if (m !== month) { month = m; list.appendChild(todoEl("div", "td-hist-m", ymShort(m))); }
      var r = todoEl("div", "td-hist-r");
      r.appendChild(todoEl("span", "td-hist-d", "✓ " + fmtD(d)));
      r.appendChild(todoEl("span", "td-hist-t", i.title));
      var g = todoGroup(t.group);
      if (g) { var c = todoGroupColor(t.group), tg = todoEl("span", "td-tag", g.name); tg.style.color = c; tg.style.background = c + "1A"; tg.style.borderColor = c + "40"; tg.style.cursor = "default"; r.appendChild(tg); }
      if (t.arch) {
        var bk = todoEl("button", "td-day-open", "↩ Back"); bk.title = "Put it back on the board";
        bk.onclick = function () { delete t.arch; todoKids(t).forEach(function (k) { delete k.arch; }); todoSave(); draw(); };
        r.appendChild(bk);
      } else r.appendChild(todoEl("span", "td-hist-on", "on board"));
      list.appendChild(r); n++;
    });
    if (!n) list.appendChild(todoEl("div", "hint", all.length ? "Nothing matches." : "Nothing done yet."));
  };
  q.oninput = draw; tagSel.onchange = draw;
  draw();
  ov.onclick = function (e) { if (e.target === ov) close(); };
  var btns = todoEl("div", "btns"), cl = todoEl("button", "btn", "Close"); cl.onclick = close;
  btns.appendChild(cl); dg.appendChild(btns);
  document.body.appendChild(ov);
  setTimeout(function () { q.focus(); }, 0);
}

/* ---------- the day list ---------- */
function todoDayTasks(S, day) {
  var today = todoToday();
  return TODO.planner.tasks.filter(function (t) {
    if (todoGone(t, S)) return false;
    var dn = todoInfo(t, S).done;
    if (t.start <= day && todoEnd(t, dn) >= day) return true;
    if (todoIsLog(t.group) && !dn && t.start <= day) return true;
    if (todoSlot(t, day)) return true;
    return !todoIsLog(t.group) && day === today && t.end < today && !dn;
  });
}
function todoDayList(S) {
  var day = todoWindow().from, today = todoToday();
  var box = todoEl("div", "td-day");
  var nd = todoNeeds(todoDayTasks(S, day), S, day); if (nd) box.appendChild(nd);
  var total = 0;
  TODO.planner.groups.forEach(function (g) {
    var log = g.kind === "log";
    var onDay = function (t) {
      var dn = todoInfo(t, S).done;
      if (t.start <= day && todoEnd(t, dn) >= day) return true;
      if (log && !dn && t.start <= day) return true;   // an ongoing log carries on into the coming days
      return !log && day === today && t.end < today && !dn;   // past its end and not done: still on today
    };
    var tree = todoTree(todoTasksIn(g.id, S));
    var keep = {}; tree.forEach(function (n) { if (onDay(n.t)) { keep[n.t.id] = 1; if (n.t.parent) keep[n.t.parent] = 1; } });
    if (todoSubAdd) keep[todoSubAdd] = keep[todoSubAdd] || tree.some(function (n) { return n.t.id === todoSubAdd; }) ? 1 : 0;
    var nodes = tree.filter(function (n) { return keep[n.t.id]; });
    var items = nodes.map(function (n) { return n.t; });
    total += items.length;
    var sec = todoEl("div", "td-day-g");
    var hd = todoEl("div", "td-day-h");
    hd.appendChild(todoGroupFold(g));
    hd.appendChild(todoAddBtn(g));
    hd.appendChild(todoEl("b", "", g.name));
    if (log) hd.appendChild(todoEl("span", "td-logtag", "ongoing log"));
    hd.appendChild(todoEl("span", "rmg-pct", items.length ? String(items.length) : ""));
    sec.appendChild(hd);
    if (g.fold) { box.appendChild(sec); return; }   // minimised: just the header
    nodes.forEach(function (n, ni) {
      var t = n.t, dep = n.depth;
      var I = todoInfo(t, S), late = !log && !I.done && t.end < day;
      var row = todoEl("div", "td-day-row" + (I.done ? " done" : "") + (dep ? " sub" : ""));
      var cb = todoEl("input"); cb.type = "checkbox"; cb.checked = I.done; cb.title = I.done ? "Mark not done" : "Mark done";
      cb.onchange = function () { todoSetDone(t, cb.checked, day); todoSave(); };
      var tx = todoEl("div", "td-day-tx");
      var tl1 = todoEl("div", "td-day-tl");
      var nm = todoEl("span", "td-day-t", I.title); nm.onclick = function () { todoEditTask(t, S); };
      tl1.append(nm, todoTypeChip(t));
      tx.appendChild(tl1);
      var kd = !dep ? todoKidsDone(t, S) : "";
      tx.appendChild(todoEl("span", "td-day-m" + (late ? " late" : ""), (late ? "⚠ was due " + fmtD(t.end) : todoSpan(t, I.done)) + (kd ? " · " + kd : "") + (I.src ? " · " + I.src : "")));
      row.append(cb, tx);
      var sl = todoSlot(t, day);
      var tb = todoEl("button", "td-timechip" + (sl ? " on" : ""), sl ? "🕘 " + todoHM12(sl.at) : "🕘");
      tb.title = sl ? "On the timeline at " + todoHM12(sl.at) + " for " + todoMins(sl.dur) + " — change" : "Give it a time on the timeline (or drag it there)";
      tb.onclick = function () { todoSlotDialog(t, day); };
      row.appendChild(tb);
      row.draggable = true;
      row.addEventListener("dragstart", function (ev) { try { ev.dataTransfer.setData("text/plain", "todo-task:" + t.id); ev.dataTransfer.effectAllowed = "move"; } catch (_) { } row.classList.add("dragging"); });
      row.addEventListener("dragend", function () { row.classList.remove("dragging"); });
      if (!dep) { var sb = todoEl("button", "td-gadd td-subbtn", "＋"); sb.title = "Add a subtask"; sb.onclick = function () { todoOpenSub(t); }; row.appendChild(sb); }
      if (I.open) { var op = todoEl("button", "td-day-open", "Open ↗"); op.onclick = function () { I.open(); }; row.appendChild(op); }
      sec.appendChild(row);
      var nx = nodes[ni + 1], pid = dep ? t.parent : t.id;
      if (todoSubAdd === pid && !(nx && nx.depth && nx.t.parent === pid)) {
        var sr = todoEl("div", "td-day-row td-day-addrow sub");
        sr.appendChild(todoSubInput(dep ? todoGroupTask(pid) : t));
        sec.appendChild(sr);
      }
    });
    if (!nodes.length && todoAddIn !== g.id) {
      var em = todoEl("div", "td-day-row td-day-none", "Nothing here on this day — ＋ to add");
      em.onclick = function () { todoAddIn = g.id; todoQuickFocus = { key: todoLevel + ":" + g.id, until: Date.now() + 2000 }; renderAll(); };
      sec.appendChild(em);
    }
    if (todoAddIn === g.id) {
      var add = todoEl("div", "td-day-row td-day-addrow");
      add.appendChild(todoClosable(todoQuickInput(g.id, function (v) { todoNewTask(v, g.id, day, day); }, log ? "＋ Jot something — an article, a question, where you're stuck…" : "＋ Add task for this day…"), function () { todoAddIn = null; }));
      sec.appendChild(add);
    }
    box.appendChild(sec);
  });
  if (!total) box.insertBefore(todoEl("div", "td-day-empty", "Nothing planned for this day yet. Click ＋ next to a group to add something, or plan it on the Week / Month chart."), box.firstChild);
  return box;
}

/* ---------- task types: what a task needs from me ---------- */
var TODO_TYPES = [
  { k: "followup", i: "🔁", l: "Follow-up", need: "a quick nudge — a message or a call", m: 15, c: "#0E7490", bg: "#E0F2F7" },
  { k: "approval", i: "✅", l: "Approval", need: "a yes / no from you — read and sign off", m: 15, c: "#047857", bg: "#DCFCE7" },
  { k: "decision", i: "⚖️", l: "Decision", need: "quiet thinking time and the facts in front of you", m: 45, c: "#B45309", bg: "#FEF3C7" },
  { k: "research", i: "🔍", l: "Research", need: "a focused block — reading, digging, no interruptions", m: 90, c: "#6D28D9", bg: "#EDE9FE" },
  { k: "review", i: "👀", l: "Review", need: "a careful read and your feedback", m: 30, c: "#1D4ED8", bg: "#DBEAFE" },
  { k: "meeting", i: "👥", l: "Meeting", need: "a fixed time with people", m: 60, c: "#BE185D", bg: "#FCE7F3" },
  { k: "doing", i: "🛠", l: "Do it", need: "a work block where you make it yourself", m: 60, c: "#374151", bg: "#F3F4F6" },
  { k: "learning", i: "📚", l: "Learn", need: "time to read, watch or practise", m: 45, c: "#9A3412", bg: "#FFEDD5" },
];
function todoType(t) { return t && TODO_TYPES.find(function (y) { return y.k === t.type; }) || null; }
// the small tag on a task; click to pick a type
function todoTypeChip(t) {
  var y = todoType(t), b = todoEl("button", "td-type" + (y ? "" : " none"), y ? y.i + " " + y.l : "＋ type");
  if (y) { b.style.color = y.c; b.style.background = y.bg; b.title = y.l + " — needs " + y.need + " (click to change)"; }
  else b.title = "What kind of task is it? Follow-up, approval, decision, research…";
  b.onclick = function (ev) {
    ev.stopPropagation();
    openChoice("What does “" + (t.title || "this task").slice(0, 50) + "” need?", TODO_TYPES.map(function (x) { return { label: x.i + " " + x.l + " — " + x.need, value: x.k }; }).concat([{ label: "No type", value: "" }]),
      function (k) { if (k) t.type = k; else delete t.type; todoSave(); });
  };
  return b;
}
// what the day needs, added up by type
function todoNeeds(tasks, S, day) {
  var open = tasks.filter(function (t) { return !todoInfo(t, S).done; });
  var bar = todoEl("div", "td-needs");
  bar.appendChild(todoEl("b", "", "This day needs"));
  var any = false;
  TODO_TYPES.forEach(function (y) {
    var ts = open.filter(function (t) { return t.type === y.k; }); if (!ts.length) return;
    any = true;
    var mins = ts.reduce(function (m, t) { var sl = todoSlot(t, day); return m + (sl ? sl.dur : y.m); }, 0);
    var c = todoEl("span", "td-need", y.i + " " + ts.length + " " + y.l.toLowerCase() + (ts.length > 1 && y.k !== "research" && y.k !== "learning" ? "s" : "") + " · ~" + todoMins(mins));
    c.style.color = y.c; c.style.background = y.bg; c.title = y.l + ": " + y.need + "\n" + ts.map(function (t) { return "• " + (t.title || ""); }).join("\n");
    bar.appendChild(c);
  });
  var un = open.filter(function (t) { return !todoType(t); }).length;
  if (un) bar.appendChild(todoEl("span", "td-need none", un + " without a type"));
  if (!any && !un) return null;
  return bar;
}

/* ---------- the day's timeline (hours) ---------- */
var TODO_PXM = 1;   // pixels per minute: one hour = 60px
function todoSlot(t, day) { var x = t.slots && t.slots[day]; return x && /^\d{2}:\d{2}$/.test(x.at || "") ? { at: x.at, dur: Math.max(15, Number(x.dur) || 60) } : null; }
function todoSetSlot(t, day, at, dur) {
  if (!at) { if (t.slots) { delete t.slots[day]; if (!Object.keys(t.slots).length) delete t.slots; } return; }
  t.slots = t.slots || {}; t.slots[day] = { at: at, dur: Math.max(15, Math.round(dur || 60)) };
}
function todoM2HM(m) { m = Math.max(0, Math.min(24 * 60 - 15, Math.round(m))); return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
var TODO_DURS = [[15, "15 min"], [30, "30 min"], [45, "45 min"], [60, "1 hour"], [90, "1.5 hours"], [120, "2 hours"], [180, "3 hours"], [240, "4 hours"]];
function todoSlotDialog(t, day, at) {
  var sl = todoSlot(t, day), cur = sl ? sl.dur : (todoType(t) ? todoType(t).m : 60);
  var opts = TODO_DURS.slice(); if (!opts.some(function (o) { return o[0] === cur; })) opts.push([cur, todoMins(cur)]);
  rmlModal("🕘 When on " + (day === todoToday() ? "today" : fmtD(day)) + "?", [
    { k: "at", label: "Starts at", type: "time", value: at || (sl ? sl.at : todoM2HM(Math.ceil((todoHMm(todoNowHM()) + 1) / 15) * 15)), half: true },
    { k: "dur", label: "For", type: "select", value: String(cur), opts: opts.map(function (o) { return [String(o[0]), o[1]]; }), half: true },
  ], function (v) {
    if (!/^\d{2}:\d{2}$/.test(v.at || "")) { toast("Pick a time"); return false; }
    todoSetSlot(t, day, v.at, Number(v.dur)); todoSave();
  }, { sub: t.title, extra: sl ? [["Take off the timeline", "Keep it on the day without a time", function () { todoSetSlot(t, day, ""); todoSave(); }, true]] : [] });
}
// click an empty time: write a new task there
function todoSlotNew(day, at) {
  var gs = TODO.planner.groups;
  rmlModal("New task at " + todoHM12(at), [
    { k: "title", label: "Task", type: "text", value: "" },
    { k: "group", label: "Group", type: "select", value: gs[0].id, opts: gs.map(function (g) { return [g.id, g.name]; }) },
    { k: "type", label: "Type", type: "select", value: "", opts: [["", "— no type —"]].concat(TODO_TYPES.map(function (y) { return [y.k, y.i + " " + y.l]; })), half: true },
    { k: "dur", label: "For", type: "select", value: "60", opts: TODO_DURS.map(function (o) { return [String(o[0]), o[1]]; }), half: true },
  ], function (v) {
    var nm = (v.title || "").trim(); if (!nm) { toast("Give it a name"); return false; }
    var t = todoNewTask(nm, v.group, day, day); if (v.type) t.type = v.type; todoSetSlot(t, day, at, Number(v.dur)); todoSave();
  }, { sub: day === todoToday() ? "Today" : fmtD(day) });
}
function todoTimeline(S, day, tasks) {
  var today = todoToday();
  var timed = tasks.map(function (t) { var sl = todoSlot(t, day); return sl ? { t: t, at: todoHMm(sl.at), dur: sl.dur, I: todoInfo(t, S) } : null; }).filter(Boolean)
    .sort(function (a, b) { return a.at - b.at || b.dur - a.dur; });
  var from = Math.floor(Math.min(todoHMm(TODO.clock.wake), timed.length ? timed[0].at : 24 * 60) / 60) * 60;
  var to = Math.ceil(Math.max(todoBedM(TODO.clock.sleep), timed.reduce(function (m, x) { return Math.max(m, x.at + x.dur); }, 0)) / 60) * 60;
  if (to <= from) to = from + 60;
  to = Math.min(to, 24 * 60 + 5 * 60);
  var wrap = todoEl("div", "td-tl");
  var hd = todoEl("div", "td-tl-h");
  hd.appendChild(todoEl("b", "", "🕘 Timeline"));
  hd.appendChild(todoEl("span", "", timed.length ? timed.length + " on the clock · click a free time to add · drag to move" : "Drag a task here, use its 🕘, or click a time"));
  wrap.appendChild(hd);
  var body = todoEl("div", "td-tl-b"); body.style.height = ((to - from) * TODO_PXM) + "px";
  for (var m = from; m <= to; m += 60) {
    var ln = todoEl("div", "td-tl-hr"); ln.style.top = ((m - from) * TODO_PXM) + "px";
    var hh = m % (24 * 60), h12 = (Math.floor(hh / 60) % 12 || 12) + (hh < 12 * 60 ? " AM" : " PM");
    ln.appendChild(todoEl("span", "", h12)); body.appendChild(ln);
    if (m + 30 < to) { var hf = todoEl("div", "td-tl-half"); hf.style.top = ((m + 30 - from) * TODO_PXM) + "px"; body.appendChild(hf); }
  }
  // the wake-up and bedtime targets
  [["wake", "⏰ wake up", todoHMm(TODO.clock.wake)], ["sleep", "🌙 bed", todoBedM(TODO.clock.sleep)]].forEach(function (x) {
    if (x[2] < from || x[2] > to) return;
    var mk = todoEl("div", "td-tl-mark " + x[0]); mk.style.top = ((x[2] - from) * TODO_PXM) + "px"; mk.appendChild(todoEl("span", "", x[1])); body.appendChild(mk);
  });
  if (day === today) {
    var nowM = todoHMm(todoNowHM()); if (nowM < 5 * 60 && from > 5 * 60) nowM += 24 * 60;
    if (nowM >= from && nowM <= to) { var nl = todoEl("div", "td-tl-now"); nl.style.top = ((nowM - from) * TODO_PXM) + "px"; body.appendChild(nl); }
  }
  // overlapping blocks share the width
  var cols = [];
  timed.forEach(function (x) { var c = 0; while (cols[c] && cols[c] > x.at) c++; cols[c] = x.at + x.dur; x.col = c; });
  timed.forEach(function (x) { x.n = 1 + Math.max.apply(null, timed.filter(function (y) { return y.at < x.at + x.dur && x.at < y.at + y.dur; }).map(function (y) { return y.col; })); });
  timed.forEach(function (x) {
    var t = x.t, blk = todoEl("div", "td-tl-blk" + (x.I.done ? " done" : "") + (x.dur <= 30 ? " short" : "")), ty = todoType(t);
    blk.style.top = ((x.at - from) * TODO_PXM) + "px"; blk.style.height = Math.max(18, x.dur * TODO_PXM - 2) + "px";
    blk.style.left = "calc(64px + (100% - 72px) * " + (x.col / x.n) + ")"; blk.style.width = "calc((100% - 72px) / " + x.n + " - 3px)";
    blk.style.background = todoGroupColor(t.group);
    blk.appendChild(todoEl("b", "", (x.I.done ? "✓ " : "") + (ty ? ty.i + " " : "") + x.I.title));
    blk.appendChild(todoEl("small", "", todoHM12(todoM2HM(x.at % (24 * 60))) + " – " + todoHM12(todoM2HM((x.at + x.dur) % (24 * 60))) + " · " + todoMins(x.dur)));
    blk.title = x.I.title + "\nDrag to move · drag the bottom edge to change how long · click to change the time";
    blk.appendChild(todoEl("i", "td-tl-grip"));
    todoTlDrag(blk, t, day, x.at, x.dur);
    body.appendChild(blk);
  });
  var yToM = function (ev) { var r = body.getBoundingClientRect(); return from + Math.round((ev.clientY - r.top) / TODO_PXM / 15) * 15; };
  body.addEventListener("click", function (ev) { if (ev.target !== body && !ev.target.classList.contains("td-tl-hr") && !ev.target.classList.contains("td-tl-half")) return; todoSlotNew(day, todoM2HM(yToM(ev) % (24 * 60))); });
  body.addEventListener("dragover", function (ev) { ev.preventDefault(); body.classList.add("over"); });
  body.addEventListener("dragleave", function () { body.classList.remove("over"); });
  body.addEventListener("drop", function (ev) {
    ev.preventDefault(); body.classList.remove("over");
    var k = ""; try { k = ev.dataTransfer.getData("text/plain"); } catch (_) { }
    if (k.indexOf("todo-task:") !== 0) return;
    var t = TODO.planner.tasks.find(function (x) { return x.id === k.slice(10); }); if (!t) return;
    var sl = todoSlot(t, day);
    todoSetSlot(t, day, todoM2HM(yToM(ev) % (24 * 60)), sl ? sl.dur : (todoType(t) ? todoType(t).m : 60)); todoSave();
  });
  wrap.appendChild(body);
  return wrap;
}
// drag a block up / down (15-minute steps), its bottom edge to change how long it takes
function todoTlDrag(blk, t, day, at0, dur0) {
  blk.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    var r = blk.getBoundingClientRect(), resize = e.clientY > r.bottom - 8, sy = e.clientY, moved = false, dm = 0;
    blk.setPointerCapture(e.pointerId);
    var mv = function (ev) {
      var dy = ev.clientY - sy; if (!moved && Math.abs(dy) < 4) return;
      moved = true; blk.classList.add("drag");
      dm = Math.round(dy / TODO_PXM / 15) * 15;
      if (resize) blk.style.height = Math.max(13, (dur0 + dm) * TODO_PXM - 2) + "px";
      else blk.style.transform = "translateY(" + (dm * TODO_PXM) + "px)";
    };
    var up = function () {
      blk.removeEventListener("pointermove", mv); blk.removeEventListener("pointerup", up); blk.classList.remove("drag");
      if (!moved) { todoSlotDialog(t, day); return; }
      if (!dm) { renderAll(); return; }
      if (resize) todoSetSlot(t, day, todoM2HM(at0 % (24 * 60)), Math.max(15, dur0 + dm));
      else todoSetSlot(t, day, todoM2HM((at0 + dm) % (24 * 60)), dur0);
      todoSave();
    };
    blk.addEventListener("pointermove", mv); blk.addEventListener("pointerup", up);
  });
}

/* ---------- ⏰ wake up · 🌙 go to bed: the two clocks on the Day view ---------- */
function todoHMm(v) { var p = String(v || "").split(":"); return Number(p[0]) * 60 + Number(p[1] || 0); }
function todoHM12(v) { var m = todoHMm(v), h = Math.floor(m / 60), x = m % 60; return (h % 12 || 12) + ":" + String(x).padStart(2, "0") + (h < 12 ? " AM" : " PM"); }
function todoMins(m) { m = Math.max(0, Math.round(m)); var h = Math.floor(m / 60), x = m % 60; return (h ? h + "h " : "") + (x || !h ? x + "m" : "").trim(); }
function todoNowHM() { var d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
// bedtime minutes on a scale where 1 AM is 25:00, so late nights compare right
function todoBedM(v) { var m = todoHMm(v); return m < 5 * 60 ? m + 24 * 60 : m; }
function todoVs(actual, target, bed) {
  var d = bed ? todoBedM(actual) - todoBedM(target) : todoHMm(actual) - todoHMm(target);
  return Math.abs(d) <= 10 ? { t: "on time ✓", c: "ok" } : d > 0 ? { t: todoMins(d) + " late", c: "late" } : { t: todoMins(-d) + " early", c: "ok" };
}
function todoSlept(day) {   // last night: bedtime logged on the day before → wake-up on this day
  var w = (TODO.sleepLog[day] || {}).wake, b = (TODO.sleepLog[todoAddDays(day, -1)] || {}).sleep;
  if (!w || !b) return "";
  return todoMins(todoHMm(w) + 24 * 60 - todoBedM(b));
}
function todoClockFace(v) {
  var m = todoHMm(v), h = (m / 60) % 12, a1 = h * 30, a2 = (m % 60) * 6;
  var hand = function (a, len, w) { var r = a * Math.PI / 180; return '<line x1="18" y1="18" x2="' + (18 + len * Math.sin(r)).toFixed(1) + '" y2="' + (18 - len * Math.cos(r)).toFixed(1) + '" stroke-width="' + w + '" stroke-linecap="round"/>'; };
  var ticks = ""; for (var i = 0; i < 12; i++) { var r = i * 30 * Math.PI / 180; ticks += '<line x1="' + (18 + 13.5 * Math.sin(r)).toFixed(1) + '" y1="' + (18 - 13.5 * Math.cos(r)).toFixed(1) + '" x2="' + (18 + 15.5 * Math.sin(r)).toFixed(1) + '" y2="' + (18 - 15.5 * Math.cos(r)).toFixed(1) + '" stroke-width="' + (i % 3 ? 0.8 : 1.6) + '"/>'; }
  return '<svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"><circle cx="18" cy="18" r="17" class="td-clk-dial"/><g class="td-clk-hands">' + ticks + hand(a1, 8, 2.4) + hand(a2, 12, 1.6) + '</g><circle cx="18" cy="18" r="1.6" class="td-clk-pin"/></svg>';
}
// the live line: awake for … / … till bed (kept fresh by a timer while the page is open)
function todoClockLive(el) {
  var now = todoNowHM(), k = el.dataset.k, at = el.dataset.at, m;
  if (k === "awake") { m = todoHMm(now) - todoHMm(at); el.textContent = m >= 0 ? "awake for " + todoMins(m) : ""; return; }
  m = todoBedM(at) - todoBedM(now);
  el.textContent = m >= 0 ? todoMins(m) + " till bed" : "bedtime was " + todoMins(-m) + " ago";
  el.className = "td-clk-live " + (m < 0 ? "late" : m <= 30 ? "soon" : "");
}
setInterval(function () { document.querySelectorAll(".td-clk-live").forEach(todoClockLive); }, 30000);
function todoClock(kind, day) {
  var wake = kind === "wake", today = todoToday(), target = TODO.clock[kind];
  var logDay = day, logged = (TODO.sleepLog[day] || {})[kind];
  var box = todoEl("div", "td-clk " + kind + (logged ? " done" : ""));
  var face = todoEl("div", "td-clk-face"); face.innerHTML = todoClockFace(logged || (day === today && !wake ? todoNowHM() : target));
  box.appendChild(face);
  var mid = todoEl("div", "td-clk-mid");
  var top = todoEl("div", "td-clk-top");
  top.appendChild(todoEl("b", "", wake ? "⏰ Wake up" : "🌙 Go to bed"));
  var tg = todoEl("label", "td-clk-tgt"); tg.appendChild(todoEl("span", "", "target"));
  var ti = todoEl("input"); ti.type = "time"; ti.value = target; ti.title = "Change the target";
  ti.onchange = function () { if (/^\d{2}:\d{2}$/.test(ti.value)) { TODO.clock[kind] = ti.value; todoSave(); } };
  tg.appendChild(ti); top.appendChild(tg);
  mid.appendChild(top);
  var st = todoEl("div", "td-clk-st");
  if (logged) {
    var vs = todoVs(logged, target, !wake);
    st.appendChild(todoEl("span", "", (wake ? "Woke up " : "Went to bed ") + todoHM12(logged)));
    st.appendChild(todoEl("span", "td-clk-vs " + vs.c, vs.t));
    if (wake && todoSlept(day)) st.appendChild(todoEl("span", "", "slept " + todoSlept(day)));
    if (wake && day === today && !(TODO.sleepLog[day] || {}).sleep) { var lv = todoEl("span", "td-clk-live"); lv.dataset.k = "awake"; lv.dataset.at = logged; todoClockLive(lv); st.appendChild(lv); }
  } else if (day === today) {
    if (wake) st.appendChild(todoEl("span", "td-clk-muted", "When did you get up? Log it now or type the time."));
    else { var lb = todoEl("span", "td-clk-live"); lb.dataset.k = "bed"; lb.dataset.at = target; todoClockLive(lb); st.appendChild(lb); }
  } else st.appendChild(todoEl("span", "td-clk-muted", day < today ? "Not logged" : "—"));
  mid.appendChild(st);
  box.appendChild(mid);
  var acts = todoEl("div", "td-clk-acts");
  var put = function (v) {
    var d = logDay;
    if (!wake && v && todoHMm(v) < 5 * 60 && d === today && todoHMm(todoNowHM()) < 5 * 60) d = todoAddDays(d, -1);   // after midnight: last night's bedtime
    var L = TODO.sleepLog[d] = TODO.sleepLog[d] || {};
    if (v) L[kind] = v; else delete L[kind];
    if (!Object.keys(L).length) delete TODO.sleepLog[d];
    todoSave();
  };
  if (!logged && day === today) {
    var now = todoEl("button", "btn save td-clk-now", wake ? "✓ I'm up" : "✓ Going to bed");
    now.onclick = function () { put(todoNowHM()); };
    acts.appendChild(now);
  }
  if (day <= today) {
    var ed = todoEl("button", "td-act", logged ? "✎" : "✎ Time…"); ed.title = logged ? "Change or clear the time" : "Type the time";
    ed.onclick = function () {
      rmlModal(wake ? "⏰ When did you wake up?" : "🌙 When did you go to bed?", [{ k: "t", label: "Time", type: "time", value: logged || todoNowHM() }], function (v) {
        if (!/^\d{2}:\d{2}$/.test(v.t || "")) { toast("Pick a time"); return false; }
        put(v.t);
      }, { sub: day === today ? "Today" : fmtD(day), extra: logged ? [["Clear", "Remove this time", function () { put(""); }, true]] : [] });
    };
    acts.appendChild(ed);
  }
  box.appendChild(acts);
  return box;
}

/* ---------- 💭 thoughts warehouse ---------- */
function todoIdeaKindOf(k) { return TODO_IDEA_KINDS.find(function (x) { return x[0] === k; }) || TODO_IDEA_KINDS[0]; }
function todoLocalDay(iso) { var d = new Date(iso); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function todoIdeaTime(iso) { var d = new Date(iso); return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }); }
function todoIdeaPlan(x) {
  var groups = TODO.planner.groups;
  var put = function (gid) {
    var title = x.text.split("\n")[0].replace(x.kind === "list" ? TODO_LIST_DONE : "", "").slice(0, 140), t0 = todoToday();
    var t = todoNewTask(title, gid, t0, todoIsLog(gid) ? t0 : todoAddDays(t0, 6));
    if (x.text.length > title.length) t.note = x.text;
    x.task = t.id; todoSave(); toast("Put on My plan — “" + todoGroup(gid).name + "”");
  };
  if (groups.length === 1) { put(groups[0].id); return; }
  openChoice("Which group on My plan?", groups.map(function (g) { return { label: g.name + (g.kind === "log" ? " (ongoing log)" : ""), value: g.id }; }), put);
}
// where the ideas I'm looking at live: my private list (saved with my plan) or Our To-do's shared one
function todoIdeaStore() {
  if (todoIdeaScope === "shared" && OUR.circle) return {
    shared: true, list: OUR.ideas,
    add: todoSharedIdeaAdd, put: todoSharedIdeaPut, del: todoSharedIdeaDel,
    canDel: function (x) { var me = (currentUser() || {}).id; return x.author === me || OUR.circle.owner_id === me; },
  };
  return {
    shared: false, list: TODO.ideas,
    add: function (x) { TODO.ideas.unshift(x); todoSave(); },
    put: function () { todoSave(); },
    del: function (x) { TODO.ideas = TODO.ideas.filter(function (y) { return y !== x; }); todoSave(); },
    canDel: function () { return true; },
  };
}
/* ☑️ List: one thing per line; a ticked one starts with "✓ ". Being plain text, it also reads well if the
   thought is changed to another kind, and the shared list needs nothing new in the database. */
var TODO_LIST_DONE = /^\s*✓\s*/;
function todoListItems(text) {
  return String(text || "").split("\n").map(function (l) {
    var done = TODO_LIST_DONE.test(l);
    return { t: l.replace(TODO_LIST_DONE, "").replace(/^\s*[-•*]\s+/, "").trim(), done: done };   // a pasted "- milk" is just "milk"
  }).filter(function (i) { return i.t; });
}
function todoListText(items) { return items.map(function (i) { return (i.done ? "✓ " : "") + i.t; }).join("\n"); }
function todoListTick(n, t, done) {   // the same line again, even if lines were added or removed above it meanwhile
  return function (items) { var i = items[n] && items[n].t === t ? items[n] : items.find(function (y) { return y.t === t; }); if (i) i.done = done; };
}
function todoListAdd(text) { var add = todoListItems(text); return function (items) { add.forEach(function (i) { items.push(i); }); }; }
// change a list's lines: at once on screen; a shared one is then changed in its newest saved copy, so ticks made by both of us stay
function todoListChange(x, change) {
  var apply = function (text) { var items = todoListItems(text); change(items); return todoListText(items); }, ST = todoIdeaStore();
  x.text = apply(x.text);
  if (ST.shared) { renderAll(); todoSharedListSave(x.id, apply); } else ST.put(x);
}
// Enter in a list goes to the next line; Enter on an empty last line keeps it
function todoListEnter(ev, box, keep) {
  if (box.selectionStart < box.value.length || !/(^|\n)[ \t]*$/.test(box.value)) return;
  ev.preventDefault(); if (box.value.trim()) keep();
}
function todoListBody(x) {
  var box = todoEl("div", "td-list");
  todoListItems(x.text).forEach(function (i, n) {
    var l = todoEl("label", "td-list-i" + (i.done ? " done" : "")), cb = todoEl("input"); cb.type = "checkbox"; cb.checked = i.done;
    cb.onchange = function () { todoListChange(x, todoListTick(n, i.t, cb.checked)); };
    l.append(cb, todoEl("span", "", i.t)); box.appendChild(l);
  });
  var add = todoEl("input", "td-list-add"), key = "list:" + x.id; add.type = "text"; add.placeholder = "＋ Add to this list…"; add.dataset.nodictate = "1";
  add.onkeydown = function (ev) {
    if (ev.key === "Escape") { add.value = ""; add.blur(); return; }
    if (ev.key !== "Enter" || ev.isComposing || !add.value.trim()) return;
    todoQuickFocus = { key: key, until: Date.now() + 2000 };
    todoListChange(x, todoListAdd(add.value));
  };
  if (todoQuickFocus && todoQuickFocus.key === key && Date.now() < todoQuickFocus.until) setTimeout(function () { add.focus(); }, 0);
  box.appendChild(add);
  return box;
}
function todoIdeaItem(x) {
  var K = todoIdeaKindOf(x.kind), ST = todoIdeaStore();
  var row = todoEl("div", "td-idea" + (x.pin ? " pin" : "") + (x.solved ? " solved" : ""));
  row.appendChild(todoEl("span", "td-idea-k", K[1])).title = K[2];
  var body = todoEl("div", "td-idea-b");
  if (todoIdeaEdit === x.id) {
    var ta = todoEl("textarea", "td-idea-in"); ta.dataset.plain = "1"; ta.value = x.text; ta.rows = Math.min(8, x.text.split("\n").length + 1);
    var isList = x.kind === "list"; if (isList) ta.title = "One thing per line — ✓ in front means done";
    var done = function () { var v = isList ? todoListText(todoListItems(ta.value)) : ta.value.trim(); if (v) x.text = v; todoIdeaEdit = null; ST.put(x); };
    ta.onkeydown = function (ev) { if (isList && ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) todoListEnter(ev, ta, done); else if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); done(); } else if (ev.key === "Escape") { todoIdeaEdit = null; renderAll(); } };
    body.appendChild(ta);
    var bt = todoEl("div", "td-idea-acts on"), sv = todoEl("button", "td-act", "Save"), cn = todoEl("button", "td-act", "Cancel");
    sv.onclick = done; cn.onclick = function () { todoIdeaEdit = null; renderAll(); };
    bt.append(sv, cn); body.appendChild(bt);
    setTimeout(function () { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 0);
    row.appendChild(body); return row;
  }
  body.appendChild(x.kind === "list" ? todoListBody(x) : todoEl("div", "td-idea-t", x.text));
  var meta = todoEl("div", "td-idea-m");
  meta.appendChild(todoEl("span", "", todoIdeaTime(x.at)));
  if (ST.shared) meta.appendChild(todoEl("span", "td-idea-by", "✍ " + todoUserName(x.author)));
  if (x.task && TODO.planner.tasks.some(function (t) { return t.id === x.task; })) meta.appendChild(todoEl("span", "td-idea-on", "🗓 on My plan"));
  if (x.kind === "list") { var li = todoListItems(x.text); meta.appendChild(todoEl("span", "", li.filter(function (i) { return i.done; }).length + "/" + li.length + " done")); }
  var nAgain = (x.again || []).length;
  if (nAgain) meta.appendChild(todoEl("span", "td-idea-again", "🔁 came up " + (nAgain + 1) + " times · last " + fmtD(todoLocalDay(x.again[x.again.length - 1]))));
  if (x.solved) meta.appendChild(todoEl("span", "td-idea-on", "✔ Solved " + fmtD(todoLocalDay(x.solved))));
  body.appendChild(meta);
  var acts = todoEl("div", "td-idea-acts");
  var mk = function (txt, tip, fn, cls) { var b = todoEl("button", "td-act" + (cls ? " " + cls : ""), txt); b.title = tip; b.onclick = function (ev) { ev.stopPropagation(); fn(); }; acts.appendChild(b); };
  mk(x.pin ? "📌 Unpin" : "📌 Pin", x.pin ? "Take it off the top" : "Keep it at the top", function () { if (x.pin) delete x.pin; else x.pin = true; ST.put(x); });
  mk("✎ Edit", "Change the words", function () { todoIdeaEdit = x.id; renderAll(); });
  if (x.kind === "recurring" && !x.solved) mk("🔁 Again", "It came up once more — log today", function () { x.again = (x.again || []).concat(new Date().toISOString()); ST.put(x); toast("Logged — it's come up " + (x.again.length + 1) + " times"); });
  if (TODO_IDEA_SOLVABLE.indexOf(x.kind) >= 0) mk(x.solved ? "↺ Reopen" : "✔ Solved", x.solved ? "It's back — not solved after all" : "It's settled now", function () { if (x.solved) { delete x.solved; if (x.kind === "recurring") x.again = (x.again || []).concat(new Date().toISOString()); } else x.solved = new Date().toISOString(); ST.put(x); });
  mk("Kind…", "Idea, imagination, question, note, list, contention or recurring issue", function () {
    openChoice("What kind is it?", TODO_IDEA_KINDS.map(function (k) { return { label: k[1] + " " + k[2], value: k[0] }; }), function (k) { x.kind = k; ST.put(x); });
  });
  if (!(x.task && TODO.planner.tasks.some(function (t) { return t.id === x.task; }))) mk("→ Plan it", "Put it on My plan as a task", function () { todoIdeaPlan(x); });
  if (ST.canDel(x)) mk("Delete", "Delete it for good" + (ST.shared ? " — for everyone in Our To-do" : ""), function () { if (!confirm("Delete this " + K[2].toLowerCase() + "?")) return; ST.del(x); }, "danger");
  meta.appendChild(acts);   // the buttons sit on the time line, shown on hover
  row.appendChild(body);
  return row;
}
function todoIdeas() {
  var box = todoEl("div", "td-ideas"), ST = todoIdeaStore();
  // 🔒 only me · 👥 shared with the people in Our To-do
  if (OUR.circle) {
    var sc = todoEl("div", "td-idea-scope"), seg0 = todoEl("span", "rmg-seg");
    [["shared", "👥 Shared — " + todoFirstName((currentUser() || {}).id) + " & " + todoCircleNames()], ["mine", "🔒 Only " + todoFirstName(todoOwnerId())]].forEach(function (k) {
      var b = todoEl("button", todoIdeaScope === k[0] ? "on" : "", k[1]);
      b.onclick = function () { if (todoIdeaScope === k[0]) return; todoIdeaScope = k[0]; todoIdeaFilter = ""; if (k[0] === "shared") todoSharedIdeasLoad(); renderAll(); };
      seg0.appendChild(b);
    });
    sc.appendChild(seg0);
    if (ST.shared) sc.appendChild(todoEl("span", "hint", "The same list in both your Thoughts warehouses — you both see and add to it."));
    box.appendChild(sc);
  }
  // write box: pick a kind, type (or speak), Enter keeps it
  var cap = todoEl("div", "td-idea-cap");
  var kinds = todoEl("div", "td-idea-kinds");
  TODO_IDEA_KINDS.forEach(function (k) {
    var b = todoEl("button", "td-idea-kind" + (todoIdeaKind === k[0] ? " on" : ""), k[1] + " " + k[2]);
    b.onclick = function () { todoIdeaKind = k[0]; kinds.querySelectorAll(".td-idea-kind").forEach(function (z) { z.classList.toggle("on", z === b); }); hint(); inp.focus(); };
    kinds.appendChild(b);
  });
  cap.appendChild(kinds);
  var inp = todoEl("textarea", "td-idea-in"); inp.rows = 2; inp.dataset.plain = "1";   // plain text, no rich-text toolbar
  var hint = function () {
    inp.placeholder = todoIdeaKind === "list" ? "One thing per line… (Enter for the next one, Enter twice to keep the list)" : "Write anything that comes to mind… (Enter to keep it, Shift+Enter for a new line)";
    inp.rows = todoIdeaKind === "list" ? Math.max(2, Math.min(12, inp.value.split("\n").length)) : 2;
  };
  inp.value = todoIdeaDraft; hint();
  inp.oninput = function () { todoIdeaDraft = inp.value; hint(); };
  var keep = function () {
    var v = todoIdeaKind === "list" ? todoListText(todoListItems(inp.value)) : inp.value.trim(); if (!v) return;
    todoIdeaDraft = ""; inp.value = "";
    todoQuickFocus = { key: "ideas", until: Date.now() + 2000 };
    ST.add({ id: todoId(), text: v, kind: todoIdeaKind, at: new Date().toISOString() });
  };
  inp.onkeydown = function (ev) { if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { if (todoIdeaKind === "list") { todoListEnter(ev, inp, keep); return; } ev.preventDefault(); keep(); } };
  var row = todoEl("div", "td-idea-caprow"); row.appendChild(inp);
  var go = todoEl("button", "btn save", "Keep it"); go.onclick = keep; row.appendChild(go);
  cap.appendChild(row);
  box.appendChild(cap);
  if (todoQuickFocus && todoQuickFocus.key === "ideas" && Date.now() < todoQuickFocus.until) setTimeout(function () { inp.focus(); }, 0);
  // filter: all / by kind, and search
  var bar = todoEl("div", "td-idea-bar");
  var seg = todoEl("span", "rmg-seg");
  [["", "", "All"]].concat(TODO_IDEA_KINDS).forEach(function (k) {
    var n = ST.list.filter(function (x) { return !k[0] || (x.kind || "idea") === k[0]; }).length;
    var b = todoEl("button", todoIdeaFilter === k[0] ? "on" : "", (k[1] ? k[1] + " " : "") + k[2] + (n ? " " + n : ""));
    b.onclick = function () { todoIdeaFilter = k[0]; renderAll(); };
    seg.appendChild(b);
  });
  bar.appendChild(seg);
  var q = todoEl("input", "td-idea-q"); q.type = "search"; q.placeholder = "Search…"; q.value = todoIdeaQ; q.dataset.nodictate = "1";
  q.oninput = function () { todoIdeaQ = q.value; var pos = q.selectionStart; renderAll(); var q2 = document.querySelector(".td-idea-q"); if (q2) { q2.focus(); try { q2.setSelectionRange(pos, pos); } catch (_) { } } };
  bar.appendChild(q);
  box.appendChild(bar);
  // the list: pinned first, then by day, newest first
  var s = todoIdeaQ.trim().toLowerCase();
  var list = ST.list.filter(function (x) { return (!todoIdeaFilter || (x.kind || "idea") === todoIdeaFilter) && (!s || x.text.toLowerCase().indexOf(s) >= 0); })
    .sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
  if (!list.length) { box.appendChild(todoEl("div", "td-idea-empty", ST.list.length ? "Nothing matches." : ST.shared ? "Nothing shared yet. Write an idea here and everyone in Our To-do sees it." : "Nothing here yet. Everything you'd post in the WhatsApp group — write it here instead. Only you see it.")); return box; }
  var sec = function (title, items) {
    if (!items.length) return;
    var g = todoEl("div", "td-idea-day");
    g.appendChild(todoEl("div", "td-idea-dh", title));
    items.forEach(function (x) { g.appendChild(todoIdeaItem(x)); });
    box.appendChild(g);
  };
  sec("📌 Pinned", list.filter(function (x) { return x.pin; }));
  var t0 = todoToday(), y0 = todoAddDays(t0, -1), byDay = {}, order = [];
  list.filter(function (x) { return !x.pin; }).forEach(function (x) { var d = todoLocalDay(x.at); if (!byDay[d]) { byDay[d] = []; order.push(d); } byDay[d].push(x); });
  order.forEach(function (d) { sec(d === t0 ? "Today" : d === y0 ? "Yesterday" : new Date(d + "T00:00:00Z").toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" }) + " " + fmtD(d), byDay[d]); });
  return box;
}

/* ---------- 🛕 Temple: the gods I pray to, and why — small circles on the plan, each person their own ----------
   Empty until set up ("＋ Set up your temple": the four below, or empty to add your own). Each:
   { id, name, why, photo } in TODO.temple. Hover a circle to read why; click it to change the name, the
   words, upload a photo (kept small, as a data URL, in the row) or remove it; ＋ adds another. */
var TODO_TEMPLE = [
  { id: "krishna", name: "Krishna Ji", sym: "🪈", bg: "linear-gradient(135deg,#1E3A8A,#2563EB)",
    why: "For the wisdom of the Gita — do my work fully and let go of the result." },
  { id: "laxmi", name: "Laxmi Ji", sym: "🪷", bg: "linear-gradient(135deg,#BE123C,#F59E0B)",
    why: "For prosperity earned honestly, and the sense to use it well for my family, team and country." },
  { id: "bajrang", name: "Bajrang Bali", sym: "🚩", bg: "linear-gradient(135deg,#C2410C,#F97316)",
    why: "For strength, courage and selfless service — to stay fearless when things get hard." },
  { id: "saraswati", name: "Saraswati Mata", sym: "🦢", bg: "linear-gradient(135deg,#CA8A04,#FDE68A)",
    why: "For knowledge, clear thinking and the right words — to keep learning every day." },
];
// each person sets up their own temple (empty until they do): any gods, in their own words
function todoTempleNorm(v) {
  return (Array.isArray(v) ? v : []).filter(function (x) { return x && x.id && x.name; }).map(function (x) {
    return { id: String(x.id), name: String(x.name), why: String(x.why || ""), photo: typeof x.photo === "string" && x.photo.indexOf("data:image/") === 0 ? x.photo : "" };
  });
}
function todoTempleDef(id) { return TODO_TEMPLE.find(function (g) { return g.id === id; }) || { sym: "🙏", bg: "linear-gradient(135deg,#B45309,#F59E0B)", name: "" }; }
// a picked photo → a small square JPEG (centre crop), so the row stays light
function todoPhotoSquare(file, size, done) {
  var rd = new FileReader();
  rd.onload = function () {
    var im = new Image();
    im.onload = function () {
      var s = Math.min(im.width, im.height), c = document.createElement("canvas");
      c.width = c.height = size;
      c.getContext("2d").drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, size, size);
      done(c.toDataURL("image/jpeg", 0.85));
    };
    im.onerror = function () { toast("Couldn't read that image"); };
    im.src = rd.result;
  };
  rd.readAsDataURL(file);
}
function todoTempleFace(x, el) {
  var g = todoTempleDef(x.id);
  el.innerHTML = "";
  if (x.photo) { var im = todoEl("img"); im.src = x.photo; im.alt = x.name; el.appendChild(im); el.style.background = ""; }
  else { el.textContent = g.sym; el.style.background = g.bg; }
}
function todoTempleEdit(x, isNew) {
  var name, why, photo = x.photo, face;
  todoDialog(isNew ? "🛕 Add to my temple" : "🛕 " + x.name, function (body) {
    var pr = todoEl("div", "td-temple-ed");
    face = todoEl("div", "td-temple-c big"); todoTempleFace(x, face); pr.appendChild(face);
    var acts = todoEl("div", "td-temple-edacts");
    var file = todoEl("input"); file.type = "file"; file.accept = "image/*"; file.style.display = "none";
    var up = todoEl("button", "btn", x.photo ? "Change photo" : "Upload photo"); up.type = "button"; up.onclick = function () { file.click(); };
    var rm = todoEl("button", "btn", "Remove photo"); rm.type = "button"; rm.style.display = x.photo ? "" : "none";
    file.onchange = function () { var f = file.files && file.files[0]; if (!f) return; todoPhotoSquare(f, 240, function (url) { photo = url; todoTempleFace({ id: x.id, name: x.name, photo: url }, face); rm.style.display = ""; up.textContent = "Change photo"; }); };
    rm.onclick = function () { photo = ""; todoTempleFace({ id: x.id, name: x.name, photo: "" }, face); rm.style.display = "none"; up.textContent = "Upload photo"; };
    acts.append(up, rm, file); pr.appendChild(acts);
    body.appendChild(pr);
    name = todoEl("input"); name.value = x.name;
    why = todoEl("textarea"); why.rows = 3; why.value = x.why; why.dataset.plain = "1";
    name.placeholder = "e.g. Shiv Ji, Durga Maa, Guru Nanak Dev Ji";
    body.append(todoField("Name", name), todoField("Why I pray to them", why));
    if (!isNew) {
      var del = todoEl("button", "td-act danger", "Remove from my temple"); del.type = "button";
      del.onclick = function () {
        if (!confirm("Remove " + x.name + " from your temple?")) return;
        TODO.temple = TODO.temple.filter(function (y) { return y !== x; });
        var ov = del.closest(".overlay"); if (ov) ov.remove();
        todoSave();
      };
      body.appendChild(del);
    }
  }, function () {
    var nm = name.value.trim(); if (!nm) return "Write a name.";
    x.name = nm; x.why = why.value.trim(); x.photo = photo || "";
    if (isNew) TODO.temple.push(x);
  });
}
// not set up yet: one line to start it — with the four I'd suggest, or empty to add my own
function todoTempleSetup() {
  var a = todoEl("button", "td-phase-add td-temple-add", "🛕 ＋ Set up your temple — the gods you pray to, and why");
  a.onclick = function () {
    openChoice("Set up your temple", [
      { label: "🪈🪷🚩🦢 Start with Krishna Ji, Laxmi Ji, Bajrang Bali and Saraswati Mata", value: "four" },
      { label: "🙏 Start empty — I'll add my own", value: "own" },
    ], function (k) {
      if (k === "four") { TODO.temple = TODO_TEMPLE.map(function (g) { return { id: g.id, name: g.name, why: g.why, photo: "" }; }); todoSave(); }
      else todoTempleEdit({ id: todoId(), name: "", why: "", photo: "" }, true);
    });
  };
  return a;
}
function todoTemple() {
  if (!TODO.temple.length) return todoTempleSetup();
  var box = todoEl("section", "td-temple");
  box.appendChild(todoEl("span", "td-temple-l", "🛕 Temple"));
  TODO.temple.forEach(function (x) {
    var it = todoEl("button", "td-temple-i"); it.type = "button";
    var c = todoEl("span", "td-temple-c"); todoTempleFace(x, c); it.appendChild(c);
    it.appendChild(todoEl("span", "td-temple-n", x.name));
    var tip = todoEl("span", "td-temple-tip");
    tip.appendChild(todoEl("b", "", "🙏 " + x.name));
    tip.appendChild(todoEl("span", "", x.why || "Click to write why you pray to them."));
    it.appendChild(tip);
    it.setAttribute("aria-label", x.name + (x.why ? " — " + x.why : ""));
    it.onclick = function () { todoTempleEdit(x); };
    box.appendChild(it);
  });
  var add = todoEl("button", "td-temple-i td-temple-plus"); add.type = "button"; add.title = "Add to my temple";
  add.append(todoEl("span", "td-temple-c", "＋"), todoEl("span", "td-temple-n", "Add"));
  add.onclick = function () { todoTempleEdit({ id: todoId(), name: "", why: "", photo: "" }, true); };
  box.appendChild(add);
  box.appendChild(todoPrayBtn());
  return box;
}
/* 🪔 prayer time: 10 minutes, a soft bell at the start and the end; the day it's done goes in TODO.prayLog
   ({ "YYYY-MM-DD": minutes }). The end time is kept in this browser, so a reload doesn't stop it. */
var TODO_PRAY_MIN = 10;
function todoPrayKey() { return "cf-pray-" + ((currentUser() || {}).id || "anon"); }
function todoPrayUntil() { try { return Number(localStorage.getItem(todoPrayKey())) || 0; } catch (_) { return 0; } }
function todoPraySet(t) { try { if (t) localStorage.setItem(todoPrayKey(), String(t)); else localStorage.removeItem(todoPrayKey()); } catch (_) { } }
function todoBell() {
  try {
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    var ac = new A(), t0 = ac.currentTime;
    [[528, 0], [792, 0.02], [1056, 0.04]].forEach(function (f) {   // a small temple bell: a few tones fading out
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = f[0];
      g.gain.setValueAtTime(0.0001, t0 + f[1]); g.gain.exponentialRampToValueAtTime(0.18, t0 + f[1] + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + f[1] + 3.5);
      o.connect(g); g.connect(ac.destination); o.start(t0 + f[1]); o.stop(t0 + f[1] + 3.6);
    });
    setTimeout(function () { try { ac.close(); } catch (_) { } }, 4000);
  } catch (_) { }
}
function todoPrayLeft() { return Math.max(0, todoPrayUntil() - Date.now()); }
function todoPrayFmt(ms) { var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
function todoPrayBtn() {
  var wrap = todoEl("div", "td-pray"), left = todoPrayLeft();
  if (left > 0) {
    wrap.classList.add("on");
    var t = todoEl("span", "td-pray-t", "🪔 " + todoPrayFmt(left));
    t.title = "Prayer time — " + TODO_PRAY_MIN + " minutes";
    var bar = todoEl("span", "td-pray-bar"), fill = todoEl("i"); fill.style.width = (100 - left / (TODO_PRAY_MIN * 600)) + "%"; bar.appendChild(fill);
    var st = todoEl("button", "td-act", "Stop"); st.title = "End prayer time now";
    st.onclick = function () { todoPraySet(0); renderAll(); };
    wrap.append(t, bar, st);
    return wrap;
  }
  var b = todoEl("button", "td-pray-go", "🪔 Start prayer · " + TODO_PRAY_MIN + " min");
  b.title = "Ten quiet minutes — a bell at the start and at the end";
  b.onclick = function () { todoPraySet(Date.now() + TODO_PRAY_MIN * 60000); todoBell(); renderAll(); };
  wrap.appendChild(b);
  if (TODO.prayLog[todoToday()]) wrap.appendChild(todoEl("span", "td-pray-done", "🙏 prayed today"));
  return wrap;
}
setInterval(function () {
  var until = todoPrayUntil(); if (!until) return;
  var left = until - Date.now();
  if (left > 0) {
    var t = document.querySelector(".td-pray-t"); if (t) t.textContent = "🪔 " + todoPrayFmt(left);
    var f = document.querySelector(".td-pray-bar i"); if (f) f.style.width = (100 - left / (TODO_PRAY_MIN * 600)) + "%";
    return;
  }
  todoPraySet(0); todoBell();
  toast("🙏 Prayer time complete");
  if (TODO.loaded && !todoPeek) { var d = todoToday(); TODO.prayLog[d] = (TODO.prayLog[d] || 0) + TODO_PRAY_MIN; todoSave(); }   // todoSave redraws
  else renderAll();
}, 1000);

/* ---------- the phase banner: what this stretch of days is about ("Next 21 days — slow, focused work") ---------- */
function todoPhaseEdit() {
  var P = TODO.phase || {}, txt, note, until;
  todoDialog("🏷 Phase banner", function (body) {
    body.appendChild(todoEl("p", "hint", "A line that sits on top of My plan — the phase you're in and till when."));
    txt = todoEl("input"); txt.value = P.text || ""; txt.placeholder = "e.g. Slow and focused work — Go Slow phase";
    note = todoEl("textarea"); note.rows = 2; note.value = P.note || ""; note.dataset.plain = "1"; note.placeholder = "Anything else to remind yourself (optional)";
    until = todoEl("input"); until.type = "date"; until.value = P.until || todoAddDays(todoToday(), 21);
    body.appendChild(todoField("Banner", txt));
    body.appendChild(todoField("Note", note));
    body.appendChild(todoField("Till", until));
    setTimeout(function () { txt.focus(); }, 30);
  }, function () {
    var t = txt.value.trim();
    if (!t) { TODO.phase = null; renderAll(); return; }   // empty = no banner
    TODO.phase = { text: t, note: note.value.trim(), until: todoISO(until.value) };
    renderAll();
  });
}
function todoPhaseBanner() {
  var P = TODO.phase;
  if (!P) {
    var a = todoEl("button", "td-phase-add", "🏷 ＋ Add a phase banner — e.g. “Next 21 days: slow, focused work”");
    a.onclick = todoPhaseEdit;
    return a;
  }
  var b = todoEl("section", "td-phase"), tx = todoEl("div", "td-phase-tx");
  tx.appendChild(todoEl("div", "td-phase-t", P.text));
  if (P.note) tx.appendChild(todoEl("div", "td-phase-n", P.note));
  b.appendChild(tx);
  if (P.until) {
    var left = dNum(P.until) - dNum(todoToday());
    b.appendChild(todoEl("div", "td-phase-d" + (left < 0 ? " over" : ""),
      left < 0 ? "ended " + fmtD(P.until) : left === 0 ? "last day · today" : left + (left === 1 ? " day" : " days") + " left · till " + fmtD(P.until)));
  }
  var e = todoEl("button", "td-phase-e", "✎"); e.title = "Edit the banner (empty it to remove)"; e.onclick = todoPhaseEdit;
  b.appendChild(e);
  b.ondblclick = todoPhaseEdit;
  return b;
}

/* ---------- 👥 Our To-do: share plans and ideas with chosen teammates ----------
   A circle (supabase/stage20b_our_todos.sql) is a few people in this team
   who share their To-do with each other — e.g. two co-founders. It's set
   up in the database (no invite / remove buttons in the app). Each
   one's chip above the tabs ("Sumit" / "Pancham") opens that person's
   whole To-do, and everything works there as in my own: add, move, tick,
   delete (their row in my_todos, which the database lets circle members
   read and write). Saves go to whoever's To-do was open. And the
   Thoughts warehouse gets a 👥 Shared list everyone in it writes to.
   Everyone else in the team sees the same page as "✅ My To-do" — just their own.
   Without that SQL run, none of this shows and My To-do works as before. */
var OUR = { team: null, loaded: false, loading: false, off: false, circle: null, members: [], ideas: [], people: {} };
var todoPeek = null;          // id of the teammate whose To-do is open (null = mine)
var todoIdeaScope = "shared"; // shared | mine — which thoughts warehouse list (shared when there's an Our To-do)
// a person in my Our To-do: from the team's people, or from the circle itself (todo_circle_people) when I
// can't see their profile — e.g. a super-admin who isn't a member of the team
function todoPerson(id) {
  var u = (typeof USERS !== "undefined" ? USERS : []).find(function (x) { return x.id === id; });
  if (u) return u;
  var p = OUR.people[id];
  return p ? { id: id, name: p.name || p.email || "", email: (p.email || "").toLowerCase(), username: "", profile: p.avatar_color ? { avatarColor: p.avatar_color } : {} } : null;
}
function todoUserName(id) {
  var u = todoPerson(id);
  return u ? userDisplayName(u) : "A teammate";
}
function todoFirstName(id) { return todoUserName(id).split(/\s+/)[0]; }
function todoMates(status) { var me = (currentUser() || {}).id; return OUR.members.filter(function (m) { return m.user_id !== me && (!status || m.status === status); }); }
function todoCircleNames() { var j = todoMates("joined"); return j.length ? j.map(function (m) { return todoFirstName(m.user_id); }).join(", ") : "Our To-do"; }
async function todoCircleLoad() {
  if (OUR.loading) return;
  var me = currentUser();
  if (!SUPA || !me) { OUR.off = true; OUR.loaded = true; OUR.team = TEAM; return; }
  OUR.loading = true;
  try {
    var c = await SUPA.from("todo_circles").select("id,owner_id,name").eq("team_slug", TEAM);
    if (c.error) throw c.error;
    var circles = c.data || [], ids = circles.map(function (x) { return x.id; });
    var m = ids.length ? await SUPA.from("todo_circle_members").select("circle_id,user_id,status,invited_by").in("circle_id", ids) : { data: [] };
    if (m.error) throw m.error;
    var rows = m.data || [], mine = rows.filter(function (x) { return x.user_id === me.id; });
    var j = mine.find(function (x) { return x.status === "joined"; });
    OUR.circle = j ? circles.find(function (x) { return x.id === j.circle_id; }) || null : null;
    OUR.members = OUR.circle ? rows.filter(function (x) { return x.circle_id === OUR.circle.id; }) : [];
    OUR.people = {};
    if (OUR.circle) {   // names / emails of the people in it, even ones whose profile I can't read
      var pp = await SUPA.rpc("todo_circle_people", { c: OUR.circle.id });
      ((pp && pp.data) || []).forEach(function (x) { OUR.people[x.user_id] = x; });
    }
    OUR.off = false;
  } catch (e) { OUR.off = true; OUR.circle = null; OUR.members = []; }   // stage20b not run yet
  OUR.team = TEAM; OUR.loaded = true; OUR.loading = false;
  if (todoPeek && !todoMates("joined").some(function (x) { return x.user_id === todoPeek; })) { todoPeek = null; TODO.loaded = false; }
  if (OUR.circle) await todoSharedIdeasLoad(true);
  renderAll();
}
async function todoSharedIdeasLoad(quiet) {
  if (!OUR.circle || !SUPA) return;
  var q = function (cols) { return SUPA.from("todo_circle_ideas").select(cols).eq("circle_id", OUR.circle.id).order("created_at", { ascending: false }).limit(1000); };
  var r = OUR.noAgain ? { error: true } : await q("id,text,kind,pin,author_id,created_at,again,solved_at");
  if (r.error) { r = await q("id,text,kind,pin,author_id,created_at"); if (!r.error) OUR.noAgain = true; }   // stage20c not run yet
  if (r.error) return;
  OUR.ideas = (r.data || []).map(function (x) {
    var o = { id: x.id, text: x.text, saved: x.text, kind: x.kind, at: x.created_at, author: x.author_id };
    if (x.pin) o.pin = true;
    if (Array.isArray(x.again) && x.again.length) o.again = x.again;
    if (x.solved_at) o.solved = x.solved_at;
    return o;
  });
  if (!quiet) renderAll();
}
async function todoSharedIdeaAdd(x) {
  var r = await SUPA.from("todo_circle_ideas").insert({ circle_id: OUR.circle.id, author_id: currentUser().id, text: x.text, kind: x.kind });
  if (r.error) { toast("Couldn't share it: " + r.error.message); return; }
  todoSharedIdeasLoad();
}
async function todoSharedIdeaPut(x) {
  renderAll();
  var up = { text: x.text, kind: x.kind || "idea", pin: !!x.pin, updated_at: new Date().toISOString() };
  if (!OUR.noAgain) { up.again = x.again || []; up.solved_at = x.solved || null; }
  else if ((x.again && x.again.length) || x.solved) toast("Ask an admin to run stage20c_thoughts.sql to keep “Again” / “Solved” on the shared list");
  if (x.text === x.saved) delete up.text; else x.saved = x.text;   // words I didn't change aren't sent, so pinning doesn't undo a teammate's ticks
  var r = await SUPA.from("todo_circle_ideas").update(up).eq("id", x.id);
  if (r.error) { toast("Couldn't save it: " + r.error.message); todoSharedIdeasLoad(); }
}
// a tick or a new line on a shared ☑️ List: made on the newest saved text (one after the other), and again if it changed meanwhile
var _todoListQ = {};
function todoSharedListSave(id, apply) {
  var run = async function () {
    for (var n = 0; n < 4; n++) {
      var r = await SUPA.from("todo_circle_ideas").select("text,updated_at").eq("id", id).maybeSingle();
      if (r.error) throw new Error(r.error.message);
      if (!r.data) throw new Error("it was deleted");
      var text = apply(r.data.text);
      var u = await SUPA.from("todo_circle_ideas").update({ text: text, updated_at: new Date().toISOString() }).eq("id", id).eq("updated_at", r.data.updated_at).select("id");
      if (u.error) throw new Error(u.error.message);
      if (u.data && u.data.length) return text;
    }
    throw new Error("it kept changing — try again");
  };
  var q = _todoListQ[id] = (_todoListQ[id] || Promise.resolve()).then(run).then(function (text) {
    if (_todoListQ[id] !== q) return;   // more ticks on their way: the last one shows the result
    delete _todoListQ[id];
    var x = OUR.ideas.find(function (y) { return y.id === id; });
    if (!x) return;
    var same = x.text === text; x.text = x.saved = text;
    if (!same && todoIdeaEdit !== id) renderAll();
  }, function (e) { if (_todoListQ[id] === q) delete _todoListQ[id]; toast("Couldn't save the list: " + e.message); todoSharedIdeasLoad(); });
}
async function todoSharedIdeaDel(x) {
  OUR.ideas = OUR.ideas.filter(function (y) { return y !== x; }); renderAll();
  var r = await SUPA.from("todo_circle_ideas").delete().eq("id", x.id);
  if (r.error) { toast("Couldn't delete it: " + r.error.message); todoSharedIdeasLoad(); }
}
// open my To-do or theirs — everything works the same in both
async function todoSwitch(uid) {
  uid = uid || null;
  if (uid === todoPeek) return;
  await todoFlush();   // anything still waiting to save goes to the right person first
  todoPeek = uid; TODO.loaded = false;
  todoAddIn = todoSubAdd = todoIdeaEdit = null; todoPlain = todoPlainState();
  renderAll();
}
// the people row sits above the tab strip: each person, then that person's tabs (Plan · Ideas · Why)
function todoPeopleTop(strip) {
  var old = document.getElementById("td-people-top"); if (old) old.remove();
  if (!strip) return;
  var ppl = todoPeople(); if (!ppl) return;
  ppl.id = "td-people-top";
  strip.parentNode.insertBefore(ppl, strip);
}
// the people: me · them
function todoPeople() {
  if (!OUR.loaded || OUR.off || OUR.team !== TEAM || !todoMates("joined").length) return null;
  var me = currentUser(), bar = todoEl("div", "td-people");
  var chip = function (uid, label, on, fn) {
    var u = todoPerson(uid);
    var b = todoEl("button", "td-person" + (on ? " on" : ""));
    var av = todoEl("span", "td-person-av", (todoUserName(uid) || "?").charAt(0).toUpperCase());
    if (u && typeof userAvatarColor === "function") av.style.background = userAvatarColor(u);
    b.append(av, todoEl("span", "", label));
    b.onclick = fn;
    bar.appendChild(b);
    return b;
  };
  chip(me.id, todoFirstName(me.id), !todoPeek, function () { todoSwitch(null); }).title = "My To-do";
  todoMates("joined").forEach(function (m) {
    chip(m.user_id, todoFirstName(m.user_id), todoPeek === m.user_id, function () { todoSwitch(m.user_id); })
      .title = todoUserName(m.user_id) + "'s To-do — you can change anything here, as they can in yours";
  });
  return bar;
}
// keep Our To-do fresh while it's open: we both edit, so pick up the other one's changes
setInterval(function () {
  if (typeof view === "undefined" || view !== "todo" || !OUR.circle || document.visibilityState !== "visible") return;
  var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;   // don't redraw under someone typing
  if (todoTab === "ideas" && todoIdeaScope === "shared") todoSharedIdeasLoad();
  else if (!todoSaving() && !todoIdeaEdit && TODO.loaded) todoLoad();
}, 60000);

/* ---------- 🗺 Our Timeline: a private roadmap for the people in Our To-do ----------
   Only what we write ourselves: our own phases (✏️ Write task, ＋ Phase) — nothing is pulled in from roadmaps
   or spaces (the spaces each of us heads, and what's assigned to us, are in 🗓 Timeline). It is an
   ordinary roadmap in RMAPS (saved with the team's roadmaps), access "private" with the circle's people as its
   admins, marked m.ourTodo = circle id so it sits here and not in the sidebar. Team owners / admins can still open
   it, as they can every space. */
function todoOurMap() { return OUR.circle && typeof RMAPS !== "undefined" ? (RMAPS.maps || []).find(function (m) { return m.ourTodo === OUR.circle.id; }) || null : null; }
// while the tab is open, rights on the chart come from that roadmap (index.html currentSpaceRef asks)
function todoOurMapRef() { var m = typeof view !== "undefined" && view === "todo" && todoTab === "timeline" ? todoOurMap() : null; return m ? rmapRef(m) : null; }
function todoOurMapCreate() {
  var members = {}, me = currentUser();
  OUR.members.filter(function (x) { return x.status === "joined"; }).forEach(function (x) { var u = todoPerson(x.user_id); if (u && u.email) members[String(u.email).toLowerCase()] = "admin"; });
  if (me && me.email) members[String(me.email).toLowerCase()] = "admin";
  var nm = { id: "rm-our" + Date.now().toString(36), name: "Our Timeline — " + todoFirstName(me.id) + " & " + todoCircleNames(), view: "gantt",
    items: [], own: [], markers: [], access: "private", members: members, ourTodo: OUR.circle.id };
  rmlEnsureLanes(nm, "gantt");
  RMAPS.maps.push(nm);
  saveRmaps();
  toast("Our Timeline is ready");
}
function todoOurTimeline(wrap) {
  var m = todoOurMap();
  if (!m) {
    var box = todoEl("section", "module-block td-our-setup");
    box.appendChild(todoEl("h2", "", "🗺 Our Timeline"));
    box.appendChild(todoEl("p", "hint", "One chart for " + todoFirstName((currentUser() || {}).id) + " & " + todoCircleNames() + ": your own phases and tasks — in or outside Dubuddy — written here. Only the two of you see it here (team owners and admins can open it, as they can every space)."));
    var go = todoEl("button", "btn save", "＋ Set up our timeline");
    go.onclick = function () { go.disabled = true; todoOurMapCreate(); };
    box.appendChild(go);
    wrap.appendChild(box);
    return;
  }
  var byTid = {};
  allTasks().forEach(function (x) { byTid[x.tid] = x; });
  m.items = (m.items || []).filter(function (it) { return byTid[it.tid]; });
  var C = todoOurChart(m, byTid);
  var hint = todoEl("div", "hint", "Your own timeline — ✏️ Write task and ＋ Phase. What each of you heads and is assigned is in 🗓 Timeline.");
  hint.style.margin = "0 0 8px";
  wrap.appendChild(hint);
  renderRmapGantt(C, wrap, byTid);
}
/* ---------- 👑 the spaces I head, inside 🗓 Timeline ----------
   A head of a space (cs.heads, set in the space's people) sees its whole Timeline there, and every space
   inside it — e.g. the head of Marketing sees Social Media's schedule, each campaign, and any space added
   under Marketing later, even one with a head of its own (who sees it in theirs too). Read-only: rows are
   changed where they live (dragging a bar here moves it there, as on a merged roadmap). Nothing is saved. */
function todoHeadEmail() { var u = (todoPeek ? todoPerson(todoPeek) : currentUser()) || {}; return String(u.email || "").toLowerCase(); }
function todoHeadsCs(cs) { return (Array.isArray(cs.heads) ? cs.heads : []).map(function (e) { return String(e).toLowerCase(); }); }
function todoCsById(id) { return ((CSPACES && CSPACES.list) || []).find(function (x) { return x.id === id; }) || null; }
// the spaces I head, highest first; a space inside one I already head isn't listed again (it's shown inside)
function todoHeadSpaces() {
  var em = todoHeadEmail(); if (!em) return [];
  var list = ((CSPACES && CSPACES.list) || []).filter(function (cs) { return todoHeadsCs(cs).indexOf(em) >= 0 && todoCanSee(cs); });
  var mine = {}; list.forEach(function (cs) { mine[cs.id] = 1; });
  return list.filter(function (cs) {
    var p = cs.parent ? todoCsById(cs.parent) : null, g = 0;
    while (p && g++ < 8) { if (mine[p.id]) return false; p = p.parent ? todoCsById(p.parent) : null; }
    return true;
  });
}
/* Assigned work, drawn inside 🗓 Timeline: everything on the boards that's mine, not done and not on my plan
   yet, on its own dates (a timeline row's, an idea's phase, a card's due date) — under a heading for the space
   it's from (💡 Product Roadmap, 🏃 Engineering Team, a bugs board…), like a space I head. ＋ on a row puts it on
   my plan in a group named after that space; clicking it opens it where it lives. Only drawn here; the plan
   itself changes only through ＋. Returns the next grid row. */
// the space an assigned thing comes from: "Product Roadmap" from "Product Roadmap · Timeline", the team from
// "Engineering · Engineering Team", the roadmap from "Roadmap · …"
function todoAsgSpace(e) {
  var b = String(e.board || e.where || e.src || "Other");
  if (b.indexOf("Engineering · ") === 0) return b.slice(14) || "Engineering";
  return b.split(" · ")[0].split(" › ")[0] || "Other";
}
function todoAsgIcon(name, e) {
  var cs = ((CSPACES && CSPACES.list) || []).find(function (x) { return x.name === name; });
  return cs && typeof csTypeIcon === "function" ? csTypeIcon(cs.type) : (e.icon || "📁");
}
function todoAsgRows(grid, rIdx, dayOf, nD, cellsRow, S) {
  var on = {}; try { on = todoOnPlan(); } catch (_) { }
  var inView = function (e) { if (!e.start && !e.due) return true; var a = e.start || e.due, b = e.due || e.start; return !(dayOf(b) < 0 || dayOf(a) > nD - 1); };
  var list = Object.keys(S.asg || {}).map(function (k) { return S.asg[k]; })
    .filter(function (e) { return e.col !== "done" && !on[e.key] && inView(e); })
    .sort(function (a, b) { return (a.start || a.due || "9") < (b.start || b.due || "9") ? -1 : 1; });
  var groups = [], by = {};
  list.forEach(function (e) { var g = todoAsgSpace(e); if (!by[g]) { by[g] = []; groups.push(g); } by[g].push(e); });
  groups.forEach(function (g) {
    var id = "asg:" + g, items = by[g];
    var lab = todoEl("div", "rmg-phase td-head-sec"); lab.style.gridRow = String(rIdx); lab.dataset.lane = id;
    var fo = todoEl("button", "td-fold", TODO_HFOLD[id] ? "▸" : "▾"); fo.title = TODO_HFOLD[id] ? "Show it" : "Minimise it";
    fo.onclick = function (ev) { ev.stopPropagation(); if (TODO_HFOLD[id]) delete TODO_HFOLD[id]; else TODO_HFOLD[id] = 1; renderAll(); };
    lab.appendChild(fo);
    lab.appendChild(todoEl("span", "rmg-pname", todoAsgIcon(g, items[0]) + " " + g));
    lab.appendChild(todoEl("span", "rmg-pct", String(items.length)));
    lab.title = "Assigned to " + (todoPeek ? todoFirstName(todoPeek) : "you") + " in " + g + ", not on the plan yet — ＋ puts one on it";
    grid.appendChild(lab); cellsRow(rIdx, id, "phase"); rIdx++;
    if (TODO_HFOLD[id]) return;
    items.forEach(function (e) {
      var nm = todoEl("div", "rmg-task"); nm.style.gridRow = String(rIdx); nm.dataset.lane = id; nm.style.paddingLeft = "20px";
      nm.appendChild(todoEl("span", "rmg-tt", (e.icon ? e.icon + " " : "") + (e.title || "(untitled)")));
      var span = e.start || e.due ? (e.start && e.start !== e.due ? fmtD(e.start) + " → " : e.due ? "due " : "") + (e.due ? fmtD(e.due) : "") : "No date";
      nm.appendChild(todoEl("span", "rmg-td", span + (e.status ? " · " + e.status : "")));
      nm.title = (e.title || "") + "\n" + (e.board || e.where || "") + (e.status ? " · " + e.status : "") + "\nClick to open it where it lives · ＋ to put it on your plan";
      nm.style.cursor = "pointer";
      nm.onclick = function () { try { e.open(); } catch (_) { } };
      var pl = todoEl("button", "td-gadd td-subbtn", "＋"); pl.title = "Put it on my plan, on these dates";
      pl.onclick = function (ev) {
        ev.stopPropagation();
        var a = e.start || (e.due && e.due < todoPlaceStart() ? e.due : todoPlaceStart()), b = e.due && e.due >= a ? e.due : todoAddDays(a, 6);
        todoNewTask(e.title || "(untitled)", todoGroupFor(g), a, b, { k: "asg", key: e.key });
        todoSave(); toast("On your plan — “" + g + "”");
      };
      nm.appendChild(pl);
      grid.appendChild(nm); cellsRow(rIdx, id, "");
      if (e.start || e.due) {
        var s = Math.max(0, dayOf(e.start || e.due)), en = Math.min(nD - 1, Math.max(s, dayOf(e.due || e.start)));
        var bar = todoEl("div", "rmg-blk rmg-line"); bar.style.gridRow = String(rIdx); bar.style.gridColumn = (s + 2) + " / " + (en + 3);
        bar.style.background = "#8A93A6"; bar.style.cursor = "pointer"; bar.title = nm.title; bar.onclick = nm.onclick;
        grid.appendChild(bar);
      }
      rIdx++;
    });
  });
  return rIdx;
}
/* the same, drawn inside 🗓 Timeline (the Month / Quarter / Week chart): one ▾ section per space I head, its
   inner spaces and phases as sections under it, its rows with their bars. Read-only — a row opens where it lives.
   Folding is kept for the session (TODO_HFOLD); nothing is saved. Returns the next grid row. */
var TODO_HFOLD = {};
function todoHeadRows(grid, rIdx, dayOf, nD, cellsRow) {
  var spaces; try { spaces = todoHeadSpaces(); } catch (_) { return rIdx; }
  if (!spaces.length) return rIdx;
  var byTid = {}; allTasks().forEach(function (x) { byTid[x.tid] = x; });
  var lanes = [], items = [];
  spaces.forEach(function (cs) {
    var par = cs.parent ? todoCsById(cs.parent) : null;
    try {
      if (MERGE_TYPES.indexOf(cs.type) >= 0) todoTlAddSpace(cs, "hd:", null, lanes, items, byTid);
      else if (par && par.type === "marketing") todoTlAddSpace(par, "hd:", null, lanes, items, byTid, cs);   // e.g. Social Media under Marketing
    } catch (_) { }
  });
  var inView = function (it) { if (!it.start && !it.end) return true; var a = it.start || it.end, b = it.end || it.start; return !(dayOf(b) < 0 || dayOf(a) > nD - 1); };
  var kidsOf = function (id) { return lanes.filter(function (l) { return (l.parent || null) === id; }); };
  var rowsOf = function (l) { return items.filter(function (it) { return it.lane === l.id && inView(it); }); };
  var count = function (l) { return rowsOf(l).length + kidsOf(l.id).reduce(function (n, k) { return n + count(k); }, 0); };
  var draw = function (l, depth) {
    var n = count(l);
    if (depth && !n) return;   // an empty inner section stays out
    var lab = todoEl("div", "rmg-phase td-head-sec"); lab.style.gridRow = String(rIdx); lab.dataset.lane = l.id;
    if (depth) lab.style.paddingLeft = (8 + depth * 16) + "px";
    var fo = todoEl("button", "td-fold", TODO_HFOLD[l.id] ? "▸" : "▾"); fo.title = TODO_HFOLD[l.id] ? "Show it" : "Minimise it";
    fo.onclick = function (ev) { ev.stopPropagation(); if (TODO_HFOLD[l.id]) delete TODO_HFOLD[l.id]; else TODO_HFOLD[l.id] = 1; renderAll(); };
    lab.appendChild(fo);
    lab.appendChild(todoEl("span", "rmg-pname", (depth ? "" : "👑 ") + l.name));
    lab.appendChild(todoEl("span", "rmg-pct", n ? String(n) : ""));
    if (!depth) lab.title = "A space you head — read-only here; open a row to change it where it lives";
    grid.appendChild(lab); cellsRow(rIdx, l.id, "phase"); rIdx++;
    if (TODO_HFOLD[l.id]) return;
    if (!depth && !n) {   // open but nothing in it yet: say so, and name the spaces it covers
      var inner = kidsOf(l.id).map(function (k) { return k.name; }).filter(function (x) { return x && x !== "Planning"; });
      var em = todoEl("div", "rmg-task td-head-empty", "Nothing scheduled here " + (todoLevel === "week" ? "this week" : "in this period") + " yet" + (inner.length ? " — " + inner.join(", ") : "") + ".");
      em.style.gridRow = String(rIdx); em.style.paddingLeft = "20px"; em.style.color = "var(--muted)"; em.style.fontStyle = "italic";
      grid.appendChild(em); cellsRow(rIdx, l.id, ""); rIdx++;
      return;
    }
    rowsOf(l).forEach(function (it) {
      var en = byTid[it.tid] || {}, t = en.task || {}, title = t.title || t.name || "(untitled)";
      var st = ""; try { st = effStatus(t); } catch (_) { }
      var done = it.done || st === "done";
      var nm = todoEl("div", "rmg-task" + (done ? " done" : "")); nm.style.gridRow = String(rIdx); nm.dataset.lane = l.id;
      nm.style.paddingLeft = (20 + depth * 16) + "px";
      nm.appendChild(todoEl("span", "rmg-tt", (done ? "✓ " : "") + title));
      var span = it.start || it.end ? fmtD(it.start || it.end) + (it.end && it.end !== it.start ? " → " + fmtD(it.end) : "") : "No date";
      nm.appendChild(todoEl("span", "rmg-td", span + (it.owner ? " · 👤 " + it.owner : "")));
      nm.title = title + (it._from ? "\n" + it._from : "") + "\nRead-only here — click to open it where it lives";
      nm.style.cursor = "pointer";
      if (typeof it.open === "function") nm.onclick = function () { it.open(); };
      grid.appendChild(nm); cellsRow(rIdx, l.id, "");
      if (it.start || it.end) {
        var s = Math.max(0, dayOf(it.start || it.end)), e = Math.min(nD - 1, Math.max(s, dayOf(it.end || it.start)));
        var bar = todoEl("div", "rmg-blk rmg-line" + (done ? " done" : ""));
        bar.style.gridRow = String(rIdx); bar.style.gridColumn = (s + 2) + " / " + (e + 3);
        bar.style.background = it.color || "#3A9CA8"; bar.title = nm.title;
        if (typeof it.open === "function") { bar.style.cursor = "pointer"; bar.onclick = function () { it.open(); }; }
        grid.appendChild(bar);
      }
      rIdx++;
    });
    kidsOf(l.id).forEach(function (k) { draw(k, depth + 1); });
  };
  kidsOf(null).forEach(function (l) { draw(l, 0); });
  return rIdx;
}
var TODO_OURC = {};   // the chart object per Our Timeline (kept for the session, so its 1/2/3-month choice sticks)
// one space's Timeline into a chart, under `parent`, its ids prefixed with P (as on a roadmap that merges spaces).
// `only` = a Marketing space's child: just that child's rows of its parent's Timeline (social posts, a campaign…)
function todoTlAddSpace(cs, P, parent, lanes, items, byTid, only) {
  var got; try { got = spaceTimelineMap(cs); } catch (e) { return; }
  var sm = got.m, head = { id: P + "mg:" + (only ? only.id : cs.id), name: csTypeIcon((only || cs).type) + " " + (only || cs).name, kind: "project", parent: parent || undefined };
  var sl = sm.lanes || [], si = sm.items || [];
  if (only) {   // the child's own lane ("mv-<id>") and what sits under it
    var inside = {}; inside["mv-" + only.id] = 1;
    var grew = true; while (grew) { grew = false; sl.forEach(function (l) { if (!inside[l.id] && l.parent && inside[l.parent]) { inside[l.id] = 1; grew = true; } }); }
    sl = sl.filter(function (l) { return inside[l.id]; }); si = si.filter(function (it) { return inside[it.lane]; });
    if (!sl.length) return;
  }
  if (!only) lanes.push(head);   // a child's own lane is its heading already
  var top = only ? (parent || undefined) : head.id;
  Object.keys(got.byTid).forEach(function (k) { byTid[k] = got.byTid[k]; });
  var ids = {}; sl.forEach(function (l) { ids[l.id] = 1; });
  sl.forEach(function (ln) {
    lanes.push({ id: P + cs.id + ":" + ln.id, name: sm.laneLabel ? sm.laneLabel(ln) : ln.name, kind: ln.kind || "project", parent: ln.parent && ids[ln.parent] ? P + cs.id + ":" + ln.parent : top });
  });
  si.forEach(function (it) {
    if (!byTid[it.tid]) return;
    var cp = Object.assign({}, it, { rid: P + cs.id + ":" + it.rid, lane: P + cs.id + ":" + it.lane, parent: it.parent ? P + cs.id + ":" + it.parent : undefined, _from: cs.name });
    if (!cp.move && byTid[it.tid].kind !== "virtual") rmgWriteBack(cp, it, cs);   // dragging it here changes it in its space
    if (!cp.open) cp.open = function () { goSpace(cs, "timeline"); };
    items.push(cp);
  });
}
function todoOurChart(m, byTid) {
  var C = TODO_OURC[m.id] || (TODO_OURC[m.id] = { id: "omc-" + m.id, view: "gantt", gWin: m.gWin || 0, spaceOf: "merge" });
  C.name = m.name;
  m.lanes = m.lanes || []; rmlEnsureLanes(m);
  ownLanesFix(m);
  C.lanes = m.lanes.slice(); C.items = m.items.slice();
  C.mapOf = function () { return m; };   // every row is ours: editable here
  C.linkStore = m;
  C.barButtons = function (row) {   // write our own — no ＋ From spaces, no ⚙ Merge
    var spx = todoEl("span", "spacer"); row.appendChild(spx);
    var mk = function (txt, tip, fn) { var b = todoEl("button", "tool sm", txt); b.title = tip; b.onclick = fn; row.appendChild(b); };
    mk("✏️ Write task", "Write a new task on our timeline", function () { rmlNewOwn(m, rmlEnsureLanes(m)[0].id); });
    mk("＋ Phase", "Add a phase", function () { rmlEditLane(m, null); });
  };
  return C;
}

/* ---------- counts (sidebar and Summary) ---------- */
function todoCounts() {
  var S = todoSources(), t = todoToday(), c = { todo: 0, progress: 0, done: 0 };
  TODO.planner.tasks.forEach(function (x) {
    if (todoGone(x, S)) return;
    if (todoInfo(x, S).done) c.done++;
    else if (x.start <= t) c.progress++;   // running (or overdue)
    else c.todo++;
  });
  return c;
}

/* ---------- the page ---------- */
// the tab strip at the top of the page (index.html renderTabs calls this on My To-do)
function todoTabs(strip) {
  todoPeopleTop(strip);
  var tabs = [["plan", "🗓 Timeline"], ["list", "📝 List"], ["ideas", "💭 Thoughts warehouse"], ["why", "🧭 Why I do what I do"]];
  if (todoTab === "timeline") todoTab = "plan";   // 🗺 Our Timeline tab removed (its chart and data are kept)
  if (todoTab === "headtl") todoTab = "plan";   // the spaces I head now sit inside 🗓 Timeline (todoHeadRows)
  if (todoTab === "sales") todoTab = "plan";   // 💳 Sales no longer sits here (it's in Administration → Accounts → Sales)
  tabs.forEach(function (T) {
    var b = todoEl("button", "tab" + (todoTab === T[0] ? " active" : ""), T[1]);
    b.onclick = function () { if (todoTab === T[0]) return; todoTab = T[0]; todoPlain = todoPlainState(); renderAll(); };
    strip.appendChild(b);
  });
}
function renderContentTodo() {
  var wrap = $("content");
  wrap.innerHTML = "";
  if (!todoCan()) { wrap.appendChild(todoEl("div", "empty", "My To-do opens once you're a member of this team.")); return; }
  if (!TODO.loaded || TODO.team !== TEAM) {
    if (TODO.team !== TEAM) { TODO.loaded = false; OUR.loaded = false; todoPeek = null; }
    wrap.appendChild(todoEl("div", "empty", todoPeek ? "Loading " + todoUserName(todoPeek) + "'s To-do…" : "Loading your plan…"));
    todoLoad(); return;
  }
  if (TODO.local) wrap.appendChild(todoEl("div", "td-note", "Couldn't reach the database — your plan is saved in this browser for now."));
  if (todoTab === "why") { wrap.appendChild(todoWhyPage()); return; }
  if (todoTab === "ideas") { wrap.appendChild(todoIdeas()); return; }
  if (todoTab === "list") { wrap.appendChild(todoPlainList()); return; }
  try { if (todoAutoPlace()) setTimeout(todoSave, 0); } catch (_) { }   // sprints I've been made owner of
  todoPlanBar(wrap);
  // the phase banner and 🛕 temple show only once set up — no "＋ Add…" / "＋ Set up…" prompts any more
  if (TODO.phase) wrap.appendChild(todoPhaseBanner());
  if (TODO.temple.length) wrap.appendChild(todoTemple());
  todoPlanBody(wrap);
}
// the bar: Month · Quarter · Week · Day, ‹ Today ›, and where things come from (only on my own plan)
function todoPlanBar(wrap) {
  var S = todoSources();
  var head = todoEl("section", "module-block rm-bar");
  var row = todoEl("div", "module-head");
  row.appendChild(todoEl("h2", "", todoPeek ? todoFirstName(todoPeek) + "'s timeline" : "My timeline"));
  var ctl = todoEl("span", "rmg-win"), seg = todoEl("span", "rmg-seg");
  TODO_LEVELS.forEach(function (L) {
    var b = todoEl("button", todoLevel === L[0] ? "on" : "", L[1]);
    b.title = { month: "Plan the month", quarter: "Plan the quarter", week: "Fix the days of this week", day: "The day's task list" }[L[0]];
    b.onclick = function () { if (todoLevel === L[0]) return; todoLevel = L[0]; renderAll(); };
    seg.appendChild(b);
  });
  ctl.appendChild(seg);
  var ms = todoEl("span", "rmg-seg td-mode");
  [["check", "✓ Checklist", "Tick things off — a box for each day, week or month"], ["board", "📋 Board", "To do · In progress · Done — each task tagged with its group"], ["timeline", "▤ Timeline", "The chart, one row per group"]].forEach(function (M) {
    var b = todoEl("button", todoMode === M[0] ? "on" : "", M[1]); b.title = M[2];
    b.onclick = function () { if (todoMode !== M[0]) todoSetMode(M[0]); };
    ms.appendChild(b);
  });
  ctl.appendChild(ms);
  row.appendChild(ctl);
  row.appendChild(todoEl("span", "spacer"));
  // everything else sits under ⋯ : moving through time, and where tasks come from
  var who = todoPeek ? todoFirstName(todoPeek) : "me";
  var nAsg = 0; try { var onP = todoOnPlan(); nAsg = Object.keys(S.asg).filter(function (k) { return S.asg[k].col !== "done" && !onP[k]; }).length; } catch (_) { }
  var tmr = todoAddDays(todoToday(), 1);
  var more = todoEl("button", "tool sm td-more", "⋯"); more.title = "More — " + todoWindow().label;
  if (nAsg) more.appendChild(todoEl("span", "td-more-n", String(nAsg)));
  more.onclick = function () {
    var acts = {
      prev: function () { todoStep(-1); }, today: function () { delete todoAt[todoLevel]; renderAll(); }, next: function () { todoStep(1); },
      tmr: function () { todoLevel = "day"; todoAt.day = tmr; renderAll(); },
      asg: todoPickAssigned, maps: todoPickRoadmaps, boards: todoPickBoards, tag: function () { todoEditGroup(null); }
    };
    openChoice(todoWindow().label, [
      { label: "‹ Previous", value: "prev" }, { label: "Today", value: "today" }, { label: "Next ›", value: "next" }, { label: "🌙 Tomorrow", value: "tmr" },
      { label: "📥 Assigned to " + who + (nAsg ? " (" + nAsg + ")" : ""), value: "asg" },
      { label: "🗺 From roadmaps", value: "maps" }, { label: "＋ From boards", value: "boards" },
      { label: todoLists() ? "＋ Tag" : "＋ Group", value: "tag" }
    ], function (v) { if (acts[v]) acts[v](); });
  };
  row.appendChild(more);
  head.appendChild(row);
  wrap.appendChild(head);
}
// the chart (or the day's list and timeline) for whatever plan TODO holds right now
function todoPlanBody(wrap) {
  var S = todoSources();
  if (todoLists()) {   // ✓ Checklist or 📋 Board, at every level
    var dd0 = todoWindow().from;
    if (todoLevel === "day") wrap.appendChild(todoClock("wake", dd0));
    wrap.appendChild(todoMode === "check" ? todoChecklist(S) : todoBoard(S));
    if (todoLevel === "day") wrap.appendChild(todoClock("sleep", dd0));
    return;
  }
  if (todoLevel === "day") {   // the day starts with waking up and ends with going to bed
    var dd = todoWindow().from;
    wrap.appendChild(todoClock("wake", dd));
    var two = todoEl("div", "td-dayx");
    var lst = todoDayList(S);
    two.appendChild(lst);
    two.appendChild(todoTimeline(S, dd, todoDayTasks(S, dd)));
    wrap.appendChild(two);
    wrap.appendChild(todoClock("sleep", dd));
  } else wrap.appendChild(todoGantt(S));
}
// "Our To-do" when I share it with teammates, else "My To-do"
function todoTitle() { return OUR.circle && OUR.team === TEAM ? "Our To-do" : "My To-do"; }
/* the sidebar entry, at the top of Spaces */
function todoSideItem() {
  var b = todoEl("button", "ws-item td-side" + (view === "todo" ? " active" : ""));
  var ok = TODO.loaded && TODO.team === TEAM;
  b.innerHTML = "<span>✅ " + todoTitle() + "</span>" + (ok ? "<span class=\"td-side-n\"></span>" : "");
  if (ok) {
    var c = todoCounts(), n = c.progress;
    b.querySelector(".td-side-n").textContent = n;
    b.title = n + " running now · " + c.todo + " later · " + c.done + " done";
  }
  b.onclick = function () { view = "todo"; renderAll(); };
  if ((!TODO.loaded || TODO.team !== TEAM) && !TODO.loading) todoLoad();
  return b;
}
