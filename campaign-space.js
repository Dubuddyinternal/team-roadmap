/* =====================================================================
   CAMPAIGN SPACE — Campaign Details · Board · Roles & responsibilities · Reminders · Calendar
   (the Assignment and Dashboard panes below are no longer shown: the Board replaced them)
   (Cyberflow team app, tools.dubuddy.in)

   WHAT THIS IS: one sale, one place — the team's "Campaign Creator" design
   (claude.ai artifact "Campaign Creator"), same layout, fonts and colours.
   A campaign lives inside a Marketing space (index.html, type "marketing";
   campaigns are type "campaign" with parent = that space).
     * Campaign Details — a hero (icon, name, tagline, offer code, live
       countdown), the details form built from tap-to-pick fields (campaign
       type, offer type, duration, plus channels / audience / goal / budget /
       messaging / your own, dragged in from the field library), the
       campaign's overall targets (each with one owner and a deadline), and
       every content piece that goes out.
     * Assignment & distribution of work — give each item an accountable
       teammate (they get an email + a 🔔), then press its action:
       reels / videos / stories / influencer videos land on the Social Media
       space's Content Process board as high priority; banners and alerts open
       Strapi, WhatsApp opens MSG91, notifications open Firebase.
     * Calendar — month grid (drag a card to another day), list, flowchart,
       with filters.
     * Dashboard — counts read straight off the campaign.
   Only admins edit (index.html decides through opt.canEdit); everyone else
   sees Campaign Details read-only: only what was chosen, as plain text.
   Admins switch between "Marketing Head view" (edit) and "Member view" (the
   read-only page their team sees) with the toggle at the top.
   index.html calls CX.render(space, host, opt) when a campaign is open; it is
   drawn inside a shadow root so its styles and the app's never touch.
   Data is saved with the team (team_data "cspaces") through opt.save
   (redraws the page) / opt.saveQuiet (no redraw, used while typing).
   ===================================================================== */
