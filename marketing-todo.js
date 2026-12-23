/* =====================================================================
   ✅ TO-DO — a small board inside a Marketing space: To do · In progress · Done.
   (Cyberflow team app, tools.dubuddy.in)

   WHO SEES IT: only the people chosen for it. The tab starts private —
   Team Owners and Admins, the space's 👑 heads and its space admins see
   it, and they add others in ⚙️ Space settings → 👁 Tab access → ✅ To-do
   (or with "👥 Who can see this" on the board). index.html decides that.

   DATA: mk.todos = [{ id, title, status:"todo"|"doing"|"done", who:[email],
   due:"YYYY-MM-DD"|"", note, photos:[link] (sent with it in Slack), by:email, at:ISO, doneAt:ISO }], saved with
   the space like Our messaging (opt.save → pushAll).

   index.html calls MTD.render(host, mk, opt) with
     opt = { save(), me(): {email,name}, people(): [{email,name,color}],
             canEdit(): bool, canManage(): bool, openAccess(), toast(msg),
             accessLabel(): text }
   ===================================================================== */
(function(){
"use strict";
const COLS = [
  { key:"todo",  label:"To do",       ic:"📝" },
  { key:"doing", label:"In progress", ic:"⏳" },
  { key:"done",  label:"Done",        ic:"✅" },
];
let HOST = null, MK = null, OPT = {}, DRAG = null, OPEN = null, ADDING = null, FILTER = "all", NEW_DRAFT = "";

const esc = s=> String(s == null ? "" : s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = ()=> "td-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const me = ()=> (OPT.me && OPT.me()) || null;
const people = ()=> (OPT.people && OPT.people()) || [];
const person = email=> people().find(p=> p.email === email) || { email, name: String(email || "?").split("@")[0], color:"#8A7F75" };
const canEdit = ()=> !!(OPT.canEdit && OPT.canEdit());
const toast = m=> OPT.toast && OPT.toast(m);
function today(){ const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0"); }
function fmtDue(d){
  if(!d) return "";
  const t = new Date(d + "T00:00:00"); if(isNaN(t)) return d;
  return t.toLocaleDateString(undefined, { day:"numeric", month:"short" });
}
function list(){ MK.todos = MK.todos || []; return MK.todos; }
function save(){ if(OPT.save) OPT.save(); }
function initials(n){ return String(n || "?").trim().split(/\s+/).slice(0,2).map(w=> w[0] || "").join("").toUpperCase() || "?"; }
function av(email){ const p = person(email); return '<span class="td-av" style="background:'+esc(p.color || "#8A7F75")+'" title="'+esc(p.name)+'">'+esc(initials(p.name))+'</span>'; }

function shown(status){
  const mine = me() && me().email;
  return list().filter(t=> t.status === status && (FILTER === "all" || (t.who || []).includes(mine)))
    .sort((a,b)=> (a.pos || 0) - (b.pos || 0) || String(a.at).localeCompare(String(b.at)));
}

/* the app redraws the whole page after every save: remember where the cursor was, and put it back */
function grabFocus(){
  const a = document.activeElement;
  if(!HOST || !a || !HOST.contains(a)) return null;
  const c = a.closest(".td-card");
  return { id:a.id || "", k:a.dataset.k || "", card:c ? c.dataset.id : "", s:a.selectionStart, e:a.selectionEnd };
}
function putFocus(f){
  if(!f || !HOST) return;
  const el = f.id ? HOST.querySelector("#" + f.id) : f.card ? HOST.querySelector('.td-card[data-id="'+f.card+'"] [data-k="'+f.k+'"]') : null;
  if(!el) return;
  el.focus();
  try{ if(f.s != null) el.setSelectionRange(f.s, f.e); }catch(_){ }
}
function render(host, mk, opt){
  const f = grabFocus();
  HOST = host; MK = mk; OPT = opt || {};
  if(OPEN && !list().some(t=> t.id === OPEN)) OPEN = null;
  draw();
  putFocus(f);
}

function draw(){
  if(!HOST) return;
  const ed = canEdit();
  const mine = me() && me().email;
  const nMine = list().filter(t=> t.status !== "done" && (t.who || []).includes(mine)).length;
  let h = '<section class="module-block td-wrap" data-plain>'
    + '<div class="td-head"><h2>✅ To-do</h2>'
    + '<span class="td-lock" title="Only the people chosen in 👁 Tab access see this tab">🔒 ' + esc((OPT.accessLabel && OPT.accessLabel()) || "Only chosen people") + '</span>'
    + '<span class="td-sp"></span>'
    + '<div class="td-filter"><button data-f="all" class="'+(FILTER === "all" ? "on" : "")+'">Everyone</button><button data-f="mine" class="'+(FILTER === "mine" ? "on" : "")+'">Mine'+(nMine ? ' <b>'+nMine+'</b>' : '')+'</button></div>'
    + (OPT.canManage && OPT.canManage() ? '<button class="td-btn" data-a="access">👥 Who can see this</button>' : '')
    + '</div><div class="td-cols">';
  COLS.forEach(c=>{
    const items = shown(c.key);
    h += '<div class="td-col td-'+c.key+'" data-col="'+c.key+'"><div class="td-ch"><span>'+c.ic+' '+esc(c.label)+'</span><span class="td-n">'+items.length+'</span></div>';
    if(c.key === "todo" && ed){
      h += ADDING
        ? '<div class="td-new"><textarea rows="2" id="td-new" placeholder="What needs doing? Enter to add · Esc to cancel">'+esc(NEW_DRAFT)+'</textarea></div>'
        : '<button class="td-add" data-a="add">＋ Add a task</button>';
    }
    h += '<div class="td-list" data-drop="'+c.key+'">';
    if(!items.length) h += '<div class="td-none">'+(c.key === "done" ? "Nothing done yet" : c.key === "doing" ? "Drag a task here when you start it" : "No tasks")+'</div>';
    items.forEach(t=>{ h += card(t, ed); });
    h += '</div></div>';
  });
  h += '</div>';
  if(!ed) h += '<div class="hint" style="margin-top:10px">View only — editors can add and move tasks.</div>';
  h += '</section>';
  HOST.innerHTML = h;
  wire();
}

function card(t, ed){
  const late = t.due && t.status !== "done" && t.due < today();
  let h = '<div class="td-card'+(OPEN === t.id ? " open" : "")+(t.status === "done" ? " is-done" : "")+'" data-id="'+esc(t.id)+'" draggable="'+(ed && OPEN !== t.id)+'">';
  if(OPEN === t.id && ed){
    h += '<textarea class="td-t" rows="2" data-k="title" placeholder="Task">'+esc(t.title)+'</textarea>'
      + '<textarea class="td-note" rows="2" data-k="note" placeholder="Notes (optional)">'+esc(t.note || "")+'</textarea>'
      + '<div class="td-row"><label>Due <input type="date" data-k="due" value="'+esc(t.due || "")+'"></label>'
      + '<label>Status <select data-k="status">'+COLS.map(c=> '<option value="'+c.key+'"'+(c.key === t.status ? " selected" : "")+'>'+esc(c.label)+'</option>').join("")+'</select></label></div>'
      + '<div class="td-who"><div class="td-lbl">Who’s on it</div>'
      + people().map(p=> '<label class="td-pp'+((t.who || []).includes(p.email) ? " on" : "")+'"><input type="checkbox" data-who="'+esc(p.email)+'"'+((t.who || []).includes(p.email) ? " checked" : "")+'>'+esc(p.name)+'</label>').join("")
      + '</div><div class="td-row td-end"><button class="td-del" data-a="del">🗑 Delete</button><span class="td-sp"></span><button class="td-btn pri" data-a="close">Done editing</button></div>';
  } else {
    h += '<div class="td-tt">'+esc(t.title || "Untitled")+'</div>';
    if(t.note) h += '<div class="td-nt">'+esc(t.note)+'</div>';
    const ph = (Array.isArray(t.photos) ? t.photos : []).filter(u=> /^https:\/\//.test(u));
    if(ph.length) h += '<div class="photo-strip">'+ph.map(u=> '<a href="'+esc(u)+'" target="_blank" rel="noopener"><img src="'+esc(u)+'" alt="Photo" loading="lazy"></a>').join("")+'</div>';
    h += '<div class="td-meta">'+(t.who || []).map(av).join("")
      + '<span class="td-sp"></span>'
      + (t.due ? '<span class="td-due'+(late ? " late" : "")+'" title="Due">📅 '+esc(fmtDue(t.due))+'</span>' : '')
      + (ed && t.status !== "done" ? '<button class="td-mv" data-a="next" title="'+(t.status === "todo" ? "Start it — move to In progress" : "Mark done")+'">'+(t.status === "todo" ? "▶" : "✓")+'</button>' : '')
      + '</div>';
  }
  h += '</div>';
  return h;
}

function byId(id){ return list().find(t=> t.id === id); }
function setStatus(t, s){
  if(t.status === s) return;
  t.status = s;
  if(s === "done") t.doneAt = new Date().toISOString(); else delete t.doneAt;
}
function addTask(text){
  text = String(text || "").trim();
  if(!text) return;
  const top = shown("todo")[0];
  const m = me();
  list().push({ id:uid(), title:text, status:"todo", who: m ? [m.email] : [], due:"", note:"", by: m ? m.email : "", at:new Date().toISOString(), pos: top ? (top.pos || 0) - 1 : 0 });
  save();
}

function wire(){
  HOST.onclick = e=>{
    const t = e.target;
    const f = t.closest("[data-f]");
    if(f){ FILTER = f.dataset.f; draw(); return; }
    const a = t.closest("[data-a]");
    const cEl = t.closest(".td-card");
    const task = cEl ? byId(cEl.dataset.id) : null;
    if(a){
      const act = a.dataset.a;
      if(act === "access"){ OPT.openAccess && OPT.openAccess(); return; }
      if(act === "add"){ ADDING = true; draw(); const ta = HOST.querySelector("#td-new"); if(ta) setTimeout(()=> ta.focus(), 0); return; }
      if(act === "close"){ OPEN = null; save(); draw(); return; }
      if(act === "del" && task){
        if(!confirm("Delete “" + (task.title || "this task") + "”?")) return;
        MK.todos = list().filter(x=> x !== task); OPEN = null; save(); draw(); return;
      }
      if(act === "next" && task){ setStatus(task, task.status === "todo" ? "doing" : "done"); save(); draw(); toast(task.status === "done" ? "✅ Done" : "⏳ In progress"); return; }
      return;
    }
    if(task && OPEN !== task.id && canEdit() && !t.closest("input,select,textarea,label,a")){
      if(OPEN){ save(); }
      OPEN = task.id; draw();
      const ta = HOST.querySelector('.td-card.open .td-t'); if(ta) setTimeout(()=>{ ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 0);
    }
  };
  HOST.oninput = e=>{
    if(e.target.id === "td-new"){ NEW_DRAFT = e.target.value; return; }
    const t = e.target, cEl = t.closest(".td-card"), task = cEl && byId(cEl.dataset.id);
    if(!task) return;
    const k = t.dataset.k;
    if(k === "title" || k === "note") task[k] = t.value;
  };
  HOST.onchange = e=>{
    const t = e.target, cEl = t.closest(".td-card"), task = cEl && byId(cEl.dataset.id);
    if(!task) return;
    if(t.dataset.k === "due") task.due = t.value;
    else if(t.dataset.k === "status"){ setStatus(task, t.value); OPEN = null; save(); draw(); return; }
    else if(t.dataset.who){
      const w = new Set(task.who || []); if(t.checked) w.add(t.dataset.who); else w.delete(t.dataset.who);
      task.who = Array.from(w);
      t.closest(".td-pp").classList.toggle("on", t.checked);
    }
    save();
  };
  HOST.onkeydown = e=>{
    if(e.target.id === "td-new"){
      if(e.key === "Enter" && !e.shiftKey){ e.preventDefault(); const v = e.target.value; NEW_DRAFT = ""; e.target.value = ""; addTask(v); draw(); const ta = HOST.querySelector("#td-new"); if(ta) ta.focus(); }
      else if(e.key === "Escape"){ ADDING = false; NEW_DRAFT = ""; draw(); }
      return;
    }
    if(e.target.classList.contains("td-t") && e.key === "Enter" && !e.shiftKey){ e.preventDefault(); OPEN = null; save(); draw(); }
    else if(e.key === "Escape" && OPEN){ OPEN = null; save(); draw(); }
  };
  /* close the empty "add" box when you click away (not when the page is just redrawn under it) */
  HOST.querySelectorAll("#td-new").forEach(ta=> ta.onblur = ()=> setTimeout(()=>{
    if(!ta.isConnected || !ADDING || NEW_DRAFT.trim()) return;
    const now = HOST && HOST.querySelector("#td-new");
    if(now && document.activeElement === now) return;
    ADDING = false; draw();
  }, 150));
  /* drag between columns, and up and down inside one */
  HOST.ondragstart = e=>{ const c = e.target.closest && e.target.closest(".td-card"); if(!c) return; DRAG = c.dataset.id; try{ e.dataTransfer.setData("text/plain", DRAG); e.dataTransfer.effectAllowed = "move"; }catch(_){ } setTimeout(()=> c.classList.add("dragging"), 0); };
  HOST.ondragend = ()=>{ DRAG = null; HOST.querySelectorAll(".dragging,.over").forEach(x=> x.classList.remove("dragging","over")); };
  HOST.ondragover = e=>{ if(!DRAG) return; const col = e.target.closest(".td-col"); if(!col) return; e.preventDefault(); HOST.querySelectorAll(".td-col.over").forEach(x=>{ if(x !== col) x.classList.remove("over"); }); col.classList.add("over"); };
  HOST.ondrop = e=>{
    if(!DRAG) return;
    const col = e.target.closest(".td-col"); if(!col) return;
    e.preventDefault();
    const task = byId(DRAG); DRAG = null; if(!task) return;
    const status = col.dataset.col;
    const others = shown(status).filter(x=> x !== task);
    let idx = others.length;
    const els = Array.from(col.querySelectorAll(".td-card")).filter(el=> el.dataset.id !== task.id);
    for(let i = 0; i < els.length; i++){ const r = els[i].getBoundingClientRect(); if(e.clientY < r.top + r.height/2){ idx = i; break; } }
    const prev = others[idx-1], next = others[idx];
    task.pos = prev && next ? ((prev.pos||0) + (next.pos||0)) / 2 : prev ? (prev.pos||0) + 1 : next ? (next.pos||0) - 1 : 0;
    setStatus(task, status);
    save(); draw();
  };
}

const CSS = `
.td-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.td-head h2{margin:0}
.td-lock{font-size:12px;color:#7A5A2A;background:#FFF5E6;border:1px solid #F0D9B5;border-radius:999px;padding:3px 10px}
.td-sp{flex:1}
.td-filter{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:2px;background:var(--card)}
.td-filter button{border:none;background:none;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:600;color:var(--muted);cursor:pointer}
.td-filter button.on{background:var(--brand,#E8743B);color:#fff}
.td-filter b{font-weight:800}
.td-btn{border:1px solid var(--line);background:var(--card);border-radius:999px;padding:6px 12px;font-size:13px;font-weight:600;cursor:pointer;color:var(--ink)}
.td-btn:hover{border-color:var(--brand,#E8743B)}
.td-btn.pri{background:var(--brand,#E8743B);border-color:var(--brand,#E8743B);color:#fff}
.td-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:start}
@media(max-width:900px){.td-cols{grid-template-columns:1fr}}
.td-col{background:#FAF7F3;border:1px solid var(--line);border-radius:12px;padding:10px;min-height:160px}
.td-col.over{border-color:var(--brand,#E8743B);background:#FFF3EA}
.td-ch{display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:14px;padding:2px 4px 8px;color:var(--ink)}
.td-n{font-family:var(--mono);font-size:11px;background:#fff;border:1px solid var(--line);border-radius:999px;padding:1px 8px;color:var(--muted)}
.td-doing .td-ch{color:#9A5B12}.td-done .td-ch{color:#2F7A3D}
.td-add{width:100%;border:1.5px dashed #E8B99A;background:none;color:#C4602F;border-radius:10px;padding:8px;font-weight:700;font-size:13px;cursor:pointer;margin-bottom:8px}
.td-new textarea,.td-card textarea{width:100%;box-sizing:border-box;border:1px solid #E8B99A;border-radius:8px;padding:8px;font:inherit;font-size:14px;resize:vertical;background:#fff}
.td-new{margin-bottom:8px}
.td-list{display:flex;flex-direction:column;gap:8px;min-height:40px}
.td-none{font-size:12.5px;color:var(--muted);text-align:center;padding:14px 6px;font-style:italic}
.td-card{background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px 11px;cursor:pointer;box-shadow:0 1px 2px rgba(0,0,0,.04)}
.td-card:hover{border-color:#E8B99A}
.td-card.dragging{opacity:.4}
.td-card.open{cursor:default;border-color:var(--brand,#E8743B);display:flex;flex-direction:column;gap:8px}
.td-card.is-done .td-tt{text-decoration:line-through;color:var(--muted)}
.td-tt{font-size:14px;font-weight:600;color:var(--ink);white-space:pre-wrap;word-break:break-word}
.td-nt{font-size:12.5px;color:var(--muted);margin-top:4px;white-space:pre-wrap;word-break:break-word}
.td-meta{display:flex;align-items:center;gap:4px;margin-top:8px;min-height:22px}
.td-av{width:22px;height:22px;border-radius:50%;color:#fff;font-size:10px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex:none}
.td-due{font-size:12px;color:var(--muted)}
.td-due.late{color:#C0392B;font-weight:700}
.td-mv{border:1px solid var(--line);background:#fff;border-radius:999px;width:24px;height:24px;font-size:11px;cursor:pointer;color:var(--muted)}
.td-mv:hover{border-color:#4C9A5A;color:#2F7A3D}
.td-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-size:12.5px;color:var(--muted)}
.td-wrap .td-row label{display:inline-flex;align-items:center;gap:4px;margin:0;font-size:12.5px;text-transform:none;letter-spacing:0;font-family:inherit;color:var(--muted)}
.td-wrap .td-btn{white-space:nowrap}
.td-wrap .td-lbl{text-transform:none;letter-spacing:0;font-family:inherit}
.td-wrap .td-pp{display:inline-block;margin:0;text-transform:none;letter-spacing:0;font-family:inherit}
.td-row input,.td-row select{font:inherit;font-size:13px;border:1px solid var(--line);border-radius:6px;padding:3px 6px;margin-left:4px}
.td-lbl{font-size:12px;color:var(--muted);margin-bottom:4px}
.td-who{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.td-who .td-lbl{width:100%}
.td-pp{font-size:12px;border:1px solid var(--line);border-radius:999px;padding:3px 9px;cursor:pointer;user-select:none}
.td-pp input{display:none}
.td-pp.on{background:#FFF0E6;border-color:#E8743B;color:#B4572A;font-weight:600}
.td-del{border:none;background:none;color:#C0392B;font-size:12.5px;cursor:pointer;padding:4px 0}
`;
const st = document.createElement("style"); st.textContent = CSS; (document.head || document.documentElement).appendChild(st);

window.MTD = { render };
})();
