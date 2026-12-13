/* =====================================================================
   WORKSHOPS — timed sticky-note brainstorms, live for the whole team
   (Cyberflow team app, tools.dubuddy.in · spec "Brand Workshop tab", 6 Dec 2026)

   WHAT THIS IS: a WORKSHOPS section in the sidebar, under Spaces. A
   facilitator starts a workshop from a template (the first one is the
   Brand & Marketing Workshop: 6 rounds plus a welcome and a dot vote,
   80 minutes), links it to one space, and everyone in the team writes
   sticky notes on the same board while a shared timer runs.

   PHASE 1 (this file): sidebar section, + New workshop, View all
   workshops, the workshop page (title, date, facilitator, linked space,
   Present toggle), the board (rounds as rows of sections), sticky notes
   (add, edit, delete, drag inside and between sections, tags), the
   shared timer (Start, Pause, +1 min, Reset, a chime at zero) and live
   sync for all of it. Phases 2 and 3 (dot voting, quiet writing, lock,
   reveal, grouping, Close workshop and its outputs, PDF export, custom
   templates) build on the same tables.

   DATA: Supabase tables workshops, workshop_sections, workshop_notes,
   workshop_timer (+ workshop_templates, workshop_votes), made by
   supabase/stage26a_workshops.sql. The database decides who may do what:
   anyone in the team adds notes; you change your own notes; only the
   facilitator (who made it) or a team admin runs the timer and deletes.
   Nothing about workshops is saved in team_data.

   TIMER: the row keeps the END TIME while running (ends_at) and the
   seconds left while paused (remaining_seconds). Every browser shows
   max(0, ends_at − server now), redrawn every 250 ms, and corrects for
   its own clock with the database time read on connect (workshop_now()).

   index.html calls WK.boot(opt) once after sign-in, WK.render(id, host,
   opt) while a workshop is open, WK.leave() when you go elsewhere, and
   reads WK.sidebar() / WK.all() for the sidebar and View all workshops.
   It is drawn inside a shadow root so its styles and the app's never touch.
   ===================================================================== */