(function(){
"use strict";

const BCSS = `
/* ===== Campaign board (Board · Roles & responsibilities · Reminders) — kb- classes, so nothing above is touched */
.kb-head{display:flex;gap:16px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;margin-bottom:16px}
.kb-prog{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:14px 16px;min-width:300px;display:grid;gap:8px}
.kb-prog b{font-size:28px;letter-spacing:-.03em}.kb-prog b small{font-size:15px;color:var(--ink-3);font-weight:600}
.kb-bar{height:10px;background:var(--surface-2);border-radius:99px;overflow:hidden;display:flex}.kb-bar i{display:block;height:100%}
.kb-leg{display:flex;gap:12px;flex-wrap:wrap;font-size:11.5px;color:var(--ink-2)}.kb-leg span{display:inline-flex;align-items:center;gap:5px}
.kb-dot{width:8px;height:8px;border-radius:2px;display:inline-block}
.kb-f{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
.kb-sel{border:1px solid var(--line-2);border-radius:999px;padding:5px 10px;background:var(--surface);font-size:12px;font-family:var(--mono);color:var(--ink-2)}
.kb-sel.on{border-color:var(--ink);color:var(--ink);font-weight:600}
.kb-sp{flex:1}
.kb-board{display:grid;grid-template-columns:repeat(4,minmax(220px,1fr));gap:12px;overflow-x:auto;padding-bottom:6px}
.kb-col{background:var(--surface-2);border-radius:var(--r);padding:10px;display:flex;flex-direction:column;gap:8px;min-width:0;overflow:hidden}
.kb-col-h{display:flex;align-items:center;gap:8px;padding:2px 4px 4px}.kb-col-h h4{font-size:13px;margin:0}.kb-col-h .n{font-family:var(--mono);font-size:11px;color:var(--ink-3);margin-left:auto}
.kb-col.late .kb-col-h h4{color:var(--crit)}.kb-col.live .kb-col-h h4,.kb-col.done .kb-col-h h4{color:var(--good)}
.kb-board4{min-height:62vh}.kb-board4 .kb-col{min-height:62vh}
.kb-colh{cursor:grab}.kb-grip{color:var(--ink-3);margin-right:5px;font-size:12px;opacity:0;transition:opacity .12s}.kb-col:hover .kb-grip{opacity:1}
.kb-ren{border:none;background:none;color:var(--ink-3);font-size:12px;cursor:pointer;margin-left:5px;padding:0 3px;border-radius:4px;opacity:0}.kb-col:hover .kb-ren,.kb-ren:focus{opacity:1}.kb-ren:hover{color:var(--ink);background:var(--surface)}
.kb-mv{display:inline-flex;opacity:0;margin-left:auto}.kb-col:hover .kb-mv,.kb-mv:focus-within{opacity:1}.kb-mv button{border:none;background:none;color:var(--ink-3);font-size:15px;line-height:1;padding:0 4px;cursor:pointer;border-radius:4px}.kb-mv button:disabled{opacity:.3;cursor:default}
.kb-col.coldrag{opacity:.45}.kb-col.colover{box-shadow:inset 3px 0 0 var(--accent)}
.kb-addc{border:none;background:transparent;text-align:left;color:var(--ink-2);font:inherit;font-size:13px;padding:8px 10px;border-radius:var(--r-s);cursor:pointer}.kb-addc:hover{background:color-mix(in srgb,var(--ink) 7%,transparent);color:var(--ink)}
@media (hover:none){.kb-grip,.kb-ren,.kb-mv{opacity:1}}
.kb-it{min-width:0;max-width:100%;overflow:hidden;background:var(--surface);border:1px solid var(--line);border-left:3px solid var(--line-2);border-radius:var(--r-s);padding:10px 11px;text-align:left;display:grid;gap:6px;width:100%;cursor:pointer;font:inherit;color:inherit}
.kb-it>*{min-width:0}.kb-it:hover{border-color:var(--line-2)}
.kb-it.live{border-left-color:var(--good);background:var(--good-soft)}.kb-it.late{border-left-color:var(--crit)}.kb-it.prog{border-left-color:var(--saffron)}
.kb-t{font-weight:600;font-size:13px;line-height:1.35;overflow-wrap:anywhere}
.kb-m{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
.kb-tag{font-family:var(--mono);font-size:10px;font-weight:600;padding:2px 7px;border-radius:5px;white-space:nowrap;background:var(--surface-2);color:var(--ink-2);border:1px solid var(--line)}
.kb-tag[style*="--kc"]{background:color-mix(in srgb,var(--kc) 12%,transparent);color:var(--kc);border-color:color-mix(in srgb,var(--kc) 30%,transparent)}
.kb-tag.yt{background:#FBEAE2;color:#B2451A;border-color:#F1CDBD}.kb-tag.ig{background:#ECE8FB;color:#5034C0;border-color:#D7CFF6}
.kb-tag.task{background:var(--saffron-soft);color:#8A5A00;border-color:#F1DDB0}.kb-tag.sync{background:#E3F4F6;color:#006C79;border-color:#C2E6EB}
.kb-tag.late{background:var(--crit-soft);color:var(--crit);border-color:#F2C8C2}
.kb-who{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:var(--ink-2)}.kb-who .av{width:18px;height:18px;font-size:9.5px}
.kb-sub{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--ink-3)}.kb-sub .mb{flex:1;height:4px;background:var(--surface-2);border-radius:99px;overflow:hidden}.kb-sub .mb i{display:block;height:100%;background:var(--saffron)}
.kb-due{font-family:var(--mono);font-size:10.5px;color:var(--ink-3)}.kb-due.late{color:var(--crit);font-weight:600}
.kb-by{font-size:11.5px;color:var(--good);font-weight:600}
.kb-scrim{position:fixed;inset:0;background:rgba(26,24,21,.32);opacity:0;pointer-events:none;transition:opacity .15s;z-index:60}
.kb-scrim.on{opacity:1;pointer-events:auto}
.kb-dr{position:fixed;top:0;right:0;bottom:0;width:min(560px,100%);background:var(--bg);border-left:1px solid var(--line);transform:translateX(102%);transition:transform .2s;overflow-y:auto;z-index:61;padding:20px 22px 40px}
.kb-dr.on{transform:none}
.kb-dh{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px}.kb-dh h3{font-size:19px;margin:4px 0 0}
.kf{margin:0 0 14px}.kf>label{display:block;font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);margin:0 0 6px}
.kf input:not([type=file]),.kf textarea{width:100%;box-sizing:border-box;border:1px solid var(--line-2);border-radius:var(--r-s);padding:9px 11px;font:inherit;font-size:14px;background:var(--surface);color:var(--ink)}
.kf input:disabled,.kf textarea:disabled{opacity:.75}
.kb-rep{font-size:12.5px;color:var(--ink-3);margin:-8px 0 14px}.kb-rep b{color:var(--ink-2)}
.kb-seg{display:inline-flex;border:1px solid var(--line-2);border-radius:999px;overflow:hidden;flex-wrap:wrap}
.kb-seg button{border:none;background:none;font-family:var(--mono);font-size:12px;padding:7px 14px;color:var(--ink-3);cursor:pointer}.kb-seg button.on{background:var(--ink);color:var(--bg)}.kb-seg button:disabled{cursor:default}
.kb-labs{display:flex;flex-wrap:wrap;gap:6px}.kt.own{display:inline-flex;align-items:center;gap:4px}.kt.own button{border:none;background:none;color:inherit;cursor:pointer;padding:0;font-size:12px;line-height:1}
.kb-labadd{display:flex;gap:6px;margin-top:8px}.kb-labadd input{max-width:240px}
.kb-picbox{border:1px solid var(--line-2);border-radius:var(--r-s);background:var(--surface)}.kb-picbox textarea{border:none;border-radius:var(--r-s) var(--r-s) 0 0;min-height:80px;resize:vertical}
.kb-picbox.dropping{outline:2px dashed var(--accent);outline-offset:-2px}
.kb-picrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 10px;border-top:1px dashed var(--line-2)}
.kb-pic{position:relative}.kb-pic img{width:64px;height:64px;object-fit:cover;border-radius:6px;border:1px solid var(--line);display:block}
.kb-pic button{position:absolute;top:-6px;right:-6px;width:18px;height:18px;border-radius:50%;border:none;background:var(--ink);color:var(--bg);font-size:11px;cursor:pointer;line-height:1}
.kb-picadd{border:1px dashed var(--line-2);border-radius:var(--r-s);padding:6px 10px;font-size:13px;color:var(--accent);cursor:pointer;font-weight:600}
.kb-it{position:relative}.kb-it .kb-t{padding-right:26px}
.kb-del{position:absolute;top:8px;right:8px;border:1px solid transparent;background:none;border-radius:6px;padding:1px 5px;font-size:13px;cursor:pointer;opacity:.5;line-height:1.3}
.kb-del:hover{opacity:1;border-color:var(--crit);background:color-mix(in srgb,var(--crit) 10%,transparent)}
.kb-savebar{position:sticky;bottom:-40px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:12px 0;margin:4px 0 6px;background:var(--bg);border-top:1px solid var(--line);z-index:2}
.kb-send{cursor:pointer;font:inherit;font-family:var(--mono);font-size:10px}.kb-send:hover{filter:brightness(.95);text-decoration:underline}
.kb-tpick{position:relative;margin:0 0 8px}.kb-tpbtn{border:1px solid var(--line-2);background:var(--surface);border-radius:999px;padding:6px 12px;font:inherit;font-size:12.5px;cursor:pointer;color:var(--ink-2);max-width:100%;text-align:left}
.kb-tppop{position:absolute;z-index:5;top:calc(100% + 4px);left:0;background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r);box-shadow:0 10px 28px rgba(26,24,21,.16);padding:6px;min-width:240px;max-height:320px;overflow:auto}
.kb-tppop label{display:flex;gap:8px;align-items:center;padding:5px 8px;border-radius:6px;font-size:13px;cursor:pointer}.kb-tppop label:hover{background:var(--surface-2)}
.kb-blk{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:12px 14px;margin-bottom:12px}
.kb-blk h4{font-size:13.5px;margin:0 0 8px;display:flex;align-items:center;gap:8px}
.kb-kv{display:grid;grid-template-columns:120px 1fr;gap:6px 12px;font-size:13px;align-items:center}.kb-kv>span:nth-child(odd){color:var(--ink-3)}
.kb-kv select,.kb-blk select,.kb-blk input[type=text],.kb-blk input[type=date],.kb-blk input:not([type]){border:1px solid var(--line-2);border-radius:var(--r-s);padding:5px 8px;background:var(--surface);font:inherit;font-size:12.5px}
.kb-sync{display:grid;grid-template-columns:130px 1fr;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--line);font-size:12.5px}.kb-sync:first-of-type{border-top:none}
.kb-pills{display:flex;gap:4px;flex-wrap:wrap}
.kb-pills button{font:inherit;font-size:11.5px;padding:4px 9px;border-radius:99px;background:var(--surface-2);color:var(--ink-2);border:1px solid var(--line);cursor:pointer}
.kb-pills button.done{background:var(--good-soft);color:var(--good);border-color:#BFE0CD}
.kb-pills button.now{background:var(--accent);color:#fff;border-color:var(--accent);font-weight:600}
.kb-pills button.livenow{background:var(--good);color:#fff;border-color:var(--good);font-weight:600}
.kb-pills button:disabled{cursor:default}
.kb-cf{background:var(--crit-soft);border:1px solid #F2C8C2;border-radius:var(--r);padding:12px 14px;margin-bottom:12px}
.kb-cf.ok{background:var(--good-soft);border-color:#BFE0CD}
.kb-cf input{width:100%;border:1px solid var(--line-2);border-radius:var(--r-s);padding:7px 9px;margin:8px 0;background:var(--surface);font:inherit}
.kb-st{display:grid;grid-template-columns:auto 1fr auto auto;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}.kb-st:first-of-type{border-top:none}
.kb-st input[type=checkbox]{width:16px;height:16px;accent-color:var(--good)}.kb-st .stt{font-size:13px}.kb-st.done .stt{color:var(--ink-3);text-decoration:line-through}
.kb-st .x{border:none;background:none;color:var(--ink-3);cursor:pointer;font-size:15px}
.btn.kb-good{background:var(--good);border-color:var(--good);color:#fff}
.kb-plan{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px 18px;margin-bottom:14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
.kb-plan b{display:block;font-size:13.5px;margin:4px 0 2px}.kb-plan p{font-size:13px;color:var(--ink-2);margin:0}
.kb-roles{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.kb-role{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:14px 16px;display:grid;gap:10px;align-content:start}
.kb-role-h{display:flex;gap:10px;align-items:center}.kb-role-h .av{width:36px;height:36px;font-size:15px}.kb-role-h b{font-size:15px;display:block}
.kb-rp{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--ink-2)}.kb-rp .kb-bar{flex:1;height:7px}
.kb-rl{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;text-align:left;background:none;border:none;padding:2px 0;cursor:pointer;color:inherit;font-family:inherit;width:100%}
.kb-rl span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kb-rules{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-bottom:16px}
.kb-rule{background:var(--surface-4);border:1px solid var(--line);border-radius:var(--r);padding:12px 14px;font-size:12.5px;color:var(--ink-2)}.kb-rule>b:first-child{display:block;color:var(--ink);font-size:13px;margin-bottom:3px}
.kb-tbl{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);overflow:hidden}
.kb-tr{display:grid;grid-template-columns:minmax(0,1.6fr) 1fr 1fr minmax(0,1.3fr);gap:12px;align-items:center;padding:10px 14px;border-top:1px solid var(--line);font-size:13px}
.kb-tr:first-child{border-top:none}.kb-tr.h{background:var(--surface-2)}.kb-tr.h span{font-family:var(--mono);font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3)}
.kb-tr button.lnk{background:none;border:none;padding:0;font:inherit;font-weight:600;text-align:left;cursor:pointer;color:inherit}
.kb-next{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:10px 14px;margin-bottom:8px;font-size:13px}
/* type tags: the same look as Content Process (.ktag in social-space.js) */
.kt{display:inline-block;font-family:var(--mono);font-size:10px;font-weight:600;padding:2px 7px;border-radius:5px;white-space:nowrap;
  background:color-mix(in srgb,var(--kc) 14%,transparent);color:var(--kc);border:1px solid color-mix(in srgb,var(--kc) 30%,transparent)}
.cevt{background:var(--surface-2)!important;border:none!important;border-left:2.5px solid var(--line-2)!important;border-radius:4px!important;padding:4px 6px!important}
.cevt b{font-size:10.5px!important;color:var(--ink)}
.cevt .kts{display:flex!important;flex-wrap:wrap;gap:3px;margin-top:3px;white-space:normal!important;overflow:visible!important}.cevt span.kt{display:inline-block;font-size:9px;padding:1px 4px;color:var(--kc);overflow:visible;text-overflow:clip;margin:0}
.cevt span.cwho{font-size:9.5px;margin-top:2px}
.cevt .evrow{display:flex!important;align-items:flex-end;justify-content:space-between;gap:4px;overflow:visible!important;white-space:normal!important}.cevt .evrow .kts{min-width:0}
.cevt span.inits{display:inline-flex!important;flex:none;margin-left:auto;overflow:visible!important}.cevt .inits i{font-style:normal;width:17px;height:17px;border-radius:50%;color:#fff;font-size:9.5px;font-weight:700;display:inline-grid;place-items:center;border:1.5px solid var(--surface);margin-left:-4px}
.cevt .inits i:first-child{margin-left:0}.cevt .inits i.more{background:var(--ink-3);font-size:8px}
.cevt.live{background:var(--good-soft)!important;border-left-color:var(--good)!important}.cevt.live b{color:var(--good)}
/* a dropdown with tick boxes, so a filter can take several values */
.msel{position:relative}.msbtn{background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r-s);padding:7px 28px 7px 9px;font:inherit;font-size:12.5px;min-width:160px;max-width:240px;text-align:left;cursor:pointer;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;position:relative}
.msbtn::after{content:"▾";position:absolute;right:9px;top:50%;transform:translateY(-50%);color:var(--ink-3);font-size:11px}
.msel.on .msbtn{border-color:var(--ink);font-weight:600}
.mspop{position:absolute;top:calc(100% + 4px);left:0;z-index:40;background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r);box-shadow:0 10px 28px rgba(26,24,21,.16);padding:6px;min-width:220px;max-height:320px;overflow:auto}
.mspop label{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:6px;font-size:13px;cursor:pointer;text-transform:none;letter-spacing:0;font-family:inherit;color:var(--ink)}
.mspop label:hover{background:var(--surface-2)}.fsel .mspop input{width:15px;height:15px;min-width:0;padding:0;margin:0;flex:none;accent-color:var(--accent)}
.msft{display:flex;justify-content:space-between;gap:6px;border-top:1px solid var(--line);margin-top:4px;padding:6px 2px 0}
.kb-pp{display:flex;gap:5px;flex-wrap:wrap}.kb-pp button{font:inherit;font-size:12px;padding:4px 10px 4px 4px;border-radius:99px;border:1px solid var(--line-2);background:var(--surface);cursor:pointer;display:inline-flex;align-items:center;gap:6px;color:var(--ink-2)}
.kb-pp button .av{width:20px;height:20px;font-size:10px}.kb-pp button.on{border-color:var(--accent);background:var(--accent-soft,#FBEAE2);color:var(--ink);font-weight:600}
.kb-it.hl{box-shadow:0 0 0 2px var(--saffron),0 4px 14px rgba(240,163,43,.25);background:linear-gradient(0deg,var(--surface),var(--saffron-soft))}
.kb-it.hl.live{background:var(--good-soft)}
.kb-it[data-drag]{cursor:grab;-webkit-user-select:none;user-select:none}.kb-it.dragging{opacity:.35}
.kb-col.over{outline:2px dashed var(--accent);outline-offset:-2px;background:color-mix(in srgb,var(--accent) 6%,var(--surface-2))}
.cevt.hl{box-shadow:0 0 0 2px var(--saffron);font-weight:700}
.kb-tag.hl{background:var(--saffron);color:#4A2E00;border-color:var(--saffron)}
.kb-nt{font:inherit;font-size:11px;font-weight:600;border:1px solid var(--line-2);background:var(--surface);color:var(--ink-2);border-radius:99px;padding:2px 9px;cursor:pointer}
.kb-nt:hover{border-color:var(--accent);color:var(--accent)}
.kb-sub2{display:grid;grid-template-columns:110px minmax(0,1fr);gap:6px 10px;align-items:center;padding:9px 0;border-top:1px solid var(--line)}
.kb-sub2:first-of-type{border-top:none}.kb-sub2 .stt{font-size:13px;font-weight:600;overflow-wrap:anywhere}.kb-sub2.done .stt{color:var(--ink-3);text-decoration:line-through}
.kb-sub2 .ctl{grid-column:1/-1;display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.kb-sub2 select,.kb-sub2 input[type=date]{border:1px solid var(--line-2);border-radius:var(--r-s);padding:4px 7px;background:var(--surface);font:inherit;font-size:12px}
.kb-sub2 .x{border:none;background:none;color:var(--ink-3);cursor:pointer;font-size:15px;margin-left:auto}
.kb-sst{font-family:var(--mono);font-size:10px;font-weight:600;padding:2px 7px;border-radius:5px;text-align:center}
.kb-sst.todo{background:var(--surface-2);color:var(--ink-2)}.kb-sst.prog{background:var(--saffron-soft);color:#8A5A00}.kb-sst.done{background:var(--good-soft);color:var(--good)}.kb-sst.late{background:var(--crit-soft);color:var(--crit)}
@media (max-width:900px){.kb-board{grid-template-columns:repeat(4,minmax(240px,1fr))}.kb-prog{min-width:0;width:100%}.kb-tr{grid-template-columns:minmax(0,1fr) auto}.kb-tr>:nth-child(2),.kb-tr>:nth-child(3){display:none}}
`;
const CSS = `:host{display:block;color-scheme:light;
  --bg:#FCFBF8; --surface:#FFFFFF; --surface-2:#F6F4EF; --surface-3:#EEF1F7; --surface-4:#FAF8F3;
  --ink:#1A1815; --ink-2:#56514A; --ink-3:#8C867C;
  --line:#E6E1D8; --line-2:#D2CCC0;
  --accent:#D4541E; --accent-ink:#A83E12; --accent-soft:#FBEBE2;
  --saffron:#F0A32B; --marigold:#E07B16; --saffron-soft:#FDF1DB;
  --good:#17784F; --good-soft:#E4F2EA; --warn:#8F5E00; --warn-soft:#FBF0DA; --crit:#AE2318; --crit-soft:#FBE8E5;
  --c1:#C8511B; --c2:#0094A6; --c3:#6246D4; --c4:#9A7C00;
  --note:#FBF0C4; --note-line:#E8D98A; --note-ink:#4A3A10; --note-lbl:#8A6E1E;
  --sans:"Figtree",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,monospace;
  --hand:var(--sans);   /* was a handwriting font (Caveat); everything uses the normal font now */
  --r:10px; --r-s:7px;
}
*{box-sizing:border-box}
.cxroot{color:var(--ink);font-family:var(--sans);font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased;text-align:left}
h1,h2,h3,h4,h5{margin:0;text-wrap:balance;font-weight:700;letter-spacing:-.018em}
button{font:inherit;color:inherit;cursor:pointer;background:none;border:none}
input,select,textarea{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}
.lbl{font-family:var(--mono);font-size:10.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--ink-3);font-weight:500}
.num{font-variant-numeric:tabular-nums}

.topbar{display:flex;align-items:center;gap:14px;padding:12px 18px;border-bottom:1px solid var(--line);background:var(--surface-4);flex-wrap:wrap;position:sticky;top:env(safe-area-inset-top,0px);z-index:40}
.brand{display:flex;align-items:center;gap:8px;font-weight:800;font-size:19px;letter-spacing:-.03em}
.brand .mark{width:26px;height:26px;border-radius:8px;background:var(--accent);display:grid;place-items:center;color:#fff;font-size:13px;font-weight:800}
.brand .b2{color:var(--accent)}
.navpills{display:flex;gap:7px;margin-left:auto;flex-wrap:wrap;align-items:center}
.pill{border:1px solid var(--line-2);border-radius:999px;padding:6px 13px;font-size:12.5px;font-weight:600;color:var(--ink-2);background:var(--surface);white-space:nowrap}
.pill.on{background:var(--accent);border-color:var(--accent);color:#fff}
.pill.ghost{border-color:var(--accent);color:var(--accent)}
.themesw{display:flex;border:1px solid var(--line-2);border-radius:999px;overflow:hidden;background:var(--surface)}
.themesw button{padding:5px 11px;font-size:11.5px;font-family:var(--mono);color:var(--ink-3);display:flex;align-items:center;gap:4px}
.themesw button.on{background:var(--ink);color:var(--bg)}

.shell{display:grid;grid-template-columns:236px minmax(0,1fr);min-height:60vh}
.rail{border-right:1px solid var(--line);padding:18px 14px;background:var(--surface-4);display:flex;flex-direction:column;gap:7px}
.rail .lbl{margin:10px 0 2px}
.dashed{border:1px dashed var(--line-2);border-radius:var(--r);padding:9px;text-align:center;color:var(--ink-3);font-size:12.5px;font-family:var(--mono)}
.space{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:var(--r);padding:9px 11px;font-size:13px;font-weight:600;background:var(--surface);width:100%;text-align:left}
.space.on{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.space .dot{width:7px;height:7px;border-radius:50%;background:var(--good);flex-shrink:0}
.space .dots{margin-left:auto;color:var(--ink-3);font-size:14px;letter-spacing:1px}
.space.parent{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent);color:var(--accent-ink)}
.space .chev{font-size:9px;color:var(--ink-3);width:9px;flex-shrink:0;transition:transform .14s}
.space.parent:not(.open) .chev{transform:rotate(-90deg)}
.kids{display:flex;flex-direction:column;gap:4px;padding-left:9px;margin:4px 0 2px;
  border-left:1.5px solid var(--line);margin-left:11px}
.kids[hidden]{display:none}
.subspace{padding:6px 10px;font-size:12.5px;color:var(--ink-2);border-radius:var(--r-s);text-align:left;width:100%;font-weight:500}
.subspace:hover{background:var(--surface-2)}
.subspace.on{background:var(--accent-soft);color:var(--accent-ink);font-weight:600}
.sections{display:flex;flex-direction:column;gap:2px;padding-left:10px;margin:2px 0 4px;
  border-left:1.5px solid var(--line);margin-left:10px}
.section{padding:5px 10px;font-size:12px;color:var(--ink-3);border-radius:var(--r-s);text-align:left;width:100%}
.section:hover{background:var(--surface-2);color:var(--ink-2)}
.section.on{background:var(--accent-soft);color:var(--accent-ink);font-weight:600}
.addsub{padding:7px;font-size:11.5px;margin-top:2px}
.addsub:hover{border-color:var(--accent);color:var(--accent)}

/* --- space templates modal --- */
.mscrim{position:fixed;inset:0;background:rgba(10,8,5,.44);z-index:80;opacity:0;pointer-events:none;transition:opacity .16s;
  display:grid;place-items:center;padding:24px}
.mscrim.on{opacity:1;pointer-events:auto}
.modal{background:var(--surface);border:1px solid var(--line);border-radius:14px;width:min(660px,100%);
  max-height:min(86vh,760px);display:flex;flex-direction:column;overflow:hidden;
  box-shadow:0 18px 50px rgba(10,8,5,.22);transform:translateY(10px);transition:transform .18s}
.mscrim.on .modal{transform:none}
.mhead{padding:22px 24px 4px}
.mhead h3{font-size:19px;letter-spacing:-.024em;margin-bottom:9px}
.mhead p{margin:0;font-size:13px;color:var(--ink-2);line-height:1.55;max-width:56ch}
.mbody{overflow-y:auto;padding:18px 24px 8px;display:grid;grid-template-columns:1fr 1fr;gap:13px;align-content:start}
.tpl{border:1px solid var(--line);border-radius:var(--r);padding:16px 17px;background:var(--surface);text-align:left;
  display:flex;flex-direction:column;gap:8px;min-width:0}
.tpl:hover{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent);background:var(--surface-4)}
.tpl .emo{font-size:23px;line-height:1}
.tpl h4{font-size:15px;letter-spacing:-.018em}
.tpl p{margin:0;font-size:12.5px;color:var(--ink-2);line-height:1.5}
.tpl .meta{font-family:var(--mono);font-size:11px;color:var(--accent);margin-top:auto;padding-top:3px}
.tpl.new{border-style:dashed}
.tpl.new h4,.tpl.new .meta{color:var(--ink-3)}
.mfoot{padding:14px 24px calc(18px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line);
  display:flex;justify-content:flex-end;gap:9px;background:var(--surface-4)}
.modal.sm{width:min(460px,100%)}
.mbody.form{display:block;padding:18px 24px 20px}

/* --- campaign: fill in details --- */
.roleswitch{display:flex;align-items:center;gap:9px;margin-bottom:18px;flex-wrap:wrap}
.lockbar{display:flex;gap:10px;align-items:flex-start;background:var(--surface-3);border:1px solid var(--line-2);
  border-radius:var(--r);padding:11px 14px;margin-bottom:20px}
.lockbar p{margin:0;font-size:12.5px;color:var(--ink-2);line-height:1.55}
.lockbar b{color:var(--ink)}
.detgrid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:16px;align-items:start;margin-bottom:26px}
.panel{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:17px 18px}
.panel-h{display:flex;align-items:center;gap:9px;margin-bottom:14px;flex-wrap:wrap}
.panel-h h3{font-size:15px}
.fbox{border:1px solid var(--line);border-radius:var(--r-s);padding:11px 13px;background:var(--surface-4);margin-bottom:10px}
.fbox:last-of-type{margin-bottom:0}
.fbox label{display:block;font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;
  color:var(--ink-3);margin-bottom:5px;font-weight:500}
.fbox input,.fbox textarea{width:100%;background:var(--surface);border:1px solid var(--line-2);border-radius:5px;
  padding:7px 9px;font-size:13px}
.fbox textarea{resize:vertical;min-height:54px;font-family:inherit}
.fbox input:disabled,.fbox textarea:disabled{background:var(--surface-2);color:var(--ink-2);cursor:default}
.fbox.custom{border-style:dashed;border-color:var(--line-2)}
.fbox .rm{float:right;font-family:var(--mono);font-size:11px;color:var(--ink-3);padding:0 3px}
.fbox .rm:hover{color:var(--crit)}
.addfield{width:100%;border:1px dashed var(--line-2);border-radius:var(--r-s);padding:10px;
  font-size:12.5px;font-weight:600;color:var(--ink-3);margin-top:10px}
.addfield:hover{border-color:var(--accent);color:var(--accent)}
.plus{width:23px;height:23px;border-radius:50%;border:1px solid var(--line-2);display:grid;place-items:center;
  font-size:15px;color:var(--ink-3);line-height:1;margin-left:auto;flex-shrink:0}
.plus:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.renameable{border:none;background:transparent;font:inherit;font-size:15px;font-weight:700;letter-spacing:-.018em;
  color:var(--ink);padding:2px 5px;border-radius:5px;min-width:60px}
.renameable:hover,.renameable:focus{background:var(--surface-2);outline:none}

/* --- contents list --- */
.citem{display:flex;gap:12px;padding:12px 14px;border:1px solid var(--line);border-radius:var(--r-s);
  background:var(--surface);margin-bottom:8px;align-items:flex-start}
.citem .ic{width:30px;height:30px;border-radius:7px;display:grid;place-items:center;font-size:15px;flex-shrink:0;
  background:var(--surface-2)}
.citem-b{flex:1;min-width:0}
.citem-b h5{font-size:13.5px;font-weight:600;margin-bottom:4px}
.citem-m{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.citem p{margin:6px 0 0;font-size:12px;color:var(--ink-2);line-height:1.5}
.dchip{font-family:var(--mono);font-size:10.5px;background:var(--accent-soft);color:var(--accent-ink);
  padding:2.5px 8px;border-radius:5px;font-weight:600;white-space:nowrap}
.empty{border:1px dashed var(--line-2);border-radius:var(--r);padding:28px 20px;text-align:center;color:var(--ink-3)}
.empty h4{font-size:14px;color:var(--ink-2);margin-bottom:5px}
.empty p{margin:0 0 14px;font-size:12.5px;max-width:46ch;margin-inline:auto;line-height:1.55}

.fgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:11px;align-items:start}
.fbox.wide{grid-column:1/-1}
.fbox{margin-bottom:0}
.fbox select{width:100%;background:var(--surface);border:1px solid var(--line-2);border-radius:5px;padding:7px 9px;font-size:13px}
.addfield{margin-top:0;align-self:stretch;min-height:74px}

/* --- assignment --- */
.bar2{display:flex;gap:11px;align-items:flex-start;background:var(--surface-3);border:1px solid var(--line-2);
  border-radius:var(--r);padding:12px 14px;margin-bottom:18px}
.bar2 .ic2{font-family:var(--mono);font-size:11px;font-weight:600;color:var(--ink-2);border:1.5px solid var(--line-2);
  border-radius:5px;padding:2px 7px;flex-shrink:0;margin-top:1px;white-space:nowrap}
.bar2 p{margin:0;font-size:12.5px;color:var(--ink-2);line-height:1.55}
.bar2 b{color:var(--ink)}
.subnav{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-bottom:16px;overflow-x:auto;padding-bottom:0}
.snav{padding:8px 13px;font-size:13px;font-weight:600;color:var(--ink-3);border-bottom:2px solid transparent;
  margin-bottom:-1px;white-space:nowrap;display:flex;align-items:center;gap:6px}
.snav:hover{color:var(--ink-2)}
.snav.on{color:var(--accent);border-bottom-color:var(--accent)}
.snav .cnt{font-family:var(--mono);font-size:10.5px;background:var(--surface-2);color:var(--ink-3);
  border-radius:999px;padding:1px 6px}
.snav.on .cnt{background:var(--accent-soft);color:var(--accent-ink)}
.kcard.hot{border-color:color-mix(in srgb,var(--accent) 45%,var(--line))}
.hotbar{font-family:var(--mono);font-size:9.5px;letter-spacing:.04em;background:var(--accent-soft);color:var(--accent-ink);
  border-radius:4px;padding:3px 7px;margin-bottom:8px;font-weight:600;display:block;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

/* --- dashboard --- */
.dashgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;align-items:start}
.panel.wide{grid-column:1/-1}
.hb{display:flex;flex-direction:column;gap:9px}
.hbrow{display:grid;grid-template-columns:minmax(96px,1.1fr) minmax(0,2fr) 68px;gap:11px;align-items:center}
.hbl{font-size:12.5px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:flex;gap:6px;align-items:center}
.hbe{font-style:normal;font-size:13px}
.hbt{height:9px;background:var(--surface-2);border-radius:999px;overflow:hidden;display:block;border:1px solid var(--line)}
.hbt i{display:block;height:100%;border-radius:999px}
.hbv{font-family:var(--mono);font-size:12.5px;font-variant-numeric:tabular-nums;text-align:right;color:var(--ink)}
.hbv small{display:block;font-size:10px;color:var(--ink-3)}
.splitrows{margin-top:13px;padding-top:12px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:8px}
.srow{display:flex;align-items:baseline;gap:9px;font-size:12.5px;color:var(--ink-2)}
.srow b{margin-left:auto;font-family:var(--mono);font-size:13px;color:var(--ink);font-variant-numeric:tabular-nums}
.srow small{font-family:var(--mono);font-size:10.5px;color:var(--ink-3);min-width:96px;text-align:right}

/* --- calendar --- */
.calbar{display:flex;gap:11px;align-items:center;flex-wrap:wrap;margin-bottom:16px}
.filterbar{display:flex;gap:11px;align-items:flex-end;flex-wrap:wrap;background:var(--surface-4);
  border:1px solid var(--line);border-radius:var(--r);padding:12px 14px;margin-bottom:16px}
.fsel{display:flex;flex-direction:column;gap:5px;min-width:0}
.fsel span{font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);font-weight:500}
.fsel select,.fsel input{background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r-s);
  padding:7px 9px;font-size:12.5px;min-width:144px}
.calhead{display:flex;align-items:baseline;gap:11px;margin-bottom:11px;flex-wrap:wrap}
.calhead h3{font-size:16px}
.cgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;min-width:700px}
.cdow{font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);text-align:center;padding:5px 0}
.cday{border:1px solid var(--line);border-radius:var(--r-s);min-height:104px;padding:7px;background:var(--surface);
  display:flex;flex-direction:column;gap:4px}
.cday.pad{background:transparent;border-color:transparent}
.cday.has{background:var(--surface-4)}
.cday.today{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.cday .dn{font-family:var(--mono);font-size:11px;color:var(--ink-3)}
.cevt{border:1px solid var(--line);border-left:3px solid var(--line-2);border-radius:5px;padding:5px 7px;
  text-align:left;width:100%;display:block;background:var(--surface)}
.cevt:hover{border-color:var(--ink-3)}
.cevt b{display:block;font-size:11px;font-weight:600;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cevt span{font-size:10px;color:var(--ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}
.undated{border:1px dashed var(--line-2);border-radius:var(--r);padding:13px 15px;margin-top:14px;
  display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.undated .cevt{width:auto;min-width:170px}

/* --- flowchart --- */
.flowwrap{overflow-x:auto;padding-bottom:10px}
.flow{display:flex;align-items:stretch;gap:0;min-width:min-content}
.fstage{display:flex;flex-direction:column;gap:9px;min-width:188px;flex-shrink:0}
.fdate{background:var(--ink);color:var(--bg);border-radius:var(--r-s);padding:7px 11px;text-align:center}
.fdate b{display:block;font-size:12.5px;letter-spacing:-.01em}
.fdate span{font-family:var(--mono);font-size:9.5px;opacity:.72;letter-spacing:.06em;text-transform:uppercase}
.fitems{display:flex;flex-direction:column;gap:8px}
.fcard{border:1.5px solid var(--line-2);border-radius:var(--r-s);padding:10px 11px;text-align:left;
  display:flex;flex-direction:column;gap:4px;background:var(--surface)}
.fcard:hover{transform:translateY(-1px);box-shadow:0 3px 10px rgba(10,8,5,.09)}
.femo{font-size:16px;line-height:1}
.fcard b{font-size:12.5px;font-weight:600;line-height:1.35}
.fmeta{font-family:var(--mono);font-size:10px;color:var(--ink-3)}
.fwho{display:flex;align-items:center;gap:5px;font-size:11px;color:var(--ink-2);margin-top:2px}
.farrow{display:flex;align-items:center;padding:0 11px;color:var(--ink-3);font-size:17px;flex-shrink:0}

/* --- campaign hero --- */
.hero{position:relative;overflow:hidden;border:1px solid var(--line);border-radius:15px;margin-bottom:22px;
  padding:20px 22px;background:
    radial-gradient(circle at 92% -30%, color-mix(in srgb,var(--saffron) 42%,transparent), transparent 56%),
    radial-gradient(circle at 6% 125%, color-mix(in srgb,var(--marigold) 34%,transparent), transparent 52%),
    linear-gradient(135deg, color-mix(in srgb,var(--accent) 11%,var(--surface)), color-mix(in srgb,var(--saffron) 13%,var(--surface)))}
.hero::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;
  background:repeating-linear-gradient(90deg,var(--accent) 0 15px,var(--saffron) 15px 30px,var(--c4) 30px 45px)}
.hero-in{position:relative;display:flex;gap:15px;align-items:flex-start;flex-wrap:wrap}
.hero-emo{font-size:30px;line-height:1;width:54px;height:54px;border-radius:14px;flex-shrink:0;
  background:var(--surface);border:1px solid var(--line-2);display:grid;place-items:center;
  box-shadow:0 2px 10px rgba(10,8,5,.08)}
.hero-emo:hover{border-color:var(--accent);transform:rotate(-5deg) scale(1.05)}
.hero-txt{flex:1;min-width:230px}
.hero-name{display:block;width:100%;border:none;background:transparent;font-family:var(--sans);font-weight:800;
  font-size:28px;letter-spacing:-.034em;color:var(--ink);padding:1px 5px;margin-left:-5px;border-radius:7px;line-height:1.14}
.hero-tag{display:block;width:100%;border:none;background:transparent;font-size:14px;color:var(--ink-2);
  padding:3px 5px;margin-left:-5px;border-radius:6px;font-weight:500}
.hero-name:hover,.hero-tag:hover,.hero-name:focus,.hero-tag:focus{background:color-mix(in srgb,var(--surface) 70%,transparent);outline:none}
.hero-meta{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin-top:9px}
.codewrap{display:inline-flex;align-items:center;gap:5px;background:var(--ink);color:var(--bg);
  border-radius:999px;padding:4px 12px 4px 10px}
.codewrap i{font-style:normal;font-size:12px;opacity:.8}
.codein{border:none;background:transparent;color:var(--bg);font-family:var(--mono);font-size:11.5px;
  font-weight:600;letter-spacing:.09em;text-transform:uppercase;width:11ch;padding:0}
.codein::placeholder{color:color-mix(in srgb,var(--bg) 55%,transparent)}
.codein:focus{outline:none}
.hmeta{font-family:var(--mono);font-size:10.5px;letter-spacing:.04em;background:var(--surface);
  border:1px solid var(--line-2);color:var(--ink-2);border-radius:999px;padding:4px 10px;white-space:nowrap}
.hero-cd{background:var(--surface);border:1px solid var(--line-2);border-radius:13px;padding:11px 17px;
  text-align:center;min-width:104px;box-shadow:0 2px 10px rgba(10,8,5,.07)}
.hero-cd b{display:block;font-size:31px;font-weight:800;letter-spacing:-.04em;line-height:1.05;
  font-variant-numeric:tabular-nums;color:var(--accent)}
.hero-cd span{font-family:var(--mono);font-size:9.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)}

/* --- tap-to-pick --- */
.pick{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.pkw{display:inline-flex;align-items:center;border:1.5px solid var(--ink);border-radius:999px;
  background:var(--surface);color:var(--ink);overflow:hidden;transition:transform .1s,box-shadow .1s}
.pkw:hover{transform:translateY(-1px);box-shadow:0 3px 9px rgba(10,8,5,.14)}
.pkw.on{background:linear-gradient(135deg,var(--accent),var(--marigold));border-color:transparent;color:#fff;
  box-shadow:0 3px 10px color-mix(in srgb,var(--accent) 40%,transparent)}
.pkw .pk{display:inline-flex;align-items:center;gap:6px;padding:7px 8px 7px 14px;font-size:12.5px;
  font-weight:600;color:inherit;background:none;border:none}
.pkw .pkx{padding:7px 11px 7px 3px;font-size:10px;line-height:1;color:inherit;opacity:.38;background:none;border:none}
.pkw .pkx:hover{opacity:1;color:var(--crit)}
.pkw.on .pkx{opacity:.72}
.pkw.on .pkx:hover{opacity:1;color:#fff}
.pk i{font-style:normal;font-size:14px;line-height:1}
.pk.solo{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--ink);border-radius:999px;
  padding:7px 14px;font-size:12.5px;font-weight:600;background:var(--surface);color:var(--ink)}
.pk.solo:hover{transform:translateY(-1px);box-shadow:0 3px 9px rgba(10,8,5,.14)}
.pk.solo.on{background:linear-gradient(135deg,var(--accent),var(--marigold));border-color:transparent;color:#fff;
  box-shadow:0 3px 10px color-mix(in srgb,var(--accent) 40%,transparent)}
.pk.add{border:1.5px dashed var(--line-2);border-radius:999px;padding:7px 14px;font-size:12.5px;
  font-weight:600;color:var(--ink-3);background:none}
.pk.add:hover{border-color:var(--accent);color:var(--accent);border-style:solid}

/* --- the details form and its field library --- */
.detwrap{display:grid;grid-template-columns:minmax(0,1fr) 224px;gap:16px;align-items:start}
.fgridwrap{min-width:0;border-radius:14px;transition:box-shadow .12s,background .12s}
.fgridwrap.over{box-shadow:0 0 0 2.5px var(--accent);background:color-mix(in srgb,var(--saffron) 13%,transparent)}
.fgrid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(272px,1fr));gap:13px;align-items:start}
.fblock{border:1.5px solid var(--ink);border-left:5px solid var(--fc);border-radius:12px;padding:13px 15px 15px;
  background:var(--surface);min-width:0}
.fblock.wide{grid-column:1/-1}
.fblock-h{display:flex;align-items:center;gap:7px;margin-bottom:11px}
.fdot{font-size:14px;line-height:1}
.flabel{font-family:var(--mono);font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;
  font-weight:600;color:var(--fc)}
.fx{margin-left:auto;font-size:11px;line-height:1;color:var(--ink-3);padding:3px 5px;border-radius:5px}
.fx:hover{color:var(--crit);background:var(--crit-soft)}
.fblock input,.fblock textarea{width:100%;background:var(--surface);border:1.5px solid var(--line-2);
  border-radius:8px;padding:8px 10px;font-size:13px}
.fblock input:focus,.fblock textarea:focus{border-color:var(--fc);outline:none}
.fblock textarea{resize:vertical;min-height:62px;font-family:inherit}
.durrow{display:flex;gap:11px;flex-wrap:wrap;align-items:flex-end}
.durrow .fsel input{border:1.5px solid var(--line-2);border-radius:8px;background:var(--surface)}
.inline-in{margin-top:11px;display:flex;flex-direction:column;gap:5px}
.inline-in label{font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3)}
.inline-in input{max-width:230px}
.fsel input.daysin{min-width:0;width:76px}

.fnav{position:sticky;top:78px;border:1.5px solid var(--ink);border-radius:14px;padding:13px;
  background:linear-gradient(170deg,color-mix(in srgb,var(--saffron) 15%,var(--surface)),var(--surface) 62%)}
.fnav-h{font-weight:800;font-size:13.5px;letter-spacing:-.016em}
.fnav-p{margin:3px 0 11px;font-size:11.5px;color:var(--ink-2);line-height:1.45}
.fnav-list{display:flex;flex-direction:column;gap:7px}
.fnavi{display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:1.5px solid var(--ink);
  border-left:4px solid var(--fc);border-radius:9px;padding:8px 10px;background:var(--surface);
  touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}
.fnavi:hover{transform:translateX(2px);box-shadow:0 3px 9px rgba(10,8,5,.14)}
.fnavi.dragging{opacity:.3}
.fnavi .e{font-size:14px;line-height:1}
.fnavi b{font-size:12px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fnavi .grip{margin-left:auto;color:var(--ink-3);font-size:12px;letter-spacing:-1px}
.fnav-empty{margin:0;font-size:11.5px;color:var(--ink-3);line-height:1.5}
.fnav-add{width:100%;margin-top:11px;border:1.5px dashed var(--line-2);border-radius:9px;padding:9px;
  font-size:12px;font-weight:600;color:var(--ink-2);background:var(--surface)}
.fnav-add:hover{border-color:var(--accent);color:var(--accent);border-style:solid}

/* --- section headings --- */
.sec-h.secbig{align-items:center;gap:11px;margin-bottom:13px;padding-bottom:9px;
  border-bottom:2px solid var(--ink)}
.sec-h.secbig h3{font-size:18px;letter-spacing:-.026em}
.empty.bold{border:1.5px dashed var(--ink);border-radius:12px;background:var(--surface)}

/* --- target boxes --- */
.tgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(222px,1fr));gap:13px}
.tcard{position:relative;border-radius:14px;padding:16px 17px 15px;color:#fff;overflow:hidden;
  background:linear-gradient(145deg,var(--tc),color-mix(in srgb,var(--tc) 62%,var(--ink)));
  box-shadow:0 5px 16px color-mix(in srgb,var(--tc) 32%,transparent)}
.tcard::after{content:"";position:absolute;right:-26px;top:-34px;width:104px;height:104px;border-radius:50%;
  background:rgba(255,255,255,.13)}
.tdept{position:relative;font-family:var(--mono);font-size:10px;letter-spacing:.11em;text-transform:uppercase;
  opacity:.85;font-weight:600}
.tval{position:relative;font-size:25px;font-weight:800;letter-spacing:-.032em;line-height:1.14;margin-top:5px}
.tnote{position:relative;margin:7px 0 0;font-size:11.5px;line-height:1.45;opacity:.88}
.tx{position:absolute;top:9px;right:9px;z-index:2;font-size:11px;color:#fff;opacity:.6;padding:3px 5px;border-radius:5px}
.tx:hover{opacity:1;background:rgba(0,0,0,.22)}
.tedit{position:relative;margin-top:11px;font-family:var(--mono);font-size:10px;letter-spacing:.07em;
  text-transform:uppercase;font-weight:600;color:#fff;border:1px solid rgba(255,255,255,.5);
  border-radius:999px;padding:3px 11px}
.tedit:hover{background:rgba(255,255,255,.18)}
.tmeta{position:relative;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-top:10px}
.towner,.tdue{display:inline-flex;align-items:center;gap:7px;font-size:12.5px;font-weight:600}
.towner i,.tdue i{display:block;font-style:normal;font-family:var(--mono);font-size:9px;letter-spacing:.1em;text-transform:uppercase;opacity:.75;font-weight:500}
.towner .av{box-shadow:0 0 0 2px rgba(255,255,255,.55)}

/* --- Marketing Head view / Member view --- */
.vtog{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.vt-seg{display:inline-flex;border:1.5px solid var(--ink);border-radius:999px;overflow:hidden;background:var(--surface)}
.vt-seg button{padding:7px 15px;font-size:12.5px;font-weight:700;color:var(--ink-2)}
.vt-seg button+button{border-left:1.5px solid var(--ink)}
.vt-seg button.on{background:var(--ink);color:var(--bg)}
.vtog .hint{font-size:12px}
.rofb .fblock-h{margin-bottom:6px}
.rov{font-size:15px;font-weight:700;letter-spacing:-.01em;line-height:1.45;white-space:pre-line;overflow-wrap:anywhere}
.rosum{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:13px}
.rosum-i{display:inline-flex;align-items:center;gap:7px;border:1.5px solid var(--ink);border-left:4px solid var(--ic);border-radius:10px;padding:6px 11px;font-size:13px;font-weight:600;background:var(--surface)}
.rosum-i i{font-style:normal}
.rosum-i b{font-family:var(--mono);font-size:12px;background:var(--ink);color:var(--bg);border-radius:999px;padding:1px 8px;margin-left:2px}

/* --- Assignment: who is responsible for what --- */
tr.mine td{background:color-mix(in srgb,var(--good) 7%,transparent)}
.rgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.rcard{border:1.5px solid var(--line-2);border-radius:12px;padding:12px 13px;background:var(--surface);display:flex;flex-direction:column;gap:6px;min-width:0}
.rcard.mine{border-color:var(--good);box-shadow:0 0 0 1px var(--good)}
.rcard-h{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:2px}
.rcard-h b{font-size:14px}
.rcard-n{margin-left:auto;font-family:var(--mono);font-size:10.5px;color:var(--ink-3)}
.rline{display:flex;gap:7px;align-items:baseline;font-size:12.5px;line-height:1.4;min-width:0}
.rline span{flex:1;min-width:0;overflow-wrap:anywhere}
.rline.t span{font-weight:700}
.rline em{font-style:normal;font-family:var(--mono);font-size:10.5px;color:var(--ink-3);white-space:nowrap}
.rline.more{color:var(--ink-3);font-size:12px}

/* --- content type tiles --- */
.ktiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(102px,1fr));gap:9px;margin-bottom:15px}
.ktile{position:relative;border:1.5px solid var(--ink);border-radius:12px;padding:12px 8px 10px;
  background:linear-gradient(170deg,color-mix(in srgb,var(--kc) 17%,var(--surface)),var(--surface) 72%);
  display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;min-width:0;
  transition:transform .1s,box-shadow .1s}
.ktile:hover{transform:translateY(-2px);box-shadow:0 6px 16px color-mix(in srgb,var(--kc) 34%,transparent)}
.ktile .e{font-size:21px;line-height:1}
.ktile b{font-size:11.5px;font-weight:600;line-height:1.25}
.ktile .n{display:grid;place-items:center;min-width:20px;height:20px;padding:0 6px;border-radius:999px;
  font-family:var(--mono);font-size:10.5px;font-weight:600;background:var(--surface-2);color:var(--ink-3)}
.ktile.has .n{background:var(--kc);color:#fff}

/* --- content piece cards --- */
.igrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(256px,1fr));gap:12px}
.icard{display:flex;flex-direction:column;border:1.5px solid var(--ink);border-radius:13px;overflow:hidden;
  background:var(--surface);transition:transform .1s,box-shadow .1s}
.icard:hover{transform:translateY(-2px);box-shadow:0 7px 18px color-mix(in srgb,var(--ic) 32%,transparent)}
.icard-h{display:flex;align-items:center;gap:7px;padding:8px 12px;background:var(--ic);color:#fff}
.icard-h .e{font-size:14px;line-height:1}
.icard-h .t{font-size:11.5px;font-weight:700;letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.icard-h .d{margin-left:auto;font-family:var(--mono);font-size:10px;letter-spacing:.04em;
  background:rgba(0,0,0,.22);border-radius:999px;padding:2px 8px;white-space:nowrap}
.icard-b{padding:11px 13px 9px;flex:1;min-width:0}
.icard-b h5{font-size:13.5px;font-weight:700;line-height:1.35;letter-spacing:-.012em}
.icard-b p{margin:6px 0 0;font-size:11.5px;color:var(--ink-2);line-height:1.5;
  display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.icard-f{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:9px 12px 11px;
  border-top:1px solid var(--line);background:color-mix(in srgb,var(--ic) 7%,transparent)}
.ichip{font-family:var(--mono);font-size:10px;letter-spacing:.05em;border:1.5px solid var(--ink);
  border-radius:999px;padding:2px 9px;background:var(--surface);white-space:nowrap}
.ichip.none{border-style:dashed;border-color:var(--crit);color:var(--crit)}
.icard-f .who{min-width:0;font-size:11.5px}
.iacts{margin-left:auto;display:flex;gap:5px}
.ibtn{font-size:11px;font-weight:600;border:1.5px solid var(--ink);border-radius:7px;padding:3px 10px;
  background:var(--surface)}
.ibtn:hover{background:var(--ink);color:var(--bg)}
.ibtn.x{padding:3px 8px;color:var(--crit);border-color:color-mix(in srgb,var(--crit) 55%,var(--line-2))}
.ibtn.x:hover{background:var(--crit);color:#fff;border-color:var(--crit)}

/* --- calendar drag and drop --- */
.cevt{touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}
.cevt.dragging{opacity:.3}
.dragghost{cursor:grabbing!important;border-color:var(--accent)!important}
.dragmode{cursor:grabbing}
.cday[data-drop].over{background:color-mix(in srgb,var(--saffron) 26%,var(--surface));
  border-color:var(--accent);box-shadow:inset 0 0 0 2px var(--accent)}
.undated{transition:background .12s,border-color .12s}
.undated.over{background:color-mix(in srgb,var(--saffron) 22%,var(--surface));border-color:var(--accent);border-style:solid}
.calnav{display:flex;align-items:center;gap:7px}
.navbtn{width:29px;height:29px;border:1px solid var(--line-2);border-radius:8px;display:grid;place-items:center;
  background:var(--surface);font-size:15px;color:var(--ink-2);line-height:1}
.navbtn:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.tundo{font-family:var(--mono);font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:var(--bg);
  border:1px solid color-mix(in srgb,var(--bg) 42%,transparent);border-radius:999px;padding:3px 11px;font-weight:600;flex-shrink:0}
.tundo:hover{background:color-mix(in srgb,var(--bg) 20%,transparent)}

/* --- colour swatches inside a dialog --- */
.swatches{display:flex;flex-wrap:wrap;gap:8px}
.sw{width:31px;height:31px;border-radius:10px;border:2px solid var(--line-2);background:var(--sw);
  display:grid;place-items:center;padding:0;line-height:0;transition:transform .1s,box-shadow .1s}
.sw.auto{background:linear-gradient(135deg,var(--accent) 0 25%,var(--c2) 25% 50%,
  var(--c3) 50% 75%,var(--good) 75% 100%)}
.sw:hover{transform:translateY(-1px);box-shadow:0 3px 8px rgba(10,8,5,.18)}
.sw.on{border-color:var(--ink)}
.sw span{display:block;width:9px;height:9px;border-radius:50%;background:#fff;opacity:0;
  box-shadow:0 0 0 1.5px rgba(0,0,0,.28)}
.sw.on span{opacity:1}

/* --- image upload inside a dialog --- */
.imgpick{display:flex;align-items:center;gap:11px;flex-wrap:wrap}
.imgpick input[type=file]{display:none}
.imgprev{display:block;width:54px;height:54px;border-radius:14px;overflow:hidden;flex-shrink:0;
  border:1px solid var(--line-2);background:var(--surface-2)}
.imgprev img{width:100%;height:100%;object-fit:cover;display:block}
.imghint{flex-basis:100%;margin:0;font-size:11.5px;color:var(--ink-3);line-height:1.45}
.hero-emo.hasimg{padding:0;overflow:hidden}
.hero-emo img{width:100%;height:100%;object-fit:cover;display:block}
img.sicon{width:16px;height:16px;border-radius:5px;object-fit:cover;display:inline-block;vertical-align:-3px}
.h-title img.sicon{width:31px;height:31px;border-radius:9px;vertical-align:-5px}

/* --- dashboard big tile --- */
.bigtile{position:relative;overflow:hidden;border:1px solid var(--line);border-radius:15px;padding:22px 24px;margin-bottom:16px;
  background:radial-gradient(circle at 88% -40%, color-mix(in srgb,var(--saffron) 38%,transparent), transparent 58%),
    linear-gradient(135deg, color-mix(in srgb,var(--accent) 10%,var(--surface)), color-mix(in srgb,var(--marigold) 11%,var(--surface)))}
.bigtile .n{font-size:62px;font-weight:800;letter-spacing:-.052em;line-height:1;font-variant-numeric:tabular-nums;
  margin-top:7px;color:var(--ink)}
.bigtile .t{font-size:15px;font-weight:700;margin-top:6px;letter-spacing:-.018em}
.bigtile .s{font-size:12.5px;color:var(--ink-2);margin-top:2px}
.redline{margin:12px 0 0;padding-left:10px;border-left:3px solid var(--crit);color:var(--crit);
  font-size:12.5px;font-weight:600;line-height:1.45}

@media (max-width:900px){ .detgrid{grid-template-columns:1fr} }
@media (max-width:1000px){
  .detwrap{grid-template-columns:1fr}
  .fnav{position:static}
  .fnav-list{flex-direction:row;flex-wrap:wrap}
  .fnavi{width:auto}
}
@media (max-width:560px){
  .hero{padding:17px 16px}
  .hero-name{font-size:23px}
  .hero-cd{min-width:0;flex:1;display:flex;align-items:baseline;gap:8px;justify-content:center;text-align:left}
  .hero-cd b{font-size:25px}
  .bigtile .n{font-size:50px}
}

.main{padding:22px 24px 72px;min-width:0}
.crumb{font-family:var(--mono);font-size:10.5px;letter-spacing:.11em;color:var(--ink-3);text-transform:uppercase}
.h-title{font-size:31px;margin:5px 0 7px;letter-spacing:-.032em}
.h-sub{color:var(--ink-2);max-width:62ch;margin:0 0 18px}
.tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-bottom:22px;overflow-x:auto}
.tab{padding:10px 14px;font-size:14px;font-weight:600;color:var(--ink-3);border-bottom:2px solid transparent;margin-bottom:-1px;white-space:nowrap}
.tab.on{color:var(--accent);border-bottom-color:var(--accent)}

.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.sec{margin-bottom:26px}
.sec-h{display:flex;align-items:baseline;gap:10px;margin-bottom:11px;flex-wrap:wrap}
.sec-h h3{font-size:16px}
.hint{font-size:12px;color:var(--ink-3)}
.chip{font-family:var(--mono);font-size:11px;border:1px solid var(--line-2);border-radius:999px;padding:4px 10px;color:var(--ink-2);background:var(--surface)}
.chip.on{background:var(--accent);border-color:var(--accent);color:#fff}
.tag{font-family:var(--mono);font-size:10.5px;padding:2.5px 8px;border-radius:999px;background:var(--accent-soft);color:var(--accent-ink);font-weight:500;white-space:nowrap}
.tag.c2{background:color-mix(in srgb,var(--c2) 15%,transparent);color:var(--c2)}
.tag.c3{background:color-mix(in srgb,var(--c3) 15%,transparent);color:var(--c3)}
.tag.c4{background:color-mix(in srgb,var(--c4) 17%,transparent);color:var(--c4)}
.plat{font-family:var(--mono);font-size:10.5px;font-weight:600;padding:2.5px 7px;border-radius:5px;white-space:nowrap}
.badge{font-family:var(--mono);font-size:10px;letter-spacing:.05em;padding:3px 8px;border-radius:5px;font-weight:600;display:inline-flex;align-items:center;gap:4px}
.badge.good{background:var(--good-soft);color:var(--good)} .badge.warn{background:var(--warn-soft);color:var(--warn)}
.badge.crit{background:var(--crit-soft);color:var(--crit)} .badge.mute{background:var(--surface-2);color:var(--ink-3)}
.btn{border:1px solid var(--line-2);background:var(--surface);border-radius:var(--r-s);padding:7px 13px;font-size:12.5px;font-weight:600;color:var(--ink-2)}
.btn:hover{border-color:var(--ink-3)}
.btn.pri{background:var(--accent);border-color:var(--accent);color:#fff}
.btn.pri:disabled{opacity:.42;cursor:not-allowed}
.btn.sm{padding:4px 9px;font-size:11.5px}
.btn.danger{color:var(--crit);border-color:color-mix(in srgb,var(--crit) 40%,var(--line-2))}

.apibar{display:flex;gap:11px;align-items:flex-start;background:var(--warn-soft);border:1px solid color-mix(in srgb,var(--warn) 32%,transparent);border-radius:var(--r);padding:12px 14px;margin-bottom:20px}
.apibar .ic{font-family:var(--mono);font-size:11px;font-weight:600;color:var(--warn);border:1.5px solid var(--warn);border-radius:5px;padding:2px 6px;flex-shrink:0;margin-top:1px}
.apibar p{margin:0;font-size:12.5px;color:var(--ink-2);line-height:1.55}
.apibar b{color:var(--ink)}

.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));gap:11px}
.tile{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:13px 14px;min-width:0}
.tile .k{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:7px}
.tile .v{font-size:27px;font-weight:700;letter-spacing:-.035em;line-height:1.08;font-variant-numeric:tabular-nums}
.tile .v small{font-size:14px;font-weight:600;color:var(--ink-3);letter-spacing:0}
.tile .d{font-size:11.5px;color:var(--ink-3);margin-top:5px;line-height:1.4}

.okrs{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:13px}
.okr{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:15px 16px}
.okr-top{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;margin-bottom:10px}
.okr-v{font-size:25px;font-weight:700;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.okr-t{font-size:12px;color:var(--ink-3);font-family:var(--mono)}
.meter{height:9px;background:var(--surface-2);border-radius:999px;overflow:hidden;border:1px solid var(--line)}
.meter i{display:block;height:100%;border-radius:999px}
.okr-foot{display:flex;justify-content:space-between;gap:8px;margin-top:8px;font-size:11.5px;color:var(--ink-3);flex-wrap:wrap}

.charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:13px}
.chart-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:15px 16px;min-width:0}
.chart-head{display:flex;justify-content:space-between;align-items:center;gap:9px;margin-bottom:3px;flex-wrap:wrap}
.chart-head h4{font-size:13.5px}
.chart-sub{font-size:11.5px;color:var(--ink-3);margin:0 0 11px}
.seg{display:flex;border:1px solid var(--line-2);border-radius:999px;overflow:hidden}
.seg button{padding:3px 10px;font-size:11px;font-family:var(--mono);color:var(--ink-3)}
.seg button.on{background:var(--ink);color:var(--bg)}
svg{display:block;max-width:100%}
.legend{display:flex;gap:13px;flex-wrap:wrap;margin-top:10px}
.legend span{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--ink-2)}
.legend i{width:9px;height:9px;border-radius:3px;display:block}
.tt{position:fixed;z-index:90;background:var(--ink);color:var(--bg);font-size:11.5px;font-family:var(--mono);padding:6px 9px;border-radius:6px;pointer-events:none;opacity:0;transition:opacity .1s;white-space:pre;line-height:1.5}

.tw{overflow-x:auto;border:1px solid var(--line);border-radius:var(--r);background:var(--surface)}
table{border-collapse:collapse;width:100%;min-width:1800px}
th{font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);font-weight:500;white-space:nowrap;background:var(--surface-4)}
td{padding:11px 12px;border-bottom:1px solid var(--line);vertical-align:top;font-size:13px}
tr:last-child td{border-bottom:none}
tbody tr:hover{background:var(--surface-4)}
.td-idea{font-weight:600;min-width:218px;max-width:270px}
.td-txt{color:var(--ink-2);font-size:12px;min-width:160px;max-width:230px;line-height:1.45}
.td-kw{min-width:200px}
.kwrow{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:1.5px 0}
.kwrow .k{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kwrow.pri .k{font-weight:600;color:var(--ink)}
.kwrow.sec{color:var(--ink-3);font-size:11.5px}
.kwrow .v{font-family:var(--mono);font-variant-numeric:tabular-nums;flex-shrink:0;color:var(--ink-2)}
.vol{font-variant-numeric:tabular-nums;font-family:var(--mono);font-size:12px}
.vol small{display:block;color:var(--ink-3);font-size:10px}
.miss{color:var(--crit);font-family:var(--mono);font-size:11px}
.who{display:flex;align-items:center;gap:6px;font-size:12px;min-width:110px}
.av{width:21px;height:21px;border-radius:50%;display:grid;place-items:center;font-size:9.5px;font-weight:700;color:#fff;flex-shrink:0}
.cbtn{border:1px solid var(--line-2);border-radius:var(--r-s);padding:3px 8px;font-size:11px;font-family:var(--mono);color:var(--ink-3);display:inline-flex;gap:4px;align-items:center}
.cbtn.has{border-color:var(--accent);color:var(--accent)}
.hook{font-family:var(--sans);font-size:13px;line-height:1.45;color:var(--ink);min-width:150px;max-width:210px;display:block}
.cta{font-size:12px;color:var(--ink-2);min-width:120px;max-width:170px}
.stsel{font-family:var(--mono);font-size:10.5px;font-weight:600;letter-spacing:.04em;border:1px solid transparent;border-radius:5px;padding:4px 6px;min-width:112px;cursor:pointer;background:var(--surface-2);color:var(--ink-3)}
.stsel.good{background:var(--good-soft);color:var(--good)} .stsel.warn{background:var(--warn-soft);color:var(--warn)}
.stsel.crit{background:var(--crit-soft);color:var(--crit)}

.board{display:grid;grid-auto-flow:column;grid-auto-columns:258px;gap:11px;overflow-x:auto;padding-bottom:12px}
.col{background:var(--surface-3);border-radius:var(--r);padding:11px;min-width:0;transition:background .12s,box-shadow .12s}
.col.over{background:var(--accent-soft);box-shadow:inset 0 0 0 2px var(--accent)}
.col.no{box-shadow:inset 0 0 0 2px var(--crit)}
.col-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:6px}
.col-h h4{font-size:12.5px}
.count{font-family:var(--mono);font-size:11px;color:var(--ink-3);background:var(--surface);border-radius:999px;padding:1px 7px;border:1px solid var(--line)}
.kcard{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-s);padding:11px;margin-bottom:8px;text-align:left;width:100%;display:block;cursor:grab}
.kcard:hover{border-color:var(--ink-3)}
.kcard.dragging{opacity:.4;cursor:grabbing}
.kcard h5{font-size:12.5px;font-weight:600;margin:0 0 7px;line-height:1.38}
.kcard .meta{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
.gates{display:flex;gap:6px;margin-top:9px;flex-wrap:wrap}
.gchip{font-family:var(--mono);font-size:9.5px;letter-spacing:.04em;padding:2px 6px;border-radius:4px;background:var(--surface-2);color:var(--ink-3);display:inline-flex;gap:3px;align-items:center}
.gchip.ok{background:var(--good-soft);color:var(--good)}
.gchip.no{background:var(--crit-soft);color:var(--crit)}

.scrim{position:fixed;inset:0;background:rgba(10,8,5,.42);z-index:60;opacity:0;pointer-events:none;transition:opacity .16s}
.scrim.on{opacity:1;pointer-events:auto}
.drawer{position:fixed;top:0;right:0;bottom:0;width:min(560px,100%);background:var(--bg);border-left:1px solid var(--line);z-index:70;transform:translateX(100%);transition:transform .2s ease;overflow-y:auto;padding:20px 22px calc(40px + env(safe-area-inset-bottom,0px));padding-top:calc(20px + env(safe-area-inset-top,0px))}
.drawer.on{transform:none}
.dr-h{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:16px}
.dr-h h3{font-size:18px;letter-spacing:-.025em}
.fld{margin-bottom:12px}
.fld label{display:block;font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);margin-bottom:5px;font-weight:500}
.fld input,.fld select,.fld textarea{width:100%;background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r-s);padding:8px 10px;font-size:13px}
.fld textarea{resize:vertical;min-height:62px;font-family:inherit}
.fld.bad input,.fld.bad select,.fld.bad textarea{border-color:var(--crit)}
.fld .req{color:var(--crit);font-family:var(--mono);font-size:10px;margin-left:4px;letter-spacing:0}
.fld .hookin{font-family:var(--sans);font-size:13px}
.otherin{margin-top:6px;border-style:dashed!important}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.block{border:1px solid var(--line);border-radius:var(--r);padding:14px;margin-bottom:14px;background:var(--surface-4)}
.block-h{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:11px;flex-wrap:wrap}
.block-h h4{font-size:13px}
.cmt{border-top:1px solid var(--line);padding:9px 0;font-size:12.5px}
.cmt p{margin:0;color:var(--ink-2)}

.kwed{display:grid;grid-template-columns:1fr 92px 96px 30px;gap:7px;margin-bottom:7px;align-items:center}
.kwed input,.kwed select{width:100%;background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r-s);padding:7px 9px;font-size:12.5px}
.kwed .x{border:1px solid var(--line-2);border-radius:var(--r-s);padding:6px 0;text-align:center;color:var(--ink-3);font-size:13px}
.kwhead{display:grid;grid-template-columns:1fr 92px 96px 30px;gap:7px;margin-bottom:5px}
.kwhead span{font-family:var(--mono);font-size:9.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)}

.drop{border:1.5px dashed var(--line-2);border-radius:var(--r-s);padding:14px;text-align:center;background:var(--surface);margin-bottom:10px}
.drop.has{border-style:solid;border-color:color-mix(in srgb,var(--good) 45%,var(--line-2));text-align:left;display:flex;gap:11px;align-items:center}
.drop .nm{font-size:12.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.drop .sz{font-family:var(--mono);font-size:10.5px;color:var(--ink-3)}
.drop .lbl{margin-bottom:5px}
.drop img{width:62px;height:35px;object-fit:cover;border-radius:5px;flex-shrink:0;border:1px solid var(--line)}
.drop input[type=file]{display:none}
.filebtn{display:inline-block;border:1px solid var(--line-2);border-radius:var(--r-s);padding:6px 12px;font-size:12px;font-weight:600;color:var(--ink-2);cursor:pointer;background:var(--surface-2)}

.cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;min-width:660px}
.cal .dow{font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);text-align:center;padding:5px 0}
.day{border:1px solid var(--line);border-radius:var(--r-s);min-height:92px;padding:7px;background:var(--surface);display:flex;flex-direction:column;gap:4px}
.day.pad{background:transparent;border-color:transparent}
.day.today{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.day .dn{font-family:var(--mono);font-size:11px;color:var(--ink-3)}
.evt{font-size:10.5px;border-radius:4px;padding:4px 6px;line-height:1.3;border-left:2.5px solid;background:var(--surface-2);color:var(--ink-2);text-align:left;width:100%;display:block}
.evt b{display:block;font-weight:600;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.weekgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px;min-width:760px}
.wday{border:1px solid var(--line);border-radius:var(--r);background:var(--surface);padding:10px;min-height:190px;display:flex;flex-direction:column;gap:6px}
.wday.today{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.wday .wh{display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding-bottom:7px;border-bottom:1px solid var(--line);margin-bottom:2px}
.wday .wh b{font-size:17px;letter-spacing:-.02em}
.wevt{border:1px solid var(--line);border-left:3px solid;border-radius:var(--r-s);padding:8px;text-align:left;width:100%;background:var(--surface-4)}
.wevt h6{margin:0 0 5px;font-size:11.5px;font-weight:600;line-height:1.35}
.wevt .meta{display:flex;gap:4px;flex-wrap:wrap}

.note{background:var(--note);border:1px solid var(--note-line);border-radius:var(--r);padding:16px 18px;font-family:var(--sans);font-size:14px;color:var(--note-ink);line-height:1.55}
.note .lbl{color:var(--note-lbl);margin-bottom:7px}
.note b{font-weight:700}
.note em{font-style:normal;text-decoration:underline;text-decoration-color:var(--note-lbl);text-underline-offset:3px}

.toast{position:fixed;left:50%;transform:translateX(-50%) translateY(14px);bottom:calc(22px + env(safe-area-inset-bottom,0px));background:var(--ink);color:var(--bg);font-size:12.5px;font-weight:600;padding:10px 16px;border-radius:999px;z-index:95;opacity:0;pointer-events:none;transition:all .18s;max-width:90vw;text-align:center;display:flex;align-items:center;gap:12px;justify-content:center}
.toast.on{opacity:1;transform:translateX(-50%)}
.toast.act{pointer-events:auto}

@media (max-width:680px){ .mbody{grid-template-columns:1fr} }
@media (max-width:860px){
  .shell{grid-template-columns:1fr}
  .rail{border-right:none;border-bottom:1px solid var(--line);flex-direction:row;flex-wrap:wrap;align-items:center}
  .rail .lbl,.rail > .dashed{display:none}
  .space{width:auto}
  .kids{flex-direction:row;flex-wrap:wrap;border-left:none;margin-left:0;padding-left:0;align-items:center}
  .sections{flex-direction:row;flex-wrap:wrap;border-left:none;margin-left:0;padding-left:0}
  .addsub{display:block;width:auto}
  .main{padding:18px 16px 70px}
  .h-title{font-size:25px}
  .grid2{grid-template-columns:1fr}
  .kwed,.kwhead{grid-template-columns:1fr 80px 84px 28px}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
[hidden]{display:none!important}
p{margin:0}
/* read-only (not an admin): what's chosen shows, the knobs don't */
/* --- content list: day strip + groups --- */
.daystrip{align-items:flex-end;gap:2px;margin-bottom:18px;padding-top:2px}
.dtab-w{position:relative;display:inline-flex;flex-shrink:0}
.dtab{flex-direction:column;align-items:center;gap:1px;min-width:62px;padding:7px 12px 8px}
.dtab b{font-size:19px;font-weight:800;letter-spacing:-.03em;line-height:1.05;color:inherit}
.dtab span:not(.cnt){font-family:var(--mono);font-size:10px;letter-spacing:.07em;text-transform:uppercase}
.dtab .cnt{margin-top:3px}
.dtab.out{opacity:.82}
.dtab.out b::after{content:"•";color:var(--saffron);font-size:12px;vertical-align:super;margin-left:1px}
.dtab-x{position:absolute;top:1px;right:1px;font-size:9px;line-height:1;color:var(--ink-3);padding:3px 4px;border-radius:4px}
.dtab-x:hover{color:var(--crit);background:var(--crit-soft)}
.dtab-add{flex-shrink:0;align-self:center;margin-left:6px;border:1.5px dashed var(--line-2);border-radius:999px;padding:6px 13px;font-size:12px;font-weight:600;color:var(--ink-3);white-space:nowrap}
.dtab-add:hover{border-color:var(--accent);color:var(--accent);border-style:solid}
.cgroup{margin-bottom:20px}
.cgroup-h{display:flex;align-items:center;gap:8px;padding:0 0 8px 10px;margin-bottom:11px;border-left:4px solid var(--ic);border-bottom:1px solid var(--line)}
.cgroup-h h4{font-size:15px;letter-spacing:-.018em;color:var(--ic)}
.cg-ic{font-size:16px;line-height:1}
.cgroup-h .cnt{font-family:var(--mono);font-size:10.5px;background:color-mix(in srgb,var(--ic) 14%,transparent);color:var(--ic);border-radius:999px;padding:1px 8px;font-weight:600}
.cg-add{margin-left:auto}
/* --- platform tick boxes + several platform chips --- */
.mchecks{display:flex;flex-wrap:wrap;gap:7px}
.mcheck{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--line-2);border-radius:999px;padding:6px 12px 6px 9px;font-size:12.5px;font-weight:600;color:var(--ink-2);background:var(--surface);cursor:pointer;text-transform:none;letter-spacing:0;font-family:var(--sans);margin:0}
.mcheck input{width:auto;margin:0;accent-color:var(--accent)}
.mcheck:has(input:checked){border-color:var(--accent);background:var(--accent-soft);color:var(--accent-ink)}
.fbox label.mcheck{display:inline-flex;margin:0;font-family:var(--sans);font-size:12.5px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--ink-2)}
.fbox label.mcheck:has(input:checked){color:var(--accent-ink)}
.pchips{display:inline-flex;flex-wrap:wrap;gap:4px}
/* --- bulk create rows --- */
.bhead,.brow{display:grid;grid-template-columns:minmax(0,1fr) 84px 32px;gap:8px;align-items:center}
.bhead{margin-bottom:6px}
.bhead span{font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3)}
.brow{margin-bottom:8px}
.brow select,.brow input{width:100%;background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r-s);padding:8px 10px;font-size:13px}
.brow .bother{grid-column:1/-1;border-style:dashed}
.bx{border:1px solid var(--line-2);border-radius:var(--r-s);padding:7px 0;text-align:center;color:var(--ink-3);font-size:12px}
.bx:hover{color:var(--crit);border-color:var(--crit)}

.ro .pkx,.ro .pk.add,.ro .fx,.ro .tx,.ro .tedit,.ro .iacts,.ro .fnav{display:none}
.ro .detwrap{grid-template-columns:minmax(0,1fr)}
.ro .pkw:not(.on),.ro .pk.solo:not(.on){display:none}
.ro .pkw .pk{padding-right:14px}
.ro .pk,.ro .hero-emo{cursor:default}
.ro .pkw:hover,.ro .pk.solo:hover,.ro .hero-emo:hover{transform:none;box-shadow:none}
.ro .pick:not(:has(.on)):not(:has(input))::after{content:"Not set yet";font-size:12.5px;color:var(--ink-3)}
.ro input:disabled,.ro textarea:disabled{color:var(--ink);-webkit-text-fill-color:var(--ink);opacity:1}
.ro .fblock input:disabled,.ro .fblock textarea:disabled{background:var(--surface-4)}
.ro .hero-name:disabled,.ro .hero-tag:disabled{background:transparent}
.ro .codein:disabled{color:var(--bg);-webkit-text-fill-color:var(--bg)}
`;

let HOST=null, R=null, SPACE=null, OPT={};
let CTAB="details", CALVIEW="grid", ASSIGNFILTER="All", CALMONTH="";
let MEMBERVIEW=false;   /* an admin looking at the campaign the way the team sees it */
let CALFILTER={ range:"all", anchor:"", type:[], platform:[], owner:[] }, MSOPEN=null;   // type / platform / owner: several at once, [] = all
const $ = s => R.querySelector(s);

/* ------------------------------------------------------------ helpers */
const esc = s => String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const isoD = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const TODAY = isoD(new Date());
const dmy = s => s ? new Date(s+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"}) : "—";
const dowShortC = s => s ? new Date(s+"T00:00:00").toLocaleDateString("en-GB",{weekday:"short"}) : "";
const days = (a,b) => Math.round((new Date(b)-new Date(a))/86400000);
const slug = s => "x_"+String(s).toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,28);
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
function hue(name){ let h=0; for(const ch of String(name)) h=(h*31+ch.charCodeAt(0))%360; return h; }
function avatar(name){ const n=String(name||"?").trim()||"?";
  return `<span class="av" style="background:hsl(${hue(n)} 48% 42%)">${esc(n.charAt(0).toUpperCase())}</span>`; }
/* admins really can edit; in Member view they see what everyone else sees */
const isAdmin = () => !OPT.canEdit || OPT.canEdit();
/* 📋 the Board is open to everyone on the team (no Member view there); OPT.canBoard lets Space Permissions narrow it */
const onBoard = () => CTAB==="board" && (!OPT.canBoard || !!OPT.canBoard());
const canEdit = () => onBoard() || (isAdmin() && !MEMBERVIEW);
/* a Team Manager (or admin): moves pieces on the calendar, works the Assignment tab */
const canPlan = () => onBoard() || (!MEMBERVIEW && (isAdmin() || !!(OPT.canPlan && OPT.canPlan())));
/* 🛡 Space permissions (Marketing heads) → "Delete work": pieces, tasks and sub tasks */
const canDelWork = () => !OPT.canDeleteWork || !!OPT.canDeleteWork();
const me = () => (OPT.me && OPT.me()) || "";
const dmyY = s => s ? new Date(s+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}) : "";
/* the line a Team Member sees on every tab */
const memberBar = () => `<div class="bar2"><span class="ic2">VIEW ONLY</span><p><b>This campaign is the plan — you can see all of it.</b>
  Your own work happens on your board (Content Process, or wherever a piece was handed to you): open it there to change its status or add to it.</p></div>`;
function people(){ return (OPT.people && OPT.people()) || []; }          /* [{id,name,role}] */
function ownerName(it){ if(!it.ownerId) return it.owner||""; const p=people().find(x=>x.id===it.ownerId); return p ? p.name : (it.owner||""); }
/* save and redraw (index.html's save redraws the whole page, which calls CX.render again) */
function save(){ try{ if(typeof chDiff==="function") chDiff(SPACE); }catch(e){ console.warn("history", e); } if(OPT.save) OPT.save(SPACE); else draw(); }
/* save without a redraw — while someone is typing */
function saveQuiet(){ (OPT.saveQuiet || OPT.save || function(){})(SPACE); }
function goTab(t){ if(OPT.setTab) OPT.setTab(t); else { CTAB=t; draw(); } }

function toast(m){ const t=$("#toast"); if(!t) return; t.classList.remove("act"); t.textContent=m; t.classList.add("on");
  clearTimeout(t._x); t._x=setTimeout(()=>t.classList.remove("on"),2600); }
/* a toast that offers one way back out */
function toastUndo(m, undo){
  const t=$("#toast"); if(!t) return;
  t.innerHTML = `<span>${esc(m)}</span><button class="tundo" type="button">Undo</button>`;
  t.classList.add("on","act");
  t.querySelector(".tundo").onclick = ()=>{ clearTimeout(t._x); t.classList.remove("on","act"); undo(); };
  clearTimeout(t._x); t._x=setTimeout(()=>t.classList.remove("on","act"),5200);
}

/* ---------- what you tap instead of typing ---------- */
const CAMP_TYPES = [
  { k:"festival", emo:"🪔", label:"Festival sale" },
  { k:"course",   emo:"🚀", label:"Course launch" },
  { k:"webinar",  emo:"🎥", label:"Webinar" },
  { k:"giveaway", emo:"🎁", label:"Giveaway" },
  { k:"exam",     emo:"⏰", label:"Exam alert" }
];
const OFFER_TYPES = [
  { k:"flat",   emo:"₹", label:"Flat ₹ off", vlabel:"How much off",    ph:"2000" },
  { k:"pct",    emo:"%", label:"% off",      vlabel:"What percentage", ph:"25" },
  { k:"trial",  emo:"🎟", label:"Free trial", vlabel:"How long",        ph:"7 days" },
  { k:"bundle", emo:"🎒", label:"Bundle",     vlabel:"What's bundled",  ph:"2 courses for the price of 1" }
];
const DUR_PRESETS = [3,7,10,14];
const BUDGETS = [10000,25000,45000,75000,100000];
const EMOJIS = ["📣","🪔","🎯","🚀","🎉","🎁","⏰","🔥","🎓","💥","✨","🎈"];

/* Everything that can live on the Details tab. Only the first three are there
   to begin with; the rest wait in the field library until someone drags one in. */
const FIELD_LIB = {
  type:      { label:"Campaign type", emo:"🪔", kind:"chips" },
  offerType: { label:"Offer type",    emo:"🏷", kind:"offer" },
  duration:  { label:"Duration",      emo:"📅", kind:"duration", wide:true },
  channels:  { label:"Channels",      emo:"📡", kind:"chips", multi:true, wide:true },
  audience:  { label:"Audience",      emo:"👥", kind:"chips", multi:true },
  goal:      { label:"Goal",          emo:"🎯", kind:"chips" },
  budget:    { label:"Budget",        emo:"💰", kind:"budget", wide:true },
  messaging: { label:"Messaging",     emo:"✍️", kind:"text", wide:true },
  other:     { label:"Other details", emo:"📋", kind:"text", wide:true }
};
const DEFAULT_FIELDS = ["type","offerType","duration"];
const SUGGEST = {
  channels:"Instagram, YouTube, App, Website, WhatsApp, Email…",
  audience:"Class 12, Droppers, CUET, NEET, existing buyers…",
  goal:"Enrolments, app installs, leads, awareness…",
  type:"Flash sale, referral drive…", offerType:"Buy one get one, cashback…"
};
const FIELD_COLORS = ["var(--accent)","var(--saffron)","var(--c2)","var(--c3)","var(--c4)","var(--good)","var(--marigold)"];
const fieldColor = k => FIELD_COLORS[hue(k) % FIELD_COLORS.length];
const TCOLORS = ["var(--accent)","var(--c2)","var(--c3)","var(--good)","var(--c4)","var(--marigold)"];
const BOX_COLORS = [
  ["var(--accent)","Terracotta"], ["var(--marigold)","Marigold"], ["var(--saffron)","Saffron"],
  ["var(--c4)","Ochre"],          ["var(--good)","Green"],        ["var(--c2)","Teal"],
  ["var(--c3)","Indigo"],         ["var(--crit)","Red"]
];
const bLabel = n => n>=100000 ? `₹${n/100000} L` : `₹${n/1000}k`;
const findOpt = (c,f,k) => ((c.opts||{})[f]||[]).find(o=>o.k===k) || null;
const fieldDef = (c,k) => FIELD_LIB[k] || Object.assign({ label:k, emo:"➕", custom:true }, (c.custom||{})[k] || {});
const fixEmo = s => typeof s === "string"
  ? s.replace(/\\?U([0-9A-Fa-f]{8})/g, (m,h)=>{ try { return String.fromCodePoint(parseInt(h,16)); } catch(e){ return ""; } })
  : s;

const ITEM_KINDS = {
  reel:        { emo:"🎬", label:"Reel",             c:"var(--c1)" },
  longvideo:   { emo:"📹", label:"Long video",       c:"var(--c2)" },
  story:       { emo:"⭕", label:"Story",            c:"var(--crit)" },
  influencer:  { emo:"🤝", label:"Influencer video", c:"var(--warn)" },
  banner:      { emo:"🖼", label:"Banner",           c:"var(--c3)" },
  alert:       { emo:"📢", label:"Alert message",    c:"var(--c3)" },
  notification:{ emo:"🔔", label:"Notification",     c:"var(--c4)" },
  whatsapp:    { emo:"💬", label:"WhatsApp message", c:"var(--good)" },
  wagroup:     { emo:"👥", label:"WhatsApp group",   c:"var(--good)" },
  email:       { emo:"📧", label:"Email",            c:"#3B6FB6" },
  reddit:      { emo:"🟠", label:"Reddit",           c:"#D9480F" },
  telegram:    { emo:"✈️", label:"Telegram",         c:"#229ED9" },
  other:       { emo:"📌", label:"Other",            c:"var(--ink-3)" }
};
const PLATFORMS = ["Instagram","YouTube","App","Website","WhatsApp","Email","Reddit","Telegram","Other"];
const kindOf = it => ITEM_KINDS[it.kind] || ITEM_KINDS.other;
const kindName = it => it.kind==="other" && it.kindOther ? it.kindOther : kindOf(it).label;
/* Types are shared with the Social Media space's content types (OPT.sharedTypes / OPT.ensureType), so a
   type made on either side shows up on the other, and near-duplicates collapse into one:
   "community post", "Community Post 2" and "YT Community Post" are all the same type. */
function typeKey(name){
  return String(name||"").toLowerCase().replace(/[^a-z0-9 ]+/g," ").replace(/\s+\d+\s*$/,"")
    .replace(/^\s*(yt|youtube|ig|insta|instagram)\s+/,"").replace(/\s+/g," ").trim();
}
// the Social Media types that aren't already one of the built-in kinds above
function sharedTypes(){
  const builtin = new Set(Object.values(ITEM_KINDS).map(v=>typeKey(v.label)));
  const seen = new Set();
  return (OPT.sharedTypes ? OPT.sharedTypes() : []).filter(t=>{
    const k = typeKey(t.name); if(!k || builtin.has(k) || seen.has(k)) return false; seen.add(k); return true; });
}
// the Type dropdown: built-in kinds, then shared types ("t:<name>"), then Other
function kindChoices(){
  return Object.entries(ITEM_KINDS).filter(([k])=>k!=="other").map(([k,v])=>[k, v.emo+" "+v.label])
    .concat(sharedTypes().map(t=>["t:"+t.name, (t.icon||"📌")+" "+t.name]))
    .concat([["other", ITEM_KINDS.other.emo+" Other (a new type)"]]);
}
// what's picked / typed → { kind, kindOther }; a typed name snaps to an existing type, else becomes a new shared one
function resolveKind(val, typed){
  if(String(val).startsWith("t:")) return { kind:"other", kindOther:String(val).slice(2) };
  if(val!=="other") return { kind:val, kindOther:"" };
  const k = typeKey(typed);
  const built = Object.entries(ITEM_KINDS).find(([kk,v])=>kk!=="other" && typeKey(v.label)===k);
  if(built) return { kind:built[0], kindOther:"" };
  const hit = sharedTypes().find(t=>typeKey(t.name)===k);
  if(hit) return { kind:"other", kindOther:hit.name };
  const name = String(typed||"").trim().replace(/\s+\d+\s*$/,"").replace(/^\s*(yt|youtube|ig|insta|instagram)\s+/i,"").trim() || String(typed||"").trim();
  if(OPT.ensureType) OPT.ensureType(name);   // a brand-new type: make it in Social Media now
  return { kind:"other", kindOther:name };
}
// the dropdown value for an existing piece
function kindValue(it){
  if(it.kind!=="other") return it.kind;
  const hit = sharedTypes().find(t=>typeKey(t.name)===typeKey(it.kindOther));
  return hit ? "t:"+hit.name : "other";
}

/* what the Action button does, by item type */
const STRAPI_URL = "https://strapi.dubuddy.in/admin";
const MSG91_URL  = "https://control.msg91.com/";
const FCM_URL    = "https://console.firebase.google.com/u/0/project/cyberflow-84423/notification/compose";
const ACTIONS = {
  reel:        { label:"Send to Content Process", mode:"process" },
  longvideo:   { label:"Send to Content Process", mode:"process" },
  story:       { label:"Send to Content Process", mode:"process" },
  influencer:  { label:"Send to Content Process", mode:"process" },
  banner:      { label:"Open Strapi",       mode:"link", url:STRAPI_URL },
  alert:       { label:"Open Strapi",       mode:"link", url:STRAPI_URL },
  whatsapp:    { label:"Open MSG91",        mode:"link", url:MSG91_URL },
  notification:{ label:"Push Notification", mode:"link", url:FCM_URL },
  other:       { label:"",                  mode:"none" }
};
/* YouTube and Instagram pieces always go to Content Process; otherwise a button set on the piece
   (its own label + link) wins over the type's default */
const PROCESS_PLATFORMS = ["YouTube","Instagram"];
/* a piece can go out on several platforms: it.platforms (older pieces only have it.platform, a single one).
   it.platform is kept as the first of them, for the Content Process hand-off in index.html */
const platsOf = it => Array.isArray(it.platforms) && it.platforms.length ? it.platforms : (it.platform ? [it.platform] : []);
const platChips = (it, cls) => platsOf(it).map(p=>`<span class="${cls}">${esc(p)}</span>`).join("");
const allPlats = c => { const seen = []; c.items.forEach(it=>platsOf(it).forEach(p=>{ if(!seen.includes(p)) seen.push(p); })); return seen; };
const safeUrl = u => { u = String(u||"").trim(); if(!u) return ""; if(!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = "https://" + u; return /^https?:\/\//i.test(u) ? u : ""; };
const actionFor = it => {
  if(platsOf(it).some(p=>PROCESS_PLATFORMS.includes(p))) return ACTIONS.reel;
  const url = safeUrl(it.actionUrl);
  if(url) return { label: (it.actionLabel||"").trim() || "Open link", mode:"link", url };
  return ACTIONS[it.kind] || ACTIONS.other;
};
const sortItems = its => [...its].sort((a,b)=>(a.date||"9999").localeCompare(b.date||"9999"));

/* ------------------------------------------------------------ data shape */
/* Older campaigns were a fixed set of boxes. Carry everything that was already
   typed into the new shape without dropping any of it. */
function normalize(c){
  const d = c.details || (c.details = {});
  if(d.name==null) d.name = c.name || "";
  ["tagline","code","days","messaging","other"].forEach(k=>{ if(d[k]==null) d[k] = ""; });
  d.emoji = fixEmo(d.emoji);
  if(!d.emoji)           d.emoji = "📣";
  if(d.icon==null)       d.icon = "";
  if(d.type==null)       d.type = "";
  if(d.offerType==null)  d.offerType = "";
  if(d.offerValue==null) d.offerValue = "";
  if(d.start==null)      d.start = "";
  if(d.end==null)        d.end   = "";
  if(d.goal==null)       d.goal  = "";
  if(d.budget==null)     d.budget= "";
  if(!Array.isArray(d.channels)) d.channels = [];
  if(!Array.isArray(d.audience)) d.audience = [];
  if(!Array.isArray(c.items))    c.items = [];
  if(!Array.isArray(c.targets))  c.targets = [];
  if(!c.custom) c.custom = {};
  c.contentsLabel = c.contentsLabel || "List of contents";
  c.items.forEach(it=>{ if(!it.id) it.id = uid("ci"); if(!ITEM_KINDS[it.kind]) it.kind = "other"; });

  /* the options behind each chip field — yours to add to and delete from */
  const o = c.opts || (c.opts = {});
  if(!o.type)      o.type      = CAMP_TYPES.map(x=>({...x}));
  if(!o.offerType) o.offerType = OFFER_TYPES.map(x=>({...x}));
  ["channels","audience","goal"].forEach(k=>{ if(!o[k]) o[k] = []; });
  Object.values(o).forEach(list=>(list||[]).forEach(x=>{ if(x) x.emo = fixEmo(x.emo); }));

  /* which fields are on the form, and in what order */
  if(!Array.isArray(c.fields)){
    c.fields = [...DEFAULT_FIELDS];
    ["channels","audience","goal","budget","messaging","other"].forEach(k=>{
      const v = d[k];
      if(Array.isArray(v) ? v.length : (v!=null && v!=="")) c.fields.push(k);
    });
    /* the old free-text duration becomes a custom box, so nothing typed is lost */
    if(d.duration){ const key="xdur"; c.custom[key]={ label:"Duration (as typed before)", kind:"line" }; d[key]=d.duration; c.fields.push(key); }
    /* old "add your own field" boxes become custom fields */
    (c.extra||[]).forEach((x,n)=>{
      if(!x || !x.label) return;
      const key = "x" + Date.now() + "_" + n;
      c.custom[key] = { label:x.label, kind:x.wide?"text":"line", wide:!!x.wide };
      d[key] = x.value || "";
      c.fields.push(key);
    });
    c.extra = [];
  }
  ["channels","audience"].forEach(k=>{ d[k] = (d[k]||[]).filter(v=>findOpt(c,k,v)); });
  return c;
}
const addDays = (s,n)=>{ const x=new Date(s+"T00:00:00"); x.setDate(x.getDate()+n); return isoD(x); };
/* start + days ⇄ end, kept consistent whichever one you touched */
function syncDuration(d, from){
  if(from==="end"){
    if(d.start && d.end && d.end>=d.start) d.days = String(days(d.start,d.end)+1);
    return;
  }
  const n = parseInt(d.days,10);
  if(d.start && n>0) d.end = addDays(d.start, n-1);
  else if(d.start && d.end && d.end>=d.start) d.days = String(days(d.start,d.end)+1);
}
/* the live "X days to go" in the hero */
function countdown(d){
  const t = isoD(new Date());
  if(!d.start) return { big:"—", small:"set a start date" };
  const e = d.end || d.start;
  if(t < d.start){ const n = days(t,d.start); return { big:n, small:n===1?"day to launch":"days to launch" }; }
  if(t > e) return { big:"✓", small:"campaign ended" };
  const n = days(t,e);
  return n===0 ? { big:"Last", small:"day — today" } : { big:n, small:n===1?"day to go":"days to go" };
}
const cdHTML = cd => `<b>${esc(String(cd.big))}</b><span>${esc(cd.small)}</span>`;
function offerLine(c){
  const d = c.details, o = findOpt(c,"offerType",d.offerType);
  if(!o) return "";
  const v = String(d.offerValue||"").trim();
  if(!v) return o.label;
  return o.k==="flat" ? `₹${v} off` : o.k==="pct" ? `${v}% off` : o.k==="trial" ? `${v} free` : v;
}

/* shrink an uploaded picture to a small square so it can be saved with the campaign */
function iconFromFile(file, cb){
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = ()=>{
    const S = 128, cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const s = Math.min(img.width, img.height);
    cv.getContext("2d").drawImage(img, (img.width-s)/2, (img.height-s)/2, s, s, 0, 0, S, S);
    let out = "";
    try{
      out = cv.toDataURL("image/png");
      if(out.length > 60000){ const j = cv.toDataURL("image/jpeg",0.8); if(j.length < out.length) out = j; }
    }catch(e){}
    URL.revokeObjectURL(url); cb(out);
  };
  img.onerror = ()=>{ URL.revokeObjectURL(url); cb(""); };
  img.src = url;
}

/* ------------------------------------------------------------ small dialog */
let dlgSubmit=null;
function openDialog({ title, sub, fields, okLabel="Save", onSave }){
  $("#dlgTitle").textContent = title;
  $("#dlgSub").textContent = sub || ""; $("#dlgSub").hidden = !sub;
  $("#dlgOk").textContent = okLabel;
  const ctl = f => f.type==="area"
      ? `<textarea id="d-${f.k}" placeholder="${esc(f.ph||"")}">${esc(f.value||"")}</textarea>`
    : f.type==="select"
      ? `<select id="d-${f.k}">${f.opts.map(([k,v])=>`<option value="${esc(k)}" ${f.value===k?"selected":""}>${esc(v)}</option>`).join("")}</select>`
    : f.type==="date"
      ? `<input id="d-${f.k}" type="date" value="${esc(f.value||"")}">`
    : f.type==="multi"
      ? `<div class="mchecks" id="d-${f.k}" data-multi="1">${f.opts.map(([k,v])=>`<label class="mcheck"><input type="checkbox" value="${esc(k)}" ${(f.value||[]).includes(k)?"checked":""}><span>${esc(v)}</span></label>`).join("")}</div>`
    : f.type==="swatch"
      ? `<input type="hidden" id="d-${f.k}" value="${esc(f.value||"")}">
         <div class="swatches" data-sw="${esc(f.k)}">
           <button type="button" class="sw auto ${f.value?"":"on"}" data-c="" title="Automatic — follows the order on screen"><span></span></button>
           ${BOX_COLORS.map(([c,n])=>`<button type="button" class="sw ${f.value===c?"on":""}" data-c="${esc(c)}" style="--sw:${c}" title="${esc(n)}"><span></span></button>`).join("")}
         </div>`
    : f.type==="image"
      ? `<input type="hidden" id="d-${f.k}" value="${esc(f.value||"")}">
         <div class="imgpick" data-ip="${esc(f.k)}">
           <span class="imgprev" ${f.value?"":"hidden"}><img src="${esc(f.value||"")}" alt=""></span>
           <label class="filebtn">Choose an image<input type="file" accept="image/*"></label>
           <button type="button" class="btn sm" data-ipclear ${f.value?"":"hidden"}>Remove</button>
           <p class="imghint">A square one works best — it is cropped to a square and kept with the campaign.</p>
         </div>`
      : `<input id="d-${f.k}" value="${esc(f.value||"")}" placeholder="${esc(f.ph||"")}">`;
  /* a field's current value; a tick-box field gives the list that's ticked */
  const valOf = el => el && el.dataset && el.dataset.multi ? [...el.querySelectorAll("input:checked")].map(x=>x.value) : (el ? el.value : "");
  const shows = (f, v) => f.showIf.notIn ? ![].concat(v==null?[]:v).some(x=>f.showIf.notIn.includes(x))
    : f.showIf.has ? [].concat(v==null?[]:v).includes(f.showIf.has) : v === f.showIf.equals;
  const hidden = f => f.showIf && !shows(f, fields.find(x=>x.k===f.showIf.field)?.value);
  $("#dlgBody").innerHTML = fields.map(f=>`
    <div class="fbox" id="w-${f.k}" style="background:var(--surface-4);margin-bottom:10px" ${hidden(f)?"hidden":""}>
      <label for="d-${f.k}">${esc(f.label)}</label>${ctl(f)}
    </div>`).join("");
  fields.filter(f=>f.showIf).forEach(f=>{
    const src=$("#d-"+f.showIf.field); if(!src) return;
    src.addEventListener("change",()=>{ const w=$("#w-"+f.k), was=w.hidden; w.hidden = !shows(f, valOf(src)); if(was && !w.hidden && !f.showIf.notIn) $("#d-"+f.k).focus(); });
  });
  $("#dlgBody").querySelectorAll("[data-sw]").forEach(wrap=>{
    const hid = $("#d-"+wrap.dataset.sw);
    wrap.querySelectorAll("button[data-c]").forEach(b=>b.onclick=()=>{
      hid.value = b.dataset.c;
      wrap.querySelectorAll("button[data-c]").forEach(x=>x.classList.toggle("on", x===b));
    });
  });
  $("#dlgBody").querySelectorAll("[data-ip]").forEach(wrap=>{
    const hid = $("#d-"+wrap.dataset.ip);
    const prev = wrap.querySelector(".imgprev"), img = prev.querySelector("img");
    const clear = wrap.querySelector("[data-ipclear]");
    const show = v=>{ hid.value = v; img.src = v; prev.hidden = !v; clear.hidden = !v; };
    wrap.querySelector("input[type=file]").onchange = e=>{
      const f = e.target.files[0]; if(!f) return;
      iconFromFile(f, v=> v ? show(v) : toast("That image could not be read"));
    };
    clear.onclick = ()=>show("");
  });
  dlgSubmit = ()=>{
    const out={};
    fields.forEach(f=>{ const el=$("#d-"+f.k), off=$("#w-"+f.k)?.hidden, v=valOf(el); out[f.k] = Array.isArray(v) ? (off ? [] : v) : (off ? "" : (v||"").trim()); });
    if(onSave(out) !== false) closeDialog();
  };
  $("#dlgScrim").classList.add("on");
  setTimeout(()=>$("#dlgBody").querySelector("input:not([type=hidden]):not([type=file]),textarea,select")?.focus(), 60);
}
function closeDialog(){ $("#dlgScrim").classList.remove("on"); dlgSubmit=null; }

/* ------------------------------------------------------------ mount + draw */
function mount(){
  if(HOST) return;
  HOST = document.createElement("div"); HOST.className="cx-host";
  R = HOST.attachShadow({mode:"open"});
  R.innerHTML = `<style>${CSS}${BCSS}</style><div class="cxroot" id="root">
    <section id="body"></section>
    <div class="kb-scrim" id="kbScrim"></div><aside class="kb-dr" id="kbDr" aria-label="Board item"></aside>
    <div class="mscrim" id="dlgScrim">
      <div class="modal sm" role="dialog" aria-modal="true" aria-labelledby="dlgTitle">
        <div class="mhead"><h3 id="dlgTitle"></h3><p id="dlgSub"></p></div>
        <div class="mbody form" id="dlgBody"></div>
        <div class="mfoot"><button class="btn" id="dlgCancel">Cancel</button><button class="btn pri" id="dlgOk">Save</button></div>
      </div>
    </div>
    <div class="toast" id="toast" role="status"></div></div>`;
  $("#kbScrim").onclick = kbClose;
  document.addEventListener("keydown", e=>{ if(e.key==="Escape" && HOST.isConnected && R.querySelector("#kbDr.on") && !R.querySelector("#dlgScrim.on")) kbClose(); });
  $("#dlgCancel").onclick = closeDialog;
  $("#dlgOk").onclick = ()=>{ if(dlgSubmit) dlgSubmit(); };
  $("#dlgScrim").onclick = e => { if(e.target === $("#dlgScrim")) closeDialog(); };
  $("#dlgBody").addEventListener("keydown", e=>{ if(e.key==="Enter" && e.target.tagName!=="TEXTAREA" && dlgSubmit){ e.preventDefault(); dlgSubmit(); }});
  document.addEventListener("keydown", e=>{ if(e.key==="Escape" && HOST.isConnected && R.querySelector("#dlgScrim.on")) closeDialog(); });
}
function draw(){
  const c = SPACE; if(!c) return;
  try{ if(CH.src!==c) chBase(c); }catch(_){ }   // fresh data (opened, or teammates' changes): the starting point for 🕘 History
  const B = $("#body");
  B.innerHTML = viewToggle() + (CTAB==="details" ? detailsPane(c) : CTAB==="board" ? boardPane(c) : CTAB==="reminders" ? remindersPane(c) : calendarPane(c));
  B.querySelectorAll("[data-ctab]").forEach(b=>b.onclick=()=>goTab(b.dataset.ctab));
  B.querySelectorAll("[data-mv]").forEach(b=>b.onclick=()=>{ MEMBERVIEW = b.dataset.mv==="1"; draw(); });
  if(CTAB==="details"){ wireDetails(c); tickCountdown(); }
  else if(CTAB==="calendar") wireCalendar(c);
  else if(CTAB==="board"||CTAB==="reminders") wireBoard(c);
  if(KBOPEN) kbOpen(c, KBOPEN, true);
}
/* admins only: edit the campaign, or see it exactly as a team member does */
function viewToggle(){
  if(!isAdmin() || CTAB==="board") return "";
  return `<div class="vtog" role="group" aria-label="Which view">
    <div class="vt-seg">
      <button type="button" data-mv="0" class="${MEMBERVIEW?"":"on"}" aria-pressed="${!MEMBERVIEW}">✏️ Marketing Head view</button>
      <button type="button" data-mv="1" class="${MEMBERVIEW?"on":""}" aria-pressed="${MEMBERVIEW}">👀 Member view</button>
    </div>
    <span class="hint">${MEMBERVIEW ? "This is what your team sees. Nothing can be changed here; switch back to edit."
      : "You can change everything. Member view shows how the campaign looks to your team."}</span>
  </div>`;
}
/* keep "X days to go" honest while the tab sits open overnight */
let CDTIMER = null;
function tickCountdown(){
  clearInterval(CDTIMER);
  CDTIMER = setInterval(()=>{
    const el = R && R.querySelector("#cdown");
    if(!el || !SPACE || !HOST.isConnected){ clearInterval(CDTIMER); return; }
    el.innerHTML = cdHTML(countdown(SPACE.details));
  }, 30000);
}

/* tell someone they own a thing: an email + a 🔔 (index.html → idea-mail "assign") */
function notifyOwner(c, it){
  if(!it.ownerId) return;
  it.notifiedAt = new Date().toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
  if(OPT.notify) OPT.notify(c, it).then(r=>{
    if(r && r.sent) toast(`${it.owner} notified — email${r.slacked?" + Slack":""} sent`);
    else if(r && r.belled) toast(`${it.owner} notified in the app (email didn't go: ${r.reason||"unknown"})`);
    else toast(`Saved — couldn't notify ${it.owner}${r&&r.reason?": "+r.reason:""}`);
  });
}

/* ============================================================ CAMPAIGN DETAILS */
function heroHTML(c, ro){
  const d = c.details, t = findOpt(c,"type",d.type), ol = offerLine(c);
  return `
    <div class="hero">
      <div class="hero-in">
        ${ro ? `<span class="hero-emo ${d.icon?"hasimg":""}">${d.icon ? `<img src="${esc(d.icon)}" alt="">` : esc(d.emoji||"📣")}</span>`
          : `<button class="hero-emo ${d.icon?"hasimg":""}" id="heroEmo" title="Change the icon">${
          d.icon ? `<img src="${esc(d.icon)}" alt="">` : esc(d.emoji||"📣")}</button>`}
        <div class="hero-txt">
          ${ro ? `<h2 class="hero-name">${esc(d.name||c.name)}</h2>${d.tagline ? `<p class="hero-tag">${esc(d.tagline)}</p>` : ""}`
            : `<input class="hero-name" data-f="name" value="${esc(d.name||c.name)}" placeholder="Campaign name">
          <input class="hero-tag" data-f="tagline" value="${esc(d.tagline||"")}" placeholder="One line that sells it">`}
          <div class="hero-meta">
            ${ro ? (d.code ? `<span class="codewrap"><i>🎟</i><span class="codein">${esc(d.code)}</span></span>` : "")
              : `<span class="codewrap"><i>🎟</i><input class="codein" data-f="code"
              value="${esc(d.code||"")}" placeholder="OFFER CODE" spellcheck="false"></span>`}
            ${t?`<span class="hmeta">${t.emo||""} ${esc(t.label)}</span>`:""}
            ${ol?`<span class="hmeta">${esc(ol)}</span>`:""}
            ${d.start?`<span class="hmeta">${dmy(d.start)}${d.end?` → ${dmy(d.end)}`:""}</span>`:""}
          </div>
        </div>
        <div class="hero-cd" id="cdown">${cdHTML(countdown(d))}</div>
      </div>
    </div>`;
}
/* one row of chips, each removable, with an add button */
function chipEditor(c, key, def){
  const d = c.details, opts = (c.opts[key]||[]), multi = !!def.multi;
  const sel = multi ? (d[key]||[]) : d[key];
  return `<div class="pick">
    ${opts.map(o=>{
      const on = multi ? sel.includes(o.k) : String(sel)===String(o.k);
      return `<span class="pkw ${on?"on":""}">
        <button class="pk" type="button" data-pick="${esc(key)}" data-val="${esc(o.k)}">
          ${o.emo?`<i>${esc(o.emo)}</i>`:""}${esc(o.label)}</button>
        <button class="pkx" type="button" data-rmopt="${esc(key)}" data-val="${esc(o.k)}" title="Remove this option">✕</button></span>`;}).join("")}
    <button class="pk add" type="button" data-addopt="${esc(key)}">＋ Add</button></div>`;
}
function offerEditor(c, ro){
  const d = c.details, o = findOpt(c,"offerType",d.offerType);
  return chipEditor(c,"offerType",FIELD_LIB.offerType) + (o
    ? `<div class="inline-in"><label for="f-offerValue">${esc(o.vlabel||"Value")}</label>
         <input id="f-offerValue" data-f="offerValue" value="${esc(d.offerValue||"")}" placeholder="${esc(o.ph||"")}" ${ro?"disabled":""}></div>` : "");
}
function durationEditor(c, ro){
  const d = c.details, dis = ro ? "disabled" : "";
  return `<div class="durrow">
    <label class="fsel"><span>Starts</span><input type="date" data-f="start" value="${esc(d.start||"")}" ${dis}></label>
    <label class="fsel"><span>Ends</span><input type="date" data-f="end" value="${esc(d.end||"")}" ${dis}></label>
    <label class="fsel"><span>Days</span><input class="daysin" data-f="days" inputmode="numeric" value="${esc(d.days||"")}" ${dis}></label>
    <div class="pick" style="margin-left:auto">
      ${DUR_PRESETS.map(n=>`<button class="pk solo ${String(d.days)===String(n)?"on":""}" type="button" data-dur="${n}">${n} days</button>`).join("")}
    </div></div>`;
}
function budgetEditor(c, ro){
  const d = c.details;
  return `<div class="durrow">
    <div class="pick">${BUDGETS.map(b=>`<button class="pk solo ${String(d.budget)===String(b)?"on":""}" type="button"
      data-pick="budget" data-val="${b}">${bLabel(b)}</button>`).join("")}</div>
    <label class="fsel" style="margin-left:auto"><span>Or type an amount</span>
      <input data-f="budget" inputmode="numeric" value="${esc(d.budget||"")}" placeholder="45000" ${ro?"disabled":""}></label></div>`;
}
/* what a field says once it's filled in, as plain text ("" when nothing is chosen) */
function fieldText(c, key){
  const def = fieldDef(c, key), d = c.details, kind = def.kind || "line";
  if(kind==="chips"){
    const sel = def.multi ? (d[key]||[]) : (d[key] ? [d[key]] : []);
    return sel.map(k=>{ const o = findOpt(c,key,k); return o ? (o.emo ? o.emo+" " : "") + o.label : ""; }).filter(Boolean).join("  ·  ");
  }
  if(kind==="offer") return offerLine(c);
  if(kind==="duration"){
    if(!d.start) return "";
    const n = parseInt(d.days,10);
    return dmyY(d.start) + (d.end && d.end!==d.start ? " → " + dmyY(d.end) : "") + (n>0 ? `  ·  ${n} day${n===1?"":"s"}` : "");
  }
  if(kind==="budget") return d.budget && !isNaN(d.budget) ? "₹" + Number(d.budget).toLocaleString("en-IN") : String(d.budget||"");
  return String(d[key]||"").trim();
}
/* Member view: only the fields that were filled in, no controls */
function fieldRead(c, key){
  const def = fieldDef(c, key), v = fieldText(c, key);
  if(!v) return "";
  return `<div class="fblock rofb ${def.wide?"wide":""}" style="--fc:${fieldColor(key)}">
    <div class="fblock-h"><span class="fdot">${esc(def.emo||"")}</span><span class="flabel">${esc(def.label)}</span></div>
    <div class="rov">${esc(v)}</div></div>`;
}
/* one block on the form */
function fieldBlock(c, key, ro){
  if(ro) return fieldRead(c, key);
  const def = fieldDef(c, key), d = c.details, dis = ro ? "disabled" : "";
  const kind = def.kind || "line";
  const body =
      kind==="chips"    ? chipEditor(c,key,def)
    : kind==="offer"    ? offerEditor(c, ro)
    : kind==="duration" ? durationEditor(c, ro)
    : kind==="budget"   ? budgetEditor(c, ro)
    : kind==="text"     ? `<textarea data-f="${esc(key)}" placeholder="${ro?"":esc(def.ph||"…")}" ${dis}>${esc(d[key]||"")}</textarea>`
    :                     `<input data-f="${esc(key)}" value="${esc(d[key]||"")}" placeholder="${ro?"":esc(def.ph||"…")}" ${dis}>`;
  return `<div class="fblock ${def.wide?"wide":""}" style="--fc:${fieldColor(key)}" data-fkey="${esc(key)}">
    <div class="fblock-h"><span class="fdot">${esc(def.emo||"")}</span>
      <span class="flabel">${esc(def.label)}</span>
      <button class="fx" type="button" data-rmfield="${esc(key)}" title="Take this field off the form">✕</button></div>
    ${body}</div>`;
}
/* the library down the right-hand side */
function fieldNav(c){
  const used = new Set(c.fields);
  const avail = Object.entries(FIELD_LIB).filter(([k])=>!used.has(k));
  return `<aside class="fnav">
    <div class="fnav-h">Field library</div>
    <p class="fnav-p">Drag one onto the form, or just tap it.</p>
    <div class="fnav-list">
      ${avail.length ? avail.map(([k,v])=>`
        <button class="fnavi" type="button" data-fdrag="${esc(k)}" style="--fc:${fieldColor(k)}">
          <span class="e">${v.emo}</span><b>${esc(v.label)}</b><span class="grip">∷</span></button>`).join("")
      : `<p class="fnav-empty">Every built-in field is already on the form.</p>`}
    </div>
    <button class="fnav-add" type="button" id="addCustomField">＋ Custom field</button>
  </aside>`;
}
/* targets: the campaign's overall goals ("Conduct 8 webinars"), each with one owner and a deadline */
function targetSection(c, ro){
  return `
    <div class="sec-h secbig" style="margin-top:30px">
      <h3>🎯 Targets</h3>
      <span class="hint">${ro ? "What this campaign has to achieve, and who is responsible" : "Overall goals for the whole campaign. Each one gets one owner, who sees it in Assignment."}</span>
      ${ro?"":`<button class="btn pri" id="addDept" style="margin-left:auto">＋ Add target</button>`}
    </div>
    ${c.targets.length ? `<div class="tgrid">
      ${c.targets.map((t,i)=>{ const who = ownerName(t); return `
        <div class="tcard" style="--tc:${t.color || TCOLORS[i % TCOLORS.length]}">
          <button class="tx" type="button" data-rmdept="${i}" title="Remove">✕</button>
          <span class="tdept">${esc(t.dept || "Target " + (i+1))}</span>
          <div class="tval">${esc(t.target)}</div>
          <div class="tmeta">
            <span class="towner">${who ? `${avatar(who)}<span><i>Owner</i>${esc(who)}</span>` : `<span><i>Owner</i>${ro ? "Not set" : "Nobody yet"}</span>`}</span>
            ${t.deadline ? `<span class="tdue"><i>By</i>${esc(dmyY(t.deadline))}</span>` : ""}
          </div>
          ${t.note?`<p class="tnote">${esc(t.note)}</p>`:""}
          <button class="tedit" type="button" data-editdept="${i}">Edit</button>
        </div>`; }).join("")}
    </div>` : `<div class="empty bold">
      <h4>No targets set</h4>
      <p>${ro ? "Nobody has set a target for this campaign yet."
        : "Add what the whole campaign has to achieve, like “Conduct 8 webinars” or “Get 500 form applicants”, and who owns it."}</p>
    </div>`}`;
}
/* who owns a target: a dialog from Campaign Details or Assignment; the owner gets an email + a 🔔 */
function notifyTargetOwner(c, t){
  const msg = { ownerId:t.ownerId, owner:t.owner, name:"Target: " + t.target, kind:"other", kindOther:"Target",
    date:t.deadline||"", platform:"", details:t.note||"" };
  notifyOwner(c, msg); t.notifiedAt = msg.notifiedAt;
}
function targetDialog(c, idx){
  const t = idx==null ? { target:"", ownerId:"", deadline:c.details.end||"", note:"" } : c.targets[idx];
  const ppl = people();
  openDialog({
    title: idx==null ? "Add a target" : "Edit target",
    sub:"One goal for the whole campaign, the one person responsible for it, and the deadline.",
    okLabel: idx==null ? "Add target" : "Save",
    fields:[
      { k:"target",   label:"Target", ph:"Conduct 8 webinars", value:t.target },
      { k:"ownerId",  label:"Owner (the one person responsible)", type:"select", value:t.ownerId||"",
        opts:[["","— nobody yet —"]].concat(ppl.map(p=>[p.id, p.name + (p.role?" · "+p.role:"")])) },
      { k:"deadline", label:"Deadline", type:"date", value:t.deadline||"" },
      { k:"color",    label:"Box colour", type:"swatch", value:t.color||"" },
      { k:"note",     label:"Note (optional)", type:"area", ph:"How it is counted.", value:t.note }
    ],
    onSave:(v)=>{
      if(!v.target){ toast("Write the target"); return false; }
      const was = t.ownerId || "", p = ppl.find(x=>x.id===v.ownerId);
      v.owner = p ? p.name : "";
      const T = idx==null ? v : Object.assign(c.targets[idx], v);
      if(idx==null) c.targets.push(T);
      if(T.ownerId && T.ownerId !== was) notifyTargetOwner(c, T);
      save(); toast(idx==null ? "Target added" : "Saved");
    }
  });
}
/* the content pieces */
/* ---------- the content list: one tab per day, pieces grouped by type ---------- */
let DAYSEL = null;                 /* the day open in the strip: "YYYY-MM-DD", "none", or null = pick one */
const PLATFORM_GUESS = { longvideo:"YouTube", notification:"App", whatsapp:"WhatsApp", banner:"Website", alert:"Website", wagroup:"WhatsApp", email:"Email", reddit:"Reddit", telegram:"Telegram",
                         story:"Instagram", reel:"Instagram", influencer:"Instagram", other:"Other" };
/* "Story" → "Stories", "Long video" → "Long videos", "Press release" → "Press releases" */
const plural = (w, n) => n===1 ? w : /[^aeiou]y$/i.test(w) ? w.slice(0,-1)+"ies" : /(s|x|ch|sh)$/i.test(w) ? w+"es" : w+"s";
/* the days on the strip: the campaign's duration, any day added by hand, and any day that already has a piece — in order */
function stripDays(c){
  const set = new Set();
  const d = c.details;
  if(d.start){
    const end = d.end && d.end >= d.start ? d.end : d.start;
    for(let x = d.start, n = 0; x <= end && n < 120; x = addDays(x,1), n++) set.add(x);
  }
  (c.extraDays||[]).forEach(x=>set.add(x));
  c.items.forEach(it=>{ if(it.date) set.add(it.date); });
  return [...set].sort();
}
/* a day added by hand that has nothing on it and sits outside the duration can be taken off again */
function dayRemovable(c, day){
  const d = c.details, inRange = d.start && day >= d.start && day <= (d.end && d.end>=d.start ? d.end : d.start);
  return (c.extraDays||[]).includes(day) && !inRange && !c.items.some(it=>it.date===day);
}
function pickDay(c){
  const days = stripDays(c), hasNone = c.items.some(it=>!it.date);
  if(DAYSEL==="none" && hasNone) return "none";
  if(DAYSEL && days.includes(DAYSEL)) return DAYSEL;
  return days.find(x=>c.items.some(it=>it.date===x)) || (days.includes(TODAY) ? TODAY : days[0]) || (hasNone ? "none" : null);
}
/* the group a piece sits in: its type, and for "Other" the name typed for it */
const groupKey = it => it.kind==="other" ? "other:" + (it.kindOther||"").trim().toLowerCase() : it.kind;
function itemCard(it, ro){
  const k = kindOf(it), who = ownerName(it);
  return `<article class="icard" style="--ic:${k.c}">
    <header class="icard-h">
      <span class="e">${k.emo}</span>
      <span class="t">${esc(kindName(it))}</span>
      <span class="d">${it.date?dmy(it.date):"no date"}</span>
    </header>
    <div class="icard-b">
      <h5>${esc(it.name)}</h5>
      ${it.details?`<p>${esc(it.details)}</p>`:""}
    </div>
    <footer class="icard-f">
      ${platChips(it,"ichip")}
      ${who ? `<span class="who">${avatar(who)}${esc(who)}</span>` : `<span class="ichip none">nobody yet</span>`}
      ${ro ? "" : `<span class="iacts">
        <button class="ibtn" type="button" data-edititem="${esc(it.id)}">Edit</button>
        <button class="ibtn x" type="button" data-rmitem="${esc(it.id)}" title="Remove">✕</button>
      </span>`}
    </footer>
  </article>`;
}
function itemsSection(c, ro){
  const days = stripDays(c), sel = pickDay(c), undated = c.items.filter(it=>!it.date);
  const strip = days.length || undated.length || !ro ? `<div class="subnav daystrip">
      ${days.map(x=>{
        const n = c.items.filter(it=>it.date===x).length, dt = new Date(x+"T00:00:00");
        const out = c.details.start && (x < c.details.start || x > (c.details.end||c.details.start));
        return `<span class="dtab-w"><button class="snav dtab ${sel===x?"on":""} ${out?"out":""}" type="button" data-day="${x}" title="${esc(dt.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"}))}${out?" — outside the campaign's dates":""}">
          <b>${dt.getDate()}</b><span>${dt.toLocaleDateString("en-GB",{month:"short"})}</span><span class="cnt">${n}</span></button>${
          !ro && dayRemovable(c,x) ? `<button class="dtab-x" type="button" data-rmday="${x}" title="Take this day off the strip">✕</button>` : ""}</span>`;
      }).join("")}
      ${undated.length ? `<button class="snav dtab ${sel==="none"?"on":""}" type="button" data-day="none"><b>—</b><span>No date</span><span class="cnt">${undated.length}</span></button>` : ""}
      ${ro ? "" : `<button class="dtab-add" type="button" id="addDay" title="Add another day">＋ Day</button>`}
    </div>` : "";
  let body;
  if(!sel){
    body = `<div class="empty bold"><h4>No days yet</h4>
      <p>${ro ? "No content pieces have been planned for this campaign yet."
        : "Set the campaign's duration above and its days appear here — or press <b>＋ Day</b>, then <b>Create content piece</b>."}</p></div>`;
  } else {
    const list = c.items.filter(it => sel==="none" ? !it.date : it.date===sel);
    if(!list.length){
      body = `<div class="empty bold"><h4>Nothing on ${sel==="none"?"this tab":esc(new Date(sel+"T00:00:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"}))} yet</h4>
        <p>${ro ? "Nothing goes out on this day." : "Press <b>Create content piece</b> to add everything that goes out on this day in one go."}</p></div>`;
    } else {
      /* groups in the order of the type list, "Other" groups after, by their typed name */
      const groups = [];
      list.forEach(it=>{ const g = groupKey(it); let G = groups.find(x=>x.key===g);
        if(!G){ G = { key:g, kind:it.kind, other:it.kind==="other" ? (it.kindOther||"").trim() : "", items:[] }; groups.push(G); }
        G.items.push(it); });
      const order = Object.keys(ITEM_KINDS);
      groups.sort((a,b)=> order.indexOf(a.kind)-order.indexOf(b.kind) || a.other.localeCompare(b.other));
      body = groups.map(G=>{
        const k = ITEM_KINDS[G.kind] || ITEM_KINDS.other, name = G.kind==="other" ? (G.other || "Other") : k.label;
        const its = [...G.items].sort((a,b)=>a.name.localeCompare(b.name, undefined, {numeric:true}));
        return `<section class="cgroup" style="--ic:${k.c}">
          <div class="cgroup-h">
            <span class="cg-ic">${k.emo}</span><h4>${esc(plural(name, its.length))}</h4><span class="cnt">${its.length}</span>
            ${ro ? "" : `<button class="btn sm cg-add" type="button" data-addone="${esc(G.kind)}" data-other="${esc(G.other)}">＋ Add one</button>`}
          </div>
          <div class="igrid">${its.map(it=>itemCard(it, ro)).join("")}</div>
        </section>`;
      }).join("");
    }
  }
  /* read-only: how many of each type are going out, e.g. "🎥 Webinars 5" */
  const sum = [];
  if(ro) c.items.forEach(it=>{ const g = groupKey(it); let S = sum.find(x=>x.key===g);
    if(!S){ S = { key:g, k:kindOf(it), name:kindName(it), n:0 }; sum.push(S); } S.n++; });
  return `
    <div class="sec-h secbig" style="margin-top:30px">
      ${ro ? `<h3>${esc(c.contentsLabel)}</h3>`
           : `<input class="renameable" id="clabel" value="${esc(c.contentsLabel)}" title="Click to rename this section">`}
      <span class="hint">${c.items.length} piece${c.items.length===1?"":"s"} across ${new Set(c.items.map(i=>i.date||"none")).size} day${new Set(c.items.map(i=>i.date||"none")).size===1?"":"s"}</span>
      ${ro ? "" : `<button class="btn pri" id="bulkCreate" style="margin-left:auto">＋ Create content piece</button>`}
    </div>
    ${sum.length ? `<div class="rosum">${sum.map(S=>`<span class="rosum-i" style="--ic:${S.k.c}"><i>${S.k.emo}</i>${esc(plural(S.name, S.n))}<b>${S.n}</b></span>`).join("")}</div>` : ""}
    ${strip}
    <div class="daybody">${body}</div>`;
}
function detailsPane(c){
  const ro = !canEdit();
  return `<div class="${ro?"ro":""}">
    ${!ro ? "" : canPlan() ? `<div class="bar2"><span class="ic2">MANAGER</span><p><b>Only admins change the details.</b> You can assign pieces on the <b>Board</b> and move them between days on the <b>Calendar</b>.</p></div>` : memberBar()}
    ${heroHTML(c, ro)}
    <div class="sec-h secbig">
      <h3>📝 Campaign details</h3>
      <span class="hint">${ro?"Set by the campaign's admins":"Tap to pick · drag a field in from the right"}</span>
    </div>
    <div class="detwrap">
      <div class="fgridwrap" data-fdrop="1">
        ${c.fields.length && (!ro || c.fields.some(k=>fieldText(c,k)))
          ? `<div class="fgrid2">${c.fields.map(k=>fieldBlock(c,k,ro)).join("")}</div>`
          : `<div class="empty bold"><h4>No fields on the form</h4>
             <p>${ro?"Nothing filled in yet.":"Drag one across from the field library, or add your own."}</p></div>`}
      </div>
      ${ro ? "" : fieldNav(c)}
    </div>
    ${targetSection(c, ro)}
    ${!ro && OPT.canDelete && OPT.canDelete() ? `<div class="row" style="margin-top:30px;padding-top:18px;border-top:1.5px solid var(--line-2)">
      <span class="hint">Finished with this campaign, or made it by mistake?</span>
      <button class="btn danger sm" id="delCampaign" style="margin-left:auto">Delete this campaign</button>
    </div>` : ""}
  </div>`;
}

