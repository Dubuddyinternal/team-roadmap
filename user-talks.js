/* =====================================================================
   📇 USER CONVERSATIONS — a tab in Marketing spaces (window.UT)

   The team logs every conversation it has with a user: when, who, their
   contact, exam, channel, what they said, tags, and a follow-up to tick off.
   Search and filter the list, open a row to change it, download it as CSV.

   Rows live in the user_talks table (supabase/stage27_user_talks.sql), one
   per conversation, so several people can log at once without overwriting
   each other. The database decides who may read, add, change and delete.

   UT.render(wrap, space, opt)  opt: { supa, team, me(), people(), canEdit(),
                                       isAdmin(), toast(msg) }
   ===================================================================== */
(function(){
"use strict";

const WHO = ["Student", "Parent", "Teacher", "Other"];
const CHANNELS = ["Call", "WhatsApp", "In person", "Instagram DM", "Email", "Video call", "Other"];
const TAGS = ["Pricing", "Feature request", "Bug / problem", "Content", "Praise", "Complaint", "Competitor mention", "Wants to buy", "Not interested"];

let OPT = {}, SPACE = null, WRAP = null;
let ROWS = [], STATE = "idle", ERR = "", CH = null, CH_KEY = "";
const F = { q:"", who:"", channel:"", tag:"", by:"", open:false };

const esc = s=> String(s == null ? "" : s).replace(/[&<>"']/g, c=> ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
const sb = ()=> OPT.supa || null;
const me = ()=> (OPT.me && OPT.me()) || null;
const toast = m=> OPT.toast ? OPT.toast(m) : alert(m);
const today = ()=>{ const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const fmtDate = s=>{ if(!s) return ""; const d = new Date(s + "T00:00:00"); return isNaN(d) ? s : d.toLocaleDateString(undefined, { day:"numeric", month:"short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" }); };
function person(id){
  const p = ((OPT.people && OPT.people()) || []).find(x=> x.id === id);
  return p ? p.name : (id ? "Someone who left" : "—");
}
function canChange(r){ const m = me(); return !!m && (r.talked_by === m.id || (OPT.canEdit && OPT.canEdit())); }
function canDelete(r){ const m = me(); return !!m && (r.talked_by === m.id || (OPT.isAdmin && OPT.isAdmin())); }
function dbErr(e){
  const m = (e && (e.message || e.details)) || String(e || "");
  if(/user_talks/.test(m) && /(does not exist|not find|schema cache)/i.test(m)) return "SETUP";
  if(/row-level security|permission/i.test(m)) return "You don't have permission to do that.";
  return m;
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
.ut-stats{display:flex;gap:16px;flex-wrap:wrap;font-size:13px;color:var(--muted);margin:0 0 10px}
.ut-stats b{color:var(--ink);font-size:15px}
.ut-tw{border:1px solid var(--line);border-radius:12px;overflow:auto;background:var(--card)}
.ut-t{width:100%;border-collapse:collapse;font-size:13.5px;min-width:980px}
.ut-t th{position:sticky;top:0;background:var(--paper);text-align:left;font-size:11.5px;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);font-weight:600;padding:9px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
.ut-t td{padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}
.ut-t tr:last-child td{border-bottom:0}
.ut-t tbody tr{cursor:pointer}
.ut-t tbody tr:hover td{background:var(--paper)}
.ut-t .nm{font-weight:600}
.ut-t .sm{font-size:12px;color:var(--muted)}
.ut-said{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;max-width:360px;line-height:1.4;white-space:pre-wrap}
.ut-tag{display:inline-block;border-radius:999px;background:var(--paper);border:1px solid var(--line-strong);font-size:11.5px;padding:2px 8px;margin:0 4px 4px 0;white-space:nowrap}
.ut-fu{display:flex;gap:6px;align-items:flex-start;max-width:220px}
.ut-fu input{margin-top:2px}
.ut-fu.done span{text-decoration:line-through;color:var(--muted)}
.ut-empty{padding:28px;text-align:center;color:var(--muted)}
.ut-setup{border:1px dashed var(--line-strong);border-radius:12px;padding:18px;background:var(--paper);line-height:1.5}
.ut-ov{position:fixed;inset:0;background:rgba(20,16,12,.38);z-index:900;display:flex;align-items:flex-start;justify-content:center;padding:6vh 16px;overflow:auto}
.ut-dlg{background:var(--card);border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.25);width:min(640px,100%);padding:20px 22px}
.ut-dlg h3{margin:0 0 14px;font-size:18px}
.ut-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}
.ut-grid .full{grid-column:1/-1}
.ut-dlg label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600;color:var(--muted)}
.ut-dlg input,.ut-dlg select,.ut-dlg textarea{font:inherit;font-size:14px;font-weight:400;color:var(--ink);border:1px solid var(--line-strong);border-radius:8px;padding:8px 10px;background:var(--card)}
.ut-dlg textarea{resize:vertical;min-height:90px}
.ut-chips{display:flex;flex-wrap:wrap;gap:6px}
.ut-chip{border:1px solid var(--line-strong);background:var(--card);border-radius:999px;padding:4px 10px;font:inherit;font-size:12.5px;font-weight:400;cursor:pointer;color:var(--ink)}
.ut-chip.on{background:var(--accent,#e8622c);border-color:var(--accent,#e8622c);color:#fff}
.ut-chk{flex-direction:row !important;align-items:center;gap:8px !important;font-weight:400 !important;color:var(--ink) !important}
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
}
function subscribe(){
  const s = sb();
  const key = OPT.team + ":" + SPACE.id;
  if(!s || typeof s.channel !== "function" || CH_KEY === key) return;
  unsubscribe();
  CH_KEY = key;
  let t = null;
  const again = ()=>{ clearTimeout(t); t = setTimeout(async ()=>{ if(!isShown()) return; await load(); draw(); }, 400); };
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

/* ---------------------------------------------------------------- list */
function filtered(){
  const q = F.q.trim().toLowerCase();
  return ROWS.filter(r=>{
    if(F.who && r.who !== F.who) return false;
    if(F.channel && r.channel !== F.channel) return false;
    if(F.tag && !(r.tags || []).includes(F.tag)) return false;
    if(F.by && r.talked_by !== F.by) return false;
    if(F.open && !(r.follow_up && !r.follow_done)) return false;
    if(q){
      const hay = [r.user_name, r.contact, r.exam, r.said, r.follow_up, r.who, r.channel, (r.tags || []).join(" "), person(r.talked_by)].join(" ").toLowerCase();
      if(hay.indexOf(q) < 0) return false;
    }
    return true;
  });
}
function opts(list, cur, all){ return '<option value="">' + esc(all) + '</option>' + list.map(x=> '<option value="' + esc(x[0]) + '"' + (x[0] === cur ? " selected" : "") + '>' + esc(x[1]) + '</option>').join(""); }

function draw(){
  if(!WRAP) return;
  let root = WRAP.querySelector(".ut-root");
  if(!root){ root = document.createElement("section"); root.className = "module-block ut-root"; WRAP.appendChild(root); }
  const head = '<div class="module-head"><h2>📇 User conversations</h2></div>'
    + '<div class="hint" style="margin:0 0 12px">Every conversation the team has with a user, in one place: who they are, what they said, and what we need to do next. Click a row to open it.</div>';
  if(STATE === "loading" || STATE === "idle"){ root.innerHTML = head + '<div class="ut-empty">Loading…</div>'; return; }
  if(STATE === "setup"){
    root.innerHTML = head + '<div class="ut-setup"><b>One step before this works:</b> run <code>supabase/stage27_user_talks.sql</code> once in the Supabase SQL editor. It adds the table conversations are saved in, and its rules. Then refresh this page.</div>';
    return;
  }
  if(STATE === "error"){ root.innerHTML = head + '<div class="ut-setup">Couldn\'t load conversations: ' + esc(ERR) + '</div>'; return; }

  const rows = filtered();
  const weekAgo = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const thisWeek = ROWS.filter(r=> r.talked_on >= weekAgo).length;
  const openFu = ROWS.filter(r=> r.follow_up && !r.follow_done).length;
  const byIds = Array.from(new Set(ROWS.map(r=> r.talked_by).filter(Boolean)));
  const people = byIds.map(id=> [id, person(id)]).sort((a, b)=> a[1].localeCompare(b[1]));

  let h = head
    + '<div class="ut-bar">'
    + '<button class="tool sm" data-new style="font-weight:600">＋ Log a conversation</button>'
    + '<input type="search" data-f="q" placeholder="Search name, phone, exam, what they said…" value="' + esc(F.q) + '">'
    + '<select data-f="who">' + opts(WHO.map(x=> [x, x]), F.who, "Everyone") + '</select>'
    + '<select data-f="channel">' + opts(CHANNELS.map(x=> [x, x]), F.channel, "All channels") + '</select>'
    + '<select data-f="tag">' + opts(TAGS.map(x=> [x, x]), F.tag, "All tags") + '</select>'
    + '<select data-f="by">' + opts(people, F.by, "Anyone in the team") + '</select>'
    + '<label><input type="checkbox" data-f="open"' + (F.open ? " checked" : "") + '> Open follow-ups</label>'
    + '<button class="tool sm" data-csv title="Everything in the list below, as a spreadsheet">⬇ CSV</button>'
    + '</div>'
    + '<div class="ut-stats"><span><b>' + ROWS.length + '</b> conversations</span><span><b>' + thisWeek + '</b> in the last 7 days</span><span><b>' + openFu + '</b> follow-ups open</span>'
    + (rows.length !== ROWS.length ? '<span>showing <b>' + rows.length + '</b></span>' : '') + '</div>';
  if(!ROWS.length){
    h += '<div class="ut-tw"><div class="ut-empty">No conversations yet. Talked to a user today? Click <b>＋ Log a conversation</b>.</div></div>';
  } else if(!rows.length){
    h += '<div class="ut-tw"><div class="ut-empty">Nothing matches these filters.</div></div>';
  } else {
    h += '<div class="ut-tw"><table class="ut-t"><thead><tr><th>Date</th><th>User</th><th>Who · exam</th><th>Channel</th><th>What they said</th><th>Tags</th><th>Follow-up</th><th>Talked to by</th></tr></thead><tbody>';
    rows.forEach(r=>{
      h += '<tr data-id="' + esc(r.id) + '">'
        + '<td style="white-space:nowrap">' + esc(fmtDate(r.talked_on)) + '</td>'
        + '<td><div class="nm">' + esc(r.user_name) + '</div>' + (r.contact ? '<div class="sm">' + esc(r.contact) + '</div>' : '') + '</td>'
        + '<td>' + esc(r.who) + (r.exam ? '<div class="sm">' + esc(r.exam) + '</div>' : '') + '</td>'
        + '<td style="white-space:nowrap">' + esc(r.channel) + '</td>'
        + '<td><div class="ut-said">' + esc(r.said) + '</div></td>'
        + '<td>' + (r.tags || []).map(t=> '<span class="ut-tag">' + esc(t) + '</span>').join("") + '</td>'
        + '<td>' + (r.follow_up ? '<label class="ut-fu' + (r.follow_done ? " done" : "") + '" data-stop><input type="checkbox" data-done' + (r.follow_done ? " checked" : "") + (canChange(r) ? "" : " disabled") + ' title="Done"><span>' + esc(r.follow_up) + '</span></label>' : '<span class="sm">—</span>') + '</td>'
        + '<td style="white-space:nowrap">' + esc(person(r.talked_by)) + '</td>'
        + '</tr>';
    });
    h += '</tbody></table></div>';
  }
  /* keep the search box's caret while typing */
  const act = document.activeElement, wasQ = act && act.dataset && act.dataset.f === "q" && root.contains(act), pos = wasQ ? act.selectionStart : 0;
  root.innerHTML = h;
  if(wasQ){ const q = root.querySelector('[data-f="q"]'); q.focus(); try{ q.setSelectionRange(pos, pos); }catch(_){ } }
  wire(root);
}

function wire(root){
  root.querySelector("[data-new]").onclick = ()=> openForm(null);
  const csv = root.querySelector("[data-csv]"); if(csv) csv.onclick = downloadCsv;
  root.querySelectorAll("[data-f]").forEach(el=>{
    const k = el.dataset.f;
    const set = ()=>{ F[k] = el.type === "checkbox" ? el.checked : el.value; draw(); };
    if(k === "q") el.oninput = set; else el.onchange = set;
  });
  root.querySelectorAll("tbody tr").forEach(tr=>{
    tr.onclick = e=>{ if(e.target.closest("[data-stop]")) return; const r = ROWS.find(x=> x.id === tr.dataset.id); if(r) openForm(r); };
  });
  root.querySelectorAll("[data-done]").forEach(cb=>{
    cb.onchange = async ()=>{
      const r = ROWS.find(x=> x.id === cb.closest("tr").dataset.id);
      if(!r) return;
      const was = r.follow_done; r.follow_done = cb.checked; draw();
      const res = await sb().from("user_talks").update({ follow_done:r.follow_done }).eq("id", r.id);
      if(res.error){ r.follow_done = was; draw(); toast("Not saved: " + dbErr(res.error)); }
    };
  });
}

/* ---------------------------------------------------------------- the form */
function openForm(r){
  const isNew = !r, ro = !isNew && !canChange(r);
  const d = r ? Object.assign({}, r, { tags:(r.tags || []).slice() }) : { talked_on:today(), user_name:"", contact:"", who:"Student", exam:"", channel:"Call", said:"", tags:[], follow_up:"", follow_done:false };
  const ov = document.createElement("div"); ov.className = "ut-ov";
  const dis = ro ? " disabled" : "";
  const sel = (list, cur)=> list.concat(list.indexOf(cur) < 0 && cur ? [cur] : []).map(x=> '<option' + (x === cur ? " selected" : "") + '>' + esc(x) + '</option>').join("");
  ov.innerHTML = '<div class="ut-dlg" role="dialog" aria-modal="true">'
    + '<h3>' + (isNew ? "Log a conversation" : ro ? "Conversation" : "Edit conversation") + '</h3>'
    + '<div class="ut-grid">'
    + '<label>User\'s name<input data-k="user_name" maxlength="120" value="' + esc(d.user_name) + '"' + dis + '></label>'
    + '<label>Phone / email / Instagram<input data-k="contact" maxlength="160" value="' + esc(d.contact) + '"' + dis + '></label>'
    + '<label>Who<select data-k="who"' + dis + '>' + sel(WHO, d.who) + '</select></label>'
    + '<label>Exam / class<input data-k="exam" maxlength="80" placeholder="e.g. CUET 2026, Class 12" value="' + esc(d.exam) + '"' + dis + '></label>'
    + '<label>Channel<select data-k="channel"' + dis + '>' + sel(CHANNELS, d.channel) + '</select></label>'
    + '<label>Date<input type="date" data-k="talked_on" value="' + esc(d.talked_on) + '"' + dis + '></label>'
    + '<label class="full">What they said<textarea data-k="said" maxlength="5000" placeholder="Their questions, problems, what they liked, what they asked for…"' + dis + '>' + esc(d.said) + '</textarea></label>'
    + '<div class="full"><label style="margin-bottom:6px">Tags</label><div class="ut-chips">' + TAGS.map(t=> '<button type="button" class="ut-chip' + (d.tags.includes(t) ? " on" : "") + '" data-tag="' + esc(t) + '"' + dis + '>' + esc(t) + '</button>').join("") + '</div></div>'
    + '<label class="full">Follow-up <span style="font-weight:400">(optional) what we need to do next</span><input data-k="follow_up" maxlength="1000" placeholder="e.g. Send the CUET mock test link on WhatsApp" value="' + esc(d.follow_up) + '"' + dis + '></label>'
    + '<label class="full ut-chk"><input type="checkbox" data-k="follow_done"' + (d.follow_done ? " checked" : "") + dis + '> Follow-up done</label>'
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
    if(!confirm("Delete the conversation with " + r.user_name + "?")) return;
    const res = await sb().from("user_talks").delete().eq("id", r.id);
    if(res.error){ toast("Not deleted: " + dbErr(res.error)); return; }
    ROWS = ROWS.filter(x=> x.id !== r.id); close(); draw(); toast("Deleted");
  };
  const save = ov.querySelector("[data-save]");
  if(save) save.onclick = async ()=>{
    ov.querySelectorAll("[data-k]").forEach(el=>{ const k = el.dataset.k; d[k] = el.type === "checkbox" ? el.checked : el.value.trim(); });
    if(!d.user_name){ ov.querySelector('[data-k="user_name"]').focus(); toast("Add the user's name"); return; }
    if(!d.talked_on) d.talked_on = today();
    const row = { talked_on:d.talked_on, user_name:d.user_name, contact:d.contact, who:d.who, exam:d.exam, channel:d.channel, said:d.said, tags:d.tags, follow_up:d.follow_up, follow_done:!!(d.follow_up && d.follow_done) };
    save.disabled = true; save.textContent = "Saving…";
    let res;
    if(isNew){
      const m = me();
      Object.assign(row, { id:uuid(), team_slug:OPT.team, space_id:SPACE.id, talked_by:m && m.id, created_at:new Date().toISOString() });
      const ins = Object.assign({}, row); delete ins.created_at;
      res = await sb().from("user_talks").insert(ins);
      if(!res.error) ROWS.unshift(row);
    } else {
      res = await sb().from("user_talks").update(row).eq("id", r.id);
      if(!res.error) Object.assign(r, row);
    }
    if(res.error){
      save.disabled = false; save.textContent = isNew ? "Save conversation" : "Save changes";
      const e = dbErr(res.error);
      toast(e === "SETUP" ? "Run supabase/stage27_user_talks.sql in Supabase first." : "Not saved: " + e);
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
  const rows = filtered();
  const q = v=> '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
  const lines = [["Date","User","Contact","Who","Exam / class","Channel","What they said","Tags","Follow-up","Follow-up done","Talked to by"].map(q).join(",")];
  rows.forEach(r=> lines.push([r.talked_on, r.user_name, r.contact, r.who, r.exam, r.channel, r.said, (r.tags || []).join("; "), r.follow_up, r.follow_done ? "yes" : "", person(r.talked_by)].map(q).join(",")));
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
    if(changed){ ROWS = []; STATE = "idle"; Object.assign(F, { q:"", who:"", channel:"", tag:"", by:"", open:false }); }
    draw();
    if(changed || fresh || STATE !== "ready") load().then(()=>{ if(SPACE && SPACE.id === space.id) draw(); });
    subscribe();
  },
  leave: function(){ unsubscribe(); WRAP = null; },
};
})();