(function(){
"use strict";

/* ============================================================ TEMPLATE
   The same rounds as the row added by stage26a_workshops.sql (same id).
   Used when the table can't be read (local mode, or before the SQL ran). */
const BRAND = {
  id: "7b1c2a4e-0d5f-4c1a-9a51-b4a7e0c0b001",
  name: "Brand & Marketing Workshop",
  description: "6 rounds plus a welcome and a dot vote, 80 minutes: who we are, how we talk, last year's marketing, us vs competitors, stories and data to share, and what to do next.",
  rounds: [
    {title:"Welcome", minutes:5, note:"Facilitator explains how to play", sections:[]},
    {title:"1 · Who we are", minutes:10, sections:[
      {title:"Who we are & our story", prompt:"Why did we start? Who do we serve, and what change do we want to make for them?"},
      {title:"Our product & key features", prompt:"What does the product do, in plain words? Which features do customers love — and use most?"}]},
    {title:"2 · How we talk", minutes:10, sections:[
      {title:"Our tone of voice", prompt:"3 words for how we sound. Plus: words or tones we never use."},
      {title:"What we share with users", prompt:"Stories, messages and info we put out openly. What do users hear from us most?"},
      {title:"What we don't share (and why)", prompt:"What do we keep internal or avoid saying — on purpose or by accident? Should any of it change?"}]},
    {title:"3 · Marketing look-back", minutes:10, sections:[
      {title:"What we're doing in marketing now", prompt:"Channels, campaigns, content, partnerships — everything running today."},
      {title:"Techniques from last year", prompt:"What did we try? Tag each note: worked, didn't, not sure.", tags:["worked","didn't","not sure"]}]},
    {title:"4 · Us vs competitors", minutes:15, sections:[
      {title:"Our strengths", prompt:"Where we clearly win. Why do customers pick us?"},
      {title:"Our weaknesses", prompt:"Where we lose users or deals. Be honest."},
      {title:"Competitor strengths", prompt:"Name the competitor. What do they do better than us?"},
      {title:"Competitor weaknesses", prompt:"Where do they fall short — gaps we could own?"}]},
    {title:"5 · Stories & data to share", minutes:10, sections:[
      {title:"Product stories we should share", prompt:"Customer wins, before/after journeys, behind-the-build moments, why we built a feature."},
      {title:"Our team stories", prompt:"Why someone joined, a hard problem we cracked, a fail we learned from, how we work."},
      {title:"Product data & analytics we could share", prompt:"Usage stats, growth milestones, results users got, benchmarks. Which are safe to make public?"}]},
    {title:"6 · What we can do next", minutes:15, sections:[
      {title:"Start doing", prompt:"New ideas, channels or stories we should try."},
      {title:"Stop doing", prompt:"What wastes time or blurs our message?"},
      {title:"Top 3 to act on", prompt:"The 3 most-voted ideas, each with an owner and a date.", highlight:true}]},
    {title:"Dot vote", minutes:5, note:"Each person gets 3 votes across all notes", sections:[]},
  ],
};
/* The last box of an idea round: cards the team voted for and agreed to do.
   Found by its title (sections have no "kind" column). */
const DOING = { title:"✅ Yes, we're doing this", prompt:"After the vote, move the winning cards here — then give each an owner and a date.", highlight:true };
function isDoing(s){ return !!s && s.title === DOING.title; }
/* Second template: also a row in stage26d_revenue_workshop.sql (same id). */
const REV_COLS = (area)=> [
  {title:"What can be done", prompt:"New ideas in "+area+" that could bring in more revenue. One idea per note."},
  {title:"What's already done", prompt:"What we've already done in "+area+" for revenue. Did it work?"},
  {title:"What's in process", prompt:"What's being worked on in "+area+" right now. Who owns it?"}];
const REVENUE = {
  id: "7b1c2a4e-0d5f-4c1a-9a51-b4a7e0c0b002",
  name: "How to increase revenue",
  description: "Marketing and Product, each in three boxes: what can be done, what's already done, what's in process. Then the top ideas to act on.",
  rounds: [
    {title:"Welcome", minutes:5, note:"Facilitator explains how to play", sections:[]},
    {title:"1 · Marketing", minutes:15, note:"What can we do in marketing to increase revenue?", sections: REV_COLS("marketing").concat([DOING])},
    {title:"2 · Product", minutes:15, note:"What can we do in the product to increase revenue?", sections: REV_COLS("the product").concat([DOING])},
    {title:"3 · Top ideas to act on", minutes:10, sections:[
      {title:"Top 3 in marketing", prompt:"The best marketing ideas, each with an owner and a date.", highlight:true},
      {title:"Top 3 in product", prompt:"The best product ideas, each with an owner and a date.", highlight:true}]},
  ],
};
/* Third template: setting a quarter's OKRs. Also a row in stage26e_okr_workshop.sql (same id). */
const OKRS_WS = {
  "id": "7b1c2a4e-0d5f-4c1a-9a51-b4a7e0c0b003",
  "name": "Setting our OKRs",
  "description": "Look back at last quarter, pick the objectives that matter most, write measurable key results, then give each one an owner. 75 minutes.",
  "rounds": [
    {
      "title": "Welcome",
      "minutes": 5,
      "note": "Facilitator explains OKRs: an Objective is where we want to be (inspiring, no numbers); Key Results are 2–4 numbers that prove we got there.",
      "sections": []
    },
    {
      "title": "1 · Look back",
      "minutes": 10,
      "note": "How did last quarter's OKRs go?",
      "sections": [
        {
          "title": "What we hit",
          "prompt": "Key results we reached or beat. What made them work?"
        },
        {
          "title": "What we missed",
          "prompt": "Key results we fell short on. By how much?"
        },
        {
          "title": "Why — what we learned",
          "prompt": "What got in the way, and what would we do differently?"
        }
      ]
    },
    {
      "title": "2 · Objectives",
      "minutes": 10,
      "note": "Where do we want to be by the end of this quarter?",
      "sections": [
        {
          "title": "Objective ideas",
          "prompt": "One objective per note. Short, inspiring, no numbers — e.g. “Become the go-to app for CUET prep”."
        },
        {
          "title": "What matters most right now",
          "prompt": "Our biggest problems or chances this quarter. An objective should move one of these."
        }
      ]
    },
    {
      "title": "Dot vote",
      "minutes": 5,
      "note": "Each person gets 3 votes on the objective ideas. The top 3 go forward.",
      "sections": []
    },
    {
      "title": "3 · Key results",
      "minutes": 15,
      "note": "For each of the top 3 objectives: how will we know we got there? Numbers only.",
      "sections": [
        {
          "title": "Key results for Objective 1",
          "prompt": "2–4 measurable results, from X to Y — e.g. “Paid users from 2,000 to 5,000”."
        },
        {
          "title": "Key results for Objective 2",
          "prompt": "2–4 measurable results, from X to Y."
        },
        {
          "title": "Key results for Objective 3",
          "prompt": "2–4 measurable results, from X to Y."
        }
      ]
    },
    {
      "title": "4 · How we'll get there",
      "minutes": 15,
      "sections": [
        {
          "title": "Initiatives",
          "prompt": "The projects and tasks that will move the key results. Tag which department.",
          "tags": [
            "Marketing",
            "Product",
            "ECC",
            "Team",
            "Processes"
          ]
        },
        {
          "title": "Risks & dependencies",
          "prompt": "What could stop us? Who do we need help from?"
        }
      ]
    },
    {
      "title": "5 · Final OKRs & owners",
      "minutes": 15,
      "sections": [
        {
          "title": "Our final OKRs",
          "prompt": "Each objective with its key results, written cleanly — ready to put in the OKRs tab.",
          "highlight": true
        },
        {
          "title": "Owners & check-in dates",
          "prompt": "One owner per key result, and when we check progress (e.g. every Monday).",
          "highlight": true
        }
      ]
    }
  ]
};
/* Fourth template: a department-by-department OKR review. It starts with only the
   welcome; the facilitator adds each department from the workshop page (＋ Add department),
   and every department gets the same boxes. Also a row in stage26g_department_okr_workshop.sql.
   A round with kind "dept" is a department; adds:"dept" on the welcome keeps the ＋ button
   even when every department has been removed. */
const DEPT_COLS = (d)=> [
  {title:"What worked", prompt:"What went well in "+d+" this quarter? What made it work?"},
  {title:"What didn't work", prompt:"What fell short in "+d+", or got in the way? Be honest."},
  {title:"What we'll do next quarter", prompt:"Everyone: what should "+d+" do next quarter? One idea per note, then 👍 vote for the best."}];
const DEPT_MIN = 15;
const DEPT_SUGGEST = ["Marketing","Product","Engineering","Content","Sales","Operations","Student success","HR","Finance","Design"];
const DEPT_WS = {
  id: "7b1c2a4e-0d5f-4c1a-9a51-b4a7e0c0b004",
  name: "15 days OKR workshop",
  description: "Department by department: what worked, what didn't, and what we'll do next quarter, with 👍 votes on every card. Add each department (Marketing, Product, …) from the workshop page with ＋ Add department.",
  rounds: [
    {title:"Welcome", minutes:5, adds:"dept", note:"One department at a time: what worked, what didn't work, and what we'll do next quarter. Then everyone 👍 votes, and the winning cards go into “✅ Yes, we're doing this”.", sections:[]},
  ],
};
function deptRound(name, minutes){ return { title:name, minutes:minutes || DEPT_MIN, note:"", kind:"dept" }; }
function deptSections(name){ return DEPT_COLS(name).concat([DOING]); }
function hasDepts(){ return !!W && (W.rounds || []).some(r=> r && (r.kind === "dept" || r.adds === "dept")); }
function isDept(i){ const r = ((W && W.rounds) || [])[i]; return !!r && r.kind === "dept"; }
/* departments are numbered on screen, so removing one renumbers the rest */
function roundTitle(i){
  const rs = (W && W.rounds) || [], r = rs[i] || {};
  if(r.kind !== "dept") return r.title || "";
  let n = 0; for(let k = 0; k <= i; k++) if(rs[k] && rs[k].kind === "dept") n++;
  return n + " · " + r.title;
}
const HOW = "The facilitator starts the timer. Everyone writes silently, one idea per note. When the timer ends, each person shares their notes in under a minute.";
const SIDEBAR_CAP = 5;
const TYPING_TTL = 4500;     // a "typing" mark fades this long after the last keystroke we heard about

/* ============================================================ STATE */
let OPT = {};
let HOST = null, R = null;            // the board's shadow host
let DLG = null, DR = null;            // dialogs (New workshop) live on <body> so they open from the sidebar
let LIST = [], LIST_LOADED = false, LIST_CH = null, LIST_T = null;
let RUNNING = {};                     // workshop id → ends_at (ms) while its timer runs, for the sidebar dot
let TEMPLATES = null;
let OFFSET = 0, OFFSET_AT = 0;        // server clock − this clock (ms)

let VOTES = [];                       // { id, note_id, user_id } — one 👍 per person per card
let VOTES_OK = true;                  // false until supabase/stage26f_workshop_votes.sql has run
let SORT_VOTES = false;               // show the most-voted cards first
let CUR = null;                       // id of the workshop on screen
let W = null, SECTIONS = [], NOTES = [], TIMER = null, LOAD_ERR = "";
let CH = null, CH_ID = null, CH_READY = false;
let EDITING = null, EDIT_NEW = false; // the note I'm typing in
let TYPING = {};                      // note id → { user, at } — someone else is typing there
let LAST_TYPING_SENT = 0;
let DRAG = null;
let PRESENT = false, PREV_RAIL = false;
let TICK = null, CHIMED = {};
let LAST_SCROLL_SIG = "";
let PARTS = [];                       // invited people (user ids), not counting the facilitator
let ONLINE = {};                      // user id → true while they have the workshop open
let FOCUS = null;                     // show one person's notes (user id), others dimmed
let VIEW = "all";                     // "mine" = only my cards on the board, "all" = everyone's (when the facilitator allows)

/* ============================================================ HELPERS */
function supa(){ return OPT.supa || null; }
function me(){ return (OPT.me && OPT.me()) || null; }
function myId(){ const m = me(); return m ? m.id : null; }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function uuid(){
  if(window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c=>{ const r = Math.random()*16|0; return (c==="x" ? r : (r&3|8)).toString(16); });
}
function toast(msg){ if(OPT.toast) OPT.toast(msg); }
function people(){ return (OPT.people && OPT.people()) || []; }
function person(id){ return people().find(p=> p.id === id) || { id, name:"Someone", color:"#6B6058" }; }
function initials(name){ return String(name || "?").trim().split(/\s+/).slice(0,2).map(w=> w[0] || "").join("").toUpperCase() || "?"; }
function avatar(id, cls){
  const p = person(id);
  return '<span class="av'+(cls ? " "+cls : "")+'" style="background:'+esc(p.color)+'" title="'+esc(p.name)+'">'+esc(initials(p.name))+'</span>';
}
function teamPeople(){ return (OPT.teamPeople && OPT.teamPeople()) || people(); }
function firstName(id){ return String(person(id).name || "").split(/\s+/)[0] || "Someone"; }
function spaceName(id){ return (OPT.spaceName && OPT.spaceName(id)) || "a space"; }
function serverNow(){ return Date.now() + OFFSET; }
function fmt(sec){ sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec/60) + ":" + String(sec % 60).padStart(2, "0"); }
function fmtDate(d){
  if(!d) return "";
  const x = new Date(String(d).length <= 10 ? d + "T00:00:00" : d);
  return isNaN(x) ? String(d) : x.toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" });
}
function today(){ const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0"); }
function dbErr(e){
  const m = (e && (e.message || e.details)) || "unknown error";
  if(/show_all|workshop_shows_all|new facilitator must/i.test(m)) return /new facilitator must/i.test(m) ? "The new facilitator must be in this team." : "Revealing cards isn't set up in the database yet (run supabase/stage26c_workshop_reveal.sql).";
  if(/audience|workshop_participants|workshop_invite/i.test(m)) return "Participants aren't set up in the database yet (run supabase/stage26b_workshop_participants.sql).";
  if(/relation .*workshop|does not exist|schema cache/i.test(m)) return "Workshops aren't set up in the database yet (run supabase/stage26a_workshops.sql).";
  if(/row-level security|permission/i.test(m)) return "You don't have permission to do that here.";
  return m;
}

async function syncClock(){
  const sb = supa();
  if(!sb || Date.now() - OFFSET_AT < 5*60*1000) return;
  OFFSET_AT = Date.now();
  try{
    const t0 = Date.now();
    const r = await sb.rpc("workshop_now");
    const t1 = Date.now();
    const s = r && r.data ? Date.parse(r.data) : NaN;
    if(!isNaN(s)) OFFSET = s - (t0 + t1) / 2;
  }catch(_){ }
}

/* ============================================================ PERMISSIONS (the database checks them too) */
function closed(){ return !!W && W.status === "closed"; }
function isFac(){ return !!W && (W.facilitator_id === myId() || !!(OPT.isAdmin && OPT.isAdmin())); }
/* everyone's cards: always for the facilitator, for others once the facilitator shows them (the database enforces it too) */
function canSeeAll(){ return !!W && (isFac() || W.show_all !== false); }
function viewNow(){ return canSeeAll() ? VIEW : "mine"; }
function canAdd(){ return !!W && !!myId() && !closed(); }
function canEditNote(n){ return !!n && !closed() && (n.author_id === myId() || isFac()); }

/* ============================================================ LIST (sidebar) */
async function loadList(){
  const sb = supa();
  if(!sb || !OPT.team) return;
  const r = await sb.from("workshops").select("id,title,space_id,status,run_on,created_at,facilitator_id")
    .eq("team_slug", OPT.team).order("created_at", { ascending:false }).limit(300);
  LIST = r.error ? [] : (r.data || []);
  LIST_LOADED = true;
  if(LIST.length){
    const t = await sb.from("workshop_timer").select("workshop_id,ends_at,running").in("workshop_id", LIST.map(x=> x.id));
    RUNNING = {};
    (t.data || []).forEach(x=>{ if(x.running && x.ends_at) RUNNING[x.workshop_id] = Date.parse(x.ends_at); });
  }
  if(OPT.onChange) OPT.onChange();
}
function reloadListSoon(){ clearTimeout(LIST_T); LIST_T = setTimeout(loadList, 500); }
function subscribeList(){
  const sb = supa();
  if(LIST_CH || !sb || typeof sb.channel !== "function" || !OPT.team) return;
  LIST_CH = sb.channel("workshops-list:" + OPT.team)
    .on("postgres_changes", { event:"*", schema:"public", table:"workshops", filter:"team_slug=eq." + OPT.team }, reloadListSoon)
    .on("postgres_changes", { event:"DELETE", schema:"public", table:"workshops" }, reloadListSoon)
    .on("postgres_changes", { event:"*", schema:"public", table:"workshop_timer" }, p=>{
      const n = p.new || {};
      if(!n.workshop_id) return;
      const was = !!RUNNING[n.workshop_id];
      if(n.running && n.ends_at) RUNNING[n.workshop_id] = Date.parse(n.ends_at); else delete RUNNING[n.workshop_id];
      if(was !== !!RUNNING[n.workshop_id] && OPT.onChange) OPT.onChange();
    })
    .subscribe();
}
function runningNow(id){ const e = RUNNING[id]; return !!e && e > serverNow(); }
function sortList(){
  return LIST.slice().sort((a,b)=>{
    const ra = runningNow(a.id) ? 1 : 0, rb = runningNow(b.id) ? 1 : 0;
    if(ra !== rb) return rb - ra;
    const la = a.status === "live" ? 1 : 0, lb = b.status === "live" ? 1 : 0;
    if(la !== lb) return lb - la;
    return String(b.created_at).localeCompare(String(a.created_at));
  });
}

/* ============================================================ LOAD ONE WORKSHOP */
async function loadWorkshop(id){
  const sb = supa();
  LOAD_ERR = "";
  if(!sb){ LOAD_ERR = "Not connected to the database."; return; }
  const [w, s, n, t, pp, vv] = await Promise.all([
    sb.from("workshops").select("*").eq("id", id).maybeSingle(),
    sb.from("workshop_sections").select("*").eq("workshop_id", id),
    sb.from("workshop_notes").select("*").eq("workshop_id", id),
    sb.from("workshop_timer").select("*").eq("workshop_id", id).maybeSingle(),
    sb.from("workshop_participants").select("user_id").eq("workshop_id", id),
    sb.from("workshop_votes").select("id,note_id,user_id").eq("workshop_id", id),
  ]);
  if(CUR !== id) return;
  if(w.error){ LOAD_ERR = dbErr(w.error); W = null; return; }
  if(!w.data){ LOAD_ERR = "This workshop was deleted, or you can't see it."; W = null; return; }
  W = w.data;
  if(typeof W.rounds === "string"){ try{ W.rounds = JSON.parse(W.rounds); }catch(_){ W.rounds = []; } }
  SECTIONS = (s.data || []).slice();
  /* keep a note I'm typing in, so a reconnect doesn't wipe the draft */
  const keep = EDITING ? NOTES.find(x=> x.id === EDITING) : null;
  NOTES = (n.data || []).slice();
  if(keep && !NOTES.some(x=> x.id === keep.id)) NOTES.push(keep);
  TIMER = t.data || null;
  VOTES = vv.error ? [] : (vv.data || []).slice();
  PARTS = pp.error ? [] : (pp.data || []).map(x=> x.user_id).filter(u=> u !== W.facilitator_id);
}
let VOTES_T = null;
function reloadVotesSoon(){
  clearTimeout(VOTES_T);
  VOTES_T = setTimeout(async ()=>{
    if(!W) return;
    const id = W.id;
    const r = await supa().from("workshop_votes").select("id,note_id,user_id").eq("workshop_id", id);
    if(r.error || !W || W.id !== id) return;
    VOTES = r.data || [];
    SECTIONS.forEach(sc=> drawSection(sc.id));
  }, 250);
}
async function reloadParts(){
  if(!W) return;
  const r = await supa().from("workshop_participants").select("user_id").eq("workshop_id", W.id);
  if(!r.error){ PARTS = (r.data || []).map(x=> x.user_id).filter(u=> u !== W.facilitator_id); drawPeople(); }
}

function subscribe(id){
  const sb = supa();
  if(!sb || typeof sb.channel !== "function") return;
  if(CH && CH_ID === id) return;
  unsubscribe();
  CH_ID = id; CH_READY = false;
  const f = "workshop_id=eq." + id;
  CH = sb.channel("workshop:" + id, { config:{ broadcast:{ self:false }, presence:{ key:myId() || "guest" } } })
    .on("postgres_changes", { event:"*", schema:"public", table:"workshop_participants", filter:f }, ()=> reloadParts())
    .on("postgres_changes", { event:"DELETE", schema:"public", table:"workshop_participants" }, p=>{ if(p.old && W && p.old.workshop_id === W.id) reloadParts(); })
    .on("presence", { event:"sync" }, ()=>{
      /* who has this workshop open right now */
      ONLINE = {};
      try{ Object.keys(CH.presenceState() || {}).forEach(k=>{ ONLINE[k] = true; }); }catch(_){ }
      drawPeople();
    })
    .on("postgres_changes", { event:"*", schema:"public", table:"workshop_notes", filter:f }, onNote)
    .on("postgres_changes", { event:"DELETE", schema:"public", table:"workshop_notes" }, onNote)   // deletes can't be filtered: only the id comes through
    .on("postgres_changes", { event:"*", schema:"public", table:"workshop_timer", filter:f }, p=>{ if(p.new && p.new.workshop_id) setTimer(p.new, true); })
    .on("postgres_changes", { event:"*", schema:"public", table:"workshop_sections", filter:f }, ()=> refreshSoon())
    .on("postgres_changes", { event:"*", schema:"public", table:"workshop_votes", filter:f }, reloadVotesSoon)
    .on("postgres_changes", { event:"DELETE", schema:"public", table:"workshop_votes" }, reloadVotesSoon)
    .on("postgres_changes", { event:"*", schema:"public", table:"workshops", filter:"id=eq." + id }, p=>{
      if(p.eventType === "DELETE"){ W = null; LOAD_ERR = "This workshop was deleted."; draw(); return; }
      if(p.new && W){
        const r = W.rounds, prevShow = W.show_all !== false, prevFac = W.facilitator_id, wasFac = isFac();
        W = Object.assign({}, W, p.new); if(!p.new.rounds) W.rounds = r;
        const nowShow = W.show_all !== false;
        if(prevFac !== W.facilitator_id){
          if(W.facilitator_id === myId()) toast("🎤 You're now the facilitator of this workshop.");
          else toast("🎤 " + person(W.facilitator_id).name + " is now the facilitator.");
        }
        if(prevShow !== nowShow && !isFac()){
          if(nowShow){ VIEW = "all"; toast("👀 The facilitator is showing everyone's cards."); }
          else toast("🙈 The facilitator hid everyone else's cards. You see your own.");
        }
        /* what I'm allowed to read changed: read the notes again */
        if((prevShow !== nowShow && !isFac()) || wasFac !== isFac()){
          if(!canSeeAll()) NOTES = NOTES.filter(n=> n.author_id === myId());
          refreshSoon();
        }
        if(EDITING) drawHead(); else draw();
      }
    })
    .on("broadcast", { event:"typing" }, m=> onTyping(m.payload || {}))
    .subscribe(status=>{
      if(status === "SUBSCRIBED"){
        try{ CH.track({ at:Date.now() }); }catch(_){ }
        /* on a reconnect, read everything again so nothing missed while away stays missing */
        if(CH_READY) refreshSoon();
        CH_READY = true;
      }
    });
}
function unsubscribe(){
  const sb = supa();
  if(CH){ try{ sb && sb.removeChannel ? sb.removeChannel(CH) : CH.unsubscribe(); }catch(_){ } }
  CH = null; CH_ID = null; CH_READY = false;
}
let REFRESH_T = null;
function refreshSoon(){
  clearTimeout(REFRESH_T);
  REFRESH_T = setTimeout(async ()=>{ const id = CUR; if(!id) return; await loadWorkshop(id); if(CUR === id) draw(); }, 300);
}

/* ---------- live events ---------- */
function onNote(p){
  if(!W) return;
  if(p.eventType === "DELETE"){
    const id = p.old && p.old.id;
    const n = NOTES.find(x=> x.id === id);
    if(!n) return;
    NOTES = NOTES.filter(x=> x.id !== id);
    if(EDITING === id){ EDITING = null; toast("A note you were editing was deleted."); }
    drawSection(n.section_id);
    return;
  }
  const row = p.new;
  if(!row || row.workshop_id !== W.id) return;
  const i = NOTES.findIndex(x=> x.id === row.id);
  const before = i >= 0 ? NOTES[i].section_id : null;
  if(i >= 0 && EDITING === row.id && before === row.section_id){
    NOTES[i] = Object.assign({}, row, { text: NOTES[i].text });   // my own note coming back: nothing to redraw
    return;
  }
  if(i >= 0){
    /* last write wins, except the text of the note I'm typing in stays mine until I'm done */
    if(EDITING === row.id) NOTES[i] = Object.assign({}, row, { text: NOTES[i].text });
    else NOTES[i] = row;
  } else NOTES.push(row);
  if(TYPING[row.id] && TYPING[row.id].user === row.author_id && p.eventType === "UPDATE") { /* their save ends their typing */ delete TYPING[row.id]; }
  if(before && before !== row.section_id) drawSection(before);
  drawSection(row.section_id);
}
function onTyping(m){
  if(!m.note || m.user === myId()) return;
  if(m.on) TYPING[m.note] = { user:m.user, at:Date.now() };
  else delete TYPING[m.note];
  const n = NOTES.find(x=> x.id === m.note);
  if(n) drawSection(n.section_id);
}
function typer(noteId){
  const t = TYPING[noteId];
  if(!t) return null;
  if(Date.now() - t.at > TYPING_TTL){ delete TYPING[noteId]; return null; }
  return t.user;
}
function sendTyping(noteId, on){
  if(!CH || !noteId) return;
  const now = Date.now();
  if(on && now - LAST_TYPING_SENT < 1500) return;
  LAST_TYPING_SENT = on ? now : 0;
  try{ CH.send({ type:"broadcast", event:"typing", payload:{ note:noteId, user:myId(), on:!!on } }); }catch(_){ }
}

/* ============================================================ TIMER */
function preset(i){ return Math.round(((((W && W.rounds) || [])[i] || {}).minutes || 0) * 60); }
function timerNow(){
  const t = TIMER || { round_index:0, ends_at:null, remaining_seconds:preset(0), running:false };
  const running = !!t.ends_at;
  const left = running ? Math.max(0, (Date.parse(t.ends_at) - serverNow()) / 1000) : Math.max(0, Number(t.remaining_seconds) || 0);
  return { round:t.round_index || 0, running, left, up: left <= 0 && (running || (TIMER && TIMER.remaining_seconds === 0 && preset(t.round_index) > 0)) };
}
function setTimer(row, remote){
  const prev = TIMER;
  TIMER = Object.assign({}, row);
  /* a round starting: scroll everyone to it */
  const startNow = !!TIMER.ends_at && (!prev || !prev.ends_at || prev.round_index !== TIMER.round_index);
  const pickNow = !!prev && prev.round_index !== TIMER.round_index;
  if(startNow || pickNow){
    const sig = TIMER.round_index + "|" + (TIMER.ends_at || "") + "|" + (TIMER.remaining_seconds || 0);
    if(sig !== LAST_SCROLL_SIG){ LAST_SCROLL_SIG = sig; scrollToRound(TIMER.round_index); }
  }
  markActiveRound();
  drawTimer();
  /* the sidebar's "running now" dot */
  if(W){
    const was = !!RUNNING[W.id];
    if(TIMER.running && TIMER.ends_at) RUNNING[W.id] = Date.parse(TIMER.ends_at); else delete RUNNING[W.id];
    if(was !== !!RUNNING[W.id] && OPT.onChange) OPT.onChange();
  }
}
async function writeTimer(patch){
  if(!isFac()){ toast("Only the facilitator can run the timer."); return; }
  const sb = supa();
  const base = TIMER || { round_index:0, ends_at:null, remaining_seconds:preset(0), running:false };
  const row = Object.assign({ workshop_id:W.id }, { round_index:base.round_index, ends_at:base.ends_at, remaining_seconds:base.remaining_seconds, running:base.running }, patch);
  const prev = TIMER;
  setTimer(row, false);
  const r = await sb.from("workshop_timer").upsert(row, { onConflict:"workshop_id" });
  if(r.error){ TIMER = prev; drawTimer(); markActiveRound(); toast("Timer not saved: " + dbErr(r.error)); }
}
function timerStart(){
  const s = timerNow();
  const secs = s.left > 0 ? s.left : preset(s.round);
  if(secs <= 0){ toast("This round has no time set."); return; }
  writeTimer({ ends_at:new Date(serverNow() + secs*1000).toISOString(), running:true, remaining_seconds:Math.ceil(secs) });
}
function timerPause(){
  const s = timerNow();
  writeTimer({ ends_at:null, running:false, remaining_seconds:Math.ceil(s.left) });
}
function timerPlus(){
  const t = TIMER || {};
  if(t.ends_at){
    const end = Math.max(Date.parse(t.ends_at), serverNow()) + 60000;
    writeTimer({ ends_at:new Date(end).toISOString(), running:true });
  } else writeTimer({ remaining_seconds:(Number(t.remaining_seconds) || 0) + 60 });
}
function timerReset(){ const i = timerNow().round; writeTimer({ ends_at:null, running:false, remaining_seconds:preset(i) }); }
function pickRound(i){ writeTimer({ round_index:i, ends_at:null, running:false, remaining_seconds:preset(i) }); }

let AUDIO = null;
function chime(){
  try{
    AUDIO = AUDIO || new (window.AudioContext || window.webkitAudioContext)();
    const ctx = AUDIO, t = ctx.currentTime;
    [[660,0],[880,0.18],[1320,0.36]].forEach(([f,d])=>{
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t+d); g.gain.exponentialRampToValueAtTime(0.18, t+d+0.03); g.gain.exponentialRampToValueAtTime(0.0001, t+d+0.9);
      o.connect(g); g.connect(ctx.destination); o.start(t+d); o.stop(t+d+1);
    });
  }catch(_){ }
}
function tick(){
  if(!R || !HOST || !HOST.isConnected){ return; }
  drawTimer();
  /* typing marks fade by themselves */
  Object.keys(TYPING).forEach(id=>{ if(Date.now() - TYPING[id].at > TYPING_TTL){ delete TYPING[id]; const n = NOTES.find(x=> x.id === id); if(n) drawSection(n.section_id); } });
}

/* ============================================================ NOTES */
function notesIn(secId, byVotes){ const mine = viewNow() === "mine", me = myId(); return NOTES.filter(n=> n.section_id === secId && (!mine || n.author_id === me)).sort((a,b)=> (byVotes ? votesOn(b.id).length - votesOn(a.id).length : 0) || (a.position - b.position) || String(a.created_at).localeCompare(String(b.created_at))); }
function votesOn(noteId){ return VOTES.filter(v=> v.note_id === noteId); }
function iVoted(noteId){ const me = myId(); return VOTES.some(v=> v.note_id === noteId && v.user_id === me); }
function doingSecOf(round){ return sectionsOf(round).find(isDoing) || null; }

/* 👍 one vote per person per card; click again to take it back. Everyone sees the count. */
async function toggleVote(noteId){
  if(!canAdd()) return;
  const n = NOTES.find(x=> x.id === noteId);
  if(!n || !String(n.text || "").trim()) return;
  const me = myId();
  const mine = VOTES.find(v=> v.note_id === noteId && v.user_id === me);
  if(mine){
    VOTES = VOTES.filter(v=> v !== mine);
    drawSection(n.section_id);
    const r = await supa().from("workshop_votes").delete().eq("id", mine.id);
    if(r.error){ VOTES.push(mine); drawSection(n.section_id); toast("Vote not removed: " + dbErr(r.error)); }
    return;
  }
  const row = { id:uuid(), workshop_id:W.id, note_id:noteId, user_id:me, slot:1 };
  VOTES.push(row);
  drawSection(n.section_id);
  const r = await supa().from("workshop_votes").insert(row);
  if(r.error){
    VOTES = VOTES.filter(v=> v !== row);
    drawSection(n.section_id);
    toast(/3 of your votes|at most/i.test(r.error.message || "")
      ? "Voting on every card needs supabase/stage26f_workshop_votes.sql to be run in Supabase first."
      : "Vote not saved: " + dbErr(r.error));
  }
}
/* the facilitator adds the ✅ box to a round of a workshop started before it existed */
async function addDoing(round){
  if(!isFac() || closed() || doingSecOf(round)) return;
  const secs = sectionsOf(round);
  const row = { id:uuid(), workshop_id:W.id, round_index:round, order:(secs.length ? Math.max.apply(null, secs.map(x=> x.order)) : 0) + 1,
    title:DOING.title, prompt:DOING.prompt, highlight:true, tag_options:[] };
  SECTIONS.push(row);
  draw();
  const r = await supa().from("workshop_sections").insert(row);
  if(r.error){ SECTIONS = SECTIONS.filter(x=> x !== row); draw(); toast("Box not added: " + dbErr(r.error)); }
}
/* ---------- departments (the "15 days OKR workshop"): the facilitator adds them one by one ---------- */
function openAddDept(){
  if(!W || !isFac() || closed()){ toast("Only the facilitator can add a department."); return; }
  mountDlg();
  const box = DR.getElementById("dlg");
  const have = (W.rounds || []).filter(r=> r.kind === "dept").map(r=> String(r.title).toLowerCase());
  const spaces = ((OPT.spaces && OPT.spaces()) || []).map(x=> String(x.name || "").replace(/\s*(space|team)\s*$/i, "").trim()).filter(Boolean);
  const sugg = DEPT_SUGGEST.concat(spaces).filter((x,k,a)=> a.findIndex(y=> y.toLowerCase() === x.toLowerCase()) === k && !have.includes(x.toLowerCase())).slice(0, 14);
  box.innerHTML = '<h3>＋ Add department</h3>'
    + '<label>Department<input id="d-name" maxlength="60" placeholder="e.g. Marketing"></label>'
    + (sugg.length ? '<div class="dsug">' + sugg.map(x=> '<button type="button" class="chip" data-s="'+esc(x)+'">'+esc(x)+'</button>').join("") + '</div>' : '')
    + '<label>Minutes<input id="d-min" type="number" min="1" max="120" value="'+DEPT_MIN+'"></label>'
    + '<div class="tdesc">Its boxes: <b>What worked</b> · <b>What didn\'t work</b> · <b>What we\'ll do next quarter</b> · <b>'+esc(DOING.title)+'</b>. Everyone can add cards and 👍 vote. It goes at the end of the board, and everyone sees it straight away.</div>'
    + '<div class="dlg-f"><button class="hb" id="d-cancel">Cancel</button><button class="tb pri" id="d-go">Add department</button></div>';
  const name = DR.getElementById("d-name");
  box.querySelectorAll("[data-s]").forEach(b=> b.onclick = ()=>{ name.value = b.dataset.s; name.focus(); });
  DR.getElementById("d-cancel").onclick = closeDlg;
  const go = async ()=>{
    const v = name.value.trim().replace(/\s+/g, " ");
    if(!v){ name.focus(); return; }
    if(have.includes(v.toLowerCase())){ toast("“" + v + "” is already on the board."); name.focus(); return; }
    const btn = DR.getElementById("d-go");
    btn.disabled = true; btn.textContent = "Adding…";
    const ok = await addDept(v, Math.max(1, Math.min(120, Math.round(Number(DR.getElementById("d-min").value) || DEPT_MIN))));
    if(ok) closeDlg(); else if(DR){ btn.disabled = false; btn.textContent = "Add department"; }
  };
  DR.getElementById("d-go").onclick = go;
  name.addEventListener("keydown", e=>{ if(e.key === "Enter"){ e.preventDefault(); go(); } });
  setTimeout(()=> name.focus(), 30);
}
async function addDept(name, minutes){
  const sb = supa();
  if(!sb || !W) return false;
  const i = (W.rounds || []).length;
  const secs = deptSections(name).map((x, j)=> ({ id:uuid(), workshop_id:W.id, round_index:i, order:j, title:x.title, prompt:x.prompt || "", highlight:!!x.highlight, tag_options:x.tags || [] }));
  /* the boxes first (nobody sees them until the round exists), then the round */
  const r1 = await sb.from("workshop_sections").insert(secs);
  if(r1.error){ toast("Department not added: " + dbErr(r1.error)); return false; }
  const rounds = (W.rounds || []).concat([deptRound(name, minutes)]);
  const r2 = await sb.from("workshops").update({ rounds }).eq("id", W.id);
  if(r2.error){
    await sb.from("workshop_sections").delete().in("id", secs.map(x=> x.id));
    toast("Department not added: " + dbErr(r2.error));
    return false;
  }
  W.rounds = rounds;
  secs.forEach(x=>{ if(!SECTIONS.some(y=> y.id === x.id)) SECTIONS.push(x); });
  draw();
  toast("＋ " + name + " added. Everyone can write in it now.");
  setTimeout(()=> scrollToRound(i), 60);
  return true;
}
function deptMenu(i, el){
  if(!isDept(i) || !isFac() || closed()) return;
  const items = [
    { label:"✏️ Rename department", onClick:()=> renameDept(i) },
    { label:"⏱ Change minutes", onClick:()=> deptMinutes(i) },
    { label:"🗑 Remove department", danger:true, onClick:()=> removeDept(i) },
  ];
  if(OPT.menu) OPT.menu(el, items);
  else { const ch = prompt("Type 1 to rename, 2 to change minutes, 3 to remove"); if(ch === "1") renameDept(i); else if(ch === "2") deptMinutes(i); else if(ch === "3") removeDept(i); }
}
async function saveRounds(rounds, what){
  const old = W.rounds;
  W.rounds = rounds; draw();
  const r = await supa().from("workshops").update({ rounds }).eq("id", W.id);
  if(r.error){ W.rounds = old; draw(); toast(what + " not saved: " + dbErr(r.error)); return false; }
  return true;
}
async function renameDept(i){
  const r = (W.rounds || [])[i];
  const v = prompt("Department name", r.title);
  if(v == null || !v.trim() || v.trim() === r.title) return;
  const name = v.trim().replace(/\s+/g, " ");
  const rounds = W.rounds.map((x, k)=> k === i ? Object.assign({}, x, { title:name }) : x);
  if(!(await saveRounds(rounds, "Name"))) return;
  /* the box prompts name the department: keep them in step (the titles stay the same) */
  const want = DEPT_COLS(name);
  sectionsOf(i).forEach(sc=>{
    const k = DEPT_COLS(r.title).findIndex(c=> c.title === sc.title && c.prompt === sc.prompt);
    if(k < 0) return;
    sc.prompt = want[k].prompt;
    supa().from("workshop_sections").update({ prompt:sc.prompt }).eq("id", sc.id).then(()=>{});
  });
  draw();
}
async function deptMinutes(i){
  const r = (W.rounds || [])[i];
  const v = prompt("Minutes for " + r.title, r.minutes);
  const m = Math.round(Number(v));
  if(v == null || !(m >= 1 && m <= 120) || m === r.minutes) return;
  const before = Math.round((Number(r.minutes) || 0) * 60);
  const rounds = W.rounds.map((x, k)=> k === i ? Object.assign({}, x, { minutes:m }) : x);
  if(!(await saveRounds(rounds, "Minutes"))) return;
  /* a round that hasn't started yet shows the new time */
  if(TIMER && TIMER.round_index === i && !TIMER.ends_at && Number(TIMER.remaining_seconds) === before) writeTimer({ remaining_seconds:m * 60 });
}
async function removeDept(i){
  const r = (W.rounds || [])[i];
  const ids = sectionsOf(i).map(x=> x.id);
  const n = NOTES.filter(x=> ids.includes(x.section_id) && String(x.text || "").trim()).length;
  if(!confirm("Remove “" + r.title + "”" + (n ? " and its " + n + " card" + (n === 1 ? "" : "s") : "") + "? This can't be undone.")) return;
  const sb = supa(), id = W.id;
  const rd = await sb.from("workshop_sections").delete().eq("workshop_id", id).eq("round_index", i);
  if(rd.error){ toast("Not removed: " + dbErr(rd.error)); return; }
  /* the rounds after it move up one */
  const last = (W.rounds || []).length - 1;
  for(let k = i + 1; k <= last; k++){
    const ru = await sb.from("workshop_sections").update({ round_index:k - 1 }).eq("workshop_id", id).eq("round_index", k);
    if(ru.error){ toast("Partly removed: " + dbErr(ru.error) + ". Refresh the page."); break; }
  }
  const rounds = W.rounds.filter((_, k)=> k !== i);
  const ok = await saveRounds(rounds, "Removal");
  SECTIONS = SECTIONS.filter(x=> x.round_index !== i).map(x=> x.round_index > i ? Object.assign({}, x, { round_index:x.round_index - 1 }) : x);
  NOTES = NOTES.filter(x=> !ids.includes(x.section_id));
  const t = timerNow();
  if(t.round === i){ const ni = Math.max(0, Math.min(i, rounds.length - 1)); writeTimer({ round_index:ni, ends_at:null, running:false, remaining_seconds:Math.round(((rounds[ni] || {}).minutes || 0) * 60) }); }
  else if(t.round > i) writeTimer({ round_index:t.round - 1 });
  draw();
  if(ok) toast("“" + r.title + "” removed.");
  refreshSoon();
}
function sectionsOf(i){ return SECTIONS.filter(s=> s.round_index === i).sort((a,b)=> a.order - b.order); }
function sectionById(id){ return SECTIONS.find(s=> s.id === id) || null; }

async function addNote(secId){
  if(!canAdd()) return;
  if(EDITING) await finishEdit(true);
  const list = notesIn(secId);
  const row = { id:uuid(), workshop_id:W.id, section_id:secId, author_id:myId(), text:"", tags:[],
    position:(list.length ? list[list.length-1].position : 0) + 1, created_at:new Date().toISOString() };
  NOTES.push(row);
  EDITING = row.id; EDIT_NEW = true;
  drawSection(secId);
  focusEditor();
  const ins = Object.assign({}, row); delete ins.created_at;
  const r = await supa().from("workshop_notes").insert(ins);
  if(r.error){
    NOTES = NOTES.filter(x=> x.id !== row.id);
    if(EDITING === row.id){ EDITING = null; EDIT_NEW = false; }
    drawSection(secId);
    toast("Note not added: " + dbErr(r.error));
  }
}
function startEdit(id){
  const n = NOTES.find(x=> x.id === id);
  if(!n || !canEditNote(n)) return;
  const t = typer(id);
  if(t){ toast(person(t).name + " is typing in this note. Try again when they're done."); return; }
  if(EDITING && EDITING !== id) finishEdit(true);
  EDITING = id; EDIT_NEW = false;
  drawSection(n.section_id);
  focusEditor();
  sendTyping(id, true);
}
/* Keep the note I'm typing in alive through a redraw: its text, caret and focus.
   Without this, a redraw (my own note coming back from the database about a
   second later, or someone else adding a note to the same box) took the
   textarea out of the page, that counted as clicking away, and an empty new
   note was deleted. */
let REDRAWING = 0, DRAFT = null;
function grabDraft(){
  const ta = R && EDITING && R.querySelector('.note[data-note="'+EDITING+'"] textarea');
  return ta ? { id:EDITING, value:ta.value, s:ta.selectionStart, e:ta.selectionEnd, focused:R.activeElement === ta } : null;
}
function putDraft(d){
  if(!d || EDITING !== d.id) return;
  const ta = R && R.querySelector('.note[data-note="'+d.id+'"] textarea');
  if(!ta) return;
  if(ta.value !== d.value) ta.value = d.value;
  autoGrow(ta);
  if(d.focused && R.activeElement !== ta){ ta.focus(); try{ ta.setSelectionRange(d.s, d.e); }catch(_){ } }
}
function focusEditor(){
  const go = ()=>{
    const ta = R && EDITING && R.querySelector('.note[data-note="'+EDITING+'"] textarea');
    if(ta && R.activeElement !== ta){ ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); autoGrow(ta); }
  };
  go(); setTimeout(go, 0);   // now, and again once the click that asked for it has settled
}
function autoGrow(ta){ ta.style.height = "auto"; ta.style.height = Math.min(260, ta.scrollHeight) + "px"; }
async function finishEdit(save){
  const id = EDITING;
  if(!id) return;
  const n = NOTES.find(x=> x.id === id);
  const ta = R && R.querySelector('.note[data-note="'+id+'"] textarea');
  const was = EDIT_NEW;
  EDITING = null; EDIT_NEW = false;
  sendTyping(id, false);
  if(!n) return;
  const text = ta ? ta.value.replace(/\s+$/,"") : n.text;
  if((save && !text.trim() && was) || (!save && was)){
    /* a new note left empty: it goes away */
    NOTES = NOTES.filter(x=> x.id !== id);
    drawSection(n.section_id);
    await supa().from("workshop_notes").delete().eq("id", id);
    return;
  }
  if(!save || text === n.text){ drawSection(n.section_id); return; }
  const old = n.text;
  n.text = text;
  drawSection(n.section_id);
  const r = await supa().from("workshop_notes").update({ text }).eq("id", id);
  if(r.error){ n.text = old; drawSection(n.section_id); toast("Note not saved: " + dbErr(r.error)); }
}
async function deleteNote(id){
  const n = NOTES.find(x=> x.id === id);
  if(!n || !canEditNote(n)) return;
  if(n.text.trim() && !confirm("Delete this note?")) return;
  if(EDITING === id){ EDITING = null; EDIT_NEW = false; sendTyping(id, false); }
  NOTES = NOTES.filter(x=> x.id !== id);
  drawSection(n.section_id);
  const r = await supa().from("workshop_notes").delete().eq("id", id);
  if(r.error){ NOTES.push(n); drawSection(n.section_id); toast("Note not deleted: " + dbErr(r.error)); }
}
async function toggleTag(id, tag){
  const n = NOTES.find(x=> x.id === id);
  if(!n || !canEditNote(n)) return;
  const old = (n.tags || []).slice();
  /* one tag at a time reads clearest (worked / didn't / not sure); tap it again to clear */
  n.tags = old.includes(tag) ? [] : [tag];
  drawSection(n.section_id);
  const r = await supa().from("workshop_notes").update({ tags:n.tags }).eq("id", id);
  if(r.error){ n.tags = old; drawSection(n.section_id); toast("Tag not saved: " + dbErr(r.error)); }
}
async function moveNote(id, secId, beforeId){
  const n = NOTES.find(x=> x.id === id);
  if(!n || !canEditNote(n)) return;
  const list = notesIn(secId).filter(x=> x.id !== id);
  let idx = beforeId ? list.findIndex(x=> x.id === beforeId) : list.length;
  if(idx < 0) idx = list.length;
  const prev = list[idx-1], next = list[idx];
  const pos = prev && next ? (prev.position + next.position) / 2 : prev ? prev.position + 1 : next ? next.position - 1 : 1;
  if(n.section_id === secId && n.position === pos) return;
  const old = { section_id:n.section_id, position:n.position };
  n.section_id = secId; n.position = pos;
  if(old.section_id !== secId) drawSection(old.section_id);
  drawSection(secId);
  const r = await supa().from("workshop_notes").update({ section_id:secId, position:pos }).eq("id", id);
  if(r.error){ Object.assign(n, old); drawSection(old.section_id); drawSection(secId); toast("Note not moved: " + dbErr(r.error)); }
}