function wireDetails(c){
  const W = $("#body");
  /* the day strip works for everyone */
  W.querySelectorAll("[data-day]").forEach(b=>b.onclick=()=>{ DAYSEL = b.dataset.day; draw(); });
  if(!canEdit()) return;
  const d = c.details;

  /* plain inputs */
  W.querySelectorAll("[data-f]").forEach(el=>{
    const k = el.dataset.f;
    const dateish = k==="start" || k==="end" || k==="days";
    el.addEventListener("input", ()=>{
      d[k] = el.value;
      if(k === "name"){ c.name = el.value || c.name; }
      if((k==="name" || k==="tagline") && OPT.onHeader) OPT.onHeader(c);
      saveQuiet();
    });
    if(dateish || k==="offerValue" || k==="name") el.addEventListener("change", ()=>{
      d[k] = el.value;
      if(dateish){
        if(k==="days" && !d.start) d.start = isoD(new Date());
        syncDuration(d, k);
      }
      save();
    });
  });

  /* picking a chip */
  W.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{
    const f = b.dataset.pick, v = b.dataset.val;
    const def = fieldDef(c,f);
    if(def.multi){
      const arr = d[f] = d[f] || [];
      const i = arr.indexOf(v); i<0 ? arr.push(v) : arr.splice(i,1);
    } else {
      d[f] = d[f] === v ? "" : v;                  /* tap again to clear */
      if(f==="type" && d.type){ const t = findOpt(c,"type",d.type); if(t && t.emo) d.emoji = t.emo; }
      if(f==="offerType") d.offerValue = "";
    }
    save();
  });

  /* adding and removing the options behind a chip field */
  W.querySelectorAll("[data-addopt]").forEach(b=>b.onclick=()=>{
    const f = b.dataset.addopt;
    openDialog({
      title:`Add to ${fieldDef(c,f).label.toLowerCase()}`,
      sub:"It becomes a button on this campaign.",
      fields:[
        { k:"label", label:"What is it called?", ph:SUGGEST[f]||"" },
        { k:"emo",   label:"An emoji for it (optional)", ph:"🌟" }
      ],
      onSave:(v)=>{
        if(!v.label){ toast("Give it a name"); return false; }
        const list = c.opts[f] || (c.opts[f] = []);
        if(list.some(o=>o.label.toLowerCase()===v.label.toLowerCase())){ toast("That one already exists"); return false; }
        const o = { k:slug(v.label) + "_" + list.length, label:v.label, emo:[...(v.emo||"")][0] || "" };
        if(f==="offerType"){ o.vlabel = "Value"; o.ph = ""; }
        list.push(o); save(); toast(`"${v.label}" added`);
      }
    });
  });
  W.querySelectorAll("[data-rmopt]").forEach(b=>b.onclick=()=>{
    const f = b.dataset.rmopt, v = b.dataset.val;
    c.opts[f] = (c.opts[f]||[]).filter(o=>o.k!==v);
    if(Array.isArray(d[f])) d[f] = d[f].filter(x=>x!==v);
    else if(d[f]===v) d[f] = "";
    save();
  });

  /* duration presets */
  W.querySelectorAll("[data-dur]").forEach(b=>b.onclick=()=>{
    if(!d.start) d.start = isoD(new Date());
    d.days = b.dataset.dur;
    syncDuration(d, "days");
    save();
    toast(`${d.days} days — ends ${dmy(d.end)}`);
  });

  /* the field library: drag one over, or tap it */
  const addField = key=>{
    if(c.fields.includes(key)) return;
    c.fields.push(key); save();
    toast(`${fieldDef(c,key).label} added`);
  };
  W.querySelectorAll("[data-fdrag]").forEach(el=>{
    pointerDrag(el, {
      zone:"[data-fdrop]",
      onTap:()=>addField(el.dataset.fdrag),
      onDrop:()=>addField(el.dataset.fdrag),
      onMiss:()=>toast("Drop it on the form to add it")
    });
  });
  W.querySelectorAll("[data-rmfield]").forEach(b=>b.onclick=()=>{
    const key = b.dataset.rmfield;
    c.fields = c.fields.filter(k=>k!==key);
    save();
    toast(FIELD_LIB[key] ? `${FIELD_LIB[key].label} moved back to the library` : "Field removed");
  });
  const acf = $("#addCustomField");
  if(acf) acf.onclick = ()=>openDialog({
    title:"Add your own field", sub:"It becomes a box on this campaign only.",
    fields:[
      { k:"label", label:"What is it called?", ph:"Approver, landing page, hashtag…" },
      { k:"wide",  label:"How much room does it need", type:"select", value:"no", opts:[["no","One line"],["yes","A paragraph"]] }
    ],
    onSave:(v)=>{
      if(!v.label){ toast("Name the field"); return false; }
      const key = "x" + Date.now();
      c.custom[key] = { label:v.label, kind:v.wide==="yes"?"text":"line", wide:v.wide==="yes", emo:"✎" };
      c.details[key] = "";
      c.fields.push(key); save(); toast(`"${v.label}" added`);
    }
  });

  /* targets */
  const ad = $("#addDept"); if(ad) ad.onclick = ()=>targetDialog(c, null);
  W.querySelectorAll("[data-editdept]").forEach(b=>b.onclick=()=>targetDialog(c, Number(b.dataset.editdept)));
  W.querySelectorAll("[data-rmdept]").forEach(b=>b.onclick=()=>{
    const i = Number(b.dataset.rmdept), gone = c.targets[i];
    c.targets.splice(i,1); save();
    toastUndo(`“${gone.target}” removed`, ()=>{ c.targets.splice(i,0,gone); save(); });
  });

  /* the hero icon */
  const he = $("#heroEmo");
  if(he) he.onclick = ()=>openDialog({
    title:"Campaign icon", sub:"An emoji or your own image. It sits at the top of the campaign.",
    fields:[
      { k:"emoji", label:`Type one, or copy from: ${EMOJIS.join(" ")}`, value:d.emoji||"📣" },
      { k:"icon",  label:"Or upload an image", type:"image", value:d.icon||"" }
    ],
    onSave:(v)=>{
      d.icon  = v.icon || "";                       /* an image wins; remove it and the emoji returns */
      d.emoji = [...(v.emoji||"📣").trim()][0] || "📣";
      save();
    }
  });

  /* content pieces */
  const cl = $("#clabel"); if(cl) cl.oninput = ()=>{ c.contentsLabel = cl.value; saveQuiet(); };
  const bc = $("#bulkCreate"); if(bc) bc.onclick = ()=>bulkDialog(c);
  W.querySelectorAll("[data-addone]").forEach(b=>b.onclick=()=>{
    const day = pickDay(c);
    itemDialog(c, null, { kind:b.dataset.addone, kindOther:b.dataset.other||"", date: day && day!=="none" ? day : "" });
  });
  const adDay = $("#addDay"); if(adDay) adDay.onclick = ()=>openDialog({
    title:"Add a day", sub:"Any date — it slots into the strip in date order, even before the campaign starts.",
    okLabel:"Add day",
    fields:[{ k:"day", label:"Which day", type:"date", value:"" }],
    onSave:(v)=>{
      if(!v.day){ toast("Pick a date"); return false; }
      c.extraDays = c.extraDays || [];
      if(!stripDays(c).includes(v.day)) c.extraDays.push(v.day);
      DAYSEL = v.day; save(); toast(`${dmy(v.day)} added`);
    }
  });
  W.querySelectorAll("[data-rmday]").forEach(b=>b.onclick=()=>{
    const x = b.dataset.rmday;
    c.extraDays = (c.extraDays||[]).filter(y=>y!==x);
    if(DAYSEL===x) DAYSEL = null;
    save(); toast(`${dmy(x)} taken off`);
  });
  W.querySelectorAll("[data-edititem]").forEach(b=>b.onclick=()=>itemDialog(c, c.items.findIndex(x=>x.id===b.dataset.edititem)));
  W.querySelectorAll("[data-rmitem]").forEach(b=>b.onclick=()=>{
    if(!canDelWork()){ toast("You can't delete work in this space"); return; }
    const i = c.items.findIndex(x=>x.id===b.dataset.rmitem); if(i<0) return;
    const gone = c.items[i];
    c.items.splice(i,1); save();
    toastUndo(`"${gone.name}" removed`, ()=>{ c.items.splice(i,0,gone); save(); });
  });

  const dc = $("#delCampaign"); if(dc) dc.onclick = ()=>openDialog({
    title:`Delete "${c.name}"?`,
    sub:`This removes the campaign and all ${c.items.length} item${c.items.length===1?"":"s"} in it. It cannot be undone.`,
    okLabel:"Delete campaign",
    fields:[{ k:"confirm", label:"Type the word delete to confirm", ph:"delete" }],
    onSave:(v)=>{
      if(v.confirm.toLowerCase() !== "delete"){ toast("Type delete to confirm"); return false; }
      if(OPT.remove) OPT.remove(c);
    }
  });
}

