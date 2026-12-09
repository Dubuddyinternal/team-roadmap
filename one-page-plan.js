/* ============ ONE PAGE PLAN ==============================================
   "What we will do this month", on one page: a heading per department
   (Marketing, Product, ECC, Team, Processes…) and one line per thing under it.
   Sits in the sidebar above SPACES. Stored in DATA.onePagePlan and saved with
   the roadmap (saveRoadmap), so everyone on the team sees the same page.
   Anyone signed in can write in it.                                        */
(function(){
  const DEFAULT_DEPTS = ["Marketing", "Product", "ECC", "Team", "Processes"];
  const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const esc = s => (s==null ? "" : String(s)).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const uid = () => "d" + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  const thisMonth = () => { const d = new Date(); return MONTHS[d.getMonth()] + " " + d.getFullYear(); };

  function plan(peek){
    if(typeof DATA === "undefined" || !DATA) return null;
    if(!DATA.onePagePlan){
      if(peek) return { month: thisMonth(), depts: [] };   // sidebar: don't create anything just by looking
      DATA.onePagePlan = { month: thisMonth(), depts: DEFAULT_DEPTS.map(n => ({ id: uid(), name: n, lines: [] })) };
    }
    const p = DATA.onePagePlan;
    p.depts = p.depts || [];
    p.depts.forEach(d => { d.lines = d.lines || []; });
    return p;
  }
  function canWrite(){ return typeof currentUser === "function" && !!currentUser(); }
  function lineCount(p){ return (p.depts||[]).reduce((n,d) => n + (d.lines||[]).filter(l => String(l).trim()).length, 0); }

  let saveTimer = null;
  function save(){
    if(saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { saveTimer = null; if(typeof saveRoadmap === "function") saveRoadmap(); }, 500);
  }
  function saveNow(){
    if(saveTimer){ clearTimeout(saveTimer); saveTimer = null; }
    if(typeof saveRoadmap === "function") saveRoadmap();
  }

  /* ---- sidebar card ---- */
  window.opPlanSideItem = function(){
    const p = plan(true); if(!p) return null;
    const b = document.createElement("button");
    b.className = "ws-opplan";
    b.title = "Open the one page plan";
    const n = lineCount(p);
    b.innerHTML = '<span class="ws-opplan-ic">📄</span><span class="ws-opplan-main">'
      + '<span class="ws-opplan-lbl">One page plan</span>'
      + '<span class="ws-opplan-t">' + esc(p.month || thisMonth()) + '</span></span>'
      + (n ? '<span class="ws-n">' + n + '</span>' : '');
    b.onclick = openOnePagePlan;
    return b;
  };

  /* ---- the page (an overlay) ---- */
  let overlay = null;
  function close(){
    if(!overlay) return;
    // drop empty lines on close
    const p = plan();
    if(p) p.depts.forEach(d => { d.lines = d.lines.filter(l => String(l).trim()); });
    overlay.remove(); overlay = null;
    document.removeEventListener("keydown", onKey);
    saveNow();
  }
  function onKey(e){ if(e.key === "Escape") close(); }

  function openOnePagePlan(){
    if(overlay) close();
    overlay = document.createElement("div");
    overlay.className = "opp-overlay";
    overlay.setAttribute("data-plain", "");   // plain one-line boxes, not the rich-text editor
    overlay.onclick = e => { if(e.target === overlay) close(); };
    document.body.appendChild(overlay);
    document.addEventListener("keydown", onKey);
    draw();
  }
  window.openOnePagePlan = openOnePagePlan;

  function autosize(t){ t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; }

  function draw(focus){
    if(!overlay) return;
    const p = plan(); if(!p) return;
    const w = canWrite();
    overlay.innerHTML = "";
    const card = document.createElement("div");
    card.className = "opp-page";
    overlay.appendChild(card);

    /* header */
    const head = document.createElement("div");
    head.className = "opp-head";
    head.innerHTML = '<div class="opp-kicker">One page plan</div>';
    const month = document.createElement(w ? "input" : "div");
    month.className = "opp-month";
    if(w){
      month.value = p.month || "";
      month.placeholder = thisMonth();
      month.oninput = () => { p.month = month.value; save(); };
    } else month.textContent = p.month || "";
    head.appendChild(month);
    const sub = document.createElement("div");
    sub.className = "opp-sub";
    sub.textContent = "What we will be doing this month — one line per thing, under each department.";
    head.appendChild(sub);
    const x = document.createElement("button");
    x.className = "opp-x"; x.textContent = "×"; x.title = "Close (Esc)";
    x.onclick = close;
    head.appendChild(x);
    card.appendChild(head);

    /* departments */
    const grid = document.createElement("div");
    grid.className = "opp-grid";
    card.appendChild(grid);

    p.depts.forEach((d, di) => {
      const sec = document.createElement("section");
      sec.className = "opp-dept";

      const h = document.createElement("div");
      h.className = "opp-dept-h";
      if(w){
        const name = document.createElement("input");
        name.className = "opp-dept-name";
        name.value = d.name || "";
        name.placeholder = "Department";
        name.oninput = () => { d.name = name.value; save(); };
        name.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); d.lines.unshift(""); save(); draw({dept:di, line:0}); } };
        h.appendChild(name);
        const del = document.createElement("button");
        del.className = "opp-ic"; del.textContent = "🗑"; del.title = "Remove this department";
        del.onclick = () => {
          const has = d.lines.some(l => String(l).trim());
          if(has && !confirm("Remove “" + (d.name || "this department") + "” and its " + d.lines.length + " line(s)?")) return;
          p.depts.splice(di, 1); saveNow(); draw();
        };
        h.appendChild(del);
      } else {
        const name = document.createElement("div");
        name.className = "opp-dept-name"; name.textContent = d.name || "";
        h.appendChild(name);
      }
      sec.appendChild(h);

      const ul = document.createElement("ol");
      ul.className = "opp-lines";
      d.lines.forEach((ln, li) => {
        const row = document.createElement("li");
        if(w){
          const t = document.createElement("textarea");
          t.rows = 1; t.className = "opp-line"; t.value = ln;
          t.placeholder = "We will…";
          t.oninput = () => { d.lines[li] = t.value; autosize(t); save(); };
          t.onkeydown = e => {
            if(e.key === "Enter" && !e.shiftKey){
              e.preventDefault();
              d.lines.splice(li + 1, 0, ""); save(); draw({dept:di, line:li + 1});
            } else if(e.key === "Backspace" && !t.value){
              e.preventDefault();
              d.lines.splice(li, 1); save(); draw(li > 0 ? {dept:di, line:li - 1} : null);
            }
          };
          row.appendChild(t);
          const rm = document.createElement("button");
          rm.className = "opp-ic opp-rm"; rm.textContent = "×"; rm.title = "Remove line";
          rm.onclick = () => { d.lines.splice(li, 1); save(); draw(); };
          row.appendChild(rm);
          requestAnimationFrame(() => autosize(t));
        } else {
          row.textContent = ln;
        }
        ul.appendChild(row);
      });
      sec.appendChild(ul);
      if(!d.lines.length && !w){
        const e = document.createElement("div"); e.className = "opp-empty"; e.textContent = "Nothing written yet";
        sec.appendChild(e);
      }
      if(w){
        const add = document.createElement("button");
        add.className = "opp-add"; add.textContent = "＋ Add line";
        add.onclick = () => { d.lines.push(""); save(); draw({dept:di, line:d.lines.length - 1}); };
        sec.appendChild(add);
      }
      grid.appendChild(sec);
    });

    if(w){
      const addD = document.createElement("button");
      addD.className = "opp-add-dept"; addD.textContent = "＋ Add department";
      addD.onclick = () => { p.depts.push({ id: uid(), name: "", lines: [] }); saveNow(); draw({dept:p.depts.length - 1, head:true}); };
      grid.appendChild(addD);
    }

    if(focus){
      const sec = grid.querySelectorAll(".opp-dept")[focus.dept];
      const el = sec && (focus.head ? sec.querySelector(".opp-dept-name") : sec.querySelectorAll(".opp-line")[focus.line]);
      if(el) setTimeout(() => { el.focus(); try{ const n = el.value.length; el.setSelectionRange(n, n); }catch(_){ } }, 0);
    }
  }

  /* ---- styles ---- */
  const css = `
.ws-opplan{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:1px solid #F2C6A8;background:linear-gradient(180deg,#FFF8F2,#FFEFE3);border-radius:10px;padding:10px 12px;margin:6px 0 14px;cursor:pointer;font-family:var(--sans)}
.ws-opplan:hover{border-color:#E8743B}
.ws-opplan-ic{font-size:15px;flex:none}
.ws-opplan-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.ws-opplan-lbl{font-family:var(--disp);font-size:14px;font-weight:700;color:var(--ink)}
.ws-opplan-t{font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#B4572A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.opp-overlay{position:fixed;inset:0;background:rgba(30,20,10,.38);z-index:9000;display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:40px 16px}
.opp-page{background:#fff;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.25);width:min(1100px,100%);padding:30px 34px 34px;font-family:var(--sans)}
.opp-head{position:relative;border-bottom:1px solid var(--line,#eee);padding-bottom:16px;margin-bottom:20px}
.opp-kicker{font-family:var(--mono);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted,#888)}
.opp-month{font-family:var(--disp);font-size:30px;font-weight:800;color:var(--ink,#111);border:none;background:none;padding:2px 0;width:100%;outline:none}
.opp-month:focus{box-shadow:0 2px 0 #E8743B}
.opp-sub{font-size:13px;color:var(--muted,#888);margin-top:4px}
.opp-x{position:absolute;top:-6px;right:-8px;border:none;background:none;font-size:28px;line-height:1;color:var(--muted,#888);cursor:pointer;padding:4px 8px}
.opp-x:hover{color:var(--ink,#111)}
.opp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;align-items:start}
.opp-dept{border:1px solid var(--line,#eee);border-radius:12px;padding:14px 16px 12px;background:#FFFCF9}
.opp-dept-h{display:flex;align-items:center;gap:6px;border-bottom:2px solid #E8743B;padding-bottom:6px;margin-bottom:8px}
.opp-dept-name{flex:1;min-width:0;font-family:var(--disp);font-size:17px;font-weight:800;color:var(--ink,#111);border:none;background:none;outline:none;padding:2px 0}
.opp-lines{margin:0;padding-left:22px}
.opp-lines li{font-size:14px;line-height:1.45;color:var(--ink,#222);margin:2px 0;position:relative}
.opp-line{width:calc(100% - 22px);border:none;background:none;resize:none;overflow:hidden;font:inherit;color:inherit;outline:none;padding:3px 0;vertical-align:top}
.opp-line:focus{background:#FFF3EA;border-radius:4px}
.opp-ic{border:none;background:none;cursor:pointer;color:var(--muted,#999);font-size:13px;padding:2px 4px;opacity:.55}
.opp-ic:hover{opacity:1}
.opp-rm{position:absolute;right:-4px;top:2px;opacity:0}
.opp-lines li:hover .opp-rm{opacity:.6}
.opp-add{border:none;background:none;color:#C4602F;font-weight:600;font-size:13px;cursor:pointer;padding:6px 0 0}
.opp-add-dept{border:1.5px dashed #E8B99A;border-radius:12px;background:none;color:#C4602F;font-weight:700;font-size:14px;cursor:pointer;padding:22px;min-height:80px}
.opp-empty{font-size:13px;color:var(--muted,#999);font-style:italic}
@media print{body>*:not(.opp-overlay){display:none!important}.opp-overlay{position:static;background:none;padding:0}.opp-page{box-shadow:none}.opp-x,.opp-add,.opp-add-dept,.opp-ic{display:none}}
`;
  const st = document.createElement("style");
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
})();