/* ============================================================ DRAW */
function mount(){
  if(HOST) return;
  HOST = document.createElement("div");
  HOST.className = "wk-host";
  R = HOST.attachShadow({ mode:"open" });
  R.innerHTML = '<style>' + CSS + '</style><div class="wk" id="page" data-plain></div>';
  wire();
}

function draw(){
  if(!R) return;
  const d = grabDraft();
  DRAFT = d; REDRAWING++;
  try{ drawBoard(); putDraft(d); }finally{ DRAFT = null; REDRAWING--; }
}
function drawBoard(){
  if(!R) return;
  const page = R.getElementById("page");
  if(!W){
    page.innerHTML = '<div class="empty">' + esc(LOAD_ERR || "Opening the workshop…") + '</div>';
    return;
  }
  const rounds = W.rounds || [];
  const fac = isFac();
  let h = '<div class="head" id="head"></div>';
  h += '<div class="bar" id="bar"><div class="chips">';
  rounds.forEach((r,i)=>{
    h += '<button class="chip" data-round="'+i+'" title="'+(fac ? "Make this the active round" : "Go to this round")+'">'
       + '<span class="cn">'+esc(roundTitle(i))+'</span><span class="cm">'+esc(r.minutes)+'′</span></button>';
  });
  if(hasDepts() && fac && !closed()) h += '<button class="chip add-dchip" data-adddept title="Add a department: what worked, what didn\'t, next quarter">＋ Department</button>';
  h += '</div><div class="timer" id="timer"><div class="tv" id="tv">0:00</div><div class="tl" id="tl"></div>';
  if(fac && !closed()){
    h += '<div class="tc"><button class="tb pri" data-t="toggle" id="tgo">Start</button><button class="tb" data-t="plus">+1 min</button><button class="tb" data-t="reset">Reset</button></div>';
  }
  h += '</div></div>';
  h += '<div class="rounds">';
  rounds.forEach((r,i)=>{
    const secs = sectionsOf(i);
    h += '<section class="round" data-r="'+i+'" id="r-'+i+'"><div class="rh"><span class="rt">'+esc(roundTitle(i))+'</span><span class="rm">'+esc(r.minutes)+' min</span>'
       + (isDept(i) && fac && !closed() ? '<span class="sp1"></span><button class="hb sm" data-dept="'+i+'" title="Rename, change minutes or remove this department">⋯</button>' : '')
       + '</div>';
    if(!secs.length){
      h += '<div class="rnote"><b>'+esc(r.note || "")+'</b>';
      if(i === 0) h += '<p>'+esc(HOW)+'</p><p class="sub">Add a note in any box with <b>＋ Add note</b>, or double-click an empty spot. Drag notes to move them. You can edit or delete your own; the facilitator can change any.</p>';
      else if(/vote/i.test(r.title)) h += '<p class="sub">Click 👍 on the cards you like — one vote per card, everyone can vote. Then move the winners into the last box.</p>';
      h += '</div>';
    } else {
      const canDoing = isFac() && !closed() && !secs.some(x=> x.highlight);
      h += '<div class="secs n'+Math.min(secs.length,4)+'">';
      secs.forEach(s=>{
        h += '<div class="sec'+(s.highlight ? " hl" : "")+'" data-sec="'+s.id+'">'
           + '<div class="sh"><div class="st">'+esc(s.title)+'</div><div class="sp">'+esc(s.prompt)+'</div></div>'
           + '<div class="notes" data-drop="'+s.id+'"></div>'
           + (canAdd() ? '<button class="add" data-add="'+s.id+'">＋ Add note</button>' : '')
           + '</div>';
      });
      h += '</div>';
      if(canDoing) h += '<button class="add-doing" data-doing="'+i+'" title="Add a last box to this round for the cards you agree to do">＋ Add “'+esc(DOING.title)+'” box</button>';
    }
    h += '</section>';
  });
  if(hasDepts()){
    if(fac && !closed()) h += '<button class="add-dept" data-adddept><b>＋ Add department</b><span>'+(rounds.some(r=> r.kind === "dept") ? "Next one, e.g. " + DEPT_SUGGEST.filter(x=> !rounds.some(r=> r.kind === "dept" && String(r.title).toLowerCase() === x.toLowerCase())).slice(0, 3).join(", ") + "…" : "Start with the first one, e.g. Marketing")+' · each gets What worked · What didn\'t work · What we\'ll do next quarter · ✅ Yes, we\'re doing this</span></button>';
    else if(!rounds.some(r=> r.kind === "dept")) h += '<div class="rnote"><p class="sub">No departments yet. The facilitator adds them one by one.</p></div>';
  }
  h += '</div>';
  page.innerHTML = h;
  drawHead();
  SECTIONS.forEach(s=> drawSection(s.id));
  markActiveRound();
  drawTimer();
}