/* ---------- "Create content piece": many pieces for one day in one go ---------- */
function bulkDialog(c, bst){
  if(!canEdit()) return;
  const sel = pickDay(c);
  const day0 = sel && sel!=="none" ? sel : (c.details.start || TODAY);
  const kindOpts = kindChoices().map(([k,l])=>`<option value="${esc(k)}">${esc(l)}</option>`).join("");
  const typeList = `<datalist id="ctypes">${sharedTypes().map(t=>`<option value="${esc(t.name)}">`).join("")}</datalist>`;
  const rowHTML = () => `<div class="brow">
      <select class="bkind">${kindOpts}</select>
      <input class="bqty" type="number" min="1" max="50" value="1" inputmode="numeric" title="How many">
      <button class="bx" type="button" title="Remove this row">✕</button>
      <input class="bother" list="ctypes" placeholder="A new type, e.g. Press release (pick from the list if it's already there)" hidden>
    </div>`;
  $("#dlgTitle").textContent = "Create Cards";
  $("#dlgSub").textContent = "Pick the day, then how many of each type go out on it. Each one gets a card on the board you can fill in afterwards.";
  $("#dlgSub").hidden = false;
  $("#dlgOk").textContent = "Create cards";
  $("#dlgBody").innerHTML = `
    <div class="fbox" style="background:var(--surface-4);margin-bottom:12px">
      <label for="b-day">Which day these go out on</label><input id="b-day" type="date" value="${esc(day0)}">
    </div>
    <div class="bhead"><span>Content type</span><span>How many</span><span></span></div>
    <div id="brows">${rowHTML()}</div>${typeList}
    <button class="addfield" type="button" id="baddrow" style="min-height:0;margin-top:8px">＋ Add another type</button>`;
  const rows = $("#brows");
  const wireRow = r=>{
    const k = r.querySelector(".bkind"), o = r.querySelector(".bother");
    k.onchange = ()=>{ o.hidden = k.value!=="other"; if(!o.hidden) o.focus(); };
    r.querySelector(".bx").onclick = ()=>{ if(rows.children.length>1) r.remove(); else { k.value="reel"; o.hidden=true; r.querySelector(".bqty").value=1; } };
  };
  rows.querySelectorAll(".brow").forEach(wireRow);
  $("#baddrow").onclick = ()=>{
    rows.insertAdjacentHTML("beforeend", rowHTML());
    const r = rows.lastElementChild;
    /* start the new row on a type not picked yet */
    const used = [...rows.querySelectorAll(".bkind")].map(x=>x.value);
    const next = Object.keys(ITEM_KINDS).find(k=>k!=="other" && !used.includes(k));
    if(next) r.querySelector(".bkind").value = next;
    wireRow(r); r.querySelector(".bkind").focus();
  };
  dlgSubmit = ()=>{
    const day = $("#b-day").value;
    if(!day){ toast("Pick the day"); return; }
    const want = [];
    for(const r of rows.querySelectorAll(".brow")){
      const kind = r.querySelector(".bkind").value;
      const n = Math.max(0, Math.min(50, parseInt(r.querySelector(".bqty").value,10) || 0));
      const other = r.querySelector(".bother").value.trim();
      if(!n) continue;
      if(kind==="other" && !other){ toast("Say what the “Other” pieces are"); r.querySelector(".bother").focus(); return; }
      want.push({ kind, n, other });
    }
    if(!want.length){ toast("Add at least one piece"); return; }
    // shared types and typed names → the one type they belong to (and new types made in Social Media)
    want.forEach(w=>{ const rk = resolveKind(w.kind, w.other); w.kind = rk.kind; w.other = rk.kindOther; });
    let made = 0;
    want.forEach(w=>{
      const base = w.kind==="other" ? w.other : ITEM_KINDS[w.kind].label;
      /* carry on from the highest number already used for this type on this day, so names never repeat */
      const re = new RegExp("^" + base.replace(/[.*+?^${}()|[\]\\]/g,"\\$&") + " (\\d+)$", "i");
      let top = 0;
      c.items.forEach(it=>{ if(it.date===day && groupKey(it)===(w.kind==="other" ? "other:"+w.other.toLowerCase() : w.kind)){
        const m = re.exec(it.name||""); top = Math.max(top, m ? Number(m[1]) : 0); } });
      top = Math.max(top, c.items.filter(it=>it.date===day && groupKey(it)===(w.kind==="other" ? "other:"+w.other.toLowerCase() : w.kind) && !re.test(it.name||"")).length);
      for(let i=1;i<=w.n;i++){
        c.items.push({ id:uid("ci"), name:`${base} ${top+i}`, kind:w.kind, kindOther:w.kind==="other" ? w.other : "",
          date:day, platform:PLATFORM_GUESS[w.kind]||"Other", platforms:[PLATFORM_GUESS[w.kind]||"Other"], ownerId:"", owner:"", details:"", ...(bst&&bst!=="done"?{ bst }:{}),
          by:kbName(me())||"", at:new Date().toISOString() });
        made++;
      }
    });
    if(!stripDays(c).includes(day)) (c.extraDays = c.extraDays || []).push(day);
    DAYSEL = day;
    closeDialog(); save();
    toast(`${made} card${made===1?"":"s"} created for ${dmy(day)}`);
  };
  $("#dlgScrim").classList.add("on");
  setTimeout(()=>rows.querySelector(".bkind").focus(), 60);
}

