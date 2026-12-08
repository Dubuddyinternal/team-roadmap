/* =====================================================================
   📇 USER CONVERSATIONS — a tab in Marketing spaces (window.UT)

   A spreadsheet of every conversation the team has with a user. Click a
   cell and type (Enter or Tab saves, Esc cancels), ＋ New row adds one at
   the top, ⤢ opens a row as a form. The team adds its own columns (its own
   questions) with ＋ Column, and renames or deletes them from the header.
   Search and filter the rows, download them as CSV.

   Rows live in the user_talks table (supabase/stage27_user_talks.sql and
   stage27b_user_talks_columns.sql), one per conversation, so several people
   can work at once without overwriting each other. Answers to the team's
   own columns are in user_talks.answers ({ <column id>: value }); which
   columns there are is saved with the space (opt.getCols / opt.saveCols).

   Every column has ⋯: filter by it, and (for people who can edit in the
   team) rename it, hide it, change its choices. Built-in columns' settings
   are { <key>: { name, hidden, options } } (opt.getBase / opt.saveBase).

   UT.render(wrap, space, opt)  opt: { supa, team, me(), people(), canEdit(),
       isAdmin(), toast(msg), getCols(), saveCols(cols), getBase(), saveBase(cfg) }
   ===================================================================== */
(function(){
"use strict";

const WHO = ["Student", "Parent", "Teacher", "Other"];
const CHANNELS = ["Call", "WhatsApp", "In person", "Instagram DM", "Email", "Video call", "Other"];
const TAGS = ["Pricing", "Feature request", "Bug / problem", "Content", "Praise", "Complaint", "Competitor mention", "Wants to buy", "Not interested"];
const TYPES = [["text", "Short text"], ["long", "Long text"], ["choice", "Choice (pick one)"], ["yesno", "Yes / No"], ["number", "Number"], ["date", "Date"]];
/* the built-in columns, in order */
const BASE = [
  { k:"talked_on", l:"Date",           kind:"date",   w:120 },
  { k:"user_name", l:"User",           kind:"text",   w:170, sticky:true },
  { k:"contact",   l:"Phone / email",  kind:"text",   w:150 },
  { k:"who",       l:"Who",            kind:"choice", w:110, opts:WHO },
  { k:"exam",      l:"Exam / class",   kind:"text",   w:130 },
  { k:"channel",   l:"Channel",        kind:"choice", w:120, opts:CHANNELS },
  { k:"said",      l:"What they said", kind:"long",   w:300 },
  { k:"tags",      l:"Tags",           kind:"tags",   w:180 },
  { k:"follow_up", l:"Follow-up",      kind:"follow", w:220 },
];
const BY = { k:"talked_by", l:"Talked to by", kind:"person", w:130 };

let OPT = {}, SPACE = null, WRAP = null;
let ROWS = [], STATE = "idle", ERR = "", CH = null, CH_KEY = "", HAS_ANSWERS = true;
let EDIT = null, PENDING = false;   // the cell being typed in; a reload waiting for it to finish
const F = { q:"", open:false, cols:{} };   // cols: { <column key>: what to match }

const esc = s=> String(s == null ? "" : s).replace(/[&<>"']/g, c=> ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
const sb = ()=> OPT.supa || null;
const me = ()=> (OPT.me && OPT.me()) || null;
const toast = m=> OPT.toast ? OPT.toast(m) : alert(m);
const today = ()=>{ const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const fmtDate = s=>{ if(!s) return ""; const d = new Date(s + "T00:00:00"); return isNaN(d) ? s : d.toLocaleDateString(undefined, { day:"numeric", month:"short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" }); };
const uid = p=> p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function person(id){
  const p = ((OPT.people && OPT.people()) || []).find(x=> x.id === id);
  return p ? p.name : (id ? "Someone who left" : "—");
}
function canChange(r){ const m = me(); return !!m && (r.talked_by === m.id || (OPT.canEdit && OPT.canEdit())); }
function canDelete(r){ const m = me(); return !!m && (r.talked_by === m.id || (OPT.isAdmin && OPT.isAdmin())); }
function canCols(){ return !!(OPT.canEdit && OPT.canEdit() && OPT.saveCols); }
function dbErr(e){
  const m = (e && (e.message || e.details)) || String(e || "");
  if(/answers/.test(m) && /(does not exist|not find|schema cache)/i.test(m)) return "SETUP_B";
  if(/user_name_check/.test(m)) return "SETUP_B";
  if(/user_talks/.test(m) && /(does not exist|not find|schema cache)/i.test(m)) return "SETUP";
  if(/row-level security|permission/i.test(m)) return "You don't have permission to do that.";
  return m;
}
function setupMsg(e){ return e === "SETUP" ? "Run supabase/stage27_user_talks.sql in Supabase first."
  : e === "SETUP_B" ? "Run supabase/stage27b_user_talks_columns.sql in Supabase once, then try again." : e; }

/* the team's own columns, saved with the space */
function customCols(){ return ((OPT.getCols && OPT.getCols()) || []).filter(c=> c && c.id && c.name); }
/* the built-in columns' settings: a new name, hidden, its own choices */
function baseCfg(){ return (OPT.getBase && OPT.getBase()) || {}; }
function listOf(k, def){ const c = baseCfg()[k]; return c && Array.isArray(c.options) && c.options.length ? c.options : def; }
const whoList = ()=> listOf("who", WHO), chanList = ()=> listOf("channel", CHANNELS), tagList = ()=> listOf("tags", TAGS);
const HAS_CHOICES = { who:WHO, channel:CHANNELS, tags:TAGS };   /* built-in columns whose choices the team can change */
function columns(){
  const cfg = baseCfg();
  const base = BASE.concat([BY]).map(b=>{
    const c = cfg[b.k] || {};
    return Object.assign({}, b, { l:(c.name || "").trim() || b.l, def:b.l, hidden:!!c.hidden && b.k !== "user_name",
      opts: b.k === "who" ? whoList() : b.k === "channel" ? chanList() : b.k === "tags" ? tagList() : b.opts });
  });
  const by = base.pop();
  return base.concat(customCols().map(c=> ({ k:"a:" + c.id, id:c.id, l:c.name, kind:c.type || "text", opts:c.options || [], custom:true, hidden:!!c.hidden,
    w: c.type === "long" ? 260 : c.type === "yesno" ? 100 : c.type === "number" || c.type === "date" ? 120 : 170 }))).concat([by]);
}
const shownCols = ()=> columns().filter(c=> !c.hidden);
function setHidden(col, hidden){
  if(col.custom) OPT.saveCols(customCols().map(x=> x.id === col.id ? Object.assign({}, x, { hidden }) : x));
  else { const cfg = JSON.parse(JSON.stringify(baseCfg())); cfg[col.k] = Object.assign({}, cfg[col.k], { hidden }); OPT.saveBase(cfg); }
}
function getVal(r, col){
  if(col.custom) return (r.answers || {})[col.id];
  return r[col.k];
}

/* ---------------------------------------------------------------- styles */
function css(){
  if(document.getElementById("ut-css")) return;
  const st = document.createElement("style"); st.id = "ut-css";
  st.textContent = `
.ut-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}
.ut-bar input[type=search]{flex:1;min-width:200px;font:inherit;font-size:14px;border:1px solid var(--line-strong);border-radius:8px;padding:8px 10px;background:var(--card)}
.ut-bar select{font:inherit;font-size:13px;border:1px solid var(--line-strong);border-radius:8px;padding:7px 8px;background:var(--card);max-width:170px}
.ut-bar label{display:flex;gap:6px;align-items:center;font-size:13px;color:var(--muted);white-space:nowrap}
.ut-bar .pri{background:var(--accent,#e8622c);border-color:var(--accent,#e8622c);color:#fff;font-weight:600}
.ut-stats{display:flex;gap:16px;flex-wrap:wrap;font-size:13px;color:var(--muted);margin:0 0 10px}
.ut-stats b{color:var(--ink);font-size:15px}
.ut-tw{border:1px solid var(--line-strong);border-radius:10px;overflow:auto;background:var(--card);max-height:70vh}
.ut-t{border-collapse:separate;border-spacing:0;font-size:13.5px;table-layout:fixed}
.ut-t th,.ut-t td{border-right:1px solid var(--line);border-bottom:1px solid var(--line);padding:0;vertical-align:top;background:var(--card)}
.ut-t th{position:sticky;top:0;z-index:2;background:var(--paper);text-align:left;font-size:12px;font-weight:700;color:var(--ink)}
.ut-t th .h{display:flex;align-items:center;gap:4px;padding:8px 8px}
.ut-t th .h span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ut-t th .h button{border:0;background:transparent;cursor:pointer;color:var(--muted);font-size:13px;padding:0 2px;line-height:1}
.ut-t th .h button:hover{color:var(--ink)}
.ut-t th.cust{background:#fff5ee}
.ut-t th.add button{width:100%;border:0;background:transparent;font:inherit;font-size:12.5px;font-weight:600;color:var(--accent,#e8622c);padding:8px;cursor:pointer;text-align:left;white-space:nowrap}
.ut-t th.num,.ut-t td.num{text-align:center;color:var(--muted);font-size:12px;position:sticky;left:0;z-index:1;background:var(--paper)}
.ut-t th.num{z-index:3}
.ut-t td.num{padding:7px 2px}
.ut-t td.num button{border:0;background:transparent;cursor:pointer;font-size:12px;color:var(--muted);padding:0 2px;display:none}
.ut-t tr:hover td.num button{display:inline}
.ut-t tr:hover td.num .n{display:none}
.ut-t .stk{position:sticky;left:44px;z-index:1}
.ut-t th.stk{z-index:3}
.ut-t .c{min-height:34px;padding:7px 8px;line-height:1.4;white-space:pre-wrap;word-break:break-word;cursor:default;box-sizing:border-box}
.ut-t .c.ed{cursor:text}
.ut-t .c.ed:hover{background:rgba(232,98,44,.06)}
.ut-t .c.long{max-height:84px;overflow:hidden}
.ut-t .c .ph{color:var(--muted);opacity:.55}
.ut-t td.editing{outline:2px solid var(--accent,#e8622c);outline-offset:-2px}
.ut-t td input,.ut-t td select,.ut-t td textarea{width:100%;box-sizing:border-box;font:inherit;font-size:13.5px;border:0;padding:7px 8px;background:#fffdf9;outline:none;color:var(--ink)}
.ut-t td textarea{resize:vertical;min-height:90px;display:block}
.ut-tag{display:inline-block;border-radius:999px;background:var(--paper);border:1px solid var(--line-strong);font-size:11.5px;padding:1px 7px;margin:0 3px 3px 0;white-space:nowrap}
.ut-fu{display:flex;gap:6px;align-items:flex-start}
.ut-fu input[type=checkbox]{width:auto;margin:3px 0 0;flex:none}
.ut-fu.done .t{text-decoration:line-through;color:var(--muted)}
.ut-fu .t{flex:1}
.ut-yn{display:flex;justify-content:center;padding:8px}
.ut-yn input{width:auto}
.ut-empty{padding:28px;text-align:center;color:var(--muted)}
.ut-setup{border:1px dashed var(--line-strong);border-radius:12px;padding:18px;background:var(--paper);line-height:1.5}
.ut-pop{position:fixed;z-index:950;background:var(--card);border:1px solid var(--line-strong);border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,.18);padding:12px;width:280px;font-size:13px}
.ut-pop h4{margin:0 0 8px;font-size:14px}
.ut-pop label{display:flex;flex-direction:column;gap:4px;font-weight:600;font-size:12px;color:var(--muted);margin-bottom:8px}
.ut-pop input,.ut-pop select{font:inherit;font-size:13.5px;font-weight:400;color:var(--ink);border:1px solid var(--line-strong);border-radius:7px;padding:6px 8px;background:var(--card)}
.ut-pop .row{display:flex;gap:6px;align-items:center;margin-top:4px}
.ut-pop .row .sp{flex:1}
.ut-mi{display:block;width:100%;text-align:left;border:0;background:transparent;font:inherit;font-size:13.5px;padding:7px 8px;border-radius:7px;cursor:pointer;color:var(--ink)}
.ut-mi:hover{background:var(--paper)}
.ut-note{font-size:12px;color:var(--muted);margin:6px 0 4px;line-height:1.4}
.ut-hrow{display:flex;align-items:center;gap:8px;padding:4px 0}
.ut-hrow span{flex:1}
.ut-hrow .btn{padding:3px 10px;font-size:12.5px}
.ut-fchips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}
.ut-fchip{display:inline-flex;align-items:center;gap:4px;border-radius:999px;background:#fff1e8;border:1px solid var(--accent,#e8622c);font-size:12.5px;padding:3px 4px 3px 10px}
.ut-fchip button{border:0;background:transparent;cursor:pointer;font-size:14px;line-height:1;color:var(--muted);padding:0 4px}
.ut-fclear{border:0;background:transparent;cursor:pointer;font:inherit;font-size:12.5px;color:var(--muted);text-decoration:underline}
.ut-t th.filt{box-shadow:inset 0 -2px 0 var(--accent,#e8622c)}
.ut-pop .chips,.ut-dlg .chips{display:flex;flex-wrap:wrap;gap:6px}
.ut-chip{border:1px solid var(--line-strong);background:var(--card);border-radius:999px;padding:4px 10px;font:inherit;font-size:12.5px;font-weight:400;cursor:pointer;color:var(--ink)}
.ut-chip.on{background:var(--accent,#e8622c);border-color:var(--accent,#e8622c);color:#fff}
.ut-ov{position:fixed;inset:0;background:rgba(20,16,12,.38);z-index:900;display:flex;align-items:flex-start;justify-content:center;padding:6vh 16px;overflow:auto}
.ut-dlg{background:var(--card);border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.25);width:min(660px,100%);padding:20px 22px}
.ut-dlg h3{margin:0 0 14px;font-size:18px}
.ut-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}
.ut-grid .full{grid-column:1/-1}
.ut-dlg label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600;color:var(--muted)}
.ut-dlg input,.ut-dlg select,.ut-dlg textarea{font:inherit;font-size:14px;font-weight:400;color:var(--ink);border:1px solid var(--line-strong);border-radius:8px;padding:8px 10px;background:var(--card)}
.ut-dlg textarea{resize:vertical;min-height:80px}
.ut-chk{flex-direction:row !important;align-items:center;gap:8px !important;font-weight:400 !important;color:var(--ink) !important}
.ut-dlg .sec{grid-column:1/-1;font-size:12px;font-weight:700;color:var(--muted);border-top:1px solid var(--line);padding-top:10px;margin-top:4px}
.ut-foot{display:flex;gap:8px;align-items:center;margin-top:16px}
.ut-foot .sp{flex:1}
.ut-meta{font-size:12px;color:var(--muted);margin-top:10px}
@media (max-width:640px){ .ut-grid{grid-template-columns:1fr} }
`;
  document.head.appendChild(st);
}

/* ---------------------------------------------------------------- data */
async function load(){
  const s = sb();
  if(!s){ STATE = "error"; ERR = "Not connected to the database."; return; }
  if(STATE !== "ready") STATE = "loading";
  const r = await s.from("user_talks").select("*").eq("team_slug", OPT.team).eq("space_id", SPACE.id)
    .order("talked_on", { ascending:false }).order("created_at", { ascending:false });
  if(r.error){ const e = dbErr(r.error); STATE = e === "SETUP" ? "setup" : "error"; ERR = e; ROWS = []; return; }
  ROWS = r.data || []; STATE = "ready";
  /* rows read from the database carry answers once stage27b has run */
  HAS_ANSWERS = !ROWS.length || ROWS.some(x=> x.answers !== undefined);
}
function subscribe(){
  const s = sb();
  const key = OPT.team + ":" + SPACE.id;
  if(!s || typeof s.channel !== "function" || CH_KEY === key) return;
  unsubscribe();
  CH_KEY = key;
  let t = null;
  const again = ()=>{ clearTimeout(t); t = setTimeout(async ()=>{ if(!isShown()) return; if(EDIT){ PENDING = true; return; } await load(); if(!EDIT) draw(); }, 500); };
  CH = s.channel("user_talks:" + key)
    .on("postgres_changes", { event:"*", schema:"public", table:"user_talks", filter:"team_slug=eq." + OPT.team }, again)
    .subscribe();
}
function unsubscribe(){
  const s = sb();
  if(CH){ try{ s && s.removeChannel ? s.removeChannel(CH) : CH.unsubscribe(); }catch(_){ } }
  CH = null; CH_KEY = "";
}
function isShown(){ return !!WRAP && !!WRAP.querySelector(".ut-root"); }

/* save one value; a column of the team's own goes into answers */
async function saveVal(r, col, v){
  let patch;
  if(col.custom){
    const a = Object.assign({}, r.answers || {});
    if(v === "" || v == null) delete a[col.id]; else a[col.id] = v;
    patch = { answers:a };
  } else patch = { [col.k]:v };
  const old = {}; Object.keys(patch).forEach(k=> old[k] = r[k]);
  Object.assign(r, patch);
  const res = await sb().from("user_talks").update(patch).eq("id", r.id);
  if(res.error){ Object.assign(r, old); toast("Not saved: " + setupMsg(dbErr(res.error))); return false; }
  return true;
}

/* ---------------------------------------------------------------- list */
function filtered(){
  const q = F.q.trim().toLowerCase();
  return ROWS.filter(r=>{
    for(const k in F.cols){ const c = colOf(k); if(c && !matches(r, c, F.cols[k])) return false; }
    if(F.open && !(r.follow_up && !r.follow_done)) return false;
    if(q){
      const ans = Object.values(r.answers || {}).join(" ");
      const hay = [r.user_name, r.contact, r.exam, r.said, r.follow_up, r.who, r.channel, (r.tags || []).join(" "), person(r.talked_by), ans].join(" ").toLowerCase();
      if(hay.indexOf(q) < 0) return false;
    }
    return true;
  });
}
/* does a row pass one column's filter? */
function matches(r, c, f){
  const v = c.kind === "follow" ? r.follow_up : getVal(r, c);
  switch(c.kind){
    case "date":   return (!f.from || (v && v >= f.from)) && (!f.to || (v && v <= f.to));
    case "tags":   return (v || []).includes(f);
    case "choice": case "person": return v === f;
    case "yesno":  return f === "yes" ? v === true : v !== true;
    default:       return String(v == null ? "" : v).toLowerCase().indexOf(String(f).toLowerCase()) >= 0;
  }
}
function filterLabel(c, f){
  if(c.kind === "date") return (f.from ? "from " + fmtDate(f.from) : "") + (f.from && f.to ? " " : "") + (f.to ? "to " + fmtDate(f.to) : "");
  if(c.kind === "person") return person(f);
  if(c.kind === "yesno") return f === "yes" ? "Yes" : "No";
  if(c.kind === "choice" || c.kind === "tags") return f;
  return "contains “" + f + "”";
}

function cellHtml(r, col){
  const v = getVal(r, col), ed = col.kind !== "person" && canChange(r);
  const cls = "c" + (ed ? " ed" : "") + (col.kind === "long" ? " long" : "");
  switch(col.kind){
    case "date":   return '<div class="' + cls + '">' + (v ? esc(fmtDate(v)) : '<span class="ph">—</span>') + '</div>';
    case "tags":   return '<div class="' + cls + '">' + ((v || []).length ? v.map(t=> '<span class="ut-tag">' + esc(t) + '</span>').join("") : '<span class="ph">＋</span>') + '</div>';
    case "person": return '<div class="c">' + esc(person(v)) + '</div>';
    case "yesno":  return '<div class="ut-yn"><input type="checkbox" data-yn' + (v === true ? " checked" : "") + (ed ? "" : " disabled") + '></div>';
    case "follow": return '<div class="' + cls + '"><div class="ut-fu' + (r.follow_done ? " done" : "") + '">' + (v ? '<input type="checkbox" data-done' + (r.follow_done ? " checked" : "") + (ed ? "" : " disabled") + ' title="Done">' : '') + '<span class="t">' + (v ? esc(v) : '<span class="ph">—</span>') + '</span></div></div>';
    default:       return '<div class="' + cls + '">' + (v != null && v !== "" ? esc(v) : (col.k === "user_name" ? '<span class="ph">Name…</span>' : "")) + '</div>';
  }
}

function draw(){
  if(!WRAP) return;
  let root = WRAP.querySelector(".ut-root");
  if(!root){ root = document.createElement("section"); root.className = "module-block ut-root"; root.setAttribute("data-plain", ""); WRAP.appendChild(root); }
  const head = '<div class="module-head"><h2>📇 User conversations</h2></div>'
    + '<div class="hint" style="margin:0 0 12px">Every conversation the team has with a user, like a spreadsheet: click a cell and type (Enter or Tab saves). Add your own questions as columns with <b>＋ Column</b>.</div>';
  if(STATE === "loading" || STATE === "idle"){ root.innerHTML = head + '<div class="ut-empty">Loading…</div>'; return; }
  if(STATE === "setup"){
    root.innerHTML = head + '<div class="ut-setup"><b>One step before this works:</b> run <code>supabase/stage27_user_talks.sql</code> once in the Supabase SQL editor. It adds the table conversations are saved in, and its rules. Then refresh this page.</div>';
    return;
  }
  if(STATE === "error"){ root.innerHTML = head + '<div class="ut-setup">Couldn\'t load conversations: ' + esc(ERR) + '</div>'; return; }

  for(const k in F.cols) if(!colOf(k)) delete F.cols[k];   /* a filter on a column that was deleted */
  const cols = shownCols(), rows = filtered(), hidden = columns().filter(c=> c.hidden), nf = Object.keys(F.cols).length;
  const weekAgo = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const thisWeek = ROWS.filter(r=> r.talked_on >= weekAgo).length;
  const openFu = ROWS.filter(r=> r.follow_up && !r.follow_done).length;

  let h = head
    + (!HAS_ANSWERS && customCols().length ? '<div class="ut-setup" style="margin-bottom:10px">Answers in the team\'s own columns can\'t be saved yet: run <code>supabase/stage27b_user_talks_columns.sql</code> once in Supabase.</div>' : '')
    + '<div class="ut-bar">'
    + '<button class="tool sm pri" data-new>＋ New row</button>'
    + (canCols() ? '<button class="tool sm" data-addcol title="Add your own question as a column">＋ Column</button>' : '')
    + '<input type="search" data-f="q" placeholder="Search everything…" value="' + esc(F.q) + '">'
    + '<button class="tool sm" data-filter>⏷ Filter' + (nf ? " (" + nf + ")" : "") + '</button>'
    + (hidden.length ? '<button class="tool sm" data-hidden title="Columns hidden from the sheet: show them again">👁 Hidden columns (' + hidden.length + ')</button>' : '')
    + '<label><input type="checkbox" data-f="open"' + (F.open ? " checked" : "") + '> Open follow-ups</label>'
    + '<button class="tool sm" data-csv title="The rows below, as a spreadsheet">⬇ CSV</button>'
    + '</div>'
    + '<div class="ut-stats"><span><b>' + ROWS.length + '</b> conversations</span><span><b>' + thisWeek + '</b> in the last 7 days</span><span><b>' + openFu + '</b> follow-ups open</span>'
    + (rows.length !== ROWS.length ? '<span>showing <b>' + rows.length + '</b></span>' : '') + '</div>'
    + (nf ? '<div class="ut-fchips">' + Object.keys(F.cols).map(k=>{ const c = colOf(k); return c ? '<span class="ut-fchip" data-fk="' + esc(k) + '"><b>' + esc(c.l) + ':</b> ' + esc(filterLabel(c, F.cols[k])) + ' <button data-unf title="Remove this filter">×</button></span>' : ''; }).join("") + '<button class="ut-fclear" data-unfall>Clear all</button></div>' : '');

  const widths = [44].concat(cols.map(c=> c.w)).concat(canCols() ? [120] : []);
  h += '<div class="ut-tw"><table class="ut-t" style="width:' + widths.reduce((a, b)=> a + b, 0) + 'px"><colgroup>' + widths.map(w=> '<col style="width:' + w + 'px">').join("") + '</colgroup><thead><tr><th class="num">#</th>';
  cols.forEach(c=>{
    h += '<th class="' + (c.custom ? "cust" : "") + (c.sticky ? " stk" : "") + (F.cols[c.k] != null ? " filt" : "") + '" data-col="' + esc(c.k) + '"><div class="h"><span title="' + esc(c.l) + '">' + (F.cols[c.k] != null ? "⏷ " : "") + esc(c.l) + '</span>'
      + '<button data-colmenu title="' + (canCols() ? "Filter, rename, hide or change this column" : "Filter by this column") + '">⋯</button></div></th>';
  });
  if(canCols()) h += '<th class="add"><button data-addcol title="Add your own question as a column">＋ Column</button></th>';
  h += '</tr></thead><tbody>';
  if(!rows.length){
    h += '<tr><td colspan="' + widths.length + '" style="border-right:0"><div class="ut-empty">' + (ROWS.length ? "Nothing matches these filters." : "No conversations yet. Talked to a user today? Click <b>＋ New row</b>.") + '</div></td></tr>';
  }
  rows.forEach((r, i)=>{
    h += '<tr data-id="' + esc(r.id) + '"><td class="num"><span class="n">' + (i + 1) + '</span><button data-open title="Open as a form">⤢</button>' + (canDelete(r) ? '<button data-delrow title="Delete this row">🗑</button>' : '') + '</td>';
    cols.forEach(c=>{ h += '<td data-col="' + esc(c.k) + '"' + (c.sticky ? ' class="stk"' : '') + '>' + cellHtml(r, c) + '</td>'; });
    if(canCols()) h += '<td></td>';
    h += '</tr>';
  });
  h += '</tbody></table></div>';

  /* keep the search box's caret and the sheet's scroll */
  const act = document.activeElement, wasQ = act && act.dataset && act.dataset.f === "q" && root.contains(act), pos = wasQ ? act.selectionStart : 0;
  const sc = root.querySelector(".ut-tw"), sx = sc ? sc.scrollLeft : 0, sy = sc ? sc.scrollTop : 0;
  root.innerHTML = h;
  const sc2 = root.querySelector(".ut-tw"); if(sc2){ sc2.scrollLeft = sx; sc2.scrollTop = sy; }
  if(wasQ){ const q = root.querySelector('[data-f="q"]'); q.focus(); try{ q.setSelectionRange(pos, pos); }catch(_){ } }
  wire(root);
}

function rowOf(el){ const tr = el.closest("tr[data-id]"); return tr ? ROWS.find(x=> x.id === tr.dataset.id) : null; }
function colOf(key){ return columns().find(c=> c.k === key); }

function wire(root){
  root.querySelector("[data-new]").onclick = newRow;
  root.querySelector("[data-csv]").onclick = downloadCsv;
  root.querySelectorAll("[data-f]").forEach(el=>{
    const k = el.dataset.f;
    const set = ()=>{ F[k] = el.type === "checkbox" ? el.checked : el.value; draw(); };
    if(k === "q") el.oninput = set; else el.onchange = set;
  });
  root.querySelectorAll("[data-addcol]").forEach(b=>{ b.onclick = ()=> colPop(b, null); });
  root.querySelectorAll("[data-colmenu]").forEach(b=>{ b.onclick = e=>{ e.stopPropagation(); const c = colOf(b.closest("th").dataset.col); if(c) colMenu(b, c); }; });
  const fb = root.querySelector("[data-filter]"); if(fb) fb.onclick = ()=> filterPop(fb, null);
  const hb = root.querySelector("[data-hidden]"); if(hb) hb.onclick = ()=> hiddenPop(hb);
  root.querySelectorAll("[data-unf]").forEach(b=>{ b.onclick = ()=>{ delete F.cols[b.closest("[data-fk]").dataset.fk]; draw(); }; });
  const ca = root.querySelector("[data-unfall]"); if(ca) ca.onclick = ()=>{ F.cols = {}; draw(); };
  root.querySelectorAll("[data-open]").forEach(b=>{ b.onclick = ()=>{ const r = rowOf(b); if(r) openForm(r); }; });
  root.querySelectorAll("[data-delrow]").forEach(b=>{ b.onclick = ()=>{ const r = rowOf(b); if(r) deleteRow(r); }; });
  root.querySelectorAll("[data-done]").forEach(cb=>{
    cb.onclick = e=> e.stopPropagation();
    cb.onchange = async ()=>{ const r = rowOf(cb); if(!r) return; await saveVal(r, { k:"follow_done" }, cb.checked); draw(); };
  });
  root.querySelectorAll("[data-yn]").forEach(cb=>{
    cb.onchange = async ()=>{ const r = rowOf(cb), c = colOf(cb.closest("td").dataset.col); if(!r || !c) return; if(!(await saveVal(r, c, cb.checked))) cb.checked = !cb.checked; };
  });
  root.querySelectorAll("tbody td[data-col] .c.ed").forEach(cell=>{
    cell.onclick = ()=>{ const td = cell.closest("td"), r = rowOf(td), c = colOf(td.dataset.col); if(r && c) editCell(td, r, c); };
  });
}

/* ---------------------------------------------------------------- typing in a cell */
function editCell(td, r, col){
  if(EDIT) finishEdit(true);
  if(!canChange(r)) return;
  if(col.kind === "tags"){ tagPop(td, r); return; }
  const cur = getVal(r, col);
  let el;
  if(col.kind === "choice"){
    el = document.createElement("select");
    const list = (col.opts || []).slice(); if(cur && list.indexOf(cur) < 0) list.push(cur);
    el.innerHTML = '<option value=""></option>' + list.map(x=> '<option' + (x === cur ? " selected" : "") + '>' + esc(x) + '</option>').join("");
  } else if(col.kind === "long"){
    el = document.createElement("textarea"); el.value = cur || ""; el.setAttribute("data-plain", ""); el.maxLength = 5000;
  } else {
    el = document.createElement("input");
    el.type = col.kind === "date" ? "date" : col.kind === "number" ? "number" : "text";
    if(col.kind === "number") el.step = "any";
    el.value = cur == null ? "" : cur; el.maxLength = col.k === "user_name" ? 120 : 1000;
    if(col.kind === "follow") el.placeholder = "What we need to do next";
  }
  td.innerHTML = ""; td.appendChild(el); td.classList.add("editing");
  EDIT = { td, r, col, el, old:cur };
  el.focus();
  if(col.kind === "choice") el.onchange = ()=> finishEdit(true);
  el.onkeydown = e=>{
    if(e.key === "Escape"){ e.preventDefault(); finishEdit(false); }
    else if(e.key === "Enter" && !(col.kind === "long" && e.shiftKey)){ e.preventDefault(); finishEdit(true); }
    else if(e.key === "Tab"){ e.preventDefault(); const next = e.shiftKey ? td.previousElementSibling : td.nextElementSibling; finishEdit(true, next); }
  };
  el.onblur = ()=> setTimeout(()=>{ if(EDIT && EDIT.el === el) finishEdit(true); }, 0);
}
async function finishEdit(save, nextTd){
  const E = EDIT; if(!E) return;
  EDIT = null;
  let v = E.el.value;
  if(E.col.kind === "number") v = v === "" ? "" : Number(v);
  else if(typeof v === "string") v = v.replace(/\s+$/, "");
  const changed = save && String(v == null ? "" : v) !== String(E.old == null ? "" : E.old);
  if(changed){
    if(E.col.k === "talked_on" && !v) toast("A row needs a date");
    else if(E.col.kind === "follow"){ const ok = await saveVal(E.r, { k:"follow_up" }, v); if(ok && !v && E.r.follow_done) await saveVal(E.r, { k:"follow_done" }, false); }
    else await saveVal(E.r, E.col, v);
  }
  if(PENDING){ PENDING = false; await load(); }
  draw();
  if(nextTd && nextTd.dataset && nextTd.dataset.col){
    /* Tab: carry on in the next cell of the same row */
    const td = WRAP && WRAP.querySelector('tr[data-id="' + E.r.id + '"] td[data-col="' + nextTd.dataset.col + '"]');
    const c = colOf(nextTd.dataset.col);
    if(td && c && c.kind !== "person" && c.kind !== "yesno") editCell(td, E.r, c);
  }
}

/* ---------------------------------------------------------------- rows */
async function newRow(){
  const m = me(); if(!m){ toast("Sign in first."); return; }
  if(EDIT) await finishEdit(true);
  const row = { id:uuid(), team_slug:OPT.team, space_id:SPACE.id, talked_on:today(), user_name:"", contact:"", who:whoList()[0] || "", exam:"", channel:chanList()[0] || "", said:"", tags:[], follow_up:"", follow_done:false, talked_by:m.id };
  const res = await sb().from("user_talks").insert(row);
  if(res.error){
    const e = dbErr(res.error);
    if(e === "SETUP_B"){ toast("Run supabase/stage27b_user_talks_columns.sql once to add rows straight in the sheet. Using the form for now."); openForm(null); return; }
    toast("Not added: " + setupMsg(e)); return;
  }
  row.created_at = new Date().toISOString(); row.answers = {};
  ROWS.unshift(row);
  Object.assign(F, { q:"", open:false, cols:{} });
  draw();
  const sc = WRAP.querySelector(".ut-tw"); if(sc){ sc.scrollTop = 0; sc.scrollLeft = 0; }
  const td = WRAP.querySelector('tr[data-id="' + row.id + '"] td[data-col="user_name"]');
  if(td) editCell(td, row, colOf("user_name"));
}
async function deleteRow(r){
  if(!confirm("Delete the row" + (r.user_name ? " for " + r.user_name : "") + "?")) return;
  const res = await sb().from("user_talks").delete().eq("id", r.id);
  if(res.error){ toast("Not deleted: " + setupMsg(dbErr(res.error))); return; }
  ROWS = ROWS.filter(x=> x.id !== r.id); draw();
}

/* ---------------------------------------------------------------- small pop-ups */
function popAt(anchor, el){
  document.querySelectorAll(".ut-pop").forEach(x=> x.remove());
  el.className = "ut-pop"; el.setAttribute("data-plain", ""); document.body.appendChild(el);
  const b = anchor.getBoundingClientRect();
  el.style.left = Math.max(8, Math.min(b.left, window.innerWidth - 300)) + "px";
  el.style.top = Math.max(8, Math.min(b.bottom + 4, window.innerHeight - el.offsetHeight - 8)) + "px";
  let done = false;
  const off = ev=>{ if(!el.contains(ev.target)) close(); };
  const key = ev=>{ if(ev.key === "Escape") close(); };
  const close = ()=>{ if(done) return; done = true; el.remove(); document.removeEventListener("mousedown", off, true); document.removeEventListener("keydown", key, true); if(el._onClose) el._onClose(); };
  setTimeout(()=>{ document.addEventListener("mousedown", off, true); document.addEventListener("keydown", key, true); }, 0);
  return close;
}
function tagPop(td, r){
  const el = document.createElement("div");
  el.innerHTML = '<h4>Tags</h4><div class="chips">' + tagList().map(t=> '<button type="button" class="ut-chip' + ((r.tags || []).includes(t) ? " on" : "") + '" data-t="' + esc(t) + '">' + esc(t) + '</button>').join("") + '</div>';
  const before = (r.tags || []).slice();
  let now = before.slice();
  el.querySelectorAll("[data-t]").forEach(b=>{ b.onclick = ()=>{ const t = b.dataset.t; now = now.includes(t) ? now.filter(x=> x !== t) : now.concat([t]); b.classList.toggle("on"); }; });
  el._onClose = async ()=>{ if(now.slice().sort().join("|") !== before.slice().sort().join("|")){ await saveVal(r, { k:"tags" }, tagList().filter(t=> now.includes(t)).concat(now.filter(t=> tagList().indexOf(t) < 0))); draw(); } };
  popAt(td, el);
}
/* ＋ Column, or ⋯ on a column of the team's own: name, type, choices */
function colPop(anchor, c){
  const isNew = !c;
  const el = document.createElement("div");
  el.innerHTML = '<h4>' + (isNew ? "Add a column" : "Column") + '</h4>'
    + '<label>Question / column name<input data-n maxlength="60" placeholder="e.g. Which app do they use now?" value="' + esc(c ? c.name : "") + '"></label>'
    + '<label>Type<select data-ty>' + TYPES.map(t=> '<option value="' + t[0] + '"' + ((c ? c.type : "text") === t[0] ? " selected" : "") + '>' + t[1] + '</option>').join("") + '</select></label>'
    + '<label data-ow>Choices <span style="font-weight:400">separated by commas</span><input data-o placeholder="e.g. Yes, No, Maybe" value="' + esc(c ? (c.options || []).join(", ") : "") + '"></label>'
    + '<div class="row">' + (isNew ? "" : '<button class="btn" data-del>Delete</button>') + '<span class="sp"></span><button class="btn save" data-ok>' + (isNew ? "Add column" : "Save") + '</button></div>';
  const ty = el.querySelector("[data-ty]"), ow = el.querySelector("[data-ow]");
  const sync = ()=>{ ow.style.display = ty.value === "choice" ? "" : "none"; };
  ty.onchange = sync; sync();
  const close = popAt(anchor, el);
  setTimeout(()=> el.querySelector("[data-n]").focus(), 0);
  const save = ()=>{
    const name = el.querySelector("[data-n]").value.trim();
    if(!name){ el.querySelector("[data-n]").focus(); return; }
    const options = ty.value === "choice" ? el.querySelector("[data-o]").value.split(",").map(x=> x.trim()).filter(Boolean).slice(0, 30) : [];
    if(ty.value === "choice" && !options.length){ el.querySelector("[data-o]").focus(); toast("Add the choices, separated by commas"); return; }
    const list = customCols().map(x=> Object.assign({}, x));
    if(isNew) list.push({ id:uid("q"), name, type:ty.value, options });
    else { const x = list.find(y=> y.id === c.id); if(x) Object.assign(x, { name, type:ty.value, options }); }
    OPT.saveCols(list); close(); draw();
    if(isNew){ const sc = WRAP && WRAP.querySelector(".ut-tw"); if(sc) sc.scrollLeft = sc.scrollWidth; toast("Column added"); }
  };
  el.querySelector("[data-ok]").onclick = save;
  el.querySelector("[data-n]").onkeydown = e=>{ if(e.key === "Enter"){ e.preventDefault(); save(); } };
  const del = el.querySelector("[data-del]");
  if(del) del.onclick = ()=>{
    const n = ROWS.filter(r=> (r.answers || {})[c.id] != null && (r.answers || {})[c.id] !== "").length;
    if(!confirm('Delete the column "' + c.name + '"?' + (n ? " Its answers in " + n + " row" + (n === 1 ? "" : "s") + " stop showing." : ""))) return;
    OPT.saveCols(customCols().filter(x=> x.id !== c.id)); close(); draw();
  };
}

/* ⋯ on a column's header */
function colMenu(anchor, c){
  const el = document.createElement("div");
  const items = [["filter", "⏷ Filter by this column"]];
  if(canCols()){
    items.push(["edit", c.custom ? "✏️ Rename or change" : HAS_CHOICES[c.k] ? "✏️ Rename or change choices" : "✏️ Rename"]);
    if(c.k !== "user_name") items.push(["hide", "🙈 Hide column"]);
  }
  el.innerHTML = '<h4>' + esc(c.l) + '</h4>' + items.map(i=> '<button class="ut-mi" data-a="' + i[0] + '">' + i[1] + '</button>').join("")
    + (canCols() ? "" : '<div class="ut-note">Only people who can edit in the team rename or hide columns.</div>');
  const close = popAt(anchor, el);
  el.querySelectorAll("[data-a]").forEach(b=>{ b.onclick = ()=>{
    const a = b.dataset.a; close();
    if(a === "filter") filterPop(anchor, c.k);
    else if(a === "edit") c.custom ? colPop(anchor, customCols().find(x=> x.id === c.id)) : basePop(anchor, c);
    else if(a === "hide"){ delete F.cols[c.k]; setHidden(c, true); draw(); toast("Hidden — 👁 Hidden columns shows it again"); }
  }; });
}
/* rename a built-in column, change its choices */
function basePop(anchor, c){
  const def = HAS_CHOICES[c.k];
  const el = document.createElement("div");
  el.innerHTML = '<h4>Column</h4>'
    + '<label>Name<input data-n maxlength="60" value="' + esc(c.l) + '" placeholder="' + esc(c.def) + '"></label>'
    + (def ? '<label>Choices <span style="font-weight:400">separated by commas</span><input data-o value="' + esc(c.opts.join(", ")) + '"></label>' : '')
    + '<div class="ut-note">Built in as “' + esc(c.def) + '”' + (def ? " with " + esc(def.join(", ")) : "") + '.</div>'
    + '<div class="row"><button class="btn" data-reset>Reset</button><span class="sp"></span><button class="btn save" data-ok>Save</button></div>';
  const close = popAt(anchor, el);
  setTimeout(()=> el.querySelector("[data-n]").focus(), 0);
  const put = patch=>{
    const cfg = JSON.parse(JSON.stringify(baseCfg()));
    cfg[c.k] = Object.assign({}, cfg[c.k], patch);
    OPT.saveBase(cfg); close(); draw();
  };
  const save = ()=>{
    const name = el.querySelector("[data-n]").value.trim();
    const patch = { name: name && name !== c.def ? name : "" };
    if(def){
      const o = el.querySelector("[data-o]").value.split(",").map(x=> x.trim()).filter(Boolean).slice(0, 40);
      if(!o.length){ el.querySelector("[data-o]").focus(); toast("Add at least one choice"); return; }
      patch.options = o.join("|") === def.join("|") ? null : o;
    }
    put(patch);
  };
  el.querySelector("[data-ok]").onclick = save;
  el.querySelector("[data-n]").onkeydown = e=>{ if(e.key === "Enter"){ e.preventDefault(); save(); } };
  el.querySelector("[data-reset]").onclick = ()=> put({ name:"", options:null });
}
/* ⏷ Filter: pick a column and what to match */
function filterPop(anchor, key){
  const cols = shownCols();
  const el = document.createElement("div");
  el.innerHTML = '<h4>Filter</h4><label>Column<select data-c>' + cols.map(c=> '<option value="' + esc(c.k) + '"' + (c.k === key ? " selected" : "") + '>' + esc(c.l) + '</option>').join("") + '</select></label><div data-v></div>'
    + '<label class="ut-chk" style="flex-direction:row"><input type="checkbox" data-open' + (F.open ? " checked" : "") + '> Only open follow-ups</label>'
    + '<div class="row">' + (Object.keys(F.cols).length || F.open ? '<button class="btn" data-clear>Clear all</button>' : '') + '<span class="sp"></span><button class="btn save" data-ok>Apply</button></div>';
  const cs = el.querySelector("[data-c]"), vb = el.querySelector("[data-v]");
  const values = c=>{
    if(c.kind === "person") return Array.from(new Set(ROWS.map(r=> r.talked_by).filter(Boolean))).map(id=> [id, person(id)]);
    const seen = new Set(c.opts || []);
    ROWS.forEach(r=>{ const v = getVal(r, c); (Array.isArray(v) ? v : [v]).forEach(x=>{ if(x != null && x !== "") seen.add(String(x)); }); });
    return Array.from(seen).map(x=> [x, x]);
  };
  const paint = ()=>{
    const c = colOf(cs.value), cur = F.cols[c.k];
    if(c.kind === "date") vb.innerHTML = '<div class="row" style="margin:0 0 8px"><label style="margin:0;flex:1">From<input type="date" data-from value="' + esc(cur && cur.from || "") + '"></label><label style="margin:0;flex:1">To<input type="date" data-to value="' + esc(cur && cur.to || "") + '"></label></div>';
    else if(c.kind === "yesno") vb.innerHTML = '<label>Is<select data-val><option value="">Any</option><option value="yes"' + (cur === "yes" ? " selected" : "") + '>Yes</option><option value="no"' + (cur === "no" ? " selected" : "") + '>No</option></select></label>';
    else if(c.kind === "choice" || c.kind === "tags" || c.kind === "person") vb.innerHTML = '<label>Is<select data-val><option value="">Any</option>' + values(c).map(x=> '<option value="' + esc(x[0]) + '"' + (cur === x[0] ? " selected" : "") + '>' + esc(x[1]) + '</option>').join("") + '</select></label>';
    else vb.innerHTML = '<label>Contains<input data-val value="' + esc(cur || "") + '" placeholder="Type a word…"></label>';
    const v = vb.querySelector("input[data-val]"); if(v) v.onkeydown = e=>{ if(e.key === "Enter"){ e.preventDefault(); apply(); } };
  };
  cs.onchange = paint;
  const close = popAt(anchor, el);
  paint();
  const apply = ()=>{
    const c = colOf(cs.value);
    if(c.kind === "date"){ const f = { from:el.querySelector("[data-from]").value, to:el.querySelector("[data-to]").value }; if(f.from || f.to) F.cols[c.k] = f; else delete F.cols[c.k]; }
    else { const v = (el.querySelector("[data-val]").value || "").trim(); if(v) F.cols[c.k] = v; else delete F.cols[c.k]; }
    F.open = el.querySelector("[data-open]").checked;
    close(); draw();
  };
  el.querySelector("[data-ok]").onclick = apply;
  const cl = el.querySelector("[data-clear]"); if(cl) cl.onclick = ()=>{ F.cols = {}; F.open = false; close(); draw(); };
}
/* 👁 the hidden columns: show one again */
function hiddenPop(anchor){
  const hid = columns().filter(c=> c.hidden);
  const el = document.createElement("div");
  el.innerHTML = '<h4>Hidden columns</h4>' + hid.map(c=> '<div class="ut-hrow"><span>' + esc(c.l) + '</span>' + (canCols() ? '<button class="btn" data-show="' + esc(c.k) + '">Show</button>' : '') + '</div>').join("")
    + '<div class="ut-note">Hidden columns keep their data' + (canCols() ? "." : ". Only people who can edit in the team show them again.") + '</div>';
  const close = popAt(anchor, el);
  el.querySelectorAll("[data-show]").forEach(b=>{ b.onclick = ()=>{ setHidden(colOf(b.dataset.show), false); close(); draw(); }; });
}

/* ---------------------------------------------------------------- the whole row as a form */
function openForm(r){
  const isNew = !r, ro = !isNew && !canChange(r);
  const d = r ? Object.assign({}, r, { tags:(r.tags || []).slice(), answers:Object.assign({}, r.answers || {}) })
              : { talked_on:today(), user_name:"", contact:"", who:whoList()[0] || "", exam:"", channel:chanList()[0] || "", said:"", tags:[], follow_up:"", follow_done:false, answers:{} };
  const ov = document.createElement("div"); ov.className = "ut-ov"; ov.setAttribute("data-plain", "");
  const dis = ro ? " disabled" : "";
  const sel = (list, cur)=> '<option value=""></option>' + list.concat(list.indexOf(cur) < 0 && cur ? [cur] : []).map(x=> '<option' + (x === cur ? " selected" : "") + '>' + esc(x) + '</option>').join("");
  const custom = customCols();
  const cf = c=>{
    const v = d.answers[c.id];
    if(c.type === "long") return '<label class="full">' + esc(c.name) + '<textarea data-a="' + esc(c.id) + '"' + dis + '>' + esc(v || "") + '</textarea></label>';
    if(c.type === "choice") return '<label>' + esc(c.name) + '<select data-a="' + esc(c.id) + '"' + dis + '>' + sel(c.options || [], v) + '</select></label>';
    if(c.type === "yesno") return '<label class="ut-chk"><input type="checkbox" data-a="' + esc(c.id) + '"' + (v === true ? " checked" : "") + dis + '> ' + esc(c.name) + '</label>';
    return '<label>' + esc(c.name) + '<input data-a="' + esc(c.id) + '" type="' + (c.type === "number" ? "number" : c.type === "date" ? "date" : "text") + '" value="' + esc(v == null ? "" : v) + '"' + dis + '></label>';
  };
  ov.innerHTML = '<div class="ut-dlg" role="dialog" aria-modal="true">'
    + '<h3>' + (isNew ? "Log a conversation" : "Conversation") + '</h3>'
    + '<div class="ut-grid">'
    + '<label>' + esc(colOf("user_name").l) + '<input data-k="user_name" maxlength="120" value="' + esc(d.user_name) + '"' + dis + '></label>'
    + '<label>' + esc(colOf("contact").l) + '<input data-k="contact" maxlength="160" value="' + esc(d.contact) + '"' + dis + '></label>'
    + '<label>' + esc(colOf("who").l) + '<select data-k="who"' + dis + '>' + sel(whoList(), d.who) + '</select></label>'
    + '<label>' + esc(colOf("exam").l) + '<input data-k="exam" maxlength="80" placeholder="e.g. CUET 2026, Class 12" value="' + esc(d.exam) + '"' + dis + '></label>'
    + '<label>' + esc(colOf("channel").l) + '<select data-k="channel"' + dis + '>' + sel(chanList(), d.channel) + '</select></label>'
    + '<label>Date<input type="date" data-k="talked_on" value="' + esc(d.talked_on) + '"' + dis + '></label>'
    + '<label class="full">' + esc(colOf("said").l) + '<textarea data-k="said" maxlength="5000"' + dis + '>' + esc(d.said) + '</textarea></label>'
    + '<div class="full"><label style="margin-bottom:6px">Tags</label><div class="chips">' + tagList().concat(d.tags.filter(t=> tagList().indexOf(t) < 0)).map(t=> '<button type="button" class="ut-chip' + (d.tags.includes(t) ? " on" : "") + '" data-tag="' + esc(t) + '"' + dis + '>' + esc(t) + '</button>').join("") + '</div></div>'
    + '<label class="full">' + esc(colOf("follow_up").l) + '<input data-k="follow_up" maxlength="1000" placeholder="What we need to do next (optional)" value="' + esc(d.follow_up) + '"' + dis + '></label>'
    + '<label class="full ut-chk"><input type="checkbox" data-k="follow_done"' + (d.follow_done ? " checked" : "") + dis + '> Follow-up done</label>'
    + (custom.length ? '<div class="sec">The team\'s own questions</div>' + custom.map(cf).join("") : '')
    + '</div>'
    + (isNew ? "" : '<div class="ut-meta">Logged by ' + esc(person(r.talked_by)) + (r.created_at && !isNaN(new Date(r.created_at)) ? ' · ' + esc(new Date(r.created_at).toLocaleString()) : '') + (ro ? " · only they, or someone who can edit in the team, can change it" : "") + '</div>')
    + '<div class="ut-foot">'
    + (!isNew && canDelete(r) ? '<button class="btn" data-del>Delete</button>' : '')
    + '<span class="sp"></span><button class="btn" data-cancel>' + (ro ? "Close" : "Cancel") + '</button>'
    + (ro ? "" : '<button class="btn save" data-save>' + (isNew ? "Save conversation" : "Save changes") + '</button>')
    + '</div></div>';
  document.body.appendChild(ov);
  const close = ()=>{ ov.remove(); document.removeEventListener("keydown", onKey, true); };
  const onKey = e=>{ if(e.key === "Escape"){ e.preventDefault(); close(); } };
  document.addEventListener("keydown", onKey, true);
  ov.addEventListener("mousedown", e=>{ if(e.target === ov) close(); });
  ov.querySelector("[data-cancel]").onclick = close;
  ov.querySelectorAll("[data-tag]").forEach(b=>{
    b.onclick = ()=>{ const t = b.dataset.tag; d.tags = d.tags.includes(t) ? d.tags.filter(x=> x !== t) : d.tags.concat([t]); b.classList.toggle("on"); };
  });
  const del = ov.querySelector("[data-del]");
  if(del) del.onclick = async ()=>{
    if(!confirm("Delete the conversation" + (r.user_name ? " with " + r.user_name : "") + "?")) return;
    const res = await sb().from("user_talks").delete().eq("id", r.id);
    if(res.error){ toast("Not deleted: " + setupMsg(dbErr(res.error))); return; }
    ROWS = ROWS.filter(x=> x.id !== r.id); close(); draw(); toast("Deleted");
  };
  const save = ov.querySelector("[data-save]");
  if(save) save.onclick = async ()=>{
    ov.querySelectorAll("[data-k]").forEach(el=>{ const k = el.dataset.k; d[k] = el.type === "checkbox" ? el.checked : el.value.trim(); });
    ov.querySelectorAll("[data-a]").forEach(el=>{
      const k = el.dataset.a;
      const v = el.type === "checkbox" ? el.checked : el.type === "number" ? (el.value === "" ? "" : Number(el.value)) : el.value.trim();
      if(v === "") delete d.answers[k]; else d.answers[k] = v;
    });
    if(!d.user_name){ ov.querySelector('[data-k="user_name"]').focus(); toast("Add the user's name"); return; }
    if(!d.talked_on) d.talked_on = today();
    const row = { talked_on:d.talked_on, user_name:d.user_name, contact:d.contact, who:d.who || "", exam:d.exam, channel:d.channel || "", said:d.said, tags:d.tags, follow_up:d.follow_up, follow_done:!!(d.follow_up && d.follow_done) };
    if(custom.length && HAS_ANSWERS) row.answers = d.answers;
    save.disabled = true; save.textContent = "Saving…";
    let res;
    if(isNew){
      const m = me();
      Object.assign(row, { id:uuid(), team_slug:OPT.team, space_id:SPACE.id, talked_by:m && m.id });
      res = await sb().from("user_talks").insert(row);
      if(!res.error){ row.created_at = new Date().toISOString(); row.answers = row.answers || {}; ROWS.unshift(row); }
    } else {
      res = await sb().from("user_talks").update(row).eq("id", r.id);
      if(!res.error) Object.assign(r, row);
    }
    if(res.error){
      save.disabled = false; save.textContent = isNew ? "Save conversation" : "Save changes";
      toast("Not saved: " + setupMsg(dbErr(res.error)));
      return;
    }
    ROWS.sort((a, b)=> String(b.talked_on).localeCompare(String(a.talked_on)) || String(b.created_at).localeCompare(String(a.created_at)));
    close(); draw(); toast(isNew ? "Conversation saved" : "Saved");
  };
  setTimeout(()=>{ const f = ov.querySelector(ro ? "[data-cancel]" : '[data-k="user_name"]'); if(f) f.focus(); }, 30);
}
function uuid(){
  if(window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c=>{ const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
}

/* ---------------------------------------------------------------- CSV */
function downloadCsv(){
  const rows = filtered(), cols = shownCols();
  const q = v=> '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
  const lines = [cols.map(c=> c.l).concat(["Follow-up done"]).map(q).join(",")];
  rows.forEach(r=> lines.push(cols.map(c=>{
    const v = getVal(r, c);
    if(c.kind === "tags") return (v || []).join("; ");
    if(c.kind === "person") return person(v);
    if(c.kind === "yesno") return v === true ? "Yes" : v === false ? "No" : "";
    return v;
  }).concat([r.follow_done ? "yes" : ""]).map(q).join(",")));
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type:"text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = "user-conversations-" + (SPACE.name || "marketing").replace(/[^\w-]+/g, "-").toLowerCase() + "-" + today() + ".csv";
  document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---------------------------------------------------------------- public */
window.UT = {
  render: function(wrap, space, opt){
    css();
    const changed = !SPACE || SPACE.id !== space.id || OPT.team !== (opt && opt.team);
    const fresh = !wrap.querySelector(".ut-root");   /* the tab was just opened (the app empties the pane each time) */
    OPT = Object.assign({}, OPT, opt || {}); SPACE = space; WRAP = wrap;
    if(changed){ ROWS = []; STATE = "idle"; Object.assign(F, { q:"", open:false, cols:{} }); }
    if(EDIT && fresh){ finishEdit(true); return; }   /* the app redrew the page under a cell being typed in: save what was typed, then draw */
    draw();
    if(changed || fresh || STATE !== "ready") load().then(()=>{ if(SPACE && SPACE.id === space.id && !EDIT) draw(); });
    subscribe();
  },
  leave: function(){ unsubscribe(); WRAP = null; },
};
})();