function drawHead(){
  if(!R || !W) return;
  const el = R.getElementById("head");
  if(!el) return;
  const fac = isFac();
  const status = W.status === "closed" ? '<span class="badge closed">Closed</span>' : W.status === "draft" ? '<span class="badge">Draft</span>' : '<span class="badge live">Live</span>';
  el.innerHTML =
    '<div class="hl1"><div class="title">'+esc(W.title)+'</div>'+status+'<div class="sp1"></div>'
    + '<button class="hb" data-h="link" title="Copy a link that opens this workshop">🔗 Copy link</button>'
    + '<button class="hb'+(PRESENT ? " on" : "")+'" data-h="present" title="Hide the side menu for screen-sharing">'+(PRESENT ? "✕ Exit present" : "🖥 Present")+'</button>'
    + (fac ? '<button class="hb" data-h="more" title="More">⋯</button>' : '')
    + '</div>'
    + '<div class="meta"><span>📅 '+esc(fmtDate(W.run_on || W.created_at))+'</span>'
    + '<span>Facilitator '+avatar(W.facilitator_id, "sm")+' '+esc(person(W.facilitator_id).name)+(fac && !closed() ? ' <button class="lnk" data-h="changefac">Change</button>' : '')+'</span>'
    + '<span>Linked space <button class="spc" data-h="space">'+esc(spaceName(W.space_id))+'</button></span>'
    + '<span class="cnt">'+NOTES.length+' note'+(NOTES.length === 1 ? "" : "s")+'</span></div>'
    + '<div class="vtabs" id="vtabs"></div>'
    + '<div class="people" id="people"></div>';
  drawPeople();
}
/* 🙋 My cards | 👀 All cards — All cards opens for everyone once the facilitator shows them */
function drawVtabs(){
  if(!R || !W) return;
  const el = R.getElementById("vtabs");
  if(!el) return;
  const txt = n=> String(n.text || "").trim();
  const mine = NOTES.filter(n=> n.author_id === myId() && txt(n)).length;
  const all = NOTES.filter(txt).length;
  const open = canSeeAll(), v = viewNow(), fac = isFac(), shown = W.show_all !== false;
  let h = '<div class="tabs" role="tablist">'
    + '<button class="vt'+(v === "mine" ? " on" : "")+'" role="tab" data-h="view" data-v="mine">🙋 My cards <span class="pc">'+mine+'</span></button>'
    + '<button class="vt'+(v === "all" ? " on" : "")+'" role="tab" data-h="view" data-v="all"'+(open ? "" : ' disabled title="Opens when the facilitator shows everyone\'s cards"')+'>'
    + (open ? "👀 All cards <span class=\"pc\">"+all+"</span>" : "🔒 All cards") + '</button></div>';
  if(fac && !closed()){
    h += shown
      ? '<span class="sub">Everyone can see all cards.</span><span class="sp1"></span><button class="hb" data-h="hideall" title="Each person sees only their own cards again">🙈 Hide others\' cards</button>'
      : '<span class="sub">Each person sees only their own cards. You see everyone\'s.</span><span class="sp1"></span><button class="tb pri" data-h="reveal">👀 Show all cards to everyone</button>';
  } else {
    h += open ? '<span class="sub">The facilitator is showing everyone\'s cards.</span>' : '<span class="sub">You see only your own cards. <b>All cards</b> opens when the facilitator shows them.</span>';
  }
  el.innerHTML = h;
}
async function setShowAll(on){
  if(!isFac()) return;
  const old = W.show_all;
  W.show_all = on; if(on) VIEW = "all";
  drawVtabs(); SECTIONS.forEach(sc=> drawSection(sc.id));
  const r = await supa().from("workshops").update({ show_all:on }).eq("id", W.id);
  if(r.error){ W.show_all = old; drawVtabs(); SECTIONS.forEach(sc=> drawSection(sc.id)); toast("Not changed: " + dbErr(r.error)); return; }
  toast(on ? "👀 Everyone can now see all cards." : "🙈 Each person now sees only their own cards.");
}