/* ---------- the item dialog ---------- */
function itemDialog(c, idx, pre){
  if(!canEdit()) return;
  const isNew = idx==null || idx<0;
  pre = typeof pre==="string" ? { kind:pre } : (pre || {});
  const preKind = pre.kind;
  const guess = { longvideo:"YouTube", notification:"App", whatsapp:"WhatsApp", banner:"Website", alert:"Website",
                  story:"Instagram", reel:"Instagram", influencer:"Instagram" };
  const it = isNew
    ? { name:"", kind:preKind||"reel", kindOther:pre.kindOther||"", date: pre.date!=null ? pre.date : (c.details.start||""), platform:guess[preKind||"reel"]||(preKind==="other"?"Other":"Instagram"), ownerId:"", details:"" }
    : c.items[idx];
  const ppl = people();
  openDialog({
    title: isNew ? `Add a ${kindOf(it).label.toLowerCase()}` : "Edit item",
    sub:"Anything that goes out as part of this campaign.",
    fields:[
      { k:"name", label:"Name of the item", ph:"Launch reel", value:it.name },
      { k:"kind", label:"Type (shared with Social Media's content types)", type:"select", value:kindValue(it), opts:kindChoices() },
      { k:"kindOther", label:"A new type — what is it?", ph:"Podcast clip, press release…", value:kindValue(it)==="other" ? it.kindOther : "", showIf:{ field:"kind", equals:"other" } },
      { k:"date", label:"Day", type:"date", value:it.date },
      { k:"platforms", label:"Platform / Category — tick every one it goes out on", type:"multi", value:platsOf(it),
        /* the usual ones, then any the team has typed in under "Other" on this campaign, then Other */
        opts:[...PLATFORMS.filter(p=>p!=="Other"), ...allPlats(c).filter(p=>!PLATFORMS.includes(p)), "Other"].map(p=>[p,p]) },
      { k:"platformOther", label:"Other — what is it? (separate several with commas)", ph:"Telegram, LinkedIn, Newspaper ad…", value:"", showIf:{ field:"platforms", has:"Other" } },
      { k:"ownerId", label:"Accountable person", type:"select", value:it.ownerId||"",
        opts:[["","— nobody yet —"]].concat(ppl.map(p=>[p.id, p.name + (p.role?" · "+p.role:"")])) },
      { k:"details", label:"More details", type:"area", value:it.details, ph:"The hook, where it links to — anything the person making it needs." },
      { k:"actionLabel", label:"Action — what the button says (YouTube and Instagram pieces always send to Content Process)",
        ph:(ACTIONS[it.kind]||{}).label || "Open Canva", value:it.actionLabel||"", showIf:{ field:"platforms", notIn:PROCESS_PLATFORMS } },
      { k:"actionUrl", label:"URL — where the button takes them", ph:"https://…", value:it.actionUrl||"", showIf:{ field:"platforms", notIn:PROCESS_PLATFORMS } }
    ],
    onSave:(v)=>{
      if(!v.name){ toast("The item needs a name"); return false; }
      if(v.kind==="other" && !String(v.kindOther||"").trim()){ toast("Say what the new type is"); return false; }
      { const rk = resolveKind(v.kind, v.kindOther); v.kind = rk.kind; v.kindOther = rk.kindOther; }
      if(v.actionUrl && !safeUrl(v.actionUrl)){ toast("The URL has to be a web link (https://…)"); return false; }
      if(v.actionUrl) v.actionUrl = safeUrl(v.actionUrl);
      /* what's typed under Other becomes a platform of its own (and a tick box next time) */
      const typed = String(v.platformOther||"").split(",").map(x=>x.trim()).filter(Boolean);
      if(typed.length){
        v.platforms = v.platforms.filter(p=>p!=="Other");
        typed.forEach(t=>{ const hit = [...PLATFORMS, ...allPlats(c)].find(p=>p.toLowerCase()===t.toLowerCase()) || t;
          if(!v.platforms.includes(hit)) v.platforms.push(hit); });
      }
      delete v.platformOther;
      if(!v.platforms.length){ toast("Tick at least one platform"); return false; }
      v.platform = v.platforms[0];
      if(v.actionLabel && !v.actionUrl && !v.platforms.some(p=>PROCESS_PLATFORMS.includes(p))){ toast("Add the URL the button opens"); return false; }
      const before = isNew ? "" : (it.ownerId||"");
      let target;
      if(isNew){ target = Object.assign({ id:uid("ci") }, v); c.items.push(target); }
      else target = Object.assign(c.items[idx], v);
      const p = ppl.find(x=>x.id===v.ownerId); target.owner = p ? p.name : "";
      if(v.ownerId && v.ownerId!==before) notifyOwner(c, target);
      DAYSEL = target.date || "none";
      save();
      toast(isNew ? `"${v.name}" added` : "Saved");
    }
  });
}

