/* =====================================================================
   EDITING BOARD — one calendar of every video waiting for the editor
   (Cyberflow team app, tools.dubuddy.in)

   WHAT THIS IS: a space inside Marketing (index.html, type "editing"). It has
   no data of its own. Every card in every Social Media space that has an
   "✂️ Edited by" person and date (social-space.js, card → Details) shows up
   here on its edit date. The editor opens a card, sees the channel, the brief
   and the raw video, uploads the edit on the full card, then presses
   "✅ Video is edited": the card gets editedAt and leaves the calendar.
   index.html calls EDX.render(space, host, opt); it is drawn in a shadow root.
   opt: { pieces() → [{spaceId, spaceName, card}], people() → [{id,name}],
          me() → {id,name}|null, canMark(piece) → bool,
          markEdited(piece, link) , openCard(piece) }
   ===================================================================== */
(function(){
"use strict";

const CSS = `
:host{display:block;color-scheme:light;
  --bg:#FCFBF8; --surface:#FFFFFF; --surface-2:#F6F4EF; --surface-4:#FAF8F3;
  --ink:#1A1815; --ink-2:#56514A; --ink-3:#8C867C; --line:#E6E1D8; --line-2:#D2CCC0;
  --accent:#D4541E; --accent-ink:#A83E12; --accent-soft:#FBEBE2;
  --good:#17784F; --good-soft:#E4F2EA; --crit:#AE2318; --crit-soft:#FBE8E5;
  --sans:"Figtree",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,monospace; --r:10px; --r-s:7px}
*{box-sizing:border-box}
[hidden]{display:none!important}
.root{color:var(--ink);font-family:var(--sans);font-size:14px;line-height:1.5;text-align:left}
button{font:inherit;color:inherit;cursor:pointer;background:none;border:none;padding:0}
select,input{font:inherit;color:inherit}
p{margin:0} h3,h4{margin:0;letter-spacing:-.018em}
.hint{font-size:12px;color:var(--ink-3)}
.lbl{font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3)}
.btn{border:1px solid var(--line-2);background:var(--surface);border-radius:var(--r-s);padding:7px 13px;font-size:12.5px;font-weight:600;color:var(--ink-2)}
.btn:hover{border-color:var(--ink-3)}
.btn.pri{background:var(--accent);border-color:var(--accent);color:#fff}
.btn.good{background:var(--good);border-color:var(--good);color:#fff}
.bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
.nav{display:flex;align-items:center;gap:8px}
.navbtn{width:30px;height:30px;border:1px solid var(--line-2);border-radius:8px;display:grid;place-items:center;background:var(--surface);font-size:15px;color:var(--ink-2)}
.navbtn:hover{border-color:var(--accent);color:var(--accent)}
.nav h3{font-size:18px;min-width:150px}
.fsel{display:flex;align-items:center;gap:7px;font-size:12.5px;color:var(--ink-2)}
.fsel select{border:1px solid var(--line-2);border-radius:var(--r-s);padding:6px 9px;background:var(--surface);font-size:12.5px}
.late{display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:var(--crit-soft);border:1px solid color-mix(in srgb,var(--crit) 30%,transparent);border-radius:var(--r);padding:10px 12px;margin-bottom:14px}
.late b{color:var(--crit);font-size:12.5px}
.grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;min-width:720px}
.dow{font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);text-align:center;padding:4px 0}
.day{border:1px solid var(--line);border-radius:var(--r-s);min-height:108px;padding:6px;background:var(--surface);display:flex;flex-direction:column;gap:4px}
.day.pad{background:transparent;border-color:transparent}
.day.today{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.day.past{background:var(--surface-4)}
.dn{font-family:var(--mono);font-size:11px;color:var(--ink-3);display:flex;justify-content:space-between}
.dn .n{font-weight:600;color:var(--accent-ink)}
.pc{display:block;width:100%;text-align:left;border:1px solid var(--line);border-left:3px solid var(--pc);border-radius:5px;padding:5px 7px;background:color-mix(in srgb,var(--pc) 8%,var(--surface))}
.pc:hover{border-color:var(--ink-3)}
.pc b{display:block;font-size:11.5px;font-weight:600;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pc span{display:block;font-size:10px;color:var(--ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pc.late{border-left-color:var(--crit);background:var(--crit-soft)}
.pc.done{opacity:.6}
.pc.done b{text-decoration:line-through}
.empty{border:1px dashed var(--line-2);border-radius:var(--r);padding:24px;text-align:center;color:var(--ink-3);margin-top:14px}
.empty h4{font-size:14px;color:var(--ink-2);margin-bottom:4px}
.legend{display:flex;gap:12px;flex-wrap:wrap;margin-top:12px}
.legend span{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--ink-2)}
.legend i{width:9px;height:9px;border-radius:3px;display:block}
.scrim{position:fixed;inset:0;background:rgba(10,8,5,.44);z-index:80;display:none;place-items:center;padding:20px}
.scrim.on{display:grid}
.modal{background:var(--surface);border:1px solid var(--line);border-radius:14px;width:min(600px,100%);max-height:88vh;overflow:auto;box-shadow:0 18px 50px rgba(10,8,5,.22)}
.mh{padding:18px 20px 10px;border-bottom:1px solid var(--line)}
.mh h3{font-size:18px;margin-top:4px}
.chan{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;border-radius:999px;padding:3px 10px;background:color-mix(in srgb,var(--pc) 14%,transparent);color:var(--pc)}
.mb{padding:14px 20px;display:flex;flex-direction:column;gap:12px}
.kvs{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px}
.kv{border:1px solid var(--line);border-radius:var(--r-s);padding:8px 10px;background:var(--surface-4)}
.kv .lbl{display:block;margin-bottom:2px}
.kv b{font-size:13px}
.txt{white-space:pre-wrap;font-size:13px;color:var(--ink-2);border:1px solid var(--line);border-radius:var(--r-s);padding:9px 11px;background:var(--surface-4)}
.raw{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.raw a{color:var(--accent-ink);font-weight:600}
.mf{padding:12px 20px 16px;border-top:1px solid var(--line);display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:var(--surface-4)}
.mf input{flex:1;min-width:200px;border:1px solid var(--line-2);border-radius:var(--r-s);padding:7px 10px;font-size:12.5px}
.donebar{border-radius:var(--r-s);padding:8px 11px;background:var(--good-soft);color:var(--good);font-size:12.5px;font-weight:600}
.agenda{display:none}
@media (max-width:820px){ /* a phone: the days as a list instead of a 7-column grid */
  .cal,.late-bar{display:none} .agenda{display:block}
  .agenda .ad{font-weight:700;font-size:13px;margin:14px 0 6px} .agenda .ad.t{color:var(--accent-ink)} .agenda .ad.l{color:var(--crit)}
  .agenda .pc{padding:12px 13px;margin-bottom:7px;border-radius:9px} .agenda .pc b{font-size:14.5px;white-space:normal} .agenda .pc span{font-size:12px}
  .nav h3{min-width:0} .fsel{margin-left:0!important} .navbtn{width:40px;height:40px} .fsel select,.mf input{font-size:16px;min-height:40px}
  .mf .btn{flex:1 1 100%;padding:12px;margin-left:0!important} .mf input{flex:1 1 100%}
}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:#fff;font-size:12.5px;font-weight:600;padding:9px 15px;border-radius:999px;z-index:95;opacity:0;pointer-events:none;transition:opacity .18s}
.toast.on{opacity:1}
`;

let HOST=null, R=null, SPACE=null, OPT={};
let MONTH="", WHO="", SHOWDONE=false, OPEN=null;
const $ = s => R.querySelector(s);
const esc = s => String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const isoD = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const today = () => isoD(new Date());
const dmy = s => s ? new Date(s+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"}) : "—";
const dlong = s => s ? new Date(s+"T00:00:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"}) : "—";
function hue(n){ let h=0; for(const ch of String(n)) h=(h*31+ch.charCodeAt(0))%360; return h; }
const chanColor = name => `hsl(${hue(name)} 55% 40%)`;
const PLAT = { yt:"YouTube", ig:"Instagram" };
function toast(m){ const t=$("#toast"); t.textContent=m; t.classList.add("on"); clearTimeout(t._x); t._x=setTimeout(()=>t.classList.remove("on"),2600); }

/* every piece waiting for (or done by) an editor */
function all(){ return ((OPT.pieces && OPT.pieces()) || []).filter(p=>p.card && p.card.editorId && p.card.editDate); }
function shown(){
  return all().filter(p=> (SHOWDONE || !p.card.editedAt) && (!WHO || p.card.editorId===WHO));
}
const titleOf = c => (c.pre && c.pre.title) || c.idea || "Untitled video";

function mount(){
  if(HOST) return;
  HOST = document.createElement("div"); HOST.className = "edx-host";
  R = HOST.attachShadow({mode:"open"});
  R.innerHTML = `<style>${CSS}</style><div class="root"><section id="body"></section>
    <div class="scrim" id="scrim"><div class="modal" role="dialog" aria-modal="true" id="modal"></div></div>
    <div class="toast" id="toast" role="status"></div></div>`;
  $("#scrim").onclick = e=>{ if(e.target===$("#scrim")) closeCard(); };
  document.addEventListener("keydown", e=>{ if(e.key==="Escape" && HOST.isConnected && $("#scrim").classList.contains("on")) closeCard(); });
}

function draw(){
  const B = $("#body");
  const me = OPT.me && OPT.me();
  const editors = [...new Map(all().map(p=>[p.card.editorId, p.card.editor || "Someone"])).entries()];
  if(WHO===null) WHO = "";
  const list = shown();
  if(!MONTH){ const ds = list.filter(p=>!p.card.editedAt).map(p=>p.card.editDate).sort(); MONTH = (ds.find(d=>d>=today()) || today()).slice(0,7); }
  const y = Number(MONTH.slice(0,4)), m = Number(MONTH.slice(5,7))-1;
  const start = (new Date(y,m,1).getDay()+6)%7, dim = new Date(y,m+1,0).getDate(), t = today();
  const late = list.filter(p=>!p.card.editedAt && p.card.editDate < t).sort((a,b)=>a.card.editDate.localeCompare(b.card.editDate));
  const chip = p=>{ const c=p.card, done=!!c.editedAt, isLate=!done && c.editDate<t;
    return `<button class="pc ${isLate?"late":""} ${done?"done":""}" type="button" data-open="${esc(p.spaceId)}|${esc(c.id)}" style="--pc:${chanColor(p.spaceName)}"
      title="${esc(titleOf(c))} — ${esc(p.spaceName)}"><b>${done?"✅ ":""}${esc(titleOf(c))}</b><span>${esc(p.spaceName)}${c.editor?" · "+esc(c.editor):""}</span></button>`; };
  let cells = "";
  for(let i=0;i<start;i++) cells += `<div class="day pad"></div>`;
  for(let d=1; d<=dim; d++){
    const key = `${MONTH}-${String(d).padStart(2,"0")}`;
    const its = list.filter(p=>p.card.editDate===key);
    cells += `<div class="day ${key===t?"today":""} ${key<t?"past":""}"><span class="dn"><span>${d}</span>${its.length?`<span class="n">${its.length} to edit</span>`:""}</span>${its.map(chip).join("")}</div>`;
  }
  /* the phone's list: what's late first, then this month's days that have videos */
  const month = list.filter(p=>p.card.editDate.slice(0,7)===MONTH && !late.includes(p)), days = [...new Set(month.map(p=>p.card.editDate))].sort();
  const agenda = `<div class="agenda">${late.length?`<div class="ad l">⏰ Past the edit date</div>${late.map(chip).join("")}`:""}
    ${days.map(d=>`<div class="ad ${d===t?"t":""}">${d===t?"Today · ":""}${esc(dlong(d))}</div>${month.filter(p=>p.card.editDate===d).map(chip).join("")}`).join("")}
    ${all().length&&!days.length&&!late.length?`<div class="empty"><h4>Nothing to edit this month</h4></div>`:""}</div>`;
  const chans = [...new Set(list.map(p=>p.spaceName))];
  B.innerHTML = `
    <div class="bar">
      <div class="nav">
        <button class="navbtn" data-mv="-1" title="Previous month">‹</button>
        <h3>${new Date(y,m,1).toLocaleDateString("en-GB",{month:"long",year:"numeric"})}</h3>
        <button class="navbtn" data-mv="1" title="Next month">›</button>
        <button class="btn" data-today>Today</button>
      </div>
      <label class="fsel" style="margin-left:auto">Editor
        <select id="who"><option value="">Everyone</option>${editors.map(([id,n])=>`<option value="${esc(id)}" ${WHO===id?"selected":""}>${esc(n)}${me&&me.id===id?" (me)":""}</option>`).join("")}</select></label>
      <label class="fsel"><input type="checkbox" id="showdone" ${SHOWDONE?"checked":""}> Show edited</label>
    </div>
    ${late.length?`<div class="late late-bar"><b>⏰ ${late.length} past the edit date:</b>${late.map(chip).join("")}</div>`:""}
    ${agenda}
    <div class="cal" style="overflow-x:auto"><div class="grid">
      ${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>`<div class="dow">${d}</div>`).join("")}${cells}
    </div></div>
    ${all().length ? (chans.length?`<div class="legend">${chans.map(n=>`<span><i style="background:${chanColor(n)}"></i>${esc(n)}</span>`).join("")}</div>`:"")
      : `<div class="empty"><h4>Nothing to edit yet</h4><p>In any Social Media space, open a card and fill in <b>✂️ Edited by</b> — a date and the editor. It lands here on that day.</p></div>`}`;
  B.querySelectorAll("[data-mv]").forEach(b=>b.onclick=()=>{ const d=new Date(y, m+Number(b.dataset.mv), 1); MONTH=isoD(d).slice(0,7); draw(); });
  B.querySelector("[data-today]").onclick=()=>{ MONTH=today().slice(0,7); draw(); };
  $("#who").onchange=e=>{ WHO=e.target.value; draw(); };
  $("#showdone").onchange=e=>{ SHOWDONE=e.target.checked; draw(); };
  B.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{ const [sid,cid]=b.dataset.open.split("|"); openCard(sid,cid); });
}

function find(sid, cid){ return all().find(p=>p.spaceId===sid && p.card.id===cid) || null; }
function openCard(sid, cid){
  const p = find(sid, cid); if(!p) return;
  OPEN = { sid, cid };
  const c = p.card, raw = c.raw, canMark = !!(OPT.canMark && OPT.canMark(p));
  const plats = (Array.isArray(c.platforms)&&c.platforms.length?c.platforms:[c.platform]).filter(Boolean).map(x=>PLAT[x]||x).join(" + ");
  const kv = (l,v)=> v ? `<div class="kv"><span class="lbl">${l}</span><b>${v}</b></div>` : "";
  const txt = (l,v)=> v ? `<div><div class="lbl" style="margin-bottom:4px">${l}</div><div class="txt">${esc(v)}</div></div>` : "";
  $("#modal").innerHTML = `
    <div class="mh"><span class="chan" style="--pc:${chanColor(p.spaceName)}">${esc(p.spaceName)}</span>
      <h3>${esc(titleOf(c))}</h3></div>
    <div class="mb">
      ${c.editedAt?`<div class="donebar">✅ Edited ${esc(dmy(c.editedAt))}${c.editedBy?` by ${esc(c.editedBy)}`:""}${c.editedLink?` · <a href="${esc(c.editedLink)}" target="_blank" rel="noopener">edited video ↗</a>`:""}</div>`:""}
      <div class="kvs">
        ${kv("✂️ Edit by", esc(dlong(c.editDate)) + (c.editor?` · ${esc(c.editor)}`:""))}
        ${kv("📤 Goes live", c.scheduled ? esc(dlong(c.scheduled)) + (c.time?` · ${esc(c.time)}`:"") : "")}
        ${kv("Posted by", esc(c.poster||""))}
        ${kv("Platform", esc(plats))}
      </div>
      <div><div class="lbl" style="margin-bottom:4px">Raw video</div><div class="raw">${
        !raw ? `<span class="hint">No raw video on the card yet.</span>`
        : raw.kind==="link" ? `<a href="${esc(raw.url)}" target="_blank" rel="noopener">▶ Open the raw video ↗</a>`
        : `<span>📁 <b>${esc(raw.name||"Uploaded file")}</b></span><span class="hint">— open the full card to play or download it.</span>`}</div></div>
      ${txt("Editing brief", c.editBrief)}
      ${txt("Description / caption", c.pre && c.pre.desc)}
      ${txt("Script", c.pre && c.pre.script)}
      ${txt("Comments & reference", c.pre && c.pre.refNote)}
    </div>
    <div class="mf">
      <button class="btn" data-full>Open the full card ↗</button>
      ${!c.editedAt && canMark ? `<input id="elink" placeholder="Link to the edited video (optional)" value="">
        <button class="btn good" data-done>✅ Video is edited</button>` : ""}
      <button class="btn" data-close style="margin-left:auto">Close</button>
    </div>`;
  $("#modal").querySelector("[data-close]").onclick = closeCard;
  $("#modal").querySelector("[data-full]").onclick = ()=>{ closeCard(); if(OPT.openCard) OPT.openCard(p); };
  const dn = $("#modal").querySelector("[data-done]");
  if(dn) dn.onclick = ()=>{
    const link = ($("#elink").value||"").trim();
    if(link && !/^https?:\/\//i.test(link)){ toast("The link has to start with https://"); return; }
    closeCard();
    if(OPT.markEdited) OPT.markEdited(p, link);
    toast(`“${titleOf(c)}” marked edited — off the board`);
  };
  $("#scrim").classList.add("on");
}
function closeCard(){ $("#scrim").classList.remove("on"); OPEN=null; }

window.EDX = {
  render: function(space, wrap, opt){
    mount();
    OPT = opt || {};
    if(SPACE!==space){ SPACE=space; MONTH=""; WHO=""; SHOWDONE=false; closeCard();
      /* the editor lands on their own videos */
      const me = OPT.me && OPT.me(); if(me && all().some(p=>p.card.editorId===me.id)) WHO = me.id; }
    if(HOST.parentNode!==wrap) wrap.appendChild(HOST);
    draw();
    if(OPEN){ const o=OPEN; if(find(o.sid,o.cid)) openCard(o.sid,o.cid); else closeCard(); }
  }
};
})();