/* everyone in the workshop: the facilitator, the people invited, and anyone else who wrote a note */
function peopleIds(){
  const ids = [];
  const add = u=>{ if(u && !ids.includes(u)) ids.push(u); };
  if(W) add(W.facilitator_id);
  PARTS.forEach(add);
  NOTES.forEach(n=> add(n.author_id));
  return ids;
}
function countOf(u){ return NOTES.filter(n=> n.author_id === u && String(n.text || "").trim()).length; }
function drawPeople(){
  if(!R || !W) return;
  const el = R.getElementById("people");
  if(!el) return;
  const invited = W.audience === "invited";
  const ids = peopleIds();
  const on = ids.filter(u=> ONLINE[u]).length;
  let h = '<div class="pl1"><span class="plh">'+(invited ? "🔒 Invited only" : "👥 Open to the whole team")+'</span>'
    + '<span class="sub">'+ids.length+' '+(ids.length === 1 ? "person" : "people")+(on ? ' · <b class="onl">'+on+' online now</b>' : '')+' · click a person to see only their notes</span><span class="sp1"></span>'
    + '<button class="hb'+(SORT_VOTES ? " on" : "")+'" data-h="sortvotes" title="Show the most-voted cards first in every box">👍 Most votes first</button>'
    + '<button class="hb" data-h="responses" title="Every person\'s notes, one by one">📋 Responses</button>'
    + (isFac() && !closed() ? '<button class="hb" data-h="parts" title="Invite or remove people">👥 Participants</button>' : '')
    + '</div><div class="pchips">';
  ids.forEach(u=>{
    const c = countOf(u), isF = W.facilitator_id === u, inv = PARTS.includes(u);
    h += '<button class="pchip'+(FOCUS === u ? " on" : "")+(ONLINE[u] ? " live" : "")+'" data-h="focus" data-u="'+esc(u)+'" title="'
      + esc(person(u).name)+(isF ? " · facilitator" : inv ? " · invited" : " · from the team")+(ONLINE[u] ? " · online now" : "")+'">'
      + '<span class="avw">'+avatar(u, "sm")+'<i class="dotl"></i></span>'+esc(firstName(u))+(isF ? ' <span class="fac">host</span>' : '')
      + (!canSeeAll() && u !== myId() ? '<span class="pc zero" title="Hidden until the facilitator shows all cards">–</span>' : '<span class="pc'+(c ? "" : " zero")+'">'+c+'</span>') + '</button>';
  });
  h += '</div>';
  drawVtabs();
  if(FOCUS) h += '<div class="focusbar">Showing only <b>'+esc(person(FOCUS).name)+'</b>\'s notes ('+countOf(FOCUS)+'). Everyone else\'s are faded. <button class="lnk" data-h="clearfocus">Show everyone</button></div>';
  el.innerHTML = h;
}
function setFocus(u){
  FOCUS = (u && FOCUS !== u) ? u : null;
  drawPeople();
  SECTIONS.forEach(s=> drawSection(s.id));
}

function drawSection(secId){
  if(!R) return;
  const box = R.querySelector('.notes[data-drop="'+secId+'"]');
  if(!box) return;
  const sec = sectionById(secId);
  /* the note I'm typing in keeps its element (and its caret) */
  const keepEl = EDITING ? box.querySelector('.note[data-note="'+EDITING+'"]') : null;
  const draft = keepEl ? grabDraft() : null;
  const list = notesIn(secId, SORT_VOTES && !EDITING);
  REDRAWING++;
  try{
  box.innerHTML = "";
  if(!list.length){
    const e = document.createElement("div"); e.className = "none";
    e.textContent = canAdd() ? "Double-click to add a note" : "No notes";
    if(viewNow() === "mine" && NOTES.some(n=> n.section_id === secId && n.author_id !== myId())) e.textContent += " · others' cards are hidden";
    box.appendChild(e);
  }
  list.forEach(n=>{
    if(keepEl && n.id === EDITING){ box.appendChild(keepEl); return; }
    box.appendChild(noteEl(n, sec));
  });
  putDraft(draft);
  }finally{ REDRAWING--; }
  const cnt = R.querySelector(".meta .cnt");
  if(cnt) cnt.textContent = NOTES.length + " note" + (NOTES.length === 1 ? "" : "s");
  drawPeople();   // note counts per person
}

function noteEl(n, sec){
  const d = document.createElement("div");
  const mine = n.author_id === myId();
  const can = canEditNote(n);
  const who = typer(n.id);
  d.className = "note" + (sec && sec.highlight ? " hl" : "") + (mine ? " mine" : "") + (who ? " busy" : "") + (EDITING === n.id ? " editing" : "") + (FOCUS && n.author_id !== FOCUS ? " dim" : "") + (FOCUS && n.author_id === FOCUS ? " lit" : "");
  d.dataset.note = n.id;
  d.draggable = can && EDITING !== n.id;
  let h = "";
  if(EDITING === n.id){
    h += '<textarea rows="3" maxlength="2000" placeholder="One idea per note…">'+esc(DRAFT && DRAFT.id === n.id ? DRAFT.value : n.text)+'</textarea>'
       + '<div class="hint">Enter to save · Shift+Enter for a new line · Esc to cancel</div>';
  } else {
    h += '<div class="nt'+(can ? " ed" : "")+'">' + (n.text ? esc(n.text) : '<span class="ph">' + (who ? "…" : "Empty note") + '</span>') + '</div>';
  }
  const opts = (sec && sec.tag_options) || [];
  const tags = n.tags || [];
  if(opts.length && (can || tags.length)){
    h += '<div class="tags">';
    (can ? opts : tags).forEach(t=>{ h += '<button class="tag'+(tags.includes(t) ? " on" : "")+' t-'+esc(t.replace(/[^a-z]/gi,"").toLowerCase())+'" data-tag="'+esc(t)+'"'+(can ? "" : " disabled")+'>'+esc(t)+'</button>'; });
    h += '</div>';
  }
  const vs = votesOn(n.id), voted = iVoted(n.id), hasText = !!String(n.text || "").trim();
  const dsec = sec && !isDoing(sec) ? doingSecOf(sec.round_index) : null;
  h += '<div class="nf">' + avatar(n.author_id)
     + (who ? '<span class="typing">'+avatar(who, "sm")+' typing…</span>' : '<span class="sp1"></span>')
     + (hasText && EDITING !== n.id && (canAdd() || vs.length)
        ? '<button class="vote'+(voted ? " on" : "")+(vs.length ? "" : " zero")+'" data-vote'+(canAdd() ? "" : " disabled")+' title="'
          + esc(vs.length ? "Voted: " + vs.map(v=> person(v.user_id).name).join(", ") : "Vote for this card") + (canAdd() ? (voted ? " · click to take your vote back" : "") : "") + '">👍'+(vs.length ? ' <b>'+vs.length+'</b>' : '')+'</button>'
        : '')
     + (dsec && can && hasText && EDITING !== n.id ? '<button class="mv" data-move="'+dsec.id+'" title="Move to “'+esc(DOING.title)+'”">✅</button>' : '')
     + (can && EDITING !== n.id ? '<button class="x" data-del title="Delete note">×</button>' : '')
     + '</div>';
  d.innerHTML = h;
  return d;
}

function drawTimer(){
  if(!R || !W) return;
  const tv = R.getElementById("tv"), tl = R.getElementById("tl"), box = R.getElementById("timer");
  if(!tv) return;
  const s = timerNow();
  const r = (W.rounds || [])[s.round] || {};
  tv.textContent = fmt(s.left);
  box.classList.toggle("up", !!s.up);
  box.classList.toggle("run", s.running && !s.up);
  tl.textContent = s.up ? "Time's up! Share out." : roundTitle(s.round) + (s.running ? " · running" : TIMER && TIMER.remaining_seconds !== preset(s.round) ? " · paused" : "");
  const go = R.getElementById("tgo");
  if(go) go.textContent = s.running && !s.up ? "Pause" : "Start";
  /* the chime: once per run, only if we saw it reach zero */
  if(TIMER && TIMER.ends_at){
    const key = W.id + "|" + TIMER.ends_at;
    if(s.left <= 0){
      if(CHIMED[key] === false) chime();
      CHIMED[key] = true;
    } else if(CHIMED[key] === undefined) CHIMED[key] = false;
  }
}
function markActiveRound(){
  if(!R) return;
  const i = timerNow().round;
  R.querySelectorAll(".round").forEach(el=> el.classList.toggle("on", Number(el.dataset.r) === i));
  R.querySelectorAll(".chip").forEach(el=> el.classList.toggle("on", Number(el.dataset.round) === i));
}
function scrollToRound(i){
  if(!R) return;
  const el = R.getElementById("r-" + i);
  if(!el) return;
  /* the app scrolls inside its main pane, not the window: scrollIntoView finds whichever it is */
  const bar = R.getElementById("bar");
  el.style.scrollMarginTop = ((bar ? bar.offsetHeight : 0) + 14) + "px";
  try{ el.scrollIntoView({ behavior:"smooth", block:"start" }); }catch(_){ el.scrollIntoView(true); }
}

/* ============================================================ EVENTS */
function wire(){
  R.addEventListener("click", e=>{
    const t = e.target;
    const h = t.closest("[data-h]");
    if(h){ onHead(h.dataset.h, h); return; }
    const tb = t.closest("[data-t]");
    if(tb){ const a = tb.dataset.t; if(a === "toggle"){ timerNow().running && !timerNow().up ? timerPause() : timerStart(); } else if(a === "plus") timerPlus(); else if(a === "reset") timerReset(); return; }
    const chip = t.closest(".chip");
    if(chip){ const i = Number(chip.dataset.round); if(isFac() && !closed() && i !== timerNow().round) pickRound(i); else scrollToRound(i); return; }
    const add = t.closest("[data-add]");
    if(add){ addNote(add.dataset.add); return; }
    if(t.closest("[data-adddept]")){ openAddDept(); return; }
    const dm = t.closest("[data-dept]");
    if(dm){ deptMenu(Number(dm.dataset.dept), dm); return; }
    const ad = t.closest("[data-doing]");
    if(ad){ addDoing(Number(ad.dataset.doing)); return; }
    const note = t.closest(".note");
    if(note){
      const id = note.dataset.note;
      if(t.closest("[data-del]")){ deleteNote(id); return; }
      if(t.closest("[data-vote]")){ toggleVote(id); return; }
      const mv = t.closest("[data-move]");
      if(mv){ moveNote(id, mv.dataset.move, null); toast("Moved to “" + DOING.title + "”"); return; }
      const tag = t.closest("[data-tag]");
      if(tag){ toggleTag(id, tag.dataset.tag); return; }
      if(t.closest(".nt.ed")){ startEdit(id); return; }
      return;
    }
  });
  R.addEventListener("dblclick", e=>{
    const box = e.target.closest(".notes");
    if(box && !e.target.closest(".note")) addNote(box.dataset.drop);
  });
  R.addEventListener("input", e=>{
    if(e.target.tagName === "TEXTAREA" && EDITING){ autoGrow(e.target); sendTyping(EDITING, true); }
  });
  R.addEventListener("keydown", e=>{
    if(e.target.tagName !== "TEXTAREA" || !EDITING) return;
    if(e.key === "Enter" && !e.shiftKey && !e.isComposing){ e.preventDefault(); finishEdit(true); }
    else if(e.key === "Escape"){ e.preventDefault(); finishEdit(false); }
  });
  R.addEventListener("focusout", e=>{
    if(e.target.tagName !== "TEXTAREA" || !EDITING || REDRAWING) return;
    const id = EDITING;
    /* saving on blur, unless focus went to another part of the same note (a tag) */
    setTimeout(()=>{ if(EDITING === id && !(R.activeElement && R.activeElement.closest && R.activeElement.closest('.note[data-note="'+id+'"]'))) finishEdit(true); }, 120);
  });
  /* drag: within a section and between sections */
  R.addEventListener("dragstart", e=>{
    const n = e.target.closest && e.target.closest(".note");
    if(!n) return;
    DRAG = n.dataset.note;
    try{ e.dataTransfer.setData("text/plain", DRAG); e.dataTransfer.effectAllowed = "move"; }catch(_){ }
    setTimeout(()=> n.classList.add("dragging"), 0);
  });
  R.addEventListener("dragend", e=>{
    DRAG = null;
    R.querySelectorAll(".dragging,.over").forEach(x=> x.classList.remove("dragging","over"));
    R.querySelectorAll(".drop-mark").forEach(x=> x.remove());
  });
  R.addEventListener("dragover", e=>{
    if(!DRAG) return;
    const sec = e.target.closest(".sec");
    if(!sec) return;
    e.preventDefault();
    R.querySelectorAll(".sec.over").forEach(x=>{ if(x !== sec) x.classList.remove("over"); });
    sec.classList.add("over");
  });
  R.addEventListener("dragleave", e=>{
    const sec = e.target.closest && e.target.closest(".sec");
    if(sec && !sec.contains(e.relatedTarget)) sec.classList.remove("over");
  });
  R.addEventListener("drop", e=>{
    if(!DRAG) return;
    const sec = e.target.closest(".sec");
    if(!sec) return;
    e.preventDefault();
    sec.classList.remove("over");
    const secId = sec.dataset.sec;
    const box = sec.querySelector(".notes");
    let before = null;
    for(const el of box.querySelectorAll(".note")){
      if(el.dataset.note === DRAG) continue;
      const r = el.getBoundingClientRect();
      if(e.clientY < r.top || (e.clientY <= r.bottom && e.clientX < r.left + r.width/2)){ before = el.dataset.note; break; }
    }
    const id = DRAG; DRAG = null;
    moveNote(id, secId, before);
  });
}