/* ============================================================ ASSIGNMENT */
/* who is responsible for what: each target's owner, then everyone's targets and pieces side by side */
function respSection(c, ro){
  const mine = me();
  const T = c.targets.map((t,i)=>({ t, i, who:ownerName(t) }));
  const by = {};
  const add = (id, name) => { const k = id || "n:" + name; return by[k] = by[k] || { id, name, targets:[], items:[] }; };
  T.forEach(x=>{ if(x.who) add(x.t.ownerId, x.who).targets.push(x.t); });
  c.items.forEach(it=>{ const w = ownerName(it); if(w) add(it.ownerId, w).items.push(it); });
  const list = Object.values(by).sort((a,b)=> (b.id===mine && !!mine) - (a.id===mine && !!mine) || a.name.localeCompare(b.name));
  const nobody = T.filter(x=>!x.who).length;
  return `
    <div class="sec-h secbig">
      <h3>🎯 Targets and owners</h3>
      <span class="hint">Set in Campaign Details. Each owner is responsible for their target.</span>
    </div>
    ${T.length ? `<div class="tw"><table style="min-width:640px">
      <thead><tr><th>Target</th><th>Deadline</th><th>Owner</th></tr></thead>
      <tbody>${T.map(x=>`<tr class="${x.t.ownerId && x.t.ownerId===mine ? "mine" : ""}">
        <td class="td-idea" style="border-left:3px solid ${x.t.color || TCOLORS[x.i % TCOLORS.length]}">${esc(x.t.target)}${x.t.note?`<div class="hint" style="margin-top:3px;font-size:11.5px">${esc(x.t.note)}</div>`:""}</td>
        <td class="vol" style="white-space:nowrap">${x.t.deadline ? esc(dmyY(x.t.deadline)) : `<span class="miss">not set</span>`}</td>
        <td style="min-width:200px">${x.who ? `<div class="who">${avatar(x.who)}${esc(x.who)}${x.t.ownerId && x.t.ownerId===mine ? ` <span class="badge good">you</span>` : ""}</div>` : `<span class="miss">nobody</span>`}
          ${ro ? "" : `<button class="btn sm" data-towner="${x.i}" style="margin-top:6px">${x.who ? "Change owner" : "Give it an owner"}</button>`}</td>
      </tr>`).join("")}</tbody></table></div>
      ${nobody && !ro ? `<p class="hint" style="margin:9px 0 0;color:var(--crit)">${nobody} target${nobody>1?"s have":" has"} no owner yet.</p>` : ""}`
    : `<div class="empty bold"><h4>No targets yet</h4><p>${canEdit() ? "Add them in Campaign Details, each with an owner." : "The campaign's targets show up here once they're set."}</p></div>`}
    ${list.length ? `
    <div class="sec-h secbig" style="margin-top:28px"><h3>👥 Who is responsible for what</h3><span class="hint">Every target and piece, by person</span></div>
    <div class="rgrid">${list.map(P=>`<div class="rcard ${P.id && P.id===mine ? "mine" : ""}">
      <div class="rcard-h">${avatar(P.name)}<b>${esc(P.name)}</b>${P.id && P.id===mine ? `<span class="badge good">you</span>` : ""}
        <span class="rcard-n">${P.targets.length} target${P.targets.length===1?"":"s"} · ${P.items.length} piece${P.items.length===1?"":"s"}</span></div>
      ${P.targets.map(t=>`<div class="rline t">🎯 <span>${esc(t.target)}</span>${t.deadline?`<em>by ${esc(dmy(t.deadline))}</em>`:""}</div>`).join("")}
      ${P.items.slice(0,6).map(it=>`<div class="rline">${kindOf(it).emo} <span>${esc(it.name)}</span>${it.date?`<em>${esc(dmy(it.date))}</em>`:""}</div>`).join("")}
      ${P.items.length>6 ? `<div class="rline more">＋ ${P.items.length-6} more piece${P.items.length-6===1?"":"s"} in the table below</div>` : ""}
    </div>`).join("")}</div>` : ""}`;
}
function assignPane(c){
  const ro = !canPlan();
  const resp = respSection(c, ro);
  if(!c.items.length) return `${ro ? memberBar() : ""}${resp}
    <div class="sec-h secbig" style="margin-top:28px"><h3>📦 Content pieces</h3></div>
    <div class="empty">
    <h4>No content pieces to hand out yet</h4>
    <p>Add items under Campaign Details, then share them out here by platform.</p>
    <button class="btn pri" data-ctab="details">Go to Campaign Details</button></div>`;
  const plats = allPlats(c);
  if(ASSIGNFILTER!=="All" && !plats.includes(ASSIGNFILTER)) ASSIGNFILTER="All";
  const rows = ASSIGNFILTER==="All" ? c.items : c.items.filter(i=>platsOf(i).includes(ASSIGNFILTER));
  const unassigned = c.items.filter(i=>!ownerName(i)).length;
  return `${ro ? memberBar() : ""}${resp}
    <div class="sec-h secbig" style="margin-top:28px"><h3>📦 Content pieces</h3><span class="hint">Who makes each piece, and where it goes</span></div>
    <div class="bar2" ${ro?"hidden":""}>
      <span class="ic2">HAND-OFF</span>
      <p><b>Give every item a name, then press its action.</b> Whoever you put in Accountable gets an email and a 🔔 the moment
      you save. Reels and videos go straight to the Content Process board as high priority; the rest open the tool that
      actually sends them.${unassigned?` <b style="color:var(--crit)">${unassigned} item${unassigned>1?"s have":" has"} nobody on it.</b>`:""}</p>
    </div>
    <div class="subnav">
      <button class="snav ${ASSIGNFILTER==="All"?"on":""}" data-plat="All">All <span class="cnt">${c.items.length}</span></button>
      ${plats.map(p=>`<button class="snav ${ASSIGNFILTER===p?"on":""}" data-plat="${esc(p)}">${esc(p)}
        <span class="cnt">${c.items.filter(i=>platsOf(i).includes(p)).length}</span></button>`).join("")}
    </div>
    <div class="tw"><table style="min-width:1020px">
      <thead><tr><th>Item</th><th>Type</th><th>Platform / Category</th><th>Date</th><th>Accountable</th><th>Action</th></tr></thead>
      <tbody>${sortItems(rows).map(it=>{
        const k = kindOf(it), a = actionFor(it), who = ownerName(it);
        const done = it.sentCardId && OPT.cardExists && OPT.cardExists(c, it.sentCardId);
        return `<tr>
          <td class="td-idea" style="border-left:3px solid ${k.c}">${esc(it.name)}
            ${done?`<div style="margin-top:5px"><span class="badge good">🔔 in Content Process</span></div>`:""}</td>
          <td><span class="tag" style="background:color-mix(in srgb,${k.c} 15%,transparent);color:${k.c}">${esc(kindName(it).toLowerCase())}</span></td>
          <td><span class="pchips">${platChips(it,"chip") || "—"}</span></td>
          <td class="vol" style="white-space:nowrap">${it.date?dmy(it.date):`<span class="miss">not set</span>`}</td>
          <td style="min-width:186px">
            ${who
              ? `<div class="who">${avatar(who)}${esc(who)}</div>
                 <div class="hint" style="margin-top:3px;font-size:11px">${it.notifiedAt?`✉ notified ${esc(/T/.test(it.notifiedAt)?new Date(it.notifiedAt).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):it.notifiedAt)}`:`not notified yet`}</div>`
              : `<span class="miss">nobody</span>`}
            ${ro?"":`<button class="btn sm" data-assign="${esc(it.id)}" style="margin-top:6px">${who?"Reassign":"Assign"}</button>`}
          </td>
          <td style="min-width:200px">
            ${a.mode==="process"
              ? (done
                ? `<button class="btn sm" data-goprocess="1">View on the board →</button>`
                : ro ? `<span class="hint">not sent yet</span>` : `<button class="btn sm pri" data-act="${esc(it.id)}">🔔 ${esc(a.label)}</button>`)
              : a.mode==="link"
                ? ro ? `<span class="hint">${esc(a.label.replace(/^Open /,""))}</span>` : `<a class="btn sm go" href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.label)} ↗</a>`
                : `<span class="hint">nothing to send</span>`}
          </td></tr>`;
      }).join("")}</tbody>
    </table></div>
    <p class="hint" style="margin:11px 0 0">Every YouTube and Instagram piece lands on the Content Process board${OPT.socialName?` of <b>${esc(OPT.socialName(c)||"Social Media")}</b>`:""}.
    Anything else opens its own button if one is set on the piece (Edit → Action + URL); otherwise banners and alerts open Strapi, WhatsApp opens MSG91, and notifications open Firebase.</p>`;
}
function wireAssign(c){
  const B = $("#body");
  B.querySelectorAll("[data-plat]").forEach(b=>b.onclick=()=>{ ASSIGNFILTER=b.dataset.plat; draw(); });
  B.querySelectorAll("[data-goprocess]").forEach(b=>b.onclick=()=>{ if(OPT.goProcess) OPT.goProcess(c); });
  if(!canPlan()) return;
  B.querySelectorAll("[data-towner]").forEach(b=>b.onclick=()=>{
    const t = c.targets[Number(b.dataset.towner)]; if(!t) return;
    const ppl = people();
    openDialog({
      title:`Who owns “${t.target}”?`,
      sub:"The one person responsible for this target. They get an email and a 🔔 when you save.",
      okLabel:"Save and notify",
      fields:[{ k:"ownerId", label:"Owner", type:"select", value:t.ownerId||"",
        opts:[["","— nobody yet —"]].concat(ppl.map(p=>[p.id, p.name + (p.role?" · "+p.role:"")])) }],
      onSave:(v)=>{
        const was = t.ownerId || "", p = ppl.find(x=>x.id===v.ownerId);
        t.ownerId = v.ownerId; t.owner = p ? p.name : "";
        if(t.ownerId && t.ownerId !== was) notifyTargetOwner(c, t);
        save();
      }
    });
  });
  B.querySelectorAll("[data-assign]").forEach(b=>b.onclick=()=>{
    const it = c.items.find(x=>x.id===b.dataset.assign); if(!it) return;
    const ppl = people();
    openDialog({
      title:`Who is accountable for "${it.name}"?`,
      sub:"They get an email and a 🔔 as soon as you save, with the item, the date and the details.",
      okLabel:"Save and notify",
      fields:[{ k:"ownerId", label:"Accountable person", type:"select", value:it.ownerId||"",
        opts:[["","— choose —"]].concat(ppl.map(p=>[p.id, p.name + (p.role?" · "+p.role:"")])) }],
      onSave:(v)=>{
        if(!v.ownerId){ toast("Pick someone"); return false; }
        const p = ppl.find(x=>x.id===v.ownerId);
        it.ownerId = v.ownerId; it.owner = p ? p.name : "";
        notifyOwner(c, it); save();
      }
    });
  });
  B.querySelectorAll("[data-act]").forEach(b=>b.onclick=()=>{
    const it = c.items.find(x=>x.id===b.dataset.act); if(!it) return;
    if(!ownerName(it)){ toast("Give it an accountable person first"); return; }
    if(!OPT.sendToProcess){ toast("No Social Media space to send it to"); return; }
    const r = OPT.sendToProcess(c, it);
    if(r && r.error){ toast(r.error); return; }
    it.sentCardId = r.cardId; save();
    toast(`"${it.name}" sent to Content Process → To Do, marked high priority`);
  });
}

/* ============================================================ DASHBOARD */
/* a plain horizontal bar list — long labels, small counts */
function hbars(rows, total){
  const max = Math.max(...rows.map(r=>r.v), 1);
  return `<div class="hb">${rows.map(r=>`
    <div class="hbrow">
      <span class="hbl">${r.emo?`<i class="hbe">${r.emo}</i>`:""}${esc(r.label)}</span>
      <span class="hbt"><i style="width:${(r.v/max*100).toFixed(1)}%;background:${r.c||"var(--accent)"}"></i></span>
      <span class="hbv">${r.v}${total?`<small>${Math.round(r.v/total*100)}%</small>`:""}</span>
    </div>`).join("")}</div>`;
}
function campDates(list){ return [...new Set(list.filter(i=>i.date).map(i=>i.date))].sort(); }
function dashPane(c){
  if(!c.items.length) return `<div class="empty">
    <h4>Nothing to summarise yet</h4>
    <p>Add items under Campaign Details and this page fills itself in.</p>
    <button class="btn pri" data-ctab="details">Go to Campaign Details</button></div>`;
  const n = c.items.length;
  const ds = campDates(c.items);
  const byKind = Object.entries(ITEM_KINDS)
    .map(([k,v])=>({ label:v.label, emo:v.emo, c:v.c, v:c.items.filter(i=>i.kind===k).length }))
    .filter(r=>r.v).sort((a,b)=>b.v-a.v);
  const plats = allPlats(c);
  const byPlat = plats.map((p,i)=>({ label:p, v:c.items.filter(x=>platsOf(x).includes(p)).length,
    c:["var(--accent)","var(--saffron)","var(--c2)","var(--c3)","var(--c4)","var(--good)"][i%6] })).sort((a,b)=>b.v-a.v);
  const owners = [...new Set(c.items.map(ownerName).filter(Boolean))];
  const byOwner = owners.map(o=>({ label:o, v:c.items.filter(x=>ownerName(x)===o).length, c:`hsl(${hue(o)} 52% 46%)` })).sort((a,b)=>b.v-a.v);
  const unassigned = c.items.filter(i=>!ownerName(i)).length;
  return `${canPlan() ? "" : memberBar()}
    <div class="bigtile">
      <span class="lbl">Total content pieces</span>
      <div class="n">${n}</div>
      <div class="s">across ${ds.length} day${ds.length===1?"":"s"}</div>
    </div>
    <div class="dashgrid">
      <div class="panel"><div class="panel-h"><h3>By content type</h3>
        <span class="hint">${byKind.length} type${byKind.length===1?"":"s"}</span></div>
        ${hbars(byKind, n)}</div>
      <div class="panel"><div class="panel-h"><h3>By platform</h3>
        <span class="hint">${plats.length} platform${plats.length===1?"":"s"}</span></div>
        ${byPlat.length ? hbars(byPlat, n) : `<p class="hint" style="margin:0">No platforms set yet.</p>`}</div>
      <div class="panel wide"><div class="panel-h"><h3>By assignee</h3>
        <span class="hint">${owners.length} ${owners.length===1?"person":"people"}</span></div>
        ${byOwner.length ? hbars(byOwner, n) : `<p class="hint" style="margin:0">Nobody assigned yet.</p>`}
        ${unassigned?`<p class="redline">${unassigned} item${unassigned>1?"s have":" has"} nobody assigned.</p>`:""}</div>
    </div>`;
}

/* ============================================================ CALENDAR */
function weekOf(d){ const x=new Date(d+"T00:00:00"), off=(x.getDay()+6)%7;
  const s=new Date(x); s.setDate(x.getDate()-off); const e=new Date(s); e.setDate(s.getDate()+6);
  return [isoD(s), isoD(e)]; }
function passFilter(it){
  const F = CALFILTER;
  const many = v => Array.isArray(v) ? v : (v && v!=="all" ? [v] : []);
  const T=many(F.type), P=many(F.platform), O=many(F.owner);
  if(T.length && !typeLabels(it).some(l=>T.includes(l))) return false;   // the same tags as the board (YT Short, YT Poster, Webinar…)
  if(P.length && !platsOf(it).some(p=>P.includes(p))) return false;
  if(O.length && !calOwners(it).some(o=>O.includes(o))) return false;
  if(F.range !== "all"){
    if(!it.date) return false;
    const a = F.anchor || TODAY;
    if(F.range === "day")   return it.date === a;
    if(F.range === "week"){ const [s,e] = weekOf(a); return it.date >= s && it.date <= e; }
    if(F.range === "month") return it.date.slice(0,7) === a.slice(0,7);
  }
  return true;
}
const filtered = c => c.items.filter(passFilter);
const filterOn = () => CALFILTER.range!=="all" || ["type","platform","owner"].some(k=>[].concat(CALFILTER[k]).filter(v=>v&&v!=="all").length);
/* the assigned people's initials in the corner (the same colours as the Social Media schedule) */
const INI_COLORS=["#C8511B","#6246D4","#0F7F86","#B3417A","#17784F","#9A7C00","#3B6FB6","#AE2318"];
const iniHue = n => { let h=0; for(const ch of String(n)) h=(h*31+ch.charCodeAt(0))%360; return h; };
function calInits(it){ const names=calOwners(it); if(!names.length) return "";
  return `<span class="inits" title="${esc(names.join(", "))}">${names.slice(0,3).map(n=>`<i style="background:${INI_COLORS[iniHue(n.toLowerCase())%INI_COLORS.length]}">${esc(n.charAt(0).toUpperCase())}</i>`).join("")}${names.length>3?`<i class="more">+${names.length-3}</i>`:""}</span>`; }
const calOwners = it => { const ids=assigneesOf(it), n=ids.map(kbName).filter(Boolean); return n.length ? n : [ownerName(it)].filter(Boolean); };
function msel(id, label, vals, opts, allLabel){
  vals=[].concat(vals).filter(v=>v&&v!=="all");
  const sum = !vals.length ? allLabel : vals.length<=2 ? vals.map(v=>(opts.find(o=>o[0]===v)||[v,v])[1]).join(", ") : vals.length+" selected";
  return `<div class="fsel msel ${vals.length?"on":""}" data-ms="${id}"><span>${esc(label)}</span>
    <button type="button" class="msbtn" aria-haspopup="true" aria-expanded="${MSOPEN===id}">${esc(sum)}</button>
    <div class="mspop" ${MSOPEN===id?"":"hidden"} role="group" aria-label="${esc(label)}">
      ${opts.map(([v,t])=>`<label><input type="checkbox" value="${esc(v)}" ${vals.includes(v)?"checked":""}>${esc(t)}</label>`).join("")}
      <div class="msft"><button type="button" class="btn sm" data-msall>${esc(allLabel)}</button><button type="button" class="btn sm pri" data-msok>Done</button></div></div></div>`;
}

function calendarPane(c){
  if(!c.items.length) return `<div class="empty">
    <h4>Nothing to show yet</h4>
    <p>Add items under Campaign Details and they appear here, arranged by date and coloured by type.</p>
    <button class="btn pri" data-ctab="details">Go to Campaign Details</button></div>`;
  const shown = filtered(c);
  const dated = shown.filter(i=>i.date), undated = shown.filter(i=>!i.date);
  const kinds = [...new Set(c.items.flatMap(typeLabels))].sort();
  const plats = allPlats(c);
  const owners = [...new Set(c.items.flatMap(calOwners))].sort();
  const sel = (id,label,value,opts) => `<label class="fsel"><span>${label}</span>
    <select data-cf="${id}">${opts.map(([v,t])=>`<option value="${esc(v)}" ${value===v?"selected":""}>${esc(t)}</option>`).join("")}</select></label>`;
  return `${canPlan() ? "" : memberBar()}
    <div class="calbar">
      <div class="seg">
        <button data-cv="grid" class="${CALVIEW==="grid"?"on":""}">Grid</button>
        <button data-cv="list" class="${CALVIEW==="list"?"on":""}">List</button>
      </div>
      <span class="hint">${dated.length} dated${undated.length?` · ${undated.length} with no date`:""}${filterOn()?` <b style="color:var(--accent)">of ${c.items.length}</b>`:""}</span>
      ${canPlan()&&OPT.syncNow?`<button class="btn" id="syncSocial" style="margin-left:auto" title="Make every YouTube / Instagram card here match its card in Social Media (title, date, assignees, type, platforms)">🔄 Sync with Social Media</button>`:""}
      <button class="btn pri" id="genFlow" style="${canPlan()&&OPT.syncNow?"":"margin-left:auto"}">${CALVIEW==="flow"?"← Back to calendar":"⚡ Generate flowchart"}</button>
    </div>
    <div class="filterbar">
      ${sel("range","Show", CALFILTER.range, [["all","All dates"],["day","A single day"],["week","A week"],["month","A month"]])}
      ${CALFILTER.range!=="all" ? `<label class="fsel"><span>${CALFILTER.range==="day"?"Which day":CALFILTER.range==="week"?"Week containing":"Month containing"}</span>
        <input type="date" data-cf="anchor" value="${esc(CALFILTER.anchor||TODAY)}"></label>` : ""}
      ${msel("type","Content type", CALFILTER.type, kinds.map(k=>[k, k]), "All types")}
      ${msel("platform","Platform / Category", CALFILTER.platform, plats.map(p=>[p,p]), "All platforms")}
      ${msel("owner","Accountable person", CALFILTER.owner, owners.map(o=>[o,o]), "Everyone")}
      ${filterOn()?`<button class="btn sm" id="clearFilter">Clear filters</button>`:""}
    </div>
    ${shown.length
      ? (CALVIEW==="flow" ? flowView(c, shown) : CALVIEW==="list" ? listView(c, shown) : gridView(c, shown))
      : `<div class="empty"><h4>Nothing matches these filters</h4>
          <p>Loosen one of them, or clear them all.</p>
          <button class="btn" id="clearFilter2">Clear filters</button></div>`}
    <div class="legend" style="margin-top:16px">
      ${[...new Set(shown.flatMap(typeLabels))].sort().map(ktOne).join(" ")}
    </div>`;
}
function monthShown(c, shown){
  if(CALMONTH) return CALMONTH;
  const ds = campDates(shown.length ? shown : c.items);
  return (ds[0] || c.details.start || isoD(new Date())).slice(0,7);
}
function shiftMonth(ym, n){
  const d = new Date(Number(ym.slice(0,4)), Number(ym.slice(5,7))-1+n, 1);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
}
/* a card you can pick up */
function evtHTML(c, it){
  const k = kindOf(it), ids = assigneesOf(it), who = ids.length>1 ? ids.map(i=>(kbName(i)||"").split(" ")[0]).join(" + ") : ownerName(it);
  const card = isContentPiece(it) && OPT.cardOf ? OPT.cardOf(c, it) : null;
  const live = isContentPiece(it) ? !!(card && card.stage==="published") : !!it.live;   // Live = green, as on the board
  return `<button class="cevt ${it.highlight?"hl":""} ${live?"live":""}" data-drag="${esc(it.id)}" title="${esc(it.name)}${who?" · "+esc(who):""}${live?" · Live":""}${canPlan()?" — drag to move":""}"
    style="border-left-color:${live?"var(--good)":ktColor(typeLabels(it)[0])}">
    <b>${live?"✓ ":it.highlight?"⭐ ":""}${esc(it.name)}</b>
    <span class="evrow"><span class="kts">${typeTags(it)}</span>${calInits(it)}</span></button>`;
}
function gridView(c, shown){
  const ym = monthShown(c, shown);
  const y = Number(ym.slice(0,4)), m = Number(ym.slice(5,7))-1;
  const start = (new Date(y,m,1).getDay()+6)%7, dim = new Date(y,m+1,0).getDate();
  const today = isoD(new Date());
  let cells="";
  for(let i=0;i<start;i++) cells += `<div class="cday pad"></div>`;
  for(let d=1; d<=dim; d++){
    const key = `${ym}-${String(d).padStart(2,"0")}`;
    const its = shown.filter(i=>i.date===key);
    cells += `<div class="cday ${its.length?"has":""} ${key===today?"today":""}" data-drop="${key}">
      <span class="dn">${d}</span>${its.map(it=>evtHTML(c,it)).join("")}</div>`;
  }
  const undated = shown.filter(i=>!i.date);
  const here = shown.filter(i=>i.date && i.date.slice(0,7)===ym).length;
  const away = shown.filter(i=>i.date && i.date.slice(0,7)!==ym).length;
  return `
    <div class="calhead">
      <div class="calnav">
        <button class="navbtn" data-mv="-1" title="Previous month">‹</button>
        <h3>${new Date(y,m,1).toLocaleDateString("en-GB",{month:"long",year:"numeric"})}</h3>
        <button class="navbtn" data-mv="1" title="Next month">›</button>
      </div>
      <span class="hint">${here} here${away?` · ${away} in another month — use the arrows`:""}</span>
      ${canPlan()?`<span class="hint" style="margin-left:auto">✋ Drag a card onto another day to move it</span>`:""}
    </div>
    <div style="overflow-x:auto"><div class="cgrid">
      ${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>`<div class="cdow">${d}</div>`).join("")}
      ${cells}
    </div></div>
    <div class="undated" data-drop="none">
      <span class="lbl">No date yet</span>
      ${undated.length ? undated.map(it=>evtHTML(c,it)).join("")
        : `<span class="hint">${canPlan()?"Drag a card here to take its date off again.":"Everything has a date."}</span>`}
    </div>`;
}
function listView(c, shown){
  return `<div class="tw"><table style="min-width:900px">
    <thead><tr><th>Date</th><th>Item</th><th>Type</th><th>Platform / Category</th><th>Accountable</th><th>More details</th></tr></thead>
    <tbody>${sortItems(shown).map(it=>{ const k=kindOf(it), who=ownerName(it);
      return `<tr data-open="${esc(it.id)}" style="cursor:pointer">
        <td class="vol" style="white-space:nowrap">${it.date?`${dmy(it.date)}<small>${dowShortC(it.date)}</small>`:`<span class="miss">not set</span>`}</td>
        <td class="td-idea" style="border-left:3px solid ${k.c}">${esc(it.name)}</td>
        <td>${typeTags(it)}</td>
        <td><span class="pchips">${platChips(it,"chip") || "—"}</span></td>
        <td>${who?`<span class="who">${avatar(who)}${esc(who)}</span>`:`<span class="miss">nobody</span>`}</td>
        <td class="td-txt">${it.details?esc(it.details):"—"}</td></tr>`;}).join("")}
    </tbody></table></div>`;
}
function flowView(c, shown){
  const ds = campDates(shown);
  if(!ds.length) return `<div class="empty"><h4>No dates set yet</h4>
    <p>The flowchart lays items out in the order they go out, so each one needs a day first.</p></div>`;
  return `<div class="flowwrap"><div class="flow">
    ${ds.map((d,i)=>{
      const its = shown.filter(x=>x.date===d);
      return `<div class="fstage">
        <div class="fdate"><b>${dmy(d)}</b><span>${dowShortC(d)}</span></div>
        <div class="fitems">
          ${its.map(it=>{ const k=kindOf(it), who=ownerName(it);
            return `<button class="fcard" style="border-color:${k.c};background:color-mix(in srgb,${k.c} 8%,transparent)" data-open="${esc(it.id)}">
              <span class="femo">${k.emo}</span>
              <b>${esc(it.name)}</b>
              <span class="fmeta">${typeTags(it)}</span>
              ${who?`<span class="fwho">${avatar(who)}${esc(who)}</span>`:""}
            </button>`;}).join("")}
        </div>
      </div>${i<ds.length-1?`<div class="farrow">→</div>`:""}`;
    }).join("")}
  </div></div>
  <p class="hint" style="margin:12px 0 0">Reads left to right in the order things go out.${canEdit()?" Click any card to edit it.":canPlan()?" Click any card to change its day.":""}</p>`;
}

/* drag and drop on pointer events, so a finger works like a mouse.
   A press that never moves is a tap; past a few pixels it becomes a drag. */