function onHead(a, el){
  if(a === "present"){ setPresent(!PRESENT); return; }
  if(a === "focus"){ setFocus(el.dataset.u); return; }
  if(a === "view"){ if(el.disabled) return; VIEW = el.dataset.v === "mine" ? "mine" : "all"; drawVtabs(); SECTIONS.forEach(sc=> drawSection(sc.id)); return; }
  if(a === "reveal"){ setShowAll(true); return; }
  if(a === "hideall"){ setShowAll(false); return; }
  if(a === "changefac"){ openChangeFac(); return; }
  if(a === "clearfocus"){ setFocus(null); return; }
  if(a === "responses"){ openResponses(); return; }
  if(a === "sortvotes"){ SORT_VOTES = !SORT_VOTES; drawPeople(); SECTIONS.forEach(sc=> drawSection(sc.id)); return; }
  if(a === "parts"){ openParticipants(); return; }
  if(a === "space"){ if(OPT.openSpace) OPT.openSpace(W.space_id); return; }
  if(a === "link"){
    const u = new URL(location.href); u.search = ""; if(OPT.team) u.searchParams.set("team", OPT.team); u.searchParams.set("wk", W.id); u.hash = "";
    const s = u.toString();
    (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(()=> toast(W.audience === "invited" ? "Link copied. Only the people invited can open it." : "Link copied. Anyone in the team can open it.")).catch(()=> prompt("Copy this link:", s));
    return;
  }
  if(a === "more"){
    const items = [
      { label:"👥 Participants", go: openParticipants },
      { label:"🎤 Change facilitator", go: openChangeFac },
      { label:"✏️ Rename", go: renameWorkshop },
      { label:"🗑 Delete workshop", danger:true, go: deleteWorkshop },
    ];
    if(OPT.menu) OPT.menu(el, items.map(x=>({ label:x.label, danger:x.danger, onClick:x.go })));
    else { const ch = prompt("Type 1 to rename, 2 to delete"); if(ch === "1") renameWorkshop(); else if(ch === "2") deleteWorkshop(); }
  }
}
async function renameWorkshop(){
  const v = prompt("Workshop title", W.title);
  if(v == null || !v.trim() || v.trim() === W.title) return;
  const old = W.title; W.title = v.trim(); drawHead();
  const r = await supa().from("workshops").update({ title:W.title }).eq("id", W.id);
  if(r.error){ W.title = old; drawHead(); toast("Not renamed: " + dbErr(r.error)); } else { loadList(); }
}
async function deleteWorkshop(){
  if(!confirm("Delete “" + W.title + "” and all " + NOTES.length + " of its notes? This can't be undone.")) return;
  const id = W.id;
  const r = await supa().from("workshops").delete().eq("id", id);
  if(r.error){ toast("Not deleted: " + dbErr(r.error)); return; }
  LIST = LIST.filter(x=> x.id !== id);
  toast("Workshop deleted");
  if(OPT.onDeleted) OPT.onDeleted(id);
}

function setPresent(on){
  if(on === PRESENT) return;
  PRESENT = on;
  const b = document.body;
  if(on){ PREV_RAIL = b.classList.contains("rail-hidden"); b.classList.add("rail-hidden", "wk-present"); }
  else { b.classList.remove("wk-present"); if(!PREV_RAIL) b.classList.remove("rail-hidden"); }
  drawHead();
}

/* ============================================================ NEW WORKSHOP */
async function loadTemplates(){
  if(TEMPLATES) return TEMPLATES;
  const sb = supa();
  let list = [];
  if(sb){
    const r = await sb.from("workshop_templates").select("id,name,description,rounds,team_slug").order("created_at", { ascending:true });
    if(!r.error) list = (r.data || []).filter(t=> !t.team_slug || t.team_slug === OPT.team).map(t=>{
      if(typeof t.rounds === "string"){ try{ t.rounds = JSON.parse(t.rounds); }catch(_){ t.rounds = []; } }
      return t;
    }).filter(t=> Array.isArray(t.rounds) && t.rounds.length);
  }
  /* the built-in templates always come from this file, so a change here reaches everyone
     even where the database still holds an older copy of the same template */
  list = list.filter(t=> t.id !== BRAND.id && t.id !== REVENUE.id && t.id !== OKRS_WS.id && t.id !== DEPT_WS.id);
  list.unshift(BRAND);
  list.splice(1, 0, REVENUE);
  list.splice(2, 0, OKRS_WS);
  list.splice(3, 0, DEPT_WS);
  TEMPLATES = list;
  return list;
}
function mountDlg(){
  if(DLG) return;
  DLG = document.createElement("div");
  DR = DLG.attachShadow({ mode:"open" });
  DR.innerHTML = '<style>' + CSS + '</style><div class="scrim" id="scrim"></div><div class="dlg" id="dlg" role="dialog" aria-modal="true" data-plain></div>';
  DR.getElementById("scrim").onclick = closeDlg;
  DR.addEventListener("keydown", e=>{ if(e.key === "Escape") closeDlg(); });
  document.body.appendChild(DLG);
}
function closeDlg(){ if(DLG){ DLG.remove(); DLG = null; DR = null; } }

async function openNew(){
  if(!(OPT.canCreate && OPT.canCreate())){ toast("Ask a team editor or admin to start a workshop."); return; }
  mountDlg();
  const box = DR.getElementById("dlg");
  box.innerHTML = '<div class="empty">Loading templates…</div>';
  const tpls = await loadTemplates();
  if(!DR) return;
  const spaces = (OPT.spaces && OPT.spaces()) || [];
  const mkt = spaces.find(s=> /marketing/i.test(s.name)) || spaces[0];
  let h = '<h3>New workshop</h3>'
    + '<label>Template<select id="f-tpl">' + tpls.map(t=> '<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join("") + '</select></label>'
    + '<div class="tdesc" id="f-desc"></div>'
    + '<label>Title<input id="f-title" maxlength="200"></label>'
    + '<label>Linked space <span class="sub">its notes become work in this space</span><select id="f-space">'
    + (spaces.length ? spaces.map(s=> '<option value="'+esc(s.id)+'"'+(mkt && s.id === mkt.id ? " selected" : "")+'>'+esc(s.name)+'</option>').join("") : '<option value="">No spaces you can see</option>')
    + '</select></label>'
    + '<label>Date<input id="f-date" type="date" value="'+today()+'"></label>'
    + '<div class="lbl">Cards</div><div class="aud">'
    + '<label class="rad"><input type="radio" name="vis" value="mine" checked> <span><b>Each person sees only their own</b><br><span class="sub">You see everyone\'s, and show them to all with one click</span></span></label>'
    + '<label class="rad"><input type="radio" name="vis" value="all"> <span><b>Everyone sees all cards</b><br><span class="sub">From the start</span></span></label></div>'
    + '<div class="lbl">Participants <span class="sub">they get a 🔔 and a pop-up with the link</span></div>'
    + pickerHtml(new Set(), "invited", myId())
    + '<div class="dlg-f"><button class="hb" id="f-cancel">Cancel</button><button class="tb pri" id="f-go">Start workshop</button></div>';
  box.innerHTML = h;
  const sel = DR.getElementById("f-tpl"), title = DR.getElementById("f-title");
  const sync = ()=>{
    const t = tpls.find(x=> x.id === sel.value) || tpls[0];
    const mins = t.rounds.reduce((a,r)=> a + (Number(r.minutes) || 0), 0);
    DR.getElementById("f-desc").textContent = (t.description || "") + " · " + t.rounds.length + " rounds · " + mins + " min";
    if(!title.dataset.touched) title.value = t.name;
  };
  sel.onchange = sync; title.oninput = ()=> title.dataset.touched = "1"; sync();
  const pick = wirePicker(DR);
  DR.getElementById("f-cancel").onclick = closeDlg;
  DR.getElementById("f-go").onclick = async ()=>{
    const btn = DR.getElementById("f-go");
    const t = tpls.find(x=> x.id === sel.value) || tpls[0];
    const space = DR.getElementById("f-space").value;
    if(!space){ toast("Pick the space this workshop is for."); return; }
    if(!title.value.trim()){ title.focus(); return; }
    btn.disabled = true; btn.textContent = "Starting…";
    const pk = pick();
    const id = await createWorkshop({ template:t, title:title.value.trim(), space_id:space, run_on:DR.getElementById("f-date").value || today(), audience:pk.audience, people:pk.ids,
      show_all:(DR.querySelector('input[name="vis"]:checked') || {}).value !== "mine" });
    if(!id){ if(DR){ btn.disabled = false; btn.textContent = "Start workshop"; } return; }
    closeDlg();
    if(OPT.open) OPT.open(id);
  };
  setTimeout(()=> title.focus(), 30);
}

async function createWorkshop(o){
  const sb = supa();
  if(!sb){ toast("Not connected to the database."); return null; }
  const id = uuid();
  const rounds = o.template.rounds.map(r=> Object.assign({ title:r.title, minutes:Number(r.minutes) || 0, note:r.note || "" }, r.kind ? { kind:r.kind } : {}, r.adds ? { adds:r.adds } : {}));
  const w = { id, team_slug:OPT.team, space_id:o.space_id, template_id:o.template.id, title:o.title, run_on:o.run_on, facilitator_id:myId(), status:"live", rounds, audience:o.audience || "team", show_all:o.show_all !== false };
  let r = await sb.from("workshops").insert(w);
  if(r.error && /template_id|foreign key/i.test(r.error.message || "")){ w.template_id = null; r = await sb.from("workshops").insert(w); }
  /* before stage26b_workshop_participants.sql has run: start it open to the team, without invites */
  let noParts = false, noReveal = false;
  if(r.error && /show_all/i.test(r.error.message || "")){ delete w.show_all; noReveal = true; r = await sb.from("workshops").insert(w); }
  if(r.error && /audience/i.test(r.error.message || "")){ delete w.audience; noParts = true; r = await sb.from("workshops").insert(w); }
  if(noReveal && o.show_all === false) setTimeout(()=> toast("Started with everyone seeing all cards. \"Only their own\" needs supabase/stage26c_workshop_reveal.sql to be run first."), 3500);
  if(r.error){ toast("Workshop not started: " + dbErr(r.error)); return null; }
  const secs = [];
  o.template.rounds.forEach((rd, i)=> (rd.sections || []).forEach((s, j)=> secs.push({
    id:uuid(), workshop_id:id, round_index:i, order:j, title:s.title, prompt:s.prompt || "", highlight:!!s.highlight, tag_options:s.tags || [] })));
  const r2 = secs.length ? await sb.from("workshop_sections").insert(secs) : { error:null };
  const r3 = await sb.from("workshop_timer").upsert({ workshop_id:id, round_index:0, ends_at:null, remaining_seconds:Math.round(rounds[0] ? rounds[0].minutes*60 : 0), running:false }, { onConflict:"workshop_id" });
  if(r2.error || r3.error){
    await sb.from("workshops").delete().eq("id", id);
    toast("Workshop not started: " + dbErr(r2.error || r3.error));
    return null;
  }
  /* participants, and their 🔔 */
  const ppl = (o.people || []).filter(u=> u && u !== myId());
  if(noParts && ppl.length) toast("Workshop started, open to the whole team. Inviting people needs supabase/stage26b_workshop_participants.sql to be run first.");
  else if(ppl.length){
    const r4 = await sb.from("workshop_participants").insert(ppl.map(u=> ({ workshop_id:id, user_id:u })));
    if(r4.error) toast("Workshop started, but people weren't added: " + dbErr(r4.error));
    else {
      const r5 = await sb.rpc("workshop_invite", { w:id, people:ppl });
      toast(r5.error ? "People added, but their 🔔 wasn't sent: " + dbErr(r5.error) : "Workshop started. " + ppl.length + " " + (ppl.length === 1 ? "person was" : "people were") + " invited with a 🔔.");
    }
  }
  LIST.unshift(Object.assign({ created_at:new Date().toISOString() }, w));
  if(OPT.onChange) OPT.onChange();
  loadList();
  return id;
}

/* ============================================================ PARTICIPANTS */
/* the people picker, used by New workshop and 👥 Participants */
function pickerHtml(sel, audience, hostId){
  const ppl = teamPeople().filter(p=> p.id && p.id !== hostId).sort((a,b)=> String(a.name).localeCompare(String(b.name)));
  return '<div class="aud">'
    + '<label class="rad"><input type="radio" name="aud" value="invited"'+(audience === "invited" ? " checked" : "")+'> <span><b>Only people I invite</b><br><span class="sub">Hidden from everyone else in the team</span></span></label>'
    + '<label class="rad"><input type="radio" name="aud" value="team"'+(audience !== "invited" ? " checked" : "")+'> <span><b>Whole team can join</b><br><span class="sub">The people you tick still get a 🔔</span></span></label>'
    + '</div>'
    + '<div class="pk-h"><input id="pk-q" type="search" placeholder="Search people…"><button type="button" class="hb" id="pk-all">Select all</button><button type="button" class="hb" id="pk-none">Clear</button></div>'
    + '<div class="pk" id="pk">' + (ppl.length ? ppl.map(p=> '<label class="pkr" data-name="'+esc(String(p.name).toLowerCase())+'"><input type="checkbox" value="'+esc(p.id)+'"'+(sel.has(p.id) ? " checked" : "")+'>'+avatar(p.id, "sm")+'<span>'+esc(p.name)+'</span>'+(ONLINE[p.id] ? '<span class="onl">online</span>' : '')+'</label>').join("") : '<div class="sub">No one else in the team yet.</div>') + '</div>'
    + '<div class="sub" id="pk-n"></div>';
}
function wirePicker(root){
  const q = root.getElementById("pk-q"), list = root.getElementById("pk"), n = root.getElementById("pk-n");
  const boxes = ()=> Array.from(list.querySelectorAll('input[type="checkbox"]'));
  const count = ()=>{ const c = boxes().filter(b=> b.checked).length; n.textContent = c ? c + " selected · you are the host and always in" : "No one selected yet · you are the host and always in"; };
  if(q) q.oninput = ()=>{ const v = q.value.toLowerCase().trim(); list.querySelectorAll(".pkr").forEach(l=>{ l.style.display = !v || l.dataset.name.includes(v) ? "" : "none"; }); };
  const vis = ()=> boxes().filter(b=> b.closest(".pkr").style.display !== "none");
  root.getElementById("pk-all").onclick = ()=>{ vis().forEach(b=> b.checked = true); count(); };
  root.getElementById("pk-none").onclick = ()=>{ vis().forEach(b=> b.checked = false); count(); };
  list.addEventListener("change", count); count();
  return ()=>({
    audience: (root.querySelector('input[name="aud"]:checked') || {}).value || "team",
    ids: boxes().filter(b=> b.checked).map(b=> b.value),
  });
}
function openParticipants(){
  if(!W || !isFac()){ toast("Only the facilitator can change who's invited."); return; }
  mountDlg();
  const box = DR.getElementById("dlg");
  box.innerHTML = '<h3>👥 Participants</h3><div class="sub">People you add get a 🔔 and a pop-up that opens this workshop.</div>'
    + pickerHtml(new Set(PARTS), W.audience || "team", W.facilitator_id)
    + '<div class="dlg-f"><button class="hb" id="f-cancel">Cancel</button><button class="tb pri" id="f-go">Save</button></div>';
  const pick = wirePicker(DR);
  DR.getElementById("f-cancel").onclick = closeDlg;
  DR.getElementById("f-go").onclick = async ()=>{
    const btn = DR.getElementById("f-go"); btn.disabled = true; btn.textContent = "Saving…";
    const pk = pick(), sb = supa(), id = W.id;
    const added = pk.ids.filter(u=> !PARTS.includes(u)), removed = PARTS.filter(u=> !pk.ids.includes(u));
    let err = null;
    if(!err && removed.length){ const r = await sb.from("workshop_participants").delete().eq("workshop_id", id).in("user_id", removed); err = r.error; }
    if(!err && added.length){ const r = await sb.from("workshop_participants").insert(added.map(u=> ({ workshop_id:id, user_id:u }))); err = r.error; }
    if(!err && pk.audience !== (W.audience || "team")){ const r = await sb.from("workshops").update({ audience:pk.audience }).eq("id", id); err = r.error; }
    if(err){ toast("Not saved: " + dbErr(err)); if(DR){ btn.disabled = false; btn.textContent = "Save"; } return; }
    PARTS = pk.ids.slice(); W.audience = pk.audience;
    closeDlg(); drawHead();
    let msg = "Participants saved.";
    if(added.length){
      const r = await sb.rpc("workshop_invite", { w:id, people:added });
      msg = r.error ? "Saved, but the 🔔 wasn't sent: " + dbErr(r.error) : added.length + " " + (added.length === 1 ? "person" : "people") + " invited with a 🔔.";
    }
    if(removed.length) msg += " " + removed.length + " removed.";
    toast(msg);
    loadList();
  };
}

/* ============================================================ CHANGE FACILITATOR */
function openChangeFac(){
  if(!W || !isFac()){ toast("Only the facilitator can hand the workshop over."); return; }
  mountDlg();
  const box = DR.getElementById("dlg");
  const ppl = teamPeople().filter(p=> p.id && p.id !== W.facilitator_id)
    .sort((a,b)=> (PARTS.includes(b.id) - PARTS.includes(a.id)) || String(a.name).localeCompare(String(b.name)));
  box.innerHTML = '<h3>🎤 Change facilitator</h3>'
    + '<div class="sub">The new facilitator runs the timer, rounds, participants and cards. '+esc(person(W.facilitator_id).name)+' stays in the workshop as a participant.</div>'
    + '<div class="pk-h"><input id="pk-q" type="search" placeholder="Search people…"></div>'
    + '<div class="pk" id="pk">' + (ppl.length ? ppl.map(p=> '<label class="pkr" data-name="'+esc(String(p.name).toLowerCase())+'"><input type="radio" name="nf" value="'+esc(p.id)+'">'+avatar(p.id, "sm")+'<span>'+esc(p.name)+'</span>'+(PARTS.includes(p.id) ? '<span class="sub" style="margin-left:auto">invited</span>' : '')+'</label>').join("") : '<div class="sub">No one else in the team yet.</div>') + '</div>'
    + '<div class="dlg-f"><button class="hb" id="f-cancel">Cancel</button><button class="tb pri" id="f-go">Make facilitator</button></div>';
  const q = DR.getElementById("pk-q");
  q.oninput = ()=>{ const v = q.value.toLowerCase().trim(); DR.querySelectorAll(".pkr").forEach(l=>{ l.style.display = !v || l.dataset.name.includes(v) ? "" : "none"; }); };
  DR.getElementById("f-cancel").onclick = closeDlg;
  DR.getElementById("f-go").onclick = async ()=>{
    const pickd = DR.querySelector('input[name="nf"]:checked');
    if(!pickd){ toast("Pick who should run the workshop."); return; }
    const u = pickd.value, old = W.facilitator_id, sb = supa();
    if(!confirm("Make " + person(u).name + " the facilitator? You won't control the timer or cards after this.")) return;
    const btn = DR.getElementById("f-go"); btn.disabled = true; btn.textContent = "Saving…";
    /* the old facilitator stays in the workshop: add them as a participant first, while they still may */
    if(!PARTS.includes(old) && old){ const r0 = await sb.from("workshop_participants").insert({ workshop_id:W.id, user_id:old }); if(!r0.error) PARTS.push(old); }
    const r = await sb.from("workshops").update({ facilitator_id:u }).eq("id", W.id);
    if(r.error){ toast("Not changed: " + dbErr(r.error)); if(DR){ btn.disabled = false; btn.textContent = "Make facilitator"; } return; }
    W.facilitator_id = u; PARTS = PARTS.filter(x=> x !== u);
    if(!canSeeAll()) NOTES = NOTES.filter(n=> n.author_id === myId());
    closeDlg(); draw(); refreshSoon(); loadList();
    toast("🎤 " + person(u).name + " is now the facilitator.");
  };
}

/* ============================================================ RESPONSES: every person's notes */
function orderedNotes(list){
  const sec = id=> sectionById(id) || { round_index:99, order:99, title:"" };
  return list.slice().sort((a,b)=>{ const A = sec(a.section_id), B = sec(b.section_id);
    return (A.round_index - B.round_index) || (A.order - B.order) || (a.position - b.position); });
}
function openResponses(){
  if(!W) return;
  mountDlg();
  const box = DR.getElementById("dlg");
  box.classList.add("wide");
  const ids = peopleIds().sort((a,b)=> countOf(b) - countOf(a));
  const total = NOTES.filter(n=> String(n.text || "").trim()).length;
  const wrote = ids.filter(u=> countOf(u)).length;
  let h = '<div class="rh1"><h3>📋 Responses</h3><span class="sp1"></span><button class="hb" id="r-csv">⬇ Download CSV</button><button class="hb" id="r-x">Close</button></div>'
    + '<div class="sub">'+(canSeeAll() ? total+' notes from '+wrote+' of '+ids.length+' people.'+(ids.length > wrote ? ' Those with no notes yet are at the bottom.' : '') : 'You can see only your own cards until the facilitator shows everyone\'s.')+'</div><div class="resp">';
  ids.forEach(u=>{
    const mine = orderedNotes(NOTES.filter(n=> n.author_id === u && String(n.text || "").trim()));
    h += '<div class="rp"><div class="rph">'+avatar(u)+'<b>'+esc(person(u).name)+'</b>'
      + (W.facilitator_id === u ? '<span class="fac">host</span>' : '') + (ONLINE[u] ? '<span class="onl">online</span>' : '')
      + '<span class="sp1"></span><span class="sub">'+mine.length+' note'+(mine.length === 1 ? "" : "s")+'</span>'
      + (mine.length ? '<button class="lnk" data-focus="'+esc(u)+'">Show on board</button>' : '') + '</div>';
    if(!mine.length) h += '<div class="sub rpn">No notes yet.</div>';
    let lastRound = -1;
    mine.forEach(n=>{
      const s = sectionById(n.section_id) || {};
      if(s.round_index !== lastRound){ lastRound = s.round_index; h += '<div class="rr">'+esc(roundTitle(s.round_index))+'</div>'; }
      h += '<div class="rn"><span class="rs">'+esc(s.title || "")+'</span><span class="rt2">'+esc(n.text)+'</span>'
        + ((n.tags || []).length ? '<span class="tag on t-'+esc(n.tags[0].replace(/[^a-z]/gi,"").toLowerCase())+'">'+esc(n.tags.join(", "))+'</span>' : '') + '</div>';
    });
    h += '</div>';
  });
  h += '</div>';
  box.innerHTML = h;
  DR.getElementById("r-x").onclick = closeDlg;
  DR.getElementById("r-csv").onclick = downloadCsv;
  box.onclick = e=>{ const b = e.target.closest("[data-focus]"); if(b){ const u = b.dataset.focus; closeDlg(); FOCUS = null; setFocus(u); } };
}
function downloadCsv(){
  const q = v=> '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
  const rows = [["Person","Round","Section","Note","Tags","Written at"]];
  orderedNotes(NOTES.filter(n=> String(n.text || "").trim())).forEach(n=>{
    const s = sectionById(n.section_id) || {};
    rows.push([person(n.author_id).name, roundTitle(s.round_index), s.title || "", n.text, (n.tags || []).join(", "), n.created_at ? new Date(n.created_at).toLocaleString("en-GB") : ""]);
  });
  const blob = new Blob(["\ufeff" + rows.map(r=> r.map(q).join(",")).join("\r\n")], { type:"text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = (W.title || "workshop").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") + "-responses.csv";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=> URL.revokeObjectURL(a.href), 2000);
}

/* ============================================================ STYLES (DU Buddy's palette) */
const CSS = `
:host{all:initial;display:block;font-family:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#1A1614;font-size:14px;line-height:1.45;
  --paper:#FBF6F1;--card:#fff;--ink:#1A1614;--muted:#6B6058;--line:#EDE4DC;--line2:#DCCEC2;--brand:#E8622B;--brand-soft:#FDEDE4;--done:#1F7A4D;--red:#B03A34}
*{box-sizing:border-box;margin:0;padding:0}
button{font:inherit;color:inherit;background:none;border:none;cursor:pointer}
:focus-visible{outline:2px solid var(--brand);outline-offset:2px;border-radius:6px}
.empty{padding:40px;text-align:center;color:var(--muted)}
.sub{color:var(--muted);font-weight:400;font-size:12.5px}
.sp1{flex:1}
.av{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;color:#fff;font-size:10px;font-weight:700;flex:none;vertical-align:middle}
.av.sm{width:18px;height:18px;font-size:9px}

/* header */
.head{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin-bottom:12px}
.hl1{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.title{font-size:22px;font-weight:700;letter-spacing:-.01em}
.badge{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;padding:3px 8px;border-radius:99px;background:#EEF1F5;color:#64748B}
.badge.live{background:#E3F2EA;color:var(--done)}
.badge.closed{background:#EEF1F5;color:#64748B}
.hb{border:1px solid var(--line2);background:var(--card);border-radius:99px;padding:6px 13px;font-weight:600;font-size:13px}
.hb:hover,.hb.on{border-color:var(--brand);color:var(--brand);background:var(--brand-soft)}
.meta{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:8px;color:var(--muted);font-size:13px;align-items:center}
.meta span{display:inline-flex;align-items:center;gap:6px}
.spc{color:var(--brand);font-weight:600;text-decoration:underline;text-underline-offset:2px}

/* sticky bar: round chips + timer */
.bar{position:sticky;top:0;z-index:6;display:flex;gap:12px;align-items:stretch;background:rgba(251,246,241,.94);backdrop-filter:blur(6px);padding:8px 0 10px;margin-bottom:6px}
.chips{display:flex;gap:6px;flex-wrap:wrap;flex:1;align-content:flex-start}
.chip{display:inline-flex;gap:6px;align-items:center;border:1px solid var(--line2);background:var(--card);border-radius:99px;padding:5px 11px;font-size:12.5px;font-weight:600;color:var(--muted)}
.chip .cm{font-weight:500;opacity:.75}
.chip:hover{border-color:var(--brand);color:var(--brand)}
.chip.on{background:var(--brand);border-color:var(--brand);color:#fff}
.timer{flex:none;min-width:200px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 12px;display:flex;flex-direction:column;align-items:flex-end;gap:2px;box-shadow:0 2px 10px rgba(26,22,20,.06)}
.tv{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,monospace;font-size:30px;font-weight:700;line-height:1.05;font-variant-numeric:tabular-nums}
.tl{font-size:12px;color:var(--muted);text-align:right;max-width:240px}
.timer.run .tv{color:var(--ink)}
.timer.up{border-color:var(--red);background:#FBE7E5}
.timer.up .tv,.timer.up .tl{color:var(--red);font-weight:700}
.tc{display:flex;gap:6px;margin-top:4px}
.tb{border:1px solid var(--line2);background:var(--card);border-radius:8px;padding:4px 10px;font-size:12.5px;font-weight:600}
.tb:hover{border-color:var(--brand);color:var(--brand)}
.tb.pri{background:var(--brand);border-color:var(--brand);color:#fff}
.tb.pri:hover{background:#C9501F;color:#fff}
.tb:disabled{opacity:.6;cursor:default}

/* rounds */
.rounds{display:flex;flex-direction:column;gap:14px}
.round{border:1px solid var(--line);border-radius:14px;background:rgba(255,255,255,.55);padding:12px;scroll-margin-top:110px;transition:box-shadow .2s,border-color .2s}
.round.on{border-color:var(--brand);box-shadow:0 0 0 3px var(--brand-soft);background:#fff}
.rh{display:flex;align-items:baseline;gap:10px;margin:0 2px 10px}
.rt{font-weight:700;font-size:15.5px}
.rm{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:11.5px;color:var(--muted)}
.rnote{background:var(--card);border:1px dashed var(--line2);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:6px}
.rnote p{color:var(--ink)}
.secs{display:grid;gap:10px}
.vote{border:1px solid #E7D9A8;background:#FFFDF3;border-radius:999px;padding:2px 9px;font-size:12px;cursor:pointer;color:#6B5A1E;line-height:18px}
.vote:hover{border-color:#C9A227}
.vote.zero{opacity:.55}
.note:hover .vote.zero{opacity:1}
.vote.on{background:#E8743B;border-color:#E8743B;color:#fff;opacity:1}
.vote b{font-weight:700}
.vote[disabled]{cursor:default}
.mv{border:1px solid #CFE6D3;background:#F3FBF4;border-radius:999px;padding:2px 7px;font-size:12px;cursor:pointer;margin-left:4px;opacity:.6}
.mv:hover{opacity:1;border-color:#4C9A5A}
.add-doing{margin-top:10px;border:1.5px dashed #9CCFA6;background:#F6FCF7;color:#2F7A3D;border-radius:10px;padding:9px 14px;font-weight:700;font-size:13px;cursor:pointer;width:100%}
.add-doing:hover{border-color:#4C9A5A}
.add-dept{display:flex;flex-direction:column;align-items:center;gap:4px;width:100%;margin-top:4px;border:2px dashed var(--brand);background:#FFF7F2;color:var(--brand);border-radius:14px;padding:18px 16px;cursor:pointer;font:inherit;text-align:center}
.add-dept b{font-size:16px}
.add-dept span{font-size:12.5px;color:var(--muted)}
.add-dept:hover{background:#FFEFE5}
.chip.add-dchip{border-style:dashed;border-color:var(--brand);color:var(--brand);background:#FFF7F2;cursor:pointer}
.hb.sm{padding:2px 10px;font-size:13px;line-height:1.4}
.dsug{display:flex;flex-wrap:wrap;gap:6px;margin-top:-4px}
.dsug .chip{cursor:pointer}
.dsug .chip:hover{border-color:var(--brand);color:var(--brand)}
.secs.n1{grid-template-columns:1fr}
.secs.n2{grid-template-columns:repeat(2,minmax(0,1fr))}
.secs.n3{grid-template-columns:repeat(3,minmax(0,1fr))}
.secs.n4{grid-template-columns:repeat(4,minmax(0,1fr))}
@media(max-width:1100px){.secs.n3,.secs.n4{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:700px){.secs{grid-template-columns:1fr !important}.bar{flex-direction:column}.timer{align-items:flex-start}}
.sec{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px;display:flex;flex-direction:column;min-height:170px;transition:border-color .15s,background .15s}
.sec.hl{border-color:#F3B48F;background:#FFF8F3}
.sec.over{border-color:var(--brand);background:var(--brand-soft)}
.st{font-weight:700;font-size:13.5px}
.sp{color:var(--muted);font-size:12.5px;margin-top:2px}
.notes{flex:1;display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start;padding:10px 0;min-height:70px;cursor:copy}
.none{color:#B4A79C;font-size:12px;align-self:center;margin:auto;padding:8px;user-select:none}
.add{align-self:flex-start;color:var(--brand);font-weight:600;font-size:12.5px;padding:3px 6px;border-radius:6px}
.add:hover{background:var(--brand-soft)}

/* sticky notes */
.note{width:150px;min-height:96px;background:#FFF4B8;border-radius:4px 4px 10px 4px;padding:8px 9px 6px;display:flex;flex-direction:column;gap:6px;box-shadow:0 1px 2px rgba(26,22,20,.1),0 3px 8px rgba(26,22,20,.06);cursor:default;position:relative}
.note.hl{background:#FFD9C2}
.note[draggable="true"]{cursor:grab}
.note.dragging{opacity:.35}
.note.busy{outline:2px dashed #9A6A12;outline-offset:1px}
.note.editing{width:220px;box-shadow:0 0 0 2px var(--brand),0 6px 16px rgba(26,22,20,.12)}
.nt{flex:1;white-space:pre-wrap;word-break:break-word;font-size:13px;line-height:1.35}
.nt.ed{cursor:text}
.ph{color:#9C8E6A;font-style:italic}
.note textarea{width:100%;min-height:64px;border:none;background:transparent;resize:none;font:inherit;font-size:13px;line-height:1.35;color:var(--ink);outline:none}
.hint{font-size:10.5px;color:#8A7B55}
.tags{display:flex;gap:4px;flex-wrap:wrap}
.tag{font-size:10.5px;font-weight:600;border:1px solid rgba(26,22,20,.18);border-radius:99px;padding:1px 7px;background:rgba(255,255,255,.55);color:#5C5146}
.tag:disabled{cursor:default}
.tag.on.t-worked{background:#1F7A4D;border-color:#1F7A4D;color:#fff}
.tag.on.t-didnt{background:#B03A34;border-color:#B03A34;color:#fff}
.tag.on.t-notsure{background:#9A6A12;border-color:#9A6A12;color:#fff}
.nf{display:flex;align-items:center;gap:6px;min-height:22px}
.typing{flex:1;display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#9A6A12;font-weight:600}
.x{width:20px;height:20px;border-radius:50%;font-size:15px;line-height:1;color:#8A7B55;opacity:0;transition:opacity .12s}
.note:hover .x,.x:focus-visible{opacity:1}
.x:hover{background:rgba(176,58,52,.12);color:var(--red)}

/* 🙋 My cards | 👀 All cards */
.vtabs{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}
.tabs{display:inline-flex;background:#F1ECE6;border-radius:10px;padding:3px;gap:2px}
.vt{border-radius:8px;padding:6px 14px;font-weight:600;font-size:13px;color:var(--muted);display:inline-flex;align-items:center;gap:6px}
.vt.on{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(26,22,20,.12)}
.vt:disabled{opacity:.55;cursor:not-allowed}
.vt:not(:disabled):not(.on):hover{color:var(--brand)}

/* people in the workshop */
.people{margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}
.pl1{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.plh{font-weight:700;font-size:13px}
.onl{color:var(--done);font-weight:600}
.pchips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.pchip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line2);background:var(--card);border-radius:99px;padding:3px 9px 3px 3px;font-size:12.5px;font-weight:600}
.pchip:hover{border-color:var(--brand)}
.pchip.on{border-color:var(--brand);background:var(--brand-soft);color:var(--brand)}
.avw{position:relative;display:inline-flex}
.dotl{display:none;position:absolute;right:-1px;bottom:-1px;width:8px;height:8px;border-radius:50%;background:#22A35A;border:2px solid #fff}
.pchip.live .dotl{display:block}
.pc{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:11px;background:#F1ECE6;border-radius:99px;padding:0 6px;color:var(--ink)}
.pc.zero{color:#B4A79C}
.fac{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--brand);background:var(--brand-soft);border-radius:99px;padding:1px 6px}
.focusbar{margin-top:8px;background:var(--brand-soft);border-radius:8px;padding:7px 10px;font-size:13px}
.lnk{color:var(--brand);font-weight:600;text-decoration:underline;text-underline-offset:2px;font-size:12.5px}
.note.dim{opacity:.22;filter:grayscale(.6)}
.note.lit{box-shadow:0 0 0 2px var(--brand),0 3px 8px rgba(26,22,20,.08)}

/* dialog */
.scrim{position:fixed;inset:0;background:rgba(26,22,20,.35);z-index:9998}
.dlg{position:fixed;top:6vh;left:50%;transform:translateX(-50%);width:min(500px,94vw);max-height:88vh;overflow:auto;background:#fff;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.25);padding:20px;z-index:9999;display:flex;flex-direction:column;gap:12px}
.dlg h3{font-size:18px}
.dlg > *{flex:none}
.dlg label{display:flex;flex-direction:column;gap:5px;font-weight:600;font-size:13px}
.dlg input,.dlg select{font:inherit;font-weight:400;border:1px solid var(--line2);border-radius:8px;padding:8px 10px;background:#fff;color:var(--ink)}
.tdesc{font-size:12.5px;color:var(--muted);margin-top:-6px}
.dlg input[type=checkbox],.dlg input[type=radio]{padding:0;border:none;accent-color:var(--brand);width:15px;height:15px;flex:none}
.dlg .lbl{font-weight:600;font-size:13px;margin-top:2px}
.aud{display:flex;flex-direction:column;gap:6px}
.dlg label.rad,.dlg label.pkr{flex-direction:row;align-items:center;gap:8px;font-weight:500}
.dlg label.rad{align-items:flex-start;border:1px solid var(--line);border-radius:8px;padding:8px 10px;cursor:pointer}
.dlg label.rad input{margin-top:3px}
.pk-h{display:flex;gap:6px}
.pk-h input{flex:1;min-width:0}
.pk{max-height:220px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:4px}
.dlg label.pkr{padding:5px 6px;border-radius:6px;cursor:pointer}
.dlg label.pkr:hover{background:var(--paper)}
.pkr .onl{margin-left:auto;font-size:11px}
.dlg.wide{width:min(760px,94vw)}
.rh1{display:flex;align-items:center;gap:8px}
.resp{display:flex;flex-direction:column;gap:10px}
.rp{border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.rph{display:flex;align-items:center;gap:8px}
.rpn{margin-top:6px}
.rr{margin:8px 0 2px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.rn{display:flex;gap:10px;align-items:baseline;padding:4px 0;border-bottom:1px dashed var(--line);font-size:13px}
.rn:last-child{border-bottom:none}
.rs{flex:none;width:190px;color:var(--muted);font-size:12px}
.rt2{flex:1;white-space:pre-wrap;word-break:break-word}
@media(max-width:600px){.rn{flex-direction:column;gap:2px}.rs{width:auto}}
.dlg-f{display:flex;justify-content:flex-end;gap:8px;margin-top:4px}
.dlg-f .tb{padding:7px 14px;font-size:13.5px}
`;

/* ============================================================ API */
window.WK = {
  /* once after sign-in. opt: { supa, team, me(), people(), teamPeople(), spaces(), spaceName(id), isAdmin(), canCreate(),
     toast(msg), onChange(), open(id), openSpace(spaceId), onDeleted(id), menu(anchor, items) } */
  boot: function(opt){
    OPT = Object.assign({}, OPT, opt || {});
    if(!supa()) return;
    syncClock();
    subscribeList();
    loadList();
    /* a shared link (?wk=<id>) opens that workshop */
    const want = new URLSearchParams(location.search).get("wk");
    if(want){
      try{ const u = new URL(location.href); u.searchParams.delete("wk"); history.replaceState(history.state, "", u.toString()); }catch(_){ }
      if(OPT.open) setTimeout(()=> OPT.open(want), 200);
    }
  },
  render: function(id, wrap, opt){
    OPT = Object.assign({}, OPT, opt || {});
    mount();
    if(HOST.parentNode !== wrap) wrap.appendChild(HOST);
    if(!TICK) TICK = setInterval(tick, 250);
    if(CUR !== id){
      if(EDITING) finishEdit(true);
      CUR = id; W = null; SECTIONS = []; NOTES = []; TIMER = null; TYPING = {}; LOAD_ERR = ""; LAST_SCROLL_SIG = "";
      PARTS = []; ONLINE = {}; FOCUS = null; VIEW = "all";
      draw();
      syncClock();
      subscribe(id);
      loadWorkshop(id).then(()=>{ if(CUR === id) draw(); });
    } else {
      subscribe(id);
      /* the app redrew around us: only the header can have changed (names, the linked space) */
      if(W) drawHead(); else draw();
      if(EDITING) focusEditor();
    }
  },
  isIn: function(wrap){ return !!HOST && HOST.parentNode === wrap; },
  /* you went somewhere else in the app */
  leave: function(){
    if(!CUR) return;
    if(EDITING) finishEdit(true);
    setPresent(false);
    unsubscribe();
    clearInterval(TICK); TICK = null;
    CUR = null; W = null; NOTES = []; SECTIONS = []; TIMER = null; PARTS = []; ONLINE = {}; FOCUS = null;
    if(HOST) HOST.remove();
  },
  current: function(){ return CUR; },
  title: function(){ return W ? W.title : ""; },
  loaded: function(){ return LIST_LOADED; },
  /* the sidebar: running ones first, then live, then the latest */
  sidebar: function(){ return sortList().slice(0, SIDEBAR_CAP).map(x=> Object.assign({ running:runningNow(x.id) }, x)); },
  all: function(){ return sortList().map(x=> Object.assign({ running:runningNow(x.id), spaceName:spaceName(x.space_id) }, x)); },
  count: function(){ return LIST.length; },
  openNew: openNew,
  reload: loadList,
};
})();