function dropOnto(c, id, target){
  const it = c.items.find(x=>x.id===id); if(!it) return;
  const was = it.date || "";
  const now = target === "none" ? "" : target;
  if(was === now) return;
  it.date = now;
  save();
  toastUndo(now ? `"${it.name}" moved to ${dmy(now)}` : `"${it.name}" has no date now`,
    ()=>{ it.date = was; save(); toast("Put back"); });
}
function pointerDrag(el, opts){
  el.addEventListener("pointerdown", e=>{
    if(e.button || (opts.ignore && e.target.closest && e.target.closest(opts.ignore))) return;
    const x0 = e.clientX, y0 = e.clientY;
    let live = false, ghost = null, over = null, ox = 0, oy = 0;
    const root = $("#root");
    const setOver = z=>{ if(z===over) return;
      if(over) over.classList.remove("over"); over = z; if(over) over.classList.add("over"); };
    const move = ev=>{
      if(!live){
        if(Math.hypot(ev.clientX-x0, ev.clientY-y0) < 7) return;
        live = true;
        const r = el.getBoundingClientRect();
        ox = r.left - x0; oy = r.top - y0;
        ghost = el.cloneNode(true);
        ghost.classList.add("dragghost");
        ghost.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;
          margin:0;z-index:120;pointer-events:none;opacity:.95;transform:rotate(-1.5deg) scale(1.04);
          box-shadow:0 12px 28px rgba(10,8,5,.3)`;
        root.appendChild(ghost);                /* inside the shadow root, so it keeps its styles */
        el.classList.add("dragging");
        root.classList.add("dragmode");
      }
      ev.preventDefault();
      ghost.style.left = (ev.clientX + ox) + "px";
      ghost.style.top  = (ev.clientY + oy) + "px";
      if(ev.clientY < 86) window.scrollBy(0,-15);
      else if(ev.clientY > window.innerHeight-86) window.scrollBy(0,15);
      const under = R.elementFromPoint ? R.elementFromPoint(ev.clientX, ev.clientY) : null;
      setOver(under && under.closest ? under.closest(opts.zone) : null);
    };
    const end = ()=>{
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", done);
      el.removeEventListener("pointercancel", cancel);
    };
    const done = ()=>{
      end();
      if(!live){ opts.onTap && opts.onTap(); return; }
      ghost && ghost.remove();
      el.classList.remove("dragging"); root.classList.remove("dragmode");
      const zone = over; setOver(null);
      if(zone) opts.onDrop(zone); else if(opts.onMiss) opts.onMiss();
    };
    const cancel = ()=>{
      end();
      ghost && ghost.remove(); setOver(null);
      el.classList.remove("dragging"); root.classList.remove("dragmode");
    };
    try{ el.setPointerCapture(e.pointerId); }catch(_){}
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", done);
    el.addEventListener("pointercancel", cancel);
  });
}
function wireCalendar(c){
  const W = $("#body");
  if(canPlan()) W.querySelectorAll("[data-drag]").forEach(el=>{
    const id = el.dataset.drag;
    pointerDrag(el, {
      zone:"[data-drop]",
      onTap: ()=>openPiece(c, id),
      onDrop: z=>dropOnto(c, id, z.dataset.drop),
      onMiss: ()=>toast("Dropped outside the calendar — nothing changed")
    });
  });
  W.querySelectorAll("[data-mv]").forEach(b=>b.onclick=()=>{ CALMONTH = shiftMonth(monthShown(c, filtered(c)), Number(b.dataset.mv)); draw(); });
  W.querySelectorAll("[data-cv]").forEach(b=>b.onclick=()=>{ CALVIEW=b.dataset.cv; draw(); });
  W.querySelectorAll("[data-cf]").forEach(el=>el.onchange=()=>{
    const k = el.dataset.cf;
    CALFILTER[k] = el.value;
    if(k==="range" && el.value!=="all" && !CALFILTER.anchor) CALFILTER.anchor = TODAY;
    draw();
  });
  W.querySelectorAll("[data-ms]").forEach(box=>{ const k=box.dataset.ms, pop=box.querySelector(".mspop");
    box.querySelector(".msbtn").onclick=e=>{ e.stopPropagation(); MSOPEN = MSOPEN===k ? null : k; draw(); };
    pop.onclick=e=>e.stopPropagation();
    pop.querySelectorAll("input[type=checkbox]").forEach(cb=>cb.onchange=()=>{ CALFILTER[k]=[...pop.querySelectorAll("input:checked")].map(x=>x.value); MSOPEN=k; draw(); });
    pop.querySelector("[data-msall]").onclick=()=>{ CALFILTER[k]=[]; MSOPEN=k; draw(); };
    pop.querySelector("[data-msok]").onclick=()=>{ MSOPEN=null; draw(); };
  });
  W.onclick = e => { if(MSOPEN && !(e.target.closest && e.target.closest(".msel"))){ MSOPEN=null; draw(); } };
  ["clearFilter","clearFilter2"].forEach(id=>{ const b=$("#"+id);
    if(b) b.onclick=()=>{ CALFILTER={range:"all",anchor:"",type:[],platform:[],owner:[]}; draw(); }; });
  const g = $("#genFlow"); if(g) g.onclick=()=>{ CALVIEW = CALVIEW==="flow" ? "grid" : "flow"; draw(); };
  const sy = $("#syncSocial"); if(sy) sy.onclick=()=>{ const r = OPT.syncNow(c) || {};
    toast(r.n ? `🔄 Synced — ${r.n} card${r.n===1?"":"s"} updated in Social Media (refresh any other open Social Media tab)` : `✓ Already in sync — all ${r.total||0} cards match Social Media`); };
  if(canPlan()) W.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>openPiece(c, b.dataset.open));
  else W.querySelectorAll("[data-open]").forEach(b=>{ b.style.cursor="default"; });
}
/* tapping a piece: an admin gets the whole item, a Team Manager just its day */
function openPiece(c, id){
  const i = c.items.findIndex(x=>x.id===id); if(i<0) return;
  if(canPlan()) return kbOpen(c, id);   // the same card panel as the board: assignees, sub tasks, Notify, ✏️ Edit, 🗑 Delete
  if(canEdit()) return itemDialog(c, i);
  if(!canPlan()) return;
  const it = c.items[i];
  openDialog({
    title:`Move "${it.name}"`, sub:"Pick the day it goes out on, or clear it to take its date off.", okLabel:"Move",
    fields:[{ k:"date", label:"Day", type:"date", value:it.date||"" }],
    onSave:(v)=>{ if((it.date||"")===v.date) return; dropOnto(c, id, v.date || "none"); }
  });
}


/* ============================================================ CAMPAIGN BOARD
   One board per campaign: every piece from Campaign Details plus the board's own tasks, in four columns
   (Not started · In progress · Past deadline · Live). A YouTube / Instagram piece is ONE card shared with the
   Social Media space's Content Process: index.html makes the card, keeps title / date / assignee the same in
   both, and the card's column is the piece's status here (Live there = Live here). Everything else (banners,
   notifications, webinars…) has sub tasks and goes Live when its owner presses ✓ Published.
   The morning after a deadline, anything not live sends its owner a 🔔 + email (Edge Function campaign-remind),
   whose ✓ Published turns it green and tells the campaign lead.
     c.tasks = [{id, title, kind, ownerId, owner, due, subs:[{t, ownerId, done}], live, liveBy, liveAt, link}]
     piece.subs / .live / .liveBy / .liveAt / .link — the same for pieces that aren't YouTube / Instagram
     c.lead — the person told when something is published */
/* one tag per type, coloured like Content Process: YT Short / Insta Reel for reels, else the type's own name */
const KT_COLORS = { "YT Short":"var(--c1)", "Insta Reel":"var(--c3)", "YT Long video":"var(--c2)", "Story":"#B3417A", "Poster":"var(--c4)",
  "Community Post":"#0F7F86", "Notification":"#B4560B", "Webinar":"var(--crit)", "WhatsApp":"var(--good)", "Banner":"#5B6B7A", "Community post":"#0F7F86",
  "WhatsApp group":"var(--good)", "Email":"#3B6FB6", "Reddit":"#D9480F", "Telegram":"#229ED9" };
/* a card can carry several types (picked under Labels): it.types = ["reel","t:Poster","banner"…] */
function typeLabels(it){
  if(Array.isArray(it.types) && it.types.length>1 && !it.__one) return [...new Set(it.types.flatMap(v=>typeLabels(Object.assign({}, it, resolveKind(v,""), { __one:true }))))];
  return typeLabels1(it);
}
function typeLabels1(it){
  const pl=platsOf(it), yt=pl.includes("YouTube"), ig=pl.includes("Instagram"), out=[];
  if(it.kind==="reel"||it.kind==="influencer"){ if(yt) out.push("YT Short"); if(ig) out.push("Insta Reel"); return out.length ? out : [kindName(it)]; }
  if(it.kind==="longvideo") return ["YT Long video"];
  const n = it.kind==="whatsapp" ? "WhatsApp" : kindName(it);
  if(yt) out.push("YT "+n); if(ig) out.push("Insta "+n);   // the same names Content Process gives (YT Poster, Insta Story…)
  return out.length ? out : [n];
}
const ktBase = l => String(l).replace(/^(YT|Insta) /,"");
const ktColor = l => /Story$/.test(l) ? "#B3417A" : /Long video$/.test(l) ? "var(--c2)" : /Live$/.test(l) ? "var(--crit)"
  : /^YT /.test(l) ? "var(--c1)" : /^Insta /.test(l) ? "var(--c3)" : (KT_COLORS[l]||KT_COLORS[ktBase(l)]||ktHue(l));
/* no grey tags: a type without its own colour gets one of these, always the same for the same name */
const KT_PALETTE = ["#C8511B","#6246D4","#0F7F86","#B3417A","#17784F","#9A7C00","#3B6FB6","#AE2318","#7A4FB5","#B4560B"];
function ktHue(l){ let h=0; for(const ch of String(l).toLowerCase()) h=(h*31+ch.charCodeAt(0))%997; return KT_PALETTE[h%KT_PALETTE.length]; }
const ktOne = l => `<span class="kt" style="--kc:${ktColor(l)}">${esc(l)}</span>`;
const typeTags = it => typeLabels(it).map(ktOne).join("");
const CP_STAGES = [["todo","Ideas"],["draft","To shoot"],["inprogress","Editing"],["inreview","Your check"],["approved","Scheduled"],["published","Live"]];
/* the board's status columns: always there, renamable and movable (c.boardNames / c.boardOrder). Done = live / published. */
const KB_BASE = [["idea","Ideas"],["todo","To do"],["prog","In progress"],["done","Done"]];
function kbCols(c){ const nm=(c&&c.boardNames)||{}, ord=Array.isArray(c&&c.boardOrder)?c.boardOrder:[];
  const at=id=>{ const i=ord.indexOf(id); return i<0 ? 100+KB_BASE.findIndex(x=>x[0]===id) : i; };
  return KB_BASE.map(([id,l])=>[id, nm[id]||l]).sort((a,b)=>at(a[0])-at(b[0])); }
const kbColName = (c, id) => (kbCols(c).find(x=>x[0]===id)||[,id])[1];
const TASK_KINDS = ["Webinar","App banner","Notification","WhatsApp","Email","Offer setup","Website","Event","Report","Other"];
const WEBINAR_SUBS = ["Speaker found and spoken to","Platform decided (YouTube Live, Zoom…)","Poster and content made","Registration link created","WhatsApp group made and shared","Reminder notification sent"];
let KBF = { who:"", date:"", cat:"" }, KBOPEN = null, KBREM = null, KBREMFOR = "";
const isContentPiece = it => platsOf(it).some(p=>PROCESS_PLATFORMS.includes(p));
const kbPeople = () => people();
const kbName = id => { const p=kbPeople().find(x=>x.id===id); return p ? p.name : ""; };
/* sub tasks: { id, t, ownerId, due, status: todo | prog | done, done } — the same features as a card */
function kbSubs(o){ if(!Array.isArray(o.subs)) o.subs=[];
  o.subs.forEach(s=>{ if(!s.id) s.id=uid("st"); if(!s.status) s.status = s.done ? "done" : "todo"; s.done = s.status==="done"; }); return o.subs; }
const subLate = s => s.status!=="done" && !!s.due && s.due < TODAY;
/* a card can have several assignees: ownerId is the first, coOwnerIds the others */
const assigneesOf = o => [...new Set([o.ownerId, ...(Array.isArray(o.coOwnerIds)?o.coOwnerIds:[])].filter(Boolean))];
function kbRows(c){
  if(!Array.isArray(c.tasks)) c.tasks = [];
  const rows = c.items.map(it=>{
    const content = isContentPiece(it), card = content && OPT.cardOf ? OPT.cardOf(c, it) : null;
    const si = card ? Math.max(0, CP_STAGES.findIndex(s=>s[0]===card.stage)) : 0;
    const live = content ? !!(card && card.stage==="published") : !!it.live;
    const ids = assigneesOf(it);
    return { src:"piece", ref:it, id:it.id, title:it.name||"(untitled)", due:it.date||"", ownerId:it.ownerId||"", ownerIds:ids, owner:ids.length>1?ids.map(kbName).filter(Boolean).join(", "):ownerName(it), content, card, si, live,
      liveBy: content ? (card && card.liveBy) || "Content Process" : it.liveBy||"", link: content ? ((card&&card.post&&(Object.values(card.post.links||{}).find(Boolean)||card.post.postUrl))||"") : it.link||"",
      cat: content ? "c:"+kindName(it) : "k:"+kindName(it), catLabel: kindName(it), subs: kbSubs(it), plats: platsOf(it), hl: !!it.highlight, tags: typeTags(it), labels: typeLabels(it) };
  });
  c.tasks.forEach(t=>{ if(!Array.isArray(t.subs)) t.subs=[];
    const ids = assigneesOf(t);
    const tnames = Array.isArray(t.types)&&t.types.length ? t.types.map(v=>{ const r=resolveKind(v,""); return r.kind==="other" ? r.kindOther : (ITEM_KINDS[r.kind]||{}).label||v; }) : [t.kind||"Other"];
    rows.push({ src:"task", ref:t, id:t.id, title:t.title||"(untitled)", due:t.due||"", ownerId:t.ownerId||"", ownerIds:ids, owner:ids.length?ids.map(kbName).filter(Boolean).join(", "):t.owner||"", content:false, card:null, si:0,
      live:!!t.live, liveBy:t.liveBy||"", link:t.link||"", cat:"k:"+(t.kind||"Other"), catLabel:t.kind||"Other", subs:kbSubs(t), plats:[], hl:!!t.highlight, tags:tnames.map(ktOne).join(""), labels:tnames }); });
  return rows;
}
const kbLate = x => !x.live && !!x.due && x.due < TODAY;
const kbState = x => x.live ? "done" : x.content ? (x.si>0 || x.ref.bst==="prog" ? "prog" : x.ref.bst==="idea" ? "idea" : "todo")
  : ["idea","todo","prog"].includes(x.ref.bst) ? x.ref.bst : (x.ref.bstatus==="prog" || x.subs.some(s=>s.status!=="todo")) ? "prog" : "todo";
const kbPct = x => x.content ? Math.round(x.si/5*100) : x.subs.length ? Math.round(x.subs.filter(s=>s.done).length/x.subs.length*100) : 0;
function kbTags(x){
  return (x.hl?`<span class="kb-tag hl">⭐ Highlight</span>`:"") + x.tags + (x.ref.labels||[]).map(l=>`<span class="kt own" style="--kc:${ktHue(l)}">${esc(l)}</span>`).join("")
    + (x.content ? `<button type="button" class="kb-tag sync kb-send" data-kbsend="${esc(x.id)}" title="Open this card in Content Process (it's the same card)">↗ Send to Content Process</button>`
       : x.plats.filter(p=>!PROCESS_PLATFORMS.includes(p) && p!=="Other").map(p=>`<span class="kb-tag" style="--kc:${ktHue(p)}">${esc(p)}</span>`).join(""));
}
const kbWho = (id, name, ids) => ids && ids.length>1
  ? `<span class="kb-who">${ids.map(i=>avatar(kbName(i)||"?")).join("")}${esc(ids.map(i=>(kbName(i)||"").split(" ")[0]).join(" + "))}</span>`
  : name ? `<span class="kb-who">${avatar(name)}${esc(name)}</span>` : `<span class="kb-who hint">No one yet</span>`;
const kbByLine = x => x.liveBy==="Content Process" ? "Live in Content Process" : "Confirmed by " + x.liveBy;
function kbPass(x){
  if(KBF.who && !x.ownerIds.includes(KBF.who) && !(x.subs||[]).some(s=>s.ownerId===KBF.who)) return false;
  if(KBF.cat){ if(KBF.cat==="content"&&!x.content) return false; if(KBF.cat==="tasks"&&x.content) return false; if(KBF.cat==="hl"&&!x.hl) return false; if(KBF.cat.startsWith("t:")&&!x.labels.includes(KBF.cat.slice(2))) return false; }
  if(KBF.date){ const wk=addDays(TODAY,7);
    if(KBF.date==="today"&&x.due!==TODAY) return false; if(KBF.date==="week"&&!(x.due>=TODAY&&x.due<=wk)) return false;
    if(KBF.date==="late"&&!kbLate(x)) return false; if(KBF.date==="nodate"&&x.due) return false;
    if(/^\d{4}-/.test(KBF.date)&&x.due!==KBF.date) return false; }
  return true;
}
function kbHead(c, rows){
  const n=rows.length, l=rows.filter(x=>x.live).length, late=rows.filter(kbLate).length, prog=rows.filter(x=>kbState(x)==="prog"&&!kbLate(x)).length, w=v=>n?v/n*100:0;
  return `<div class="kb-head"><div><span class="lbl">Campaign board</span><h3 style="font-size:20px;margin:4px 0 2px">${esc(c.details.name||c.name)}</h3>
      <p class="hint" style="max-width:60ch">Every piece from Campaign Details and every task, in one place. YouTube and Instagram pieces are the same cards as in Content Process.</p></div>
    <div class="kb-prog"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><span class="lbl">Went live</span><b class="num">${l}<small> of ${n} live</small></b></div>
      <div class="kb-bar"><i style="width:${w(l)}%;background:var(--good)"></i><i style="width:${w(prog)}%;background:var(--saffron)"></i><i style="width:${w(late)}%;background:var(--crit)"></i></div>
      <div class="kb-leg"><span><i class="kb-dot" style="background:var(--good)"></i>${l} live</span><span><i class="kb-dot" style="background:var(--saffron)"></i>${prog} in progress</span>
        <span><i class="kb-dot" style="background:var(--crit)"></i>${late} past deadline</span><span><i class="kb-dot" style="background:var(--line-2)"></i>${n-l-prog-late} not started</span></div></div></div>`;
}
function kbFilters(c, rows){
  const ids=[...new Set(rows.flatMap(x=>[...x.ownerIds,...(x.subs||[]).map(s=>s.ownerId)]).filter(Boolean))];
  const days=[...new Set(rows.map(x=>x.due).filter(Boolean))].sort();
  const cats=[...new Set(rows.flatMap(x=>x.labels))].sort();
  return `<div class="kb-f">
    <select class="kb-sel ${KBF.who?"on":""}" id="kbWho" aria-label="By person"><option value="">Everyone</option>${ids.map(id=>`<option value="${esc(id)}" ${KBF.who===id?"selected":""}>${esc(kbName(id)||"Someone")}</option>`).join("")}</select>
    <select class="kb-sel ${KBF.date?"on":""}" id="kbDate" aria-label="By date"><option value="">Any date</option><option value="today" ${KBF.date==="today"?"selected":""}>Due today</option>
      <option value="week" ${KBF.date==="week"?"selected":""}>Next 7 days</option><option value="late" ${KBF.date==="late"?"selected":""}>Past deadline, not live</option><option value="nodate" ${KBF.date==="nodate"?"selected":""}>No date yet</option>
      <optgroup label="On a day">${days.map(d=>`<option value="${d}" ${KBF.date===d?"selected":""}>${dmy(d)}</option>`).join("")}</optgroup></select>
    <select class="kb-sel ${KBF.cat?"on":""}" id="kbCat" aria-label="By category"><option value="">Every category</option><option value="content" ${KBF.cat==="content"?"selected":""}>All YouTube / Instagram content</option><option value="tasks" ${KBF.cat==="tasks"?"selected":""}>Everything else</option>
      <optgroup label="Type">${cats.map(k=>`<option value="t:${esc(k)}" ${KBF.cat==="t:"+k?"selected":""}>${esc(k)}</option>`).join("")}</optgroup>
      <option value="hl" ${KBF.cat==="hl"?"selected":""}>⭐ Highlighted</option></select>
    ${KBF.who||KBF.date||KBF.cat?`<button class="btn sm" id="kbClear">Clear filters</button>`:""}
    <span class="kb-sp"></span>${canPlan()?`<button class="btn pri" id="kbAdd">＋ Create Cards</button>`:""}</div>`;
}
function kbCard(x){
  const st=(x.live?"live":kbState(x))+(kbLate(x)?" late":""), nd=x.subs.filter(s=>s.status==="done").length;
  const sub = (x.content ? `<div class="kb-sub"><span>Content Process: <b>${esc(x.card?CP_STAGES[x.si][1]:"not there yet")}</b></span><span class="mb"><i style="width:${kbPct(x)}%"></i></span></div>` : "")
    + (x.subs.length || !x.content ? `<div class="kb-sub"><span>${nd}/${x.subs.length} sub tasks</span><span class="mb"><i style="width:${x.subs.length?Math.round(nd/x.subs.length*100):0}%"></i></span></div>` : "");
  return `<div role="button" tabindex="0" class="kb-it ${st} ${x.hl?"hl":""}" data-kb="${esc(x.id)}">${canPlan()&&canDelWork()?`<button type="button" class="kb-del" data-kbdel="${esc(x.id)}" title="Delete this card" aria-label="Delete ${esc(x.title)}">🗑</button>`:""}<span class="kb-t">${esc(x.title)}</span><span class="kb-m">${kbTags(x)}</span>${x.live?"":sub}
    <span class="kb-m">${kbWho(x.ownerId,x.owner,x.ownerIds)}<span class="kb-sp"></span>${x.live?`<span class="kb-by">✓ ${esc(kbByLine(x))}</span>`
      :x.due?`<span class="kb-due ${kbLate(x)?"late":""}">${kbLate(x)?"⏰ was due "+dmy(x.due):"due "+dmy(x.due)}</span>`:`<span class="kb-due">no date</span>`}</span>
    ${!x.live && x.ownerIds.length && canPlan() ? `<span class="kb-m"><button type="button" class="kb-nt" data-kbnotify="${esc(x.id)}" title="Send ${esc(x.owner)} a 🔔 and an email about this card">🔔 Notify ${esc(x.ownerIds.map(i=>(kbName(i)||"").split(" ")[0]).join(" + "))}</button></span>` : ""}</div>`;
}
function boardPane(c){
  const rows=kbRows(c), list=rows.filter(kbPass), pl=canPlan(), cols=kbCols(c);
  return kbHead(c, rows) + kbFilters(c, rows) + (pl ? `<p class="hint" style="margin:-4px 0 10px">✋ Drag a card to another column to change its status (Done = ✓ Published) · drag a column by its name to move it · ✎ renames it.</p>` : "")
    + `<div class="kb-board kb-board4" style="grid-template-columns:repeat(${cols.length},minmax(220px,1fr))">${cols.map(([k,l],i)=>{ const xs=list.filter(x=>kbState(x)===k);
      return `<div class="kb-col ${k}" data-kbdrop="${k}"><div class="kb-col-h ${pl?"kb-colh":""}" ${pl?`draggable="true" data-kbcolh="${k}" title="Drag to move this status · double-click to rename"`:""}><h4>${pl?`<span class="kb-grip" aria-hidden="true">⠿</span>`:""}${esc(l)}${k==="done"?' <span style="color:var(--good)">✓</span>':""}${pl?`<button type="button" class="kb-ren" data-kbren="${k}" title="Rename this status" aria-label="Rename ${esc(l)}">✎</button>`:""}</h4>
          <span style="display:flex;gap:2px;align-items:center">${pl?`<span class="kb-mv"><button type="button" data-kbmv="${k}|-1" ${i===0?"disabled":""} aria-label="Move ${esc(l)} left">‹</button><button type="button" data-kbmv="${k}|1" ${i===cols.length-1?"disabled":""} aria-label="Move ${esc(l)} right">›</button></span>`:""}<span class="n">${xs.length}</span></span></div>
        ${xs.map(kbCard).join("")}${pl?`<button type="button" class="kb-addc" data-kbaddc="${k}">＋ Add card</button>`:xs.length?"":`<p class="hint" style="padding:6px;margin:0">Nothing here.</p>`}</div>`; }).join("")}</div>`;
}
function kbRenameCol(c, id){ const cur=kbColName(c,id), n=(prompt("Rename this status", cur)||"").trim().slice(0,30); if(!n||n===cur) return;
  c.boardNames=Object.assign({}, c.boardNames||{}, { [id]:n }); save(); toast("Renamed to "+n); }
function kbMoveCol(c, id, beforeOrDir){ const ids=kbCols(c).map(x=>x[0]);
  if(typeof beforeOrDir==="number"){ const i=ids.indexOf(id), j=i+beforeOrDir; if(j<0||j>=ids.length) return; [ids[i],ids[j]]=[ids[j],ids[i]]; c.boardOrder=ids; }
  else { const from=ids.indexOf(id), to=ids.indexOf(beforeOrDir); if(from<0||to<0||from===to) return; ids.splice(from,1); ids.splice(to,0,id); c.boardOrder=ids; }
  save(); toast("Status moved"); }
function rolesPane(c){
  const rows=kbRows(c), ids=[...new Set(rows.flatMap(x=>[...x.ownerIds,...(x.subs||[]).map(s=>s.ownerId)]).filter(Boolean))];
  const lead=OPT.leadOf?OPT.leadOf(c):"", d=c.details;
  return kbHead(c, rows) + `<div class="kb-plan"><div><span class="lbl">What we're doing</span><b>${esc(d.name||c.name)}</b><p>${esc(d.tagline||offerLine(c)||"Set the offer in Campaign Details.")}</p></div>
      <div><span class="lbl">What I expect</span><b>${esc(d.goal||"Every piece live by its deadline")}</b><p>Every piece live by its date, with the link on the card. If one slips, its owner confirms or gives a new date the next day.</p></div>
      <div><span class="lbl">Who does what</span><b>YouTube / Instagram pieces go to Aditya first</b><p>Whoever a card is given to shows under their name below, here and in Content Process.</p>
        <p style="margin-top:8px">Told when something is published: ${canEdit()?`<select id="kbLead" class="kb-sel">${kbPeople().map(p=>`<option value="${esc(p.id)}" ${lead===p.id?"selected":""}>${esc(p.name)}</option>`).join("")}</select>`:`<b>${esc(kbName(lead)||"—")}</b>`}</p></div></div>
    <div class="kb-roles">${ids.map(id=>{ const name=kbName(id)||"Someone", role=(kbPeople().find(p=>p.id===id)||{}).role||"", mine=rows.filter(x=>x.ownerIds.includes(id)), subs=rows.flatMap(x=>(x.subs||[]).filter(s=>s.ownerId===id).map(s=>({s,x}))), l=mine.filter(x=>x.live).length, late=mine.filter(kbLate).length;
      return `<div class="kb-role"><div class="kb-role-h">${avatar(name)}<div><b>${esc(name)}</b><span class="hint">${esc(role)}</span></div></div>
        <div class="kb-rp"><span class="num">${l}/${mine.length} live</span><span class="kb-bar"><i style="width:${mine.length?l/mine.length*100:0}%;background:var(--good)"></i></span>${late?`<span class="kb-tag late">${late} past deadline</span>`:""}</div>
        <div style="display:grid;gap:3px">${mine.map(x=>`<button type="button" class="kb-rl" data-kb="${esc(x.id)}"><span>${x.live?"✅":kbLate(x)?"⏰":"▫️"} ${esc(x.title)}</span><span class="kb-due">${x.due?dmy(x.due):""}</span></button>`).join("")||`<span class="hint">No cards of their own.</span>`}</div>
        ${subs.length?`<div><span class="lbl">Sub tasks</span>${subs.map(({s,x})=>`<button type="button" class="kb-rl" data-kb="${esc(x.id)}"><span>${s.status==="done"?"✅":subLate(s)?"⏰":s.status==="prog"?"🟡":"▫️"} ${esc(s.t)}</span><span class="kb-due">${esc(x.title.slice(0,24))}</span></button>`).join("")}</div>`:""}</div>`; }).join("")
      || `<p class="hint">Nobody has a piece or task yet.</p>`}</div>`;
}
function remindersPane(c){
  const rows=kbRows(c), next=rows.filter(x=>!x.live&&x.due&&x.due>=TODAY).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,6);
  if(KBREMFOR!==c.id && OPT.reminders){ KBREMFOR=c.id; KBREM=null; OPT.reminders(c).then(r=>{ KBREM=r||[]; if(CTAB==="reminders") draw(); }).catch(()=>{ KBREM=[]; if(CTAB==="reminders") draw(); }); }
  const rs=(KBREM||[]).map(r=>{ const [pid,sid]=String(r.item_id).split("~"), x=rows.find(y=>y.id===pid);
    const sub = sid && x ? x.subs.find(s=>s.id===sid) : null; return { r, x, sub }; });
  return kbHead(c, rows) + `<div class="kb-rules">
      <div class="kb-rule"><b>📅 On the deadline day</b>At 10 AM the owner of every card and sub task due that day gets a 🔔 and an email: “this is due today”.</div>
      <div class="kb-rule"><b>⏰ The morning after a deadline</b>If a card hasn't moved to Live, its owner gets a 🔔 “This card's status isn't updated” and an email, with a <b>✓ Published</b> button.</div>
      <div class="kb-rule"><b>✓ When they press Published</b>The card turns green here (and Live in Content Process), shows who confirmed it, and ${esc(kbName(OPT.leadOf?OPT.leadOf(c):"")||"the campaign lead")} gets a 🔔 and an email.</div>
      <div class="kb-rule"><b>↔ If Content Process moves it to Live</b>Nobody has to confirm; the reminder closes by itself the next morning.</div></div>
    <div class="kb-tbl"><div class="kb-tr h"><span>Card</span><span>Reminder went to</span><span>Sent</span><span>Status</span></div>
      ${KBREM==null?`<div class="kb-tr"><span class="hint" style="grid-column:1/-1">Loading reminders…</span></div>`:rs.map(({r,x,sub})=>{ const live = sub ? sub.status==="done" : x&&x.live;
        const how = String(r.kind||"").startsWith("nudge") ? "🔔 Notify" : r.kind==="due" ? "📅 Due today" : "⏰ Past deadline";
        return `<div class="kb-tr"><span style="min-width:0">${x?`<button type="button" class="lnk" data-kb="${esc(x.id)}">${esc(sub?sub.t:x.title)}</button>${sub?`<span class="hint"> · in “${esc(x.title)}”</span>`:""}`:`<b>${esc(r.title)}</b>`}<div class="kb-m" style="margin-top:3px">${x?kbTags(x):""}<span class="kb-due">${sub?"sub task · ":""}due ${dmy(r.due)}</span></div></span>
          <span>${kbWho(r.to_user, kbName(r.to_user)||r.to_name||"")}</span><span class="kb-due">${how} · ${dmy(String(r.sent_at||"").slice(0,10))} · 🔔 + email</span>
          <span>${r.status==="done"||live?`<span class="kb-by">✓ ${esc(r.how||(sub?"Done":x?kbByLine(x):"Done"))}</span>`:String(r.kind||"").startsWith("nudge")?`<span class="kb-tag">Sent</span>`:`<span class="kb-tag late">Waiting for ${esc(kbName(r.to_user)||"them")}</span>`}</span></div>`; }).join("")
        || `<div class="kb-tr"><span class="hint" style="grid-column:1/-1">No reminders yet: nothing has passed its deadline without going live.</span></div>`}</div>
    <h3 style="font-size:16px;margin:18px 0 10px">Next deadlines</h3>
    ${next.map(x=>`<div class="kb-next"><span>🗓</span><div><b>${esc(x.title)}</b><p class="hint" style="margin:0">Due ${dmy(x.due)} · ${esc(x.owner||"nobody yet")} gets a reminder on ${dmy(addDays(x.due,1))} if it isn't live by then</p></div></div>`).join("")||`<p class="hint">No upcoming deadlines.</p>`}`;
}
function wireBoard(c){
  const B=$("#body");
  const rows0 = kbRows(c);
  B.querySelectorAll(".kb-board [data-kb]").forEach(el=>{ const x=rows0.find(y=>y.id===el.dataset.kb); if(!x || !kbCanTouch(x)) return;
    el.dataset.drag="1";   // ✋ drag a card to another column
    pointerDrag(el, { zone:"[data-kbdrop]", ignore:"button,a,input,select",
      onTap: ()=>kbOpen(c, x.id), onDrop: z=>kbMove(c, x, z.dataset.kbdrop), onMiss: ()=>{} }); });
  B.querySelectorAll("[data-kb]").forEach(b=>{ if(!b.dataset.drag) b.onclick=()=>kbOpen(c, b.dataset.kb);
    if(b.tagName!=="BUTTON") b.onkeydown=e=>{ if((e.key==="Enter"||e.key===" ") && e.target===b){ e.preventDefault(); kbOpen(c, b.dataset.kb); } }; });
  B.querySelectorAll("[data-kbdel]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const x=kbRows(c).find(y=>y.id===b.dataset.kbdel); if(!x) return;
    if(x.src==="piece"){ kbDeletePiece(c, x); return; }
    if(!confirm(`Delete “${x.title}”?`)) return; const i=c.tasks.indexOf(x.ref); if(i<0) return; const gone=c.tasks.splice(i,1)[0]; if(KBOPEN===x.id) kbClose(); save();
    toastUndo(`“${x.title}” deleted`, ()=>{ c.tasks.splice(i,0,gone); save(); }); });
  B.querySelectorAll("[data-kbsend]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); kbSend(c, b.dataset.kbsend); });
  B.querySelectorAll("[data-kbnotify]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const x=kbRows(c).find(y=>y.id===b.dataset.kbnotify); if(x) kbNotify(c, x, null, b); });
  [["#kbWho","who"],["#kbDate","date"],["#kbCat","cat"]].forEach(([id,k])=>{ const e=B.querySelector(id); if(e) e.onchange=()=>{ KBF[k]=e.value; draw(); }; });
  const cl=B.querySelector("#kbClear"); if(cl) cl.onclick=()=>{ KBF={who:"",date:"",cat:""}; draw(); };
  const ad=B.querySelector("#kbAdd"); if(ad) ad.onclick=()=>bulkDialog(c);
  B.querySelectorAll("[data-kbaddc]").forEach(b=>b.onclick=()=>bulkDialog(c, b.dataset.kbaddc));
  B.querySelectorAll("[data-kbren]").forEach(b=>{ b.setAttribute("draggable","false"); b.onclick=e=>{ e.stopPropagation(); kbRenameCol(c, b.dataset.kbren); }; });
  B.querySelectorAll("[data-kbmv]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const [id,dir]=b.dataset.kbmv.split("|"); kbMoveCol(c, id, +dir); });
  let colDrag=null;
  B.querySelectorAll("[data-kbcolh]").forEach(h=>{ h.ondblclick=()=>kbRenameCol(c, h.dataset.kbcolh);
    h.addEventListener("dragstart",e=>{ colDrag=h.dataset.kbcolh; h.parentNode.classList.add("coldrag"); e.dataTransfer.effectAllowed="move"; try{ e.dataTransfer.setData("text/plain","col:"+colDrag); }catch(_){ } });
    h.addEventListener("dragend",()=>{ colDrag=null; B.querySelectorAll(".kb-col").forEach(x=>x.classList.remove("coldrag","colover")); }); });
  B.querySelectorAll(".kb-board4 [data-kbdrop]").forEach(col=>{
    col.addEventListener("dragover",e=>{ if(colDrag && colDrag!==col.dataset.kbdrop){ e.preventDefault(); col.classList.add("colover"); } });
    col.addEventListener("dragleave",e=>{ if(!col.contains(e.relatedTarget)) col.classList.remove("colover"); });
    col.addEventListener("drop",e=>{ if(!colDrag) return; e.preventDefault(); col.classList.remove("colover"); const id=colDrag; colDrag=null; kbMoveCol(c, id, col.dataset.kbdrop); }); });
  const ld=B.querySelector("#kbLead"); if(ld) ld.onchange=()=>{ c.lead=ld.value; save(); toast(kbName(ld.value)+" is told when something is published"); };
}
/* 🏷 the card's types, as a multi-select dropdown (the same list as Create Cards) */
function kbTypeVals(x){ if(Array.isArray(x.ref.types)&&x.ref.types.length) return x.ref.types;
  if(x.src==="task"){ const hit=kindChoices().find(([v,l])=>l.replace(/^\S+\s/,"").toLowerCase()===String(x.ref.kind||"").toLowerCase()); return hit?[hit[0]]:[]; }
  return [kindValue(x.ref)]; }
function kbTypePicker(x){ const cur=kbTypeVals(x), ch=kindChoices().filter(([v])=>v!=="other");
  const names=cur.map(v=>(ch.find(o=>o[0]===v)||[,v])[1]);
  return `<div class="kb-tpick"><button type="button" class="kb-tpbtn" aria-haspopup="true" aria-expanded="false">🏷 Types: ${esc(names.join(", ")||"pick")} ▾</button>
    <div class="kb-tppop" hidden role="group" aria-label="Types">${ch.map(([v,l])=>`<label><input type="checkbox" value="${esc(v)}" ${cur.includes(v)?"checked":""}> ${esc(l)}</label>`).join("")}</div></div>`; }
function kbSetTypes(c, x, vals){
  x.ref.types = vals.slice();
  const r = resolveKind(vals[0], "");
  if(x.src==="task") x.ref.kind = r.kind==="other" ? r.kindOther : (ITEM_KINDS[r.kind]||{}).label || x.ref.kind;
  else { x.ref.kind = r.kind; x.ref.kindOther = r.kindOther; }
  save(); toast("Types: "+vals.map(v=>{ const q=resolveKind(v,""); return q.kind==="other"?q.kindOther:(ITEM_KINDS[q.kind]||{}).label; }).join(", "));
}
/* ↗ a YouTube / Instagram card → Content Process (the card is made there now if it isn't yet), and open it */
function kbSend(c, id){ const x=kbRows(c).find(y=>y.id===id); if(!x) return;
  if(OPT.syncNow) try{ OPT.syncNow(c); }catch(_){ }
  kbClose(); if(OPT.goProcess) OPT.goProcess(c); toast(`“${x.title}” is in Content Process`); }
/* 📎 pictures for a card's Details: uploaded (the page's uploadPhoto) and kept as links on the card */
/* a text box that also takes pictures (📎 add, drop or paste): text in x.ref[textKey], picture links in x.ref[imgKey] */
function kbPicBox(x, id, label, textKey, imgKey, ed, ph){ const imgs=x.ref[imgKey]||[];
  return `<div class="kf"><label for="${id}">${esc(label)}</label><div class="kb-picbox" data-pbox="${id}"><textarea id="${id}" ${ed?"":"disabled"} placeholder="${esc(ph)}">${esc(x.ref[textKey]||"")}</textarea>
    <div class="kb-picrow">${imgs.map((u,i)=>`<span class="kb-pic"><a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="${esc(label)} picture ${i+1}" loading="lazy"></a>${ed?`<button type="button" data-picx="${id}|${i}" aria-label="Remove picture ${i+1}">×</button>`:""}</span>`).join("")}
      ${ed?`<label class="kb-picadd">📎 Add picture<input type="file" data-picin="${id}" accept="image/*" multiple hidden></label><span class="hint">or drop / paste a picture here</span>`:""}<span class="hint" data-picst="${id}"></span></div></div></div>`; }
function kbWirePics(x, d, id, textKey, imgKey){
  const ta=d.querySelector("#"+id), box=d.querySelector(`[data-pbox="${id}"]`); if(!ta || !box) return;
  ta.oninput=()=>{ x.ref[textKey]=ta.value; KBDIRTY=true; saveQuiet(); }; ta.onchange=()=>{ x.ref[textKey]=ta.value; KBDIRTY=true; saveQuiet(); };
  if(ta.disabled) return;
  const add=files=>kbAddPics(x, files, d, id, imgKey);
  ta.addEventListener("paste",e=>{ const fs=[...((e.clipboardData&&e.clipboardData.files)||[])].filter(f=>/^image\//.test(f.type)); if(fs.length){ e.preventDefault(); add(fs); } });
  box.querySelectorAll("[data-picx]").forEach(b=>b.onclick=()=>{ x.ref[imgKey].splice(+b.dataset.picx.split("|")[1],1); save(); });
  const pin=box.querySelector("[data-picin]"); if(pin) pin.onchange=()=>{ const fs=[...pin.files]; pin.value=""; if(fs.length) add(fs); };
  const hasF=e=>e.dataTransfer && [...(e.dataTransfer.types||[])].includes("Files");
  box.addEventListener("dragover",e=>{ if(!hasF(e)) return; e.preventDefault(); box.classList.add("dropping"); });
  box.addEventListener("dragleave",e=>{ if(!box.contains(e.relatedTarget)) box.classList.remove("dropping"); });
  box.addEventListener("drop",e=>{ if(!hasF(e)) return; e.preventDefault(); box.classList.remove("dropping"); add(e.dataTransfer.files); });
}
async function kbAddPics(x, files, d, id, imgKey){
  const st=d.querySelector(`[data-picst="${id}"]`), fs=[...files].filter(f=>/^image\//.test(f.type));
  if(!fs.length){ if(st) st.textContent="Only pictures can go here."; return; }
  if(typeof uploadPhoto!=="function"){ if(st) st.textContent="Uploading isn't available here."; return; }
  x.ref[imgKey]=Array.isArray(x.ref[imgKey])?x.ref[imgKey]:[];
  for(const f of fs){ if(st) st.textContent="Uploading…";
    try{ x.ref[imgKey].push(await uploadPhoto(f)); }catch(e){ if(st) st.textContent="Couldn't upload the picture: "+(e.message||e); return; } }
  save();
}
/* 🕘 History for the Activity section: what changed on each card (logged when the campaign is saved) */
const CH = { src:null, m:new Map() };
const chSnap = (c, x) => ({ "Title":x.title, "Status":kbColName(c, kbState(x)), "Assigned to":x.ownerIds.map(kbName).filter(Boolean).join(", "), "Due":x.due||"",
  "Labels":(x.ref.labels||[]).join(", "), "Description":String(x.ref.desc||"").slice(0,600), "Details":String(x.ref.details||"").slice(0,600), "Pictures":String((x.ref.imgs||[]).length+(x.ref.descImgs||[]).length), "Sub tasks":x.subs.map(s=>s.t+" ("+s.status+")").join(" · ").slice(0,600) });
function chBase(c){ CH.src=c; CH.m=new Map(kbRows(c).map(x=>[x.id, chSnap(c,x)])); }
function chDiff(c){
  if(!c || !window.CMT || !CMT.log) return;
  if(CH.src!==c){ chBase(c); return; }
  const ev=[], scope="cs:"+c.id, seen=new Set();
  kbRows(c).forEach(x=>{ seen.add(x.id); const now=chSnap(c,x), old=CH.m.get(x.id), place="camp:"+c.id+":"+x.id, label="card “"+String(x.title).slice(0,80)+"”";
    if(!old) ev.push({ place, scope, place_label:label, field:"created", old_val:"", new_val:x.title });
    else Object.keys(now).forEach(k=>{ if(now[k]!==old[k]) ev.push({ place, scope, place_label:label, field:k, old_val:old[k], new_val:now[k] }); });
    CH.m.set(x.id, now); });
  [...CH.m.keys()].filter(id=>!seen.has(id)).forEach(id=>{ const old=CH.m.get(id); ev.push({ place:"camp:"+c.id+":"+id, scope, place_label:"card “"+String(old.Title||id).slice(0,80)+"”", field:"deleted", old_val:"", new_val:"" }); CH.m.delete(id); });
  if(ev.length) CMT.log(ev.slice(0,200));
}
let KBDIRTY=false;   /* typed in the open card (saved quietly): a full save — board + 🕘 History — when it closes */
function kbClose(){ KBOPEN=null; if(KBDIRTY){ KBDIRTY=false; setTimeout(()=>save(),0); } const d=R&&R.querySelector("#kbDr"); if(d) d.classList.remove("on"); const s=R&&R.querySelector("#kbScrim"); if(s) s.classList.remove("on"); }
const kbCanTouch = x => canPlan() || x.ownerIds.includes(me());
function kbOpen(c, id, keep){
  const x=kbRows(c).find(y=>y.id===id); if(!x){ kbClose(); return; } KBOPEN=id;
  const st=kbLate(x)?"late":kbState(x), d=$("#kbDr"), ed=kbCanTouch(x), pl=canPlan();
  const col = x.live ? "live" : x.content ? (x.si>0?"prog":"todo") : st;
  d.innerHTML=`<div class="kb-dh"><div><span class="lbl">${x.content?"Content piece":"Task · "+esc(x.catLabel)} · ${esc(c.details.name||c.name)}</span><h3>${esc(x.title)}</h3></div><button class="btn sm" id="kbX">Close</button></div>
    ${x.live?`<div class="kb-cf ok"><b>✓ Live</b><p class="hint" style="margin:2px 0 0">${esc(kbByLine(x))}${x.link?` · ${esc(x.link)}`:""}${x.content?" · live here and in Content Process":""}</p></div>`
      :st==="late"?`<div class="kb-cf"><b>⏰ The deadline (${dmy(x.due)}) has passed and it isn't marked live.</b>
        <p class="hint" style="margin:2px 0 0">${esc(x.owner||"Its owner")} gets a 🔔 and an email asking to confirm.</p>${ed?`<input id="kbLink" placeholder="Link or proof (the post URL, Firebase campaign number…)">
        <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn kb-good" id="kbPub">✓ Published</button>${pl||x.ownerId===me()?`<button class="btn" id="kbLater">Not yet: new date</button>`:""}</div>`:""}</div>`:""}
    ${!x.live && (x.ownerId || pl) ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
      ${x.ownerIds.length && pl ? `<button class="btn" id="kbNotify">🔔 Notify ${esc(x.ownerIds.map(i=>(kbName(i)||"").split(" ")[0]).join(" + "))}</button>` : ""}
      ${pl ? `<button class="btn ${x.hl?"pri":""}" id="kbHl">${x.hl?"⭐ Highlighted — remove":"⭐ Highlight this card"}</button>` : ""}</div>` : ""}
    <div class="kf"><label for="kbT">What needs doing</label><input id="kbT" value="${esc(x.ref.title||x.ref.name||"")}" ${ed?"":"disabled"} placeholder="What this card is"></div>
    ${kbPicBox(x, "kbDesc", "Description", "desc", "descImgs", ed, "What this card is about, in a line or two")}
    <p class="kb-rep">✍️ Reporter: <b>${esc(x.ref.by||"—")}</b>${x.ref.at?" · created "+esc(dmy(String(x.ref.at).slice(0,10))):""}</p>
    <div class="kf"><label>Status</label><div class="kb-seg" role="group">${kbCols(c).map(([k,l])=>`<button type="button" data-kbcol="${k}" ${ed?"":"disabled"} class="${kbState(x)===k?"on":""}" aria-pressed="${kbState(x)===k}">${esc(l)}</button>`).join("")}</div></div>
    <div class="kf"><label>Labels</label>${ed?kbTypePicker(x):""}<div class="kb-labs">${x.tags}${(x.ref.labels||[]).map((l,i)=>`<span class="kt own" style="--kc:${ktHue(l)}">${esc(l)}${ed?`<button type="button" data-kblabx="${i}" aria-label="Remove label ${esc(l)}">×</button>`:""}</span>`).join("")}</div>
      ${ed?`<div class="kb-labadd"><input id="kbLab" placeholder="Add a label, e.g. Caption"><button type="button" class="btn sm" id="kbLabAdd">Add</button></div>`:""}</div>
    <div class="kf"><label>Assigned to</label>${pl?`<span class="kb-pp" id="kbOwners">${kbPeople().map(p=>`<button type="button" data-kbown="${esc(p.id)}" class="${x.ownerIds.includes(p.id)?"on":""}" aria-pressed="${x.ownerIds.includes(p.id)}">${avatar(p.name)}${esc(p.name)}</button>`).join("")}</span>
      <p class="hint" style="margin:4px 0 0">Everyone new gets an email and a 🔔.${x.content?" The same on the card in Content Process.":""}</p>`:kbWho(x.ownerId,x.owner,x.ownerIds)}</div>
    <div class="kf" style="max-width:220px"><label for="kbDue2">Due</label><input type="date" id="kbDue2" value="${esc(x.due)}" ${ed?"":"disabled"}></div>
    ${kbPicBox(x, "kbDet", "Details", "details", "imgs", ed, "Anything they need to know — links, the exact wording, a screenshot of what to change…")}
    ${x.content?`<div class="kb-blk"><h4>Content Process</h4>${x.card?`
      <div class="kb-sync"><span class="lbl">Content Process</span><span class="kb-pills">${CP_STAGES.map(([sid,l],i)=>`<button type="button" data-kbcp="${sid}" ${ed?"":"disabled"} class="${i===x.si?(i===5?"livenow":"now"):i<x.si?"done":""}">${l}</button>`).join("")}</span></div>
      <p class="hint" style="margin:6px 0 0">Moving the card on this board moves it there too; <b>Done</b> here is <b>Live</b> there.</p>
      ${OPT.goProcess?`<button class="btn sm" id="kbGo" style="margin-top:8px">Open Content Process →</button>`:""}`
      :`<p class="hint" style="margin:0">The card is being made in Content Process — it appears there the next time someone who plans this campaign opens it.</p>`}</div>`
    :`<div class="kb-blk">${!x.live&&st!=="late"&&ed?`<input id="kbLink" placeholder="Link or proof, once it's out" style="width:100%"><button class="btn kb-good" id="kbPub" style="margin-top:8px">✓ Published</button>`:`<span class="hint">${x.live?"It's live.":""}</span>`}
      ${pl&&x.src==="task"&&canDelWork()?`<div style="margin-top:12px"><button class="btn sm danger" id="kbDel">Delete this task</button></div>`:""}</div>`}
    ${kbSubsBlock(x)}
    ${x.src==="piece" && canEdit() ? `<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" id="kbEdit">✏️ More details</button>${canDelWork()?`<button class="btn sm danger" id="kbDelPiece">🗑 Delete this card</button>`:""}</div>` : ""}
    <div class="kb-savebar">${ed?`<button type="button" class="btn pri" id="kbSave">💾 Save card</button>`:""}<button type="button" class="btn" id="kbClose2">Close</button><span class="hint">Changes also save as you type.</span></div>
    <div data-cmthost></div>`;
  d.classList.add("on"); $("#kbScrim").classList.add("on");
  d.querySelector("#kbX").onclick=kbClose;
  const pub=d.querySelector("#kbPub"); if(pub) pub.onclick=()=>kbPublish(c, x, (d.querySelector("#kbLink")||{}).value||"");
  const later=d.querySelector("#kbLater"); if(later) later.onclick=()=>kbNewDate(c, x);
  d.querySelectorAll("[data-kbown]").forEach(b=>b.onclick=()=>{ const id=b.dataset.kbown, ids=x.ownerIds.includes(id)?x.ownerIds.filter(i=>i!==id):[...x.ownerIds,id]; kbReassign(c, x, ids); });
  const ed2=d.querySelector("#kbEdit"); if(ed2) ed2.onclick=()=>{ const i=c.items.indexOf(x.ref); if(i>=0){ kbClose(); itemDialog(c, i); } };
  const dp=d.querySelector("#kbDelPiece"); if(dp) dp.onclick=()=>kbDeletePiece(c, x);
  const du=d.querySelector("#kbDue"); if(du) du.onchange=()=>{ x.ref.due=du.value; save(); };
  const tp=d.querySelector(".kb-tpick");
  if(tp){ const btn=tp.querySelector(".kb-tpbtn"), pop=tp.querySelector(".kb-tppop");
    btn.onclick=e=>{ e.stopPropagation(); pop.hidden=!pop.hidden; btn.setAttribute("aria-expanded", String(!pop.hidden)); };
    pop.onclick=e=>e.stopPropagation();
    pop.querySelectorAll("input[type=checkbox]").forEach(cb=>cb.onchange=()=>{ const vals=[...pop.querySelectorAll("input:checked")].map(i=>i.value);
      if(!vals.length){ cb.checked=true; toast("A card needs at least one type"); return; }
      kbSetTypes(c, x, vals); });
    d.addEventListener("click",()=>{ if(!pop.hidden){ pop.hidden=true; btn.setAttribute("aria-expanded","false"); } }); }
  const tt=d.querySelector("#kbT"); if(tt){ const put=()=>{ const v=tt.value.trim(); if(!v) return false; if(x.src==="task") x.ref.title=v; else x.ref.name=v; return true; };
    tt.oninput=()=>{ if(put()){ KBDIRTY=true; saveQuiet(); } }; tt.onchange=()=>{ if(!put()) toast("Say what this card is"); }; }
  const d2=d.querySelector("#kbDue2"); if(d2) d2.onchange=()=>{ if(x.src==="task") x.ref.due=d2.value; else x.ref.date=d2.value; save(); };
  const la=d.querySelector("#kbLabAdd"), li=d.querySelector("#kbLab");
  const addLab=()=>{ const v=(li.value||"").trim().slice(0,30); if(!v) return; x.ref.labels=Array.isArray(x.ref.labels)?x.ref.labels:[]; if(!x.ref.labels.some(l=>l.toLowerCase()===v.toLowerCase())) x.ref.labels.push(v); save(); };
  if(la){ la.onclick=addLab; li.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); addLab(); } }; }
  d.querySelectorAll("[data-kblabx]").forEach(b=>b.onclick=()=>{ x.ref.labels.splice(+b.dataset.kblabx,1); save(); });
  kbWirePics(x, d, "kbDesc", "desc", "descImgs"); kbWirePics(x, d, "kbDet", "details", "imgs");
  const cl2=d.querySelector("#kbClose2"); if(cl2) cl2.onclick=kbClose;
  const sv=d.querySelector("#kbSave"); if(sv) sv.onclick=()=>{ const t=d.querySelector("#kbT"), v=t?t.value.trim():"";
    if(t && !v){ toast("Say what this card is"); t.focus(); return; }
    if(t){ if(x.src==="task") x.ref.title=v; else x.ref.name=v; }
    const ds=d.querySelector("#kbDesc"), dt=d.querySelector("#kbDet"); if(ds) x.ref.desc=ds.value; if(dt) x.ref.details=dt.value;
    KBDIRTY=false; kbClose(); save(); toast("💾 Card saved"); };
  { const h=d.querySelector("[data-cmthost]"); if(h && window.CMT && window.cmtCampPlace) try{ CMT.mount(h, cmtCampPlace(c.id, x.id, x.title)); }catch(e){ console.warn("comments", e); } }
  const go=d.querySelector("#kbGo"); if(go) go.onclick=()=>{ kbClose(); OPT.goProcess(c); };
  d.querySelectorAll("[data-kbcp]").forEach(b=>b.onclick=()=>{ const sid=b.dataset.kbcp; if(sid==="published"){ kbPublish(c,x,""); return; }
    if(OPT.setCardStage && OPT.setCardStage(c, x.ref, sid)){ save(); toast(`Content Process → ${CP_STAGES.find(s=>s[0]===sid)[1]}`); } });
  d.querySelectorAll("[data-kbcol]").forEach(b=>b.onclick=()=>kbMove(c, x, b.dataset.kbcol));
  const nt=d.querySelector("#kbNotify"); if(nt) nt.onclick=()=>kbNotify(c, x, null, nt);
  const hl=d.querySelector("#kbHl"); if(hl) hl.onclick=()=>{ x.ref.highlight=!x.ref.highlight; save(); toast(x.ref.highlight?"⭐ Highlighted on the board and the calendar":"Highlight removed"); };
  const subOf = el => x.subs.find(s=>s.id===el.closest("[data-sid]").dataset.sid);
  d.querySelectorAll("[data-kbsst]").forEach(b=>b.onchange=()=>{ const s=subOf(b); s.status=b.value; s.done=b.value==="done"; save(); });
  d.querySelectorAll("[data-kbsubo]").forEach(b=>b.onchange=()=>{ const s=subOf(b); s.ownerId=b.value; save(); });
  d.querySelectorAll("[data-kbsubd]").forEach(b=>b.onchange=()=>{ const s=subOf(b); s.due=b.value; save(); });
  d.querySelectorAll("[data-kbsubn]").forEach(b=>b.onclick=()=>kbNotify(c, x, subOf(b), b));
  d.querySelectorAll("[data-kbsubx]").forEach(b=>b.onclick=()=>{ const s=subOf(b), i=x.subs.indexOf(s); x.subs.splice(i,1); save(); toastUndo(`Sub task “${s.t}” removed`, ()=>{ x.subs.splice(i,0,s); save(); }); });
  const as=d.querySelector("#kbAddSub"); if(as) as.onclick=()=>kbAddSub(c, x);
  const del=d.querySelector("#kbDel"); if(del) del.onclick=()=>{ const i=c.tasks.indexOf(x.ref); if(i<0) return; const gone=c.tasks.splice(i,1)[0]; kbClose(); save(); toastUndo(`“${x.title}” deleted`, ()=>{ c.tasks.splice(i,0,gone); save(); }); };
}
const SUB_ST = [["todo","Not started"],["prog","In progress"],["done","Done"]];
function kbSubsBlock(x){
  const pl=canPlan(), may = s => pl || x.ownerId===me() || s.ownerId===me();
  const nd=x.subs.filter(s=>s.status==="done").length;
  return `<div class="kb-blk"><h4>Sub tasks <span class="hint">${nd} of ${x.subs.length} done</span><span class="kb-sp"></span>${pl?`<button class="btn sm pri" id="kbAddSub">＋ Add Sub Task</button>`:""}</h4>
    ${x.subs.map(s=>{ const m=may(s), late=subLate(s);
      return `<div class="kb-sub2 ${s.status==="done"?"done":""}" data-sid="${esc(s.id)}">
        <span class="kb-sst ${late?"late":s.status}">${late?"⏰ Past deadline":esc((SUB_ST.find(q=>q[0]===s.status)||SUB_ST[0])[1])}</span><span class="stt">${esc(s.t)}</span>
        <span class="ctl">
          ${m?`<select data-kbsst aria-label="Status">${SUB_ST.map(([k,l])=>`<option value="${k}" ${s.status===k?"selected":""}>${l}</option>`).join("")}</select>`:""}
          ${pl?`<select data-kbsubo aria-label="Assignee"><option value="">— who —</option>${kbPeople().map(p=>`<option value="${esc(p.id)}" ${s.ownerId===p.id?"selected":""}>${esc(p.name)}</option>`).join("")}</select>`
            :`<span class="kb-who">${s.ownerId?avatar(kbName(s.ownerId))+esc(kbName(s.ownerId)):"No one yet"}</span>`}
          ${m?`<input type="date" data-kbsubd value="${esc(s.due||"")}" aria-label="Deadline">`:`<span class="kb-due">${s.due?"due "+dmy(s.due):"no date"}</span>`}
          ${pl&&s.ownerId&&s.status!=="done"?`<button class="kb-nt" data-kbsubn>🔔 Notify</button>`:""}
          ${pl&&canDelWork()?`<button class="x" data-kbsubx title="Remove">×</button>`:""}
        </span></div>`; }).join("") || `<p class="hint" style="margin:0">No sub tasks yet.${pl?" Add one for each piece of work, like finding the speaker.":""}</p>`}
    ${x.subs.length?`<p class="hint" style="margin:8px 0 0">On a sub task's deadline day its owner gets a 🔔 and an email, and again the morning after if it isn't done.</p>`:""}</div>`;
}
function kbAddSub(c, x){
  openDialog({ title:"Add a sub task", sub:`A smaller piece of “${x.title}”, with its own owner and deadline.`, okLabel:"Add",
    fields:[ { k:"t", label:"What", ph:"Find the webinar speaker", value:"" },
      { k:"ownerId", label:"Assignee", type:"select", value:x.ownerId||"", opts:[["","— nobody yet —"]].concat(kbPeople().map(p=>[p.id, p.name])) },
      { k:"due", label:"Deadline", type:"date", value:x.due||"" },
      { k:"status", label:"Status", type:"select", value:"todo", opts:SUB_ST } ],
    onSave:(v)=>{ if(!v.t){ toast("Say what the sub task is"); return false; }
      x.subs.push({ id:uid("st"), t:v.t, ownerId:v.ownerId, due:v.due, status:v.status||"todo", done:v.status==="done" }); save();
      toast(`Sub task “${v.t}” added`); } });
}
/* 🔔 Notify: the assignee gets a bell and an email about this card (or one of its sub tasks) right now */
async function kbNotify(c, x, sub, btn){
  const tos = sub ? [sub.ownerId].filter(Boolean) : x.ownerIds; if(!tos.length){ toast("Give it an assignee first"); return; }
  if(!OPT.nudge){ toast("Notifying isn't available here"); return; }
  if(btn) btn.disabled = true;
  try{
    const rs = await Promise.all(tos.map(to=>OPT.nudge(c, { item_id: sub ? x.id+"~"+sub.id : x.id, title: sub ? sub.t : x.title, parent: sub ? x.title : "", due: sub ? (sub.due||"") : x.due, to })));
    const ok = tos.filter((_,i)=>rs[i] && rs[i].ok), bad = rs.find(r=>!(r && r.ok));
    toast(ok.length ? `🔔 ${ok.map(i=>(kbName(i)||"").split(" ")[0]).join(" + ")} notified (bell + email)${bad?" · one failed: "+(bad.error||bad.reason||""):""}` : "Couldn't notify: " + ((bad && (bad.error||bad.reason)) || "try again"));
  }catch(e){ toast("Couldn't notify: " + e.message); }
  if(btn) btn.disabled = false;
}
/* a card dropped on another column */
function kbMove(c, x, col){
  const from = kbState(x); if(col===from) return;
  if(col==="done"){ kbPublish(c, x, ""); return; }
  if(x.content){ const sid = col==="prog" ? (x.si>0 && x.si<5 ? CP_STAGES[x.si][0] : "draft") : "todo";
    if(!(OPT.setCardStage && OPT.setCardStage(c, x.ref, sid))){ toast("Couldn't reach the card in Content Process"); return; }
    x.ref.bst = col; save(); toast(`“${x.title}” → ${kbColName(c,col)} · Content Process → ${CP_STAGES.find(s=>s[0]===sid)[1]}`); return; }
  if(x.live) Object.assign(x.ref, { live:false, liveBy:"", liveAt:"" });
  x.ref.bst = col; x.ref.bstatus = col==="prog" ? "prog" : "todo";
  save(); toast(`“${x.title}” → ${kbColName(c,col)}`);
}
function kbPublish(c, x, link){
  if(x.live) return;
  const who = kbName(me()) || "the team";
  if(x.content){ if(!(OPT.setCardStage && OPT.setCardStage(c, x.ref, "published", { by:who, link }))){ toast("Couldn't reach the card in Content Process"); return; } }
  else Object.assign(x.ref, { live:true, liveBy:who, liveAt:TODAY, link:link||x.ref.link||"" });
  save();
  if(OPT.confirmLive) OPT.confirmLive(c, { id:x.id, title:x.title, by:who, link });
  toast(`Green on the board${x.content?" and Live in Content Process":""} · ${kbName(OPT.leadOf?OPT.leadOf(c):"")||"the campaign lead"} is told`);
}
function kbNewDate(c, x){
  openDialog({ title:"A new date", sub:`When will “${x.title}” go out?`, okLabel:"Save",
    fields:[{ k:"date", label:"New date", type:"date", value:addDays(TODAY,2) }],
    onSave:(v)=>{ if(!v.date){ toast("Pick a date"); return false; }
      if(x.src==="task") x.ref.due=v.date; else x.ref.date=v.date;
      save(); if(OPT.confirmLive) OPT.confirmLive(c, { id:x.id, title:x.title, by:kbName(me())||"", newDate:v.date }); toast("New date: "+dmy(v.date)); } });
}
/* set a card's assignees: the first stays first if still on it; everyone new is told (email + 🔔) */
function kbReassign(c, x, ids){
  ids = [...new Set((Array.isArray(ids)?ids:[ids]).filter(Boolean))];
  const was = assigneesOf(x.ref), first = ids.includes(x.ref.ownerId) ? x.ref.ownerId : (ids[0]||"");
  x.ref.ownerId = first; x.ref.owner = kbName(first);
  x.ref.coOwnerIds = ids.filter(i=>i!==first);
  save();
  ids.filter(i=>!was.includes(i)).forEach(id=>{ if(OPT.notify) OPT.notify(c, x.src==="piece" ? Object.assign({}, x.ref, { ownerId:id, owner:kbName(id) }) : { ownerId:id, owner:kbName(id), name:x.title, kind:"other", kindOther:x.catLabel, date:x.due, platform:"", details:"A task on the campaign board." }); });
  toast(ids.length ? `Assigned to ${ids.map(i=>(kbName(i)||"").split(" ")[0]).join(" + ")}${x.content?" · the same on the card in Content Process":""}` : "No one has it now");
}
/* delete a piece (from the board or a calendar tap), after a quick confirmation; its Content Process card goes too */
function kbDeletePiece(c, x){
  if(!canDelWork()){ toast("You can't delete work in this space"); return; }
  openDialog({ title:`Delete “${x.title}”?`, sub:`It's removed from Campaign Details, the board and the calendar${x.content?", and its card leaves Content Process":""}. You can undo straight after.`, okLabel:"Delete", fields:[],
    onSave:()=>{ const i=c.items.indexOf(x.ref); if(i<0) return;
      const gone=c.items.splice(i,1)[0], card = x.content && OPT.removeCard ? OPT.removeCard(c, gone) : null;
      kbClose(); save();
      toastUndo(`“${x.title}” deleted`, ()=>{ c.items.splice(i,0,gone); if(card && OPT.restoreCard) OPT.restoreCard(c, card); save(); }); } });
}
function kbAddTask(c){
  const ppl=kbPeople(), mine=me();
  openDialog({ title:"Add a task", sub:"Anything for this campaign that isn't a YouTube / Instagram post: a webinar, a banner, a notification…", okLabel:"Add to the board",
    fields:[ { k:"title", label:"What", ph:"Webinar with a CUET topper", value:"" },
      { k:"kind", label:"Kind", type:"select", value:"Webinar", opts:TASK_KINDS.map(k=>[k,k]) },
      { k:"ownerId", label:"Owner", type:"select", value:mine, opts:[["","— nobody yet —"]].concat(ppl.map(p=>[p.id, p.name+(p.role?" · "+p.role:"")])) },
      { k:"due", label:"Deadline", type:"date", value:addDays(TODAY,3) } ],
    onSave:(v)=>{ if(!v.title){ toast("Say what the task is"); return false; }
      const t={ id:uid("kt"), title:v.title, kind:v.kind, ownerId:v.ownerId, owner:kbName(v.ownerId), due:v.due, by:kbName(me())||"", at:new Date().toISOString(),
        subs:(v.kind==="Webinar"?WEBINAR_SUBS:[]).map(s=>({ t:s, ownerId:v.ownerId, done:false })), live:false };
      if(!Array.isArray(c.tasks)) c.tasks=[]; c.tasks.push(t); KBOPEN=t.id; save();
      if(v.ownerId && v.ownerId!==mine && OPT.notify) OPT.notify(c, { ownerId:v.ownerId, owner:t.owner, name:t.title, kind:"other", kindOther:t.kind, date:t.due, platform:"", details:"A task on the campaign board." });
      toast(`“${v.title}” added${v.kind==="Webinar"?" with the usual webinar sub tasks":""}`); } });
}

/* ============================================================ API */
window.CX = {
  openState: ()=>KBOPEN,
  reopen: id=>{ if(!SPACE) return; KBOPEN=id; draw(); },
  tabs: [["details","Campaign Details"],["board","Board"],["calendar","Calendar"],["reminders","Reminders"]],
  normalize: normalize,
  kinds: ITEM_KINDS,
  typeKey: typeKey,
  /* opt: { tab, canEdit() (admin: everything), canPlan() (Team Manager: calendar + assignment), canDelete(), people() → [{id,name,role}], save(space), saveQuiet(space),
            onHeader(space), remove(space), notify(space,item) → Promise<{sent,belled,reason}>,
            sendToProcess(space,item) → {cardId}|{error}, cardExists(space,cardId), goProcess(space),
            socialName(space), setTab(t) } */
  render: function(space, wrap, opt){
    mount();
    OPT = opt || {};
    if(!SPACE || SPACE.id!==space.id){ KBF={who:"",date:"",cat:""}; KBOPEN=null; KBREM=null; KBREMFOR=""; if(R) kbClose(); }
    if(SPACE!==space){ SPACE=space; ASSIGNFILTER="All"; CALMONTH=""; DAYSEL=null; CALFILTER={range:"all",anchor:"",type:[],platform:[],owner:[]}; if(R) closeDialog(); }
    normalize(space);
    CTAB = ["details","board","reminders","calendar"].includes(OPT.tab) ? OPT.tab : OPT.tab==="assign"||OPT.tab==="dash"||OPT.tab==="roles" ? "board" : "details";
    if(HOST.parentNode!==wrap) wrap.appendChild(HOST);
    draw();
  }
};
})();
