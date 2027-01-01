/* =====================================================================
   SOCIAL MEDIA SPACE — Summary · Ideation · Content Process · Schedule
   (Cyberflow team app, tools.dubuddy.in)

   WHAT THIS IS: the whole Social Media space, built from the team's
   "Dubuddy Social Media Space" template (same layout, fonts and colours).
   index.html calls SX.render(space, host) whenever a Social Media space is
   open; everything is drawn inside a shadow root so the template's styles
   and the app's styles never touch each other.

   WHERE THE DATA LIVES:
     * ideas, cards, dropdown lists, Instagram counts, targets, culture line
       -> space.sx, saved with the rest of the team (team_data "cspaces").
     * YouTube subscribers + every video's numbers -> read live from the
       social_snapshots / social_posts tables, which the "sync-social" Edge
       Function fills every morning (supabase/stage7a_social_sync.sql).
     * Instagram is not connected yet: its follower count and post numbers
       are typed in by hand and marked "manual".
   ===================================================================== */
(function(){
"use strict";

/* ------------------------------------------------------------ styles */
const CSS = `
:host{display:block;
  --bg:#FCFBF8; --surface:#FFFFFF; --surface-2:#F6F4EF; --surface-3:#EEF1F7; --surface-4:#FAF8F3;
  --ink:#1A1815; --ink-2:#56514A; --ink-3:#8C867C;
  --line:#E6E1D8; --line-2:#D2CCC0;
  --accent:#D4541E; --accent-ink:#A83E12; --accent-soft:#FBEBE2;
  --good:#17784F; --good-soft:#E4F2EA; --warn:#8F5E00; --warn-soft:#FBF0DA; --crit:#AE2318; --crit-soft:#FBE8E5;
  --c1:#C8511B; --c2:#0094A6; --c3:#6246D4; --c4:#9A7C00;
  --note:#FBF0C4; --note-line:#E8D98A; --note-ink:#4A3A10; --note-lbl:#8A6E1E;
  --sans:"Figtree",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,monospace;
  --hand:var(--sans);   /* was a handwriting font (Caveat); everything uses the normal font now */
  --r:10px; --r-s:7px;
  color-scheme:light;
}
*{box-sizing:border-box}
[hidden]{display:none!important}
.kcard.hot{border-color:color-mix(in srgb,var(--accent) 45%,var(--line))}
.hotbar{font-family:var(--mono);font-size:9.5px;letter-spacing:.04em;background:var(--accent-soft);color:var(--accent-ink);border-radius:4px;padding:3px 7px;margin-bottom:8px;font-weight:600;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sxroot{color:var(--ink);font-family:var(--sans);font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased;text-align:left}
h1,h2,h3,h4,h5,h6{margin:0;text-wrap:balance;font-weight:700;letter-spacing:-.018em}
p{margin:0}
button{font:inherit;color:inherit;cursor:pointer;background:none;border:none;padding:0}
input,select,textarea{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}
a{color:inherit}
.lbl{font-family:var(--mono);font-size:10.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--ink-3);font-weight:500}
.num{font-variant-numeric:tabular-nums}

.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.sec{margin-bottom:26px}
.sec-h{display:flex;align-items:baseline;gap:10px;margin-bottom:11px;flex-wrap:wrap}
.sec-h h3{font-size:16px}
.hint{font-size:12px;color:var(--ink-3)}
.chip{font-family:var(--mono);font-size:11px;border:1px solid var(--line-2);border-radius:999px;padding:4px 10px;color:var(--ink-2);background:var(--surface)}
.chip.on{background:var(--accent);border-color:var(--accent);color:#fff}
.tag{font-family:var(--mono);font-size:10.5px;padding:2.5px 8px;border-radius:999px;background:var(--accent-soft);color:var(--accent-ink);font-weight:500;white-space:nowrap}
.plat{font-family:var(--mono);font-size:10.5px;font-weight:600;padding:2.5px 7px;border-radius:5px;white-space:nowrap}
.badge{font-family:var(--mono);font-size:10px;letter-spacing:.05em;padding:3px 8px;border-radius:5px;font-weight:600;display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.badge.good{background:var(--good-soft);color:var(--good)} .badge.warn{background:var(--warn-soft);color:var(--warn)}
.badge.crit{background:var(--crit-soft);color:var(--crit)} .badge.mute{background:var(--surface-2);color:var(--ink-3)}
.btn{border:1px solid var(--line-2);background:var(--surface);border-radius:var(--r-s);padding:7px 13px;font-size:12.5px;font-weight:600;color:var(--ink-2)}
.btn:hover{border-color:var(--ink-3)}
.btn.pri{background:var(--accent);border-color:var(--accent);color:#fff}
.btn:disabled{opacity:.42;cursor:not-allowed}
.btn.sm{padding:4px 9px;font-size:11.5px}
.btn.danger{color:var(--crit);border-color:color-mix(in srgb,var(--crit) 40%,var(--line-2))}

.apibar{display:flex;gap:11px;align-items:flex-start;background:var(--warn-soft);border:1px solid color-mix(in srgb,var(--warn) 32%,transparent);border-radius:var(--r);padding:12px 14px;margin-bottom:20px}
.apibar .ic{font-family:var(--mono);font-size:11px;font-weight:600;color:var(--warn);border:1.5px solid var(--warn);border-radius:5px;padding:2px 6px;flex-shrink:0;margin-top:1px}
.apibar p{margin:0;font-size:12.5px;color:var(--ink-2);line-height:1.55;flex:1;min-width:0}
.apibar b{color:var(--ink)}
.apibar.live{background:var(--good-soft);border-color:color-mix(in srgb,var(--good) 30%,transparent)}
.apibar.live .ic{color:var(--good);border-color:var(--good)}
.apibar.bad{background:var(--crit-soft);border-color:color-mix(in srgb,var(--crit) 30%,transparent)}
.apibar.bad .ic{color:var(--crit);border-color:var(--crit)}

.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));gap:11px}
.tile{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:13px 14px;min-width:0}
.tile .k{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:7px}
.tile .v{font-size:27px;font-weight:700;letter-spacing:-.035em;line-height:1.08;font-variant-numeric:tabular-nums}
.tile .v small{font-size:14px;font-weight:600;color:var(--ink-3);letter-spacing:0}
.tile .d{font-size:11.5px;color:var(--ink-3);margin-top:5px;line-height:1.4}
.tile[data-tile]{cursor:pointer;transition:border-color .12s,box-shadow .12s}
.tile[data-tile]:hover{border-color:var(--ink-3)}
.tile.open{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.tile .more{font-family:var(--mono);font-size:10px;letter-spacing:.06em;color:var(--ink-3);margin-top:8px;text-transform:uppercase}
.tile.open .more{color:var(--accent)}
.tdetail{grid-column:1/-1;background:var(--surface);border:1px solid var(--accent);box-shadow:0 0 0 1px var(--accent);border-radius:var(--r);padding:16px 18px}
.tdetail .dh{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:12px;flex-wrap:wrap}
.tdetail .dh h4{font-size:15px}
.dstats{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:9px;margin-bottom:16px}
.dstats div{background:var(--surface-4);border:1px solid var(--line);border-radius:var(--r-s);padding:9px 11px;min-width:0}
.dstats b{display:block;font-size:19px;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1.2;margin-top:2px}
.dstats small{display:block;font-size:11px;color:var(--ink-3);line-height:1.35}
.dgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:18px;margin-bottom:16px}
.dblock .lbl{display:block;margin-bottom:7px}
.hbar{display:grid;grid-template-columns:minmax(70px,120px) 1fr auto;gap:9px;align-items:center;font-size:12px;padding:3px 0}
.hbar .hl{color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hbar .ht{height:10px;background:var(--surface-2);border-radius:999px;overflow:hidden}
.hbar .ht i{display:block;height:100%;border-radius:999px;min-width:2px}
.hbar .hv{font-family:var(--mono);font-size:11.5px;color:var(--ink-2);white-space:nowrap}
table.mini{min-width:640px}
table.mini td{padding:8px 10px;font-size:12.5px}
table.mini th{padding:8px 10px}

.okrs{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:13px}
.okr{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:15px 16px}
.okr-top{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;margin-bottom:10px}
.okr-v{font-size:25px;font-weight:700;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.okr-t{font-size:12px;color:var(--ink-3);font-family:var(--mono)}
.meter{height:9px;background:var(--surface-2);border-radius:999px;overflow:hidden;border:1px solid var(--line)}
.meter i{display:block;height:100%;border-radius:999px}
.okr-foot{display:flex;justify-content:space-between;gap:8px;margin-top:8px;font-size:11.5px;color:var(--ink-3);flex-wrap:wrap}
.okr-v small{font-size:15px;font-weight:600;color:var(--ink-3);letter-spacing:-.01em}
.okr-more{margin-top:12px;border-top:1px solid var(--line);padding-top:9px}
.okr-more>button{font-family:var(--mono);font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);display:flex;gap:6px;align-items:center;width:100%}
.okr-more>button:hover,.okr-more.open>button{color:var(--accent)}
.goal{padding:9px 0 2px}
.goal+.goal{border-top:1px dashed var(--line)}
.goal .gt{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;margin-bottom:5px;align-items:baseline}
.goal .gt b{font-variant-numeric:tabular-nums}
.goal .gt span{color:var(--ink-2)}
.goal .meter{height:7px}
.goal .gf{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:var(--ink-3);margin-top:4px}
.cpair{display:grid;grid-template-columns:1fr 1fr auto;gap:8px;width:100%;text-align:left;font-size:12px;padding:7px 8px;border:1px solid var(--line);border-radius:var(--r-s);background:var(--surface);margin-bottom:6px;align-items:center}
.cpair:hover{border-color:var(--accent)}
.cpair span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmpt td.win{color:var(--good);font-weight:700}
.geo-bar{cursor:pointer;border-radius:8px;padding:3px 6px;margin:0 -6px}
.geo-bar:hover{background:var(--surface-2)}
.geo-bar.on{background:var(--surface-2);outline:1px solid var(--line-2)}
.geo-bar.on .hl{color:var(--ink);font-weight:600}
.geo-note{font-size:12px;color:var(--ink-3);margin:10px 0 0;line-height:1.5}
.platsw{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:16px}
.sumbar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(6px);padding:10px 0;margin:-10px 0 2px;border-bottom:1px solid var(--line)}
.sumbar .platsw{margin:0;background:var(--surface-2);border-radius:999px;padding:3px;gap:2px}
.sumbar .platsw button{border:none;background:none;padding:7px 14px;font-size:13px}
.sumbar .platsw button.on{background:var(--ink);color:var(--bg)}
.rangebar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rangebar select{border:1px solid var(--line-2);border-radius:999px;padding:7px 12px;background:var(--surface);font-size:13px;font-weight:600;color:var(--ink-2)}
.dfield{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line-2);border-radius:var(--r-s);padding:3px 4px 3px 9px;background:var(--surface)}
.dfield span{font-family:var(--mono);font-size:10px;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)}
.dfield input{border:none;background:none;font-size:12.5px;padding:3px 2px;color:var(--ink)}
.rangeline{font-size:12.5px;color:var(--ink-3);margin:10px 0 14px}.rangeline b{color:var(--ink)}
.btn.dark{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.btn.dark.pulse{background:var(--accent);border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 25%,transparent)}
.month .sec-h select{border:1px solid var(--line-2);border-radius:999px;padding:5px 11px;background:var(--surface);font-size:13px;font-weight:600;color:var(--ink)}
.mgrid{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:12px;align-items:stretch}
.mtiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;align-content:start}
.mt{position:relative;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:11px 13px;overflow:hidden;min-width:0}
.mt>i{position:absolute;left:0;top:0;bottom:0;width:3px}
.mt b{display:block;font-size:22px;letter-spacing:-.025em;line-height:1.15;margin:3px 0 2px;font-variant-numeric:tabular-nums}
.mt.big b{font-size:28px}
.mt small{display:block;font-size:11px;color:var(--ink-3);margin-top:3px;line-height:1.35}
.secband{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;border-top:2px solid var(--ink);padding-top:12px;margin:6px 0 14px}.secband b{font-size:16px}
.okr2-h{display:flex;align-items:center;gap:8px}
.okr2-row{display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;margin:12px 0 12px}
.okr2-row>div{min-width:0}.okr2-row .lbl{display:block;margin-bottom:3px}
.okr2-row b{font-size:26px;letter-spacing:-.025em;font-variant-numeric:tabular-nums;line-height:1.1}
.okr2-arrow{color:var(--ink-3);font-size:20px;padding-bottom:3px}
.okr2-ch{margin-left:auto;text-align:right}.okr2-ch.up b{color:var(--good)}.okr2-ch.dn b{color:var(--crit)}
.okr2-m{position:relative}.okr2-m u{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink-2);border-radius:2px}
.fmtnums>.na{opacity:.6}
.pquick{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.catag{display:inline-block;font-family:var(--mono);font-size:10px;font-weight:600;padding:1.5px 7px;border-radius:99px;background:var(--surface-2);color:var(--ink-2);border:1px solid var(--line);vertical-align:1px;margin-left:4px}
.okr-top-bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.okr-top-bar .platsw{margin:0}.okr-top-bar .platsw button{gap:8px}.okr-top-bar .av{width:20px;height:20px;font-size:10px}
.okr-top-bar select{margin-left:auto;border:1px solid var(--line-2);border-radius:999px;padding:7px 12px;background:var(--surface);font-weight:600}
.okr-hero{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px 18px;margin-bottom:14px}
.okr-hero>div:first-child{display:flex;gap:14px;align-items:center}.okr-hero .av{width:44px;height:44px;font-size:18px}
.okr-hero h2{font-size:21px;margin:2px 0}
.okr-score{text-align:right}.okr-score b{display:block;font-size:34px;letter-spacing:-.03em;line-height:1}.okr-score small{font-size:16px;color:var(--ink-3)}
.okkrs{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.okkr{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:14px 16px;border-top:3px solid var(--line-2)}
.okkr.st-done{border-top-color:var(--good)}.okkr.st-ok{border-top-color:var(--c2)}.okkr.st-behind{border-top-color:var(--warn)}.okkr.st-miss{border-top-color:var(--crit)}
.okkr-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.okkr-h b{font-size:14px}
.okkr-st{margin-left:auto;font-family:var(--mono);font-size:10.5px;font-weight:600;padding:2px 8px;border-radius:5px;background:var(--surface-2);color:var(--ink-2)}
.okkr.st-done .okkr-st{background:var(--good-soft);color:var(--good)}.okkr.st-behind .okkr-st{background:var(--warn-soft);color:var(--warn)}.okkr.st-miss .okkr-st{background:var(--crit-soft);color:var(--crit)}
.okkr-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0 10px}
.okkr-nums b{display:block;font-size:24px;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1.15}.okkr-nums small{font-size:11px;color:var(--ink-3)}
.okkr-m{position:relative}.okkr-m u{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink-2)}
.okkr-sub{font-size:12px;color:var(--ink-2);margin:8px 0 0}.okkr-sub .up{color:var(--good)}.okkr-sub .dn{color:var(--crit)}
.okr-dates{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:10px 12px;margin-bottom:14px}
.okr-dates select{border:1px solid var(--line-2);border-radius:999px;padding:7px 12px;background:var(--surface);font-weight:600}
.ob2{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);margin-bottom:14px;overflow:hidden}
.ob2-h{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:14px 18px 8px;border-top:3px solid var(--accent)}
.ob2-h h3{font-size:17px;margin-top:3px}.ob2-pct{text-align:right}.ob2-pct b{display:block;font-size:26px;letter-spacing:-.03em;line-height:1}
.ob2-tot{display:grid;grid-template-columns:auto minmax(120px,1fr) auto;gap:12px;align-items:center;padding:4px 18px 12px;font-size:13px;color:var(--ink-2)}
.kr2s{border-top:1px solid var(--line)}
.kr2{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,300px);gap:16px;padding:12px 18px;border-top:1px solid var(--line);align-items:center}
.kr2:first-child{border-top:none}
.kr2-l{display:flex;gap:10px;align-items:flex-start}.kr2-n{font-family:var(--mono);font-size:11px;color:var(--ink-3);padding-top:2px;min-width:30px}
.kr2-t{font-weight:600;font-size:13.5px;line-height:1.4}.kr2-m{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px}
.kr2-r{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:center}
.kr2-v{font-size:18px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}.kr2-v span{font-size:12.5px;color:var(--ink-3);font-weight:500}
.kr2-r .meter{height:7px}.kr2-r .meter i{background:var(--warn)}.kr2.st-done .meter i{background:var(--good)}.kr2.st-miss .meter i{background:var(--crit)}
.kr2-p{font-family:var(--mono);font-size:11px;color:var(--ink-3);white-space:nowrap}.kr2.st-done .kr2-p{color:var(--good);font-weight:600}
.kr-upd{grid-column:1/-1;display:flex;gap:6px;justify-content:flex-end}.kr-upd input{width:64px;border:1px solid var(--line-2);border-radius:var(--r-s);padding:3px 6px}
.ed-ob{border:1px solid var(--line);border-radius:var(--r-s);padding:10px;margin:10px 0;background:var(--surface-4)}
.ed-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px}.ed-row.kr{padding-left:8px}
.ed-row input,.ed-row select{border:1px solid var(--line-2);border-radius:var(--r-s);padding:5px 8px;background:var(--surface);font-size:12.5px}
.ed-row .ed-t{flex:1;min-width:220px}.ed-row .x{border:none;background:none;font-size:16px;color:var(--ink-3)}
.mailp{margin-top:22px}.mailp-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:12px}
.mailp h4{margin-bottom:8px}.mrow{display:grid!important;grid-template-columns:auto 1fr auto;gap:10px;align-items:start;padding:8px 0;border-top:1px solid var(--line)}
.mrow small{display:block;color:var(--ink-3);font-size:12px}
.mailp textarea,.mailp input:not([type=checkbox]){width:100%;border:1px solid var(--line-2);border-radius:var(--r-s);padding:8px 10px;font:inherit}
.mailframe{width:100%;height:70vh;border:1px solid var(--line);border-radius:var(--r-s);background:#fff}
@media (max-width:700px){.kr2{grid-template-columns:1fr}}
.okr-foot2{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:14px}
.okr-edit{margin-top:14px}.okr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;margin:10px 0}
.okr-grid .fld span{display:block;font-size:12px;color:var(--ink-2);margin-bottom:4px}.okr-grid input{width:100%;border:1px solid var(--line-2);border-radius:var(--r-s);padding:7px 9px}
.ktag{display:inline-block;font-family:var(--mono);font-size:10.5px;font-weight:600;padding:2.5px 7px;border-radius:5px;white-space:nowrap;margin:1px 4px 1px 0;
  background:color-mix(in srgb,var(--kc) 14%,transparent);color:var(--kc);border:1px solid color-mix(in srgb,var(--kc) 30%,transparent)}
.ktag.faded{opacity:.55}
.ktags{display:inline-flex;flex-wrap:wrap;gap:2px}
.evt .ktags{display:flex;margin-top:3px}.evt .ktag{font-size:9px;padding:1px 4px}
.publink .pl-row{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid var(--line)}
.publink .pl-row:first-of-type{border-top:none}
.publink .pl-url{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;color:var(--ink-2)}
.hbar .hl .tag{font-size:9.5px;padding:1.5px 6px;margin-right:2px}
.dblock.tagged .hbar{grid-template-columns:minmax(120px,260px) 1fr auto}
.okr-lite .okr-v{margin:4px 0 10px}.okr-lite .okr-foot{margin-top:8px}.stalec{color:var(--crit)}
@media (max-width:900px){.mgrid{grid-template-columns:1fr}}
.syncbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.syncbar .hint{flex:1;min-width:180px}
.spill{display:inline-flex;align-items:center;gap:7px;font-size:12px;border:1px solid var(--line);border-radius:999px;padding:5px 11px;background:var(--surface);color:var(--ink-2)}
.spill .sd{width:7px;height:7px;border-radius:50%;background:var(--ink-3)}
.spill.ok .sd{background:var(--good)} .spill.bad{border-color:color-mix(in srgb,var(--crit) 35%,var(--line));background:var(--crit-soft)} .spill.bad .sd{background:var(--crit)}
.syncbar+.apibar{margin-bottom:10px}
.apibar code{font-family:var(--mono);font-size:11.5px;background:var(--surface);padding:1px 5px;border-radius:4px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:10px;margin-bottom:26px}
.kpi{position:relative;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:12px 14px 11px;min-width:0;overflow:hidden}
.kpi>i{position:absolute;left:0;top:0;bottom:0;width:3px}
.kpi b{display:block;font-size:22px;letter-spacing:-.025em;font-variant-numeric:tabular-nums;line-height:1.15;margin:3px 0 2px}
.kpi small{display:block;font-size:11px;color:var(--ink-3);margin-top:3px;line-height:1.35}
.dlt{font-family:var(--mono);font-size:10.5px;color:var(--ink-3);font-weight:600}.dlt.up{color:var(--good)}.dlt.dn{color:var(--crit)}
.charts.two{grid-template-columns:repeat(auto-fit,minmax(380px,1fr))}
.fmtnums{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 12px}
.fmtnums>div{flex:1;min-width:110px;background:var(--surface-4);border:1px solid var(--line);border-radius:var(--r-s);padding:9px 11px}
.fmtnums b{display:block;font-size:26px;letter-spacing:-.025em;line-height:1.15;font-variant-numeric:tabular-nums}
.fmtnums small{font-size:11px;color:var(--ink-3)}
.sq{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:6px;vertical-align:0}
.sharebar{display:flex;height:9px;border-radius:99px;overflow:hidden;background:var(--surface-2);gap:2px}.sharebar i{display:block;height:100%}
.pchips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.pchips .chip{display:inline-flex;align-items:center}
.pchips .chip.on{background:var(--ink);border-color:var(--ink)}
.idlist{max-height:228px;overflow:auto;border:1px solid var(--line);border-radius:var(--r-s)}
.idrow{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:8px 11px;border-bottom:1px solid var(--line);cursor:pointer;font-size:13px}
.idrow:last-child{border-bottom:none}.idrow:hover{background:var(--surface-4)}
.idt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.idm{display:flex;gap:6px;align-items:center;flex-shrink:0;font-size:11.5px;color:var(--ink-3)}
@media (max-width:640px){.charts.two{grid-template-columns:1fr}.sumbar #cmpOpen{margin-left:0!important;width:100%}.idm .who{display:none}}
.platsw button{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--line-2);background:var(--surface);border-radius:999px;padding:8px 16px;font-size:13.5px;font-weight:600;color:var(--ink-2)}
.platsw button.on{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.platsw .hint{margin-left:8px}
.fpanel{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:14px 16px;margin-bottom:12px}
.fhead{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;font-size:12.5px;color:var(--ink-2)}
.fhead select,.frow select,.frow input,.fsaved select{background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r-s);padding:6px 9px;font-size:12.5px}
.frow{display:grid;grid-template-columns:24px minmax(170px,1.2fr) minmax(150px,1fr) minmax(220px,2fr) 30px;gap:8px;align-items:center;margin-bottom:7px;max-width:1100px}
.frow .fj{font-family:var(--mono);font-size:10px;color:var(--ink-3);text-transform:uppercase;text-align:right}
.frow .fv{display:flex;gap:6px;align-items:center}
.frow .fv input,.frow .fv select{flex:1;min-width:0;width:100%}
.frow .x{border:1px solid var(--line-2);border-radius:var(--r-s);padding:5px 0;text-align:center;color:var(--ink-3)}
.fpresets{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)}
.fsaved{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
th.sortable{cursor:pointer;user-select:none}
.ck{width:16px;height:16px;accent-color:var(--accent);cursor:pointer;vertical-align:middle}
tr.picked td{background:var(--accent-soft)}
.bulkbar{position:sticky;top:0;z-index:5;display:flex;gap:9px;align-items:center;flex-wrap:wrap;background:var(--ink);color:var(--bg);border-radius:var(--r);padding:10px 14px;margin-bottom:10px;font-size:12.5px}
.bulkbar input{background:var(--surface);color:var(--ink);border:none;border-radius:var(--r-s);padding:6px 9px;font-size:12.5px;width:150px}
.bulkbar .btn{background:transparent;color:var(--bg);border-color:color-mix(in srgb,var(--bg) 40%,transparent)}
.bulkbar .btn.pri{background:var(--accent);border-color:var(--accent);color:#fff}
.ptag{font-family:var(--mono);font-size:10.5px;padding:2px 7px;border-radius:999px;background:var(--surface-2);color:var(--ink-2);white-space:nowrap;display:inline-block;margin:1px 2px 1px 0}
.ptag b{font-weight:600;color:var(--ink)}
th.sortable:hover,th.sorted{color:var(--accent)}
.fcount{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;border-radius:999px;background:var(--accent);color:#fff;font-size:10.5px;font-family:var(--mono);padding:0 5px}
.slacard{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);margin-bottom:18px;overflow:hidden}
.slah{display:flex;align-items:center;gap:10px;padding:14px 18px;background:var(--surface-4);border-bottom:1px solid var(--line)}
.slah h4{font-size:15px}
.sdot{width:10px;height:10px;border-radius:3px;display:block}
.slab{padding:18px}
.tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:18px 16px}
.tf label{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--ink-2);margin-bottom:6px;font-weight:500}
.twho{margin-left:auto;display:inline-flex;min-width:0;max-width:60%}
.twho .mag-ppl{font-size:11.5px;padding:3px 8px;max-width:100%}
.trow .twho{max-width:none;margin:0}.trow .twho .mag-ppl{width:100%;padding:6px 8px}
.slalead{display:inline-flex;align-items:center;gap:8px;margin-left:14px;font-size:12.5px;color:var(--ink-2)}
.slalead label{font-weight:600;white-space:nowrap}
.slalead select{padding:5px 8px;border:1px solid var(--line-2);border-radius:7px;font:inherit;font-size:12.5px;background:var(--surface,#fff);max-width:200px}
.tf .req{color:var(--crit);margin-left:2px}
.tin{display:flex;border:1px solid var(--line-2);border-radius:var(--r-s);background:var(--surface);overflow:hidden}
.tin:focus-within{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.tin input,.tin select{border:none;background:transparent;padding:9px 11px;font-size:13.5px;min-width:0;outline:none}
.tin input{flex:1 1 50%;width:50%}
.tin select{flex:1 1 50%;border-left:1px solid var(--line-2);cursor:pointer}
.tin select[data-by]{flex:1 1 55%;border:0;border-left:1px solid var(--line-2);padding:9px 8px;font-size:12.5px;background:var(--surface-4);color:var(--ink-2);min-width:0}
.tpace{margin-top:5px;font-size:12px}
.tin .tunit{flex:1 1 50%;border-left:1px solid var(--line-2);padding:9px 11px;font-size:13px;color:var(--ink-3);background:var(--surface-4)}
.tin input:disabled,.tin select:disabled{color:var(--ink-2);cursor:default}
.tcard{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:14px 16px}
.tchips{display:flex;gap:7px;flex-wrap:wrap}
.tchip{font-size:12px;border:1px solid var(--line);background:var(--surface-4);border-radius:999px;padding:4px 11px;color:var(--ink-2);white-space:nowrap}
.tchip b{color:var(--ink);font-variant-numeric:tabular-nums}
details.fdrop{margin-bottom:14px}
.cp{display:grid;gap:4px;margin:10px 0 0;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface,#fff)}
.cp-r{display:grid;grid-template-columns:1fr 90px 120px;gap:8px;align-items:center;font-size:12.5px}
.cp-r small{color:var(--ink-3);margin-left:4px}.cp-r b{font-family:var(--mono,monospace);text-align:right}
.cp-r>span:last-child{text-align:right;font-weight:600}.cp-bad{color:var(--crit)}.cp-ok{color:var(--good)}
.okr .fdrop{margin:12px 0 0}
.okr-from{display:flex;flex-wrap:wrap;gap:8px;font-size:12px;color:var(--ink-3);margin:2px 0 8px}.okr-from b{color:var(--ink-2)}
.dl-r{display:grid;grid-template-columns:minmax(90px,1.4fr) repeat(3,minmax(60px,1fr));gap:8px;align-items:center;padding:7px 12px;border-bottom:1px solid var(--line);font-size:12.5px}
.dl-r:last-child{border-bottom:0}.dl-r b{font-family:var(--mono,monospace);text-align:right}.dl-r>span:first-child{color:var(--ink-2)}
.dl-r.now{background:var(--surface-4)}.dl-r.tot{background:var(--surface-4);border-top:1.5px solid var(--line-strong);font-weight:600}
.dl-g{color:var(--good)}.dl-l{color:var(--crit)}.dl-up{color:var(--good)}.dl-dn{color:var(--crit)}
.dl-r.wl-h>span{text-align:right}.dl-r.wl-h>span:first-child{text-align:left}
.dl-pick{display:inline-flex;gap:8px;align-items:center;font-size:12.5px;color:var(--ink-2);margin:0 0 8px}.dl-pick select{border:1px solid var(--line-2);border-radius:var(--r-s);padding:4px 8px;font:inherit;font-size:12.5px;background:var(--surface)}
.dl{max-height:420px}
.dl-gbtn{border:none;background:none;font:inherit;color:inherit;cursor:pointer;text-decoration:underline dotted;text-underline-offset:3px;padding:0}.dl-gbtn:hover{text-decoration-style:solid}
.gs-r{display:grid;grid-template-columns:56px 1fr 56px;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}
.gs.yt .gs-r{grid-template-columns:56px 1fr 56px 48px}
.gs-r img,.gs-ph{width:56px;height:34px;object-fit:cover;border-radius:5px;background:var(--surface-2);display:block}
.gs-t{min-width:0;font-size:13px;line-height:1.35}.gs-t a{color:var(--ink);text-decoration:none}.gs-t a:hover{text-decoration:underline}.gs-t small{display:block;color:var(--ink-3);font-size:11.5px;margin-top:2px}
.gs-g{font-family:var(--mono,monospace);color:var(--good);text-align:right}.gs-l{font-family:var(--mono,monospace);color:var(--crit);text-align:right}
.gs-h{font-family:var(--mono,monospace);font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-3);padding-top:0}.gs-h span:nth-child(n+3){text-align:right}
.gs-rest .gs-t{color:var(--ink-2)}
.gs-type{font-weight:600;color:var(--ink-2)}.gs-split{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:var(--ink-2);margin:0 0 8px}.gs-split b{color:var(--good);font-family:var(--mono,monospace)}
.wl{border:1px solid var(--line);border-radius:10px;overflow:auto;max-height:320px}
.wl-r{display:grid;grid-template-columns:minmax(92px,1fr) 58px 56px 74px 74px 16px;min-width:420px;gap:6px;align-items:center;padding:7px 12px;border-bottom:1px solid var(--line);font-size:12.5px}
.wl-r:last-child{border-bottom:0}.wl-r b{font-family:var(--mono,monospace);text-align:right}
.wl-r.ok b,.wl-r.ok .wl-m{color:var(--good)}.wl-r.miss b,.wl-r.miss .wl-m{color:var(--crit)}
.wl-r>span:first-child{color:var(--ink-2);font-family:var(--sans,inherit);font-size:12.5px}
.wl-r.now{background:var(--surface-4)}
.wl-r.up>span:first-child{color:var(--ink-3)}.wl-r.tot{background:var(--surface-4);border-top:1.5px solid var(--line-strong)}
.wl-h{background:var(--surface-4);position:sticky;top:0;z-index:1}.wl-h>span{font-family:var(--mono,monospace)!important;font-size:10px!important;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-3)!important;text-align:right}
.wl-h>span:first-child{text-align:left}
.wl-at{font-family:var(--mono,monospace);text-align:right;font-weight:600}.wl-at.behind{color:var(--crit)}.wl-at.ahead{color:var(--good)}.wl-n{color:var(--ink-3);font-size:11.5px;text-align:right}.wl-m{font-weight:700;text-align:center}
details.fdrop>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border:1px solid var(--line-2);border-radius:99px;background:var(--surface,#fff);font-size:13px;font-weight:600;color:var(--ink-2)}
details.fdrop>summary::-webkit-details-marker{display:none}
details.fdrop>summary:hover{border-color:var(--accent-ink)}
details.fdrop[open]>summary .fdc{display:inline-block;transform:rotate(180deg)}
details.fdrop .fdb{margin-top:10px}
.apibar.wkmail{display:flex;align-items:center;gap:12px}
.pf-list{display:flex;flex-direction:column;gap:6px;margin:8px 0 2px}
.pf-item{display:flex;align-items:center;gap:10px;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--surface,#fff)}
.pf-item img{width:44px;height:44px;object-fit:cover;border-radius:6px;cursor:zoom-in;flex:none}
.pf-ic{width:44px;height:44px;display:flex;align-items:center;justify-content:center;background:var(--surface-4);border-radius:6px;flex:none}
.pf-t{flex:1;min-width:0;display:flex;flex-direction:column;font-size:12.5px}.pf-t b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pf-t span{color:var(--ink-3);font-size:11.5px}.pf-t a{color:var(--accent-ink)}
.pf-item .x{border:0;background:none;cursor:pointer;color:var(--ink-3);font-size:16px}
.trow{max-width:860px;display:grid;grid-template-columns:minmax(160px,1.4fr) 140px 140px 130px 30px;gap:8px;align-items:center;margin-bottom:8px}
.trow select,.trow input{width:100%;background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r-s);padding:7px 9px;font-size:12.5px}
.trow .x{border:1px solid var(--line-2);border-radius:var(--r-s);padding:6px 0;text-align:center;color:var(--ink-3)}
.trow.head span{font-family:var(--mono);font-size:9.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)}
@media (max-width:860px){ .trow{grid-template-columns:1fr 1fr} .trow.head{display:none} }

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
.tt{position:fixed;z-index:9990;background:var(--ink);color:var(--bg);font-size:11.5px;font-family:var(--mono);padding:6px 9px;border-radius:6px;pointer-events:none;opacity:0;transition:opacity .1s;white-space:pre;line-height:1.5}

.tw{overflow-x:auto;border:1px solid var(--line);border-radius:var(--r);background:var(--surface)}
table{border-collapse:collapse;width:100%;min-width:1800px}
th{font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);font-weight:500;white-space:nowrap;background:var(--surface-4)}
td{padding:11px 12px;border-bottom:1px solid var(--line);vertical-align:top;font-size:13px}
tr:last-child td{border-bottom:none}
tbody tr:hover{background:var(--surface-4)}
tr.rowlink{cursor:pointer}
tr.rowlink:hover .td-idea{color:var(--accent-ink);text-decoration:underline;text-underline-offset:3px}
.td-idea{font-weight:600;min-width:218px;max-width:300px}
.td-idea a{text-decoration:none}
.td-idea a:hover{text-decoration:underline}
.td-txt{color:var(--ink-2);font-size:12px;min-width:160px;max-width:230px;line-height:1.45}
.td-kw{min-width:200px}
.kwrow{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:1.5px 0}
.kwrow .k{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kwrow.pri .k{font-weight:600;color:var(--ink)}
.kwrow.sec{color:var(--ink-3);font-size:11.5px}
.kwrow .v{font-family:var(--mono);font-variant-numeric:tabular-nums;flex-shrink:0;color:var(--ink-2)}
.vol{font-variant-numeric:tabular-nums;font-family:var(--mono);font-size:12px;white-space:nowrap}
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
.thumb{width:64px;height:36px;object-fit:cover;border-radius:5px;border:1px solid var(--line);flex-shrink:0;display:block}

.board{display:grid;grid-auto-flow:column;grid-auto-columns:258px;gap:11px;overflow-x:auto;padding-bottom:12px}
.col{background:var(--surface-3);border-radius:var(--r);padding:11px;min-width:0;transition:background .12s,box-shadow .12s}
.col.over{background:var(--accent-soft);box-shadow:inset 0 0 0 2px var(--accent)}
.col.no{box-shadow:inset 0 0 0 2px var(--crit)}
.col-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:6px}
.col-h h4{font-size:12.5px}
.count{font-family:var(--mono);font-size:11px;color:var(--ink-3);background:var(--surface);border-radius:999px;padding:1px 7px;border:1px solid var(--line)}
.kcard{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-s);padding:11px;margin-bottom:8px;text-align:left;width:100%;display:block;cursor:grab}
.kcard.ro{cursor:pointer}
.kcard:hover{border-color:var(--ink-3)}
.kcard.dragging{opacity:.4;cursor:grabbing}
.kcard h5{font-size:12.5px;font-weight:600;margin:0 0 7px;line-height:1.38}
.kcard .meta{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
.gates{display:flex;gap:6px;margin-top:9px;flex-wrap:wrap}
.gchip{font-family:var(--mono);font-size:9.5px;letter-spacing:.04em;padding:2px 6px;border-radius:4px;background:var(--surface-2);color:var(--ink-3);display:inline-flex;gap:3px;align-items:center}
.gchip.ok{background:var(--good-soft);color:var(--good)}
.gchip.no{background:var(--crit-soft);color:var(--crit)}
.dashed{border:1px dashed var(--line-2);border-radius:var(--r);padding:9px;text-align:center;color:var(--ink-3);font-size:12.5px;font-family:var(--mono)}

.scrim{position:fixed;inset:0;background:rgba(10,8,5,.42);z-index:9960;opacity:0;pointer-events:none;transition:opacity .16s}
.scrim.on{opacity:1;pointer-events:auto}
/* the opened card / idea: a large window in the middle of the screen (full screen on phones) */
.drawer{position:fixed;top:50%;left:50%;width:min(680px,calc(100% - 48px));max-height:calc(100vh - 48px);background:var(--bg);
  border:1px solid var(--line);border-radius:16px;box-shadow:0 24px 70px rgba(10,8,5,.28);z-index:9970;
  transform:translate(-50%,-50%) scale(.97);opacity:0;pointer-events:none;transition:transform .18s ease,opacity .18s ease;
  overflow-y:auto;overscroll-behavior:contain;padding:0 28px 28px;font-family:var(--sans);font-size:14px;line-height:1.5;color:var(--ink)}
.drawer.on{transform:translate(-50%,-50%);opacity:1;pointer-events:auto}
/* rounded corners hold for everything inside, the scroll bar included; a slim bar that keeps clear of the corners */
.drawer{clip-path:inset(0 round 16px);scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--ink) 22%,transparent) transparent}
.drawer::-webkit-scrollbar{width:10px}
.drawer::-webkit-scrollbar-track{background:transparent;margin:14px 0}
.drawer::-webkit-scrollbar-thumb{background:color-mix(in srgb,var(--ink) 20%,transparent);border-radius:10px;border:3px solid transparent;background-clip:padding-box}
.drawer::-webkit-scrollbar-thumb:hover{background-color:color-mix(in srgb,var(--ink) 35%,transparent)}
.drawer.wide{width:min(1100px,calc(100% - 48px))}
@media(max-width:700px){.drawer,.drawer.wide{clip-path:none;top:0;left:0;width:100%;max-height:none;height:100%;border-radius:0;border:none;transform:translateY(12px);padding:0 16px calc(28px + env(safe-area-inset-bottom,0px))}
  .drawer.on{transform:none}}
.dr-h{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin:0 -28px 18px;padding:20px 28px 14px;
  position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--line)}
@media(max-width:700px){.dr-h{margin:0 -16px 16px;padding:calc(14px + env(safe-area-inset-top,0px)) 16px 12px}}
.steps{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin-top:10px;font-family:var(--mono);font-size:10.5px;letter-spacing:.04em}
.step{padding:3px 8px;border-radius:99px;color:var(--ink-3);border:1px solid var(--line)}
.step.done{color:var(--good);border-color:color-mix(in srgb,var(--good) 35%,var(--line));background:var(--good-soft)}
.step.now{color:#fff;background:var(--accent);border-color:var(--accent);font-weight:600}
.step-sep{color:var(--line-2)}
.step-pipe{margin-left:8px}
.dr-more{margin:18px 0 0;border:1px solid var(--line);border-radius:var(--r);background:var(--surface)}
.dr-more>summary{cursor:pointer;padding:12px 16px;font-weight:600;font-size:13px;color:var(--ink-2)}
.dr-more[open]>summary{border-bottom:1px solid var(--line)}
.dr-more>.dr-cols{padding:16px}
details.manual{margin:0 0 12px}
table.ideas{min-width:0}
table.ideas td{vertical-align:top}
table.ideas .td-idea{min-width:0;max-width:none;width:38%}
table.ideas .sub{font-size:11.5px;color:var(--ink-3);font-weight:400;margin-top:3px}
.kw1{font-size:12px}.kw1 span{color:var(--ink-3);font-family:var(--mono);font-size:11px}
.qdec{display:flex;gap:5px;white-space:nowrap}
details.isec{margin:0 0 14px}
.movesel{margin-top:6px;min-width:0}
details.isec>summary{display:flex;align-items:center;gap:10px;cursor:pointer;padding:6px 0 10px;list-style:none}
details.isec>summary::-webkit-details-marker{display:none}
details.isec>summary h3{margin:0;font-size:15px}
details.isec>summary::before{content:"▸";color:var(--ink-3);font-size:12px;transition:transform .15s}
details.isec[open]>summary::before{transform:rotate(90deg)}
details.isec .count{font-family:var(--mono);font-size:11px;padding:1px 7px;border-radius:99px;background:var(--surface-2);color:var(--ink-2)}
details.isec .hint{font-size:12px}
.idea-next{margin:8px 0 0;font-size:12.5px;color:var(--ink-2)}
.decide-row{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:8px}
.decide-row .btn{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 8px;font-weight:600}
.decide-row .btn small{font-weight:500;font-size:10.5px;opacity:.8}
.idea-rs{display:flex;gap:6px;align-items:center;margin-top:6px;font-size:11.5px;color:var(--ink-3)}
.pp-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.platpick{display:flex;gap:8px;flex-wrap:wrap}
.ficon{display:inline-block;font-size:14px;line-height:1;margin-right:2px;vertical-align:-1px}
.ftabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}
.ftab{border:1px solid var(--line-2);background:var(--surface);border-radius:99px;padding:6px 12px;font-size:12.5px;font-weight:600;cursor:pointer;color:var(--ink-2);font-family:inherit;display:inline-flex;gap:6px;align-items:center}
.ftab.on{background:var(--ink);border-color:var(--ink);color:#fff}.ftab.on .count{background:rgba(255,255,255,.18);color:#fff}
.ftab.ghost{border-style:dashed;margin-left:auto}
.fpick{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
.fpick-c{display:flex;flex-direction:column;gap:6px;align-items:flex-start;text-align:left;border:1.5px solid var(--line-2);border-radius:var(--r);padding:16px;background:var(--surface);cursor:pointer;font-family:inherit;color:var(--ink)}
.fpick-c:hover{border-color:var(--accent);background:var(--accent-soft)}
.fpick-c.add{border-style:dashed}
.fpick-i{font-size:30px;line-height:1}.fpick-c b{font-size:15px}
.fpick-p{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
.ftypes{display:flex;gap:6px;flex-wrap:wrap}
.linkbtn{border:none;background:none;color:var(--accent-ink);font:inherit;font-size:11px;text-decoration:underline;cursor:pointer;margin-left:6px;padding:0;letter-spacing:0;text-transform:none}
.pp-chk{display:flex;align-items:center;gap:6px;border:1px solid var(--line-2);border-radius:var(--r-s);padding:7px 10px;font-size:12.5px;cursor:pointer;background:var(--surface)}
.pp-chk.on{border-color:var(--accent);background:var(--accent-soft)}
.pp-chk input{margin:0}
.fld .pp-chk{display:flex;margin:0;text-transform:none;letter-spacing:0;font-family:var(--sans);font-size:12.5px;font-weight:500;color:var(--ink)}
.pp-chk input[type=checkbox]{width:auto;accent-color:var(--accent)}
.pp-mini{display:grid;grid-template-columns:repeat(2,minmax(0,280px));gap:16px;margin:0 0 14px}
.pp-mini>div{min-width:0}.pp-mini video{width:100%;aspect-ratio:9/16;background:#000;border-radius:12px;display:block}
.pp-mini .lbl{margin-bottom:5px}
.pp-dl{display:inline-block;margin-top:4px;font-size:12px;color:var(--accent-ink)}
.pub-list{margin:0 0 10px}
.pub-row{display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line);font-size:12.5px;min-width:0}
.pub-row a{color:var(--accent-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.pub-pl{font-weight:600;width:74px;flex:none}
.pre-miss{font-size:11.5px;font-weight:600;color:var(--crit);text-align:right;max-width:62%}
.pre-step{border-top:1px solid var(--line);padding-top:12px;margin-top:12px}
.pre-step:first-of-type{border-top:none;padding-top:0;margin-top:4px}
.pre-h{display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:13px}
.pre-h .btn{margin-left:auto}.pre-h .hint{margin-left:auto;font-size:11.5px}
.pre-n{width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;background:var(--surface-2);border:1px solid var(--line-2);color:var(--ink-2)}
.pre-n.ok{background:var(--good);border-color:var(--good);color:#fff}
.pre-note{margin:-4px 0 10px;font-size:12px}
.ebrief{margin:0 0 12px}
.bin-row{display:flex;gap:8px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}
.bf-drop{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px;border:1.5px dashed var(--line-2);border-radius:10px}
.bf-drop.over{border-color:var(--accent);background:var(--accent-soft)}
.bf-list{list-style:none;margin:8px 0 0;padding:0;font-size:13px}.bf-list li{display:flex;gap:8px;align-items:center;padding:3px 0}
.bf-list a{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ebrief>summary{cursor:pointer;font-size:13.5px}.ebrief textarea{width:100%;box-sizing:border-box}
details.srcd>summary{cursor:pointer;font-size:12px;color:var(--ink-2);list-style:none}
details.srcd>summary::-webkit-details-marker{display:none}
.srcd-ch{color:var(--accent-ink);font-weight:600;margin-left:6px;text-decoration:underline;text-underline-offset:2px}
details.srcd[open] .srcd-ch{display:none}
.ttl-ideas{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:7px}
.ttl-chip{border:1px solid var(--line-2);background:var(--surface);border-radius:99px;padding:4px 10px;font-size:12px;cursor:pointer;color:var(--ink);font-family:inherit}
.ttl-chip b{font-family:var(--mono);color:var(--accent-ink);margin-left:4px}
.ttl-chip:hover,.ttl-chip.on{border-color:var(--accent);background:var(--accent-soft)}
/* card layout: the work as numbered steps (left), the card's facts + next move (right) */
.cv{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:20px;align-items:start}
.cv-side{display:flex;flex-direction:column;gap:12px;min-width:0}
.sbox{border:1px solid var(--line);border-radius:var(--r);background:var(--surface-4);padding:12px 14px}
.sbox h5{margin:0 0 10px;font-size:13px}
.sbox .fld{margin-bottom:10px}
.stat{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.stat-cur{background:var(--accent);color:#fff;border-radius:8px;padding:5px 11px;font-weight:700;font-size:13px}
.stat-move{margin-top:10px;gap:6px;flex-wrap:wrap}
.stat-miss{margin-top:10px;padding:8px 10px;border-radius:var(--r-s);background:var(--crit-soft);color:var(--crit);font-size:12px;line-height:1.45}
.kvs .kv{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:7px 0;border-top:1px solid var(--line);font-size:12.5px}
.kvs .kv>span:first-child{color:var(--ink-3);flex:0 0 auto}.kvs .kv>span:last-child{text-align:right;min-width:0;overflow:hidden;text-overflow:ellipsis}
.cvck{list-style:none;margin:0;padding:0}.cvck li{display:flex;gap:8px;padding:4px 0;font-size:12.5px;color:var(--ink-2);line-height:1.4}
.cvck .i{width:14px;flex:0 0 14px;text-align:center;color:var(--ink-3)}.cvck .ok .i{color:var(--good)}.cvck .ok{color:var(--ink-3)}
.cvck .bl{color:var(--crit);font-weight:600}.cvck .bl .i{color:var(--crit)}
.stp{border:1px solid var(--line);border-radius:var(--r);background:var(--surface-4);margin-bottom:12px}
.stp>summary{list-style:none;display:flex;align-items:center;gap:10px;padding:12px 14px;cursor:pointer;user-select:none}
.stp>summary::-webkit-details-marker{display:none}
.stp>summary:hover b{color:var(--accent)}
.stp-n{width:24px;height:24px;flex:0 0 24px;border-radius:50%;background:var(--surface-2);display:flex;align-items:center;justify-content:center;font:600 11px var(--mono);color:var(--ink-2)}
.stp.done .stp-n{background:var(--good-soft);color:var(--good)}
.stp.now{border-color:color-mix(in srgb,var(--accent) 45%,var(--line));box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 8%,transparent)}
.stp.now .stp-n{background:var(--accent);color:#fff}
.stp>summary b{font-size:14px;white-space:nowrap}
.stp-sum{flex:1;min-width:0;color:var(--ink-3);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stp[open]>summary .stp-sum{visibility:hidden}
.stp-chev::before{content:"▸";color:var(--ink-3);font-size:11px}.stp[open]>summary .stp-chev::before{content:"▾"}
.stp-b{padding:0 14px 14px;border-top:1px solid var(--line)}
.stp-b>.fld:first-child{margin-top:12px}
.stp-b .rawbox{padding-top:12px}
.stgs{display:flex;flex-wrap:wrap;gap:2px 4px;margin-top:10px}
.stg{display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:99px;font-size:12px;color:var(--ink-3)}
.stg i{font-style:normal;width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font:600 10px var(--mono);background:var(--surface-2)}
.stg.done{color:var(--good)}.stg.done i{background:var(--good-soft);color:var(--good)}
.stg.now{color:var(--accent);font-weight:700;background:color-mix(in srgb,var(--accent) 9%,transparent)}.stg.now i{background:var(--accent);color:#fff}
@media(max-width:900px){.cv{grid-template-columns:minmax(0,1fr)}.cv-side{position:static;order:-1}.ck-box{display:none}}
@media(max-width:600px){.stp>summary{flex-wrap:wrap}.stp-sum{order:5;flex-basis:100%;white-space:normal;padding-left:34px}.stp[open]>summary .stp-sum{display:none}}
.dr-foot{position:sticky;bottom:-28px;z-index:5;margin:18px -28px -28px;padding:14px 28px;background:var(--bg);border-top:1px solid var(--line);align-items:center}
@media(max-width:700px){.dr-foot{bottom:calc(-28px - env(safe-area-inset-bottom,0px));margin:18px -16px calc(-28px - env(safe-area-inset-bottom,0px));padding:12px 16px calc(12px + env(safe-area-inset-bottom,0px))}}
.dirty{font-size:12px;font-weight:600;color:var(--warn)}
.rs{margin:-2px 0 16px;padding:12px;border:1px solid color-mix(in srgb,var(--accent) 25%,var(--line));border-radius:var(--r-s);background:var(--surface)}
.rs-empty{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.rs-h{display:flex;gap:10px;align-items:center;margin-bottom:8px}.rs-h .btn{margin-left:auto}
table.rs-t{min-width:0;width:100%;font-size:12px;margin-bottom:10px}table.rs-t th,table.rs-t td{padding:5px 6px;white-space:normal}
.rs-prim td{background:var(--good-soft)}
.rs-title{display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line);font-size:12.5px}
.rs-title span:first-child{flex:1}.rs-score{font-family:var(--mono);font-weight:600}
.rs-spin{display:inline-block;width:12px;height:12px;border-radius:50%;border:2px solid var(--line-2);border-top-color:var(--accent);animation:rsspin .8s linear infinite;margin-right:6px;vertical-align:-1px}
@keyframes rsspin{to{transform:rotate(360deg)}}
details.manual>summary{cursor:pointer;font-size:12.5px;font-weight:600;color:var(--accent-ink);margin-bottom:8px}
.dr-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px;align-items:start}
.dr-cols>.dr-col>.block:first-child,.dr-cols>.dr-col>.fld:first-child{margin-top:0}
@media(max-width:900px){.dr-cols{grid-template-columns:minmax(0,1fr)}}
.dr-h h3{font-size:18px;letter-spacing:-.025em}
.fld{margin-bottom:12px}
.fld label{display:block;font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);margin-bottom:5px;font-weight:500}
.fld input,.fld select,.fld textarea{width:100%;background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r-s);padding:8px 10px;font-size:13px}
.fld textarea{resize:vertical;min-height:62px;font-family:inherit}
.tk-list{display:grid;gap:8px}.tk{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:start;background:var(--surface);border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:var(--r-s);padding:11px 13px}
.tk input[type=checkbox]{width:18px;height:18px;margin-top:2px;accent-color:var(--good)}.tk.done{border-left-color:var(--good);background:var(--good-soft)}.tk.done .tk-t{text-decoration:line-through;color:var(--ink-3)}
.tk.late{border-left-color:var(--crit)}.tk-main{display:grid;gap:4px;min-width:0}.tk-t{font-size:14px;overflow-wrap:anywhere}.tk-d{font-size:12.5px;color:var(--ink-2);white-space:pre-wrap;overflow-wrap:anywhere}
.tk-m{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px}.tk-who{font-size:12px;color:var(--ink-2)}.tk-due{font-family:var(--mono);font-size:11px;color:var(--ink-3)}.tk.late .tk-due{color:var(--crit);font-weight:600}
.tk-board{display:grid;gap:12px;align-items:stretch;overflow-x:auto;padding-bottom:12px;min-height:72vh}
.tk-col{display:flex;flex-direction:column;min-height:72vh}
.tk-addcard{width:100%;text-align:left;border:none;background:transparent;color:var(--ink-2);font:inherit;font-size:13px;padding:8px 10px;border-radius:var(--r-s);cursor:pointer;margin-top:4px}
.tk-addcard:hover{background:color-mix(in srgb,var(--ink) 7%,transparent);color:var(--ink)}
.tk-addcol{align-self:start;width:36px;height:36px;border-radius:var(--r-s);border:1px dashed var(--line-2);background:var(--surface);color:var(--ink-2);font-size:16px;cursor:pointer}
.tk-addcol:hover{border-color:var(--accent);color:var(--accent)}
.tk-colx{border:none;background:none;color:var(--ink-3);font-size:15px;line-height:1;cursor:pointer;padding:0 3px;border-radius:4px}.tk-colx:hover{color:var(--crit)}
.tk-dayadd{border:none;background:none;color:var(--ink-3);font-size:12px;cursor:pointer;padding:0 3px;border-radius:4px;opacity:0}.day:hover .tk-dayadd,.tk-dayadd:focus{opacity:1}.tk-dayadd:hover{color:var(--accent);background:var(--accent-soft)}
@media (hover:none){.tk-dayadd{opacity:1}}
.tkc.late{border-left:3px solid var(--crit)}.tkc.live h5{text-decoration:line-through;color:var(--ink-3)}
.tkc-d{font-size:12px;color:var(--ink-2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-wrap}
.tkc-rep{font-size:11.5px;color:var(--ink-3);margin:-2px 0 6px}.tkc-rep b{color:var(--ink-2);font-weight:600}
.tk-colh{cursor:grab}.tk-grip{color:var(--ink-3);margin-right:5px;font-size:12px;opacity:0;transition:opacity .12s}.tk-col:hover .tk-grip{opacity:1}
.tk-ren{border:none;background:none;color:var(--ink-3);font-size:12px;cursor:pointer;margin-left:5px;padding:0 3px;border-radius:4px;opacity:0;transition:opacity .12s}.tk-col:hover .tk-ren,.tk-ren:focus{opacity:1}.tk-ren:hover{color:var(--ink);background:var(--surface)}
.tk-col.dragging{opacity:.45}.tk-col.colover{box-shadow:inset 3px 0 0 var(--accent)}
@media (hover:none){.tk-grip,.tk-ren{opacity:1}}
.tk-mv{display:inline-flex;opacity:0;transition:opacity .12s}.tk-col:hover .tk-mv,.tk-mv:focus-within{opacity:1}
.tk-mv button{border:none;background:none;color:var(--ink-3);font-size:15px;line-height:1;padding:0 4px;cursor:pointer;border-radius:4px}.tk-mv button:hover:not(:disabled){color:var(--ink);background:var(--surface)}.tk-mv button:disabled{opacity:.3;cursor:default}
@media (hover:none){.tk-mv{opacity:1}}
.tkc-foot{display:flex;justify-content:space-between;align-items:center;font-size:11px;min-height:20px;margin-top:6px}.tkc-foot .inits{margin-left:0}
.tk-pick{padding:4px 8px 6px 34px}.pmpop .tk-pick input{width:auto;height:auto;border:1px solid var(--line-2);border-radius:var(--r-s);padding:5px 8px;font:inherit;font-size:13px}
.tkc-del{border:1px solid transparent;background:none;border-radius:6px;padding:1px 6px;font-size:13px;cursor:pointer;opacity:.55}.tkc-del:hover{opacity:1;border-color:var(--crit);background:color-mix(in srgb,var(--crit) 10%,transparent)}
.tk-nodate{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px}
.tk-seg button{padding:6px 14px;font-size:12px}
.tk-labs{display:flex;flex-wrap:wrap;gap:6px}.tk-lab{font-family:var(--mono);font-size:11.5px;font-weight:600;padding:4px 9px;border-radius:6px;cursor:pointer;color:var(--kc);background:transparent;border:1px dashed color-mix(in srgb,var(--kc) 45%,transparent)}
.tk-lab.on{background:color-mix(in srgb,var(--kc) 14%,transparent);border-style:solid}
.dsn{border:1.5px dashed var(--line-2);border-radius:var(--r);padding:12px;background:var(--surface)}.dsn.dropon{border-color:var(--accent);background:var(--accent-soft)}.dsn.busy{opacity:.85}
.dsn-h{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px}.dsn-h [data-dsnall]{margin-left:auto}
.dsn-list{display:grid;gap:8px;margin-bottom:10px}
.dsn-f{display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:var(--r-s);padding:8px;background:var(--bg)}
.dsn-f.legacy{margin-bottom:10px;opacity:.9}
.dsn-n{font-family:var(--mono);font-size:11px;color:var(--ink-3);width:16px;text-align:center}
.dsn-th{width:54px;height:54px;object-fit:cover;border-radius:6px;border:1px solid var(--line);background:var(--surface-2);display:grid;place-items:center;font-size:22px;flex:none}
.dsn-m{flex:1;min-width:0}.dsn-m .nm{font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dsn-m .sz{font-size:11.5px;color:var(--ink-3)}
.dsn-dl[aria-disabled]{opacity:.5;pointer-events:none}.dsn-x{padding:3px 9px}
.dsn-add{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.tk-pics{display:flex;gap:5px;align-items:center}.tk-pics img{width:40px;height:40px;object-fit:cover;border-radius:5px;border:1px solid var(--line)}
.aspick{display:flex;flex-wrap:wrap;gap:5px}.aspp{font:inherit;font-size:12px;padding:3px 10px 3px 3px;border-radius:99px;border:1px solid var(--line-2);background:var(--surface);cursor:pointer;display:inline-flex;align-items:center;gap:6px;color:var(--ink-2)}
.aspp .av{width:20px;height:20px;border-radius:50%;background:var(--surface-2);display:inline-grid;place-items:center;font-size:10px;font-weight:700;color:var(--ink-2)}
.aspp.on{border-color:var(--accent);background:var(--accent-soft);color:var(--ink);font-weight:600}.aspp.on .av{background:var(--accent);color:#fff}.aspp:disabled{cursor:default}
.pmsel{position:relative}.pmbtn{background:var(--surface);border:1px solid var(--line-2);border-radius:999px;padding:6px 26px 6px 12px;font:inherit;font-size:12.5px;cursor:pointer;color:var(--ink-2);position:relative;max-width:280px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pmbtn::after{content:"▾";position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:11px;color:var(--ink-3)}
.pmsel.on .pmbtn{border-color:var(--ink);color:var(--ink);font-weight:600}
.pmpop{position:absolute;top:calc(100% + 4px);left:0;z-index:40;background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r);box-shadow:0 10px 28px rgba(26,24,21,.16);padding:6px;min-width:240px;max-height:380px;overflow:auto}
.pmpop label{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:6px;font-size:13px;cursor:pointer}
.pmpop label:hover{background:var(--surface-2)}.pmpop input{width:15px;height:15px;accent-color:var(--accent);flex:none}
.pmft{display:flex;justify-content:space-between;gap:6px;border-top:1px solid var(--line);margin-top:6px;padding:6px 2px 0}
/* a text box with reference pictures (📎 Add picture) */
.picbox{border:1px solid var(--line-2);border-radius:var(--r-s);background:var(--surface)}
.picbox textarea{border:none!important;border-radius:var(--r-s) var(--r-s) 0 0!important}
.picbox textarea:focus{outline:none}.picbox:focus-within{border-color:var(--accent)}
.picrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 10px;border-top:1px dashed var(--line-2)}
.pic{position:relative;display:inline-block}.pic img{width:64px;height:64px;object-fit:cover;border-radius:6px;border:1px solid var(--line);display:block}
.picdl{position:absolute;right:-6px;bottom:-6px;width:22px;height:22px;border-radius:50%;border:1px solid var(--line-2);background:var(--surface);display:grid;place-items:center;font-size:12px;line-height:1;color:var(--ink);text-decoration:none;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.picdl:hover{border-color:var(--accent);color:var(--accent)}.picdl[aria-disabled]{opacity:.45;pointer-events:none}
.picx{position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;border:1px solid var(--line-2);background:var(--surface);cursor:pointer;font-size:13px;line-height:1;padding:0;color:var(--ink-2)}
.picadd{font-size:12px;font-weight:600;color:var(--accent);cursor:pointer;border:1px dashed var(--line-2);border-radius:6px;padding:6px 10px;display:inline-flex;align-items:center;gap:4px}
.picadd:hover{border-color:var(--accent)}
.picbox.dropping{border-color:var(--accent);border-style:dashed;background:color-mix(in srgb,var(--accent) 6%,var(--surface))}
.fld label.picadd{font-family:inherit;font-size:12px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--accent);margin:0}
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
.livegrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.livegrid div{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-s);padding:8px 10px}
.livegrid b{display:block;font-size:17px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}

.kwed{display:grid;grid-template-columns:minmax(0,1fr) 84px 88px 104px 30px;gap:7px;margin-bottom:7px;align-items:center}
.kwed input,.kwed select{width:100%;background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r-s);padding:7px 9px;font-size:12.5px}
.kwed .x{border:1px solid var(--line-2);border-radius:var(--r-s);padding:6px 0;text-align:center;color:var(--ink-3);font-size:13px}
.kwed.prim input[data-kk="kw"]{border-color:color-mix(in srgb,var(--good) 45%,var(--line-2));background:var(--good-soft)}
.kwhead{display:grid;grid-template-columns:minmax(0,1fr) 84px 88px 104px 30px;gap:7px;margin-bottom:5px}
.kwhead span{font-family:var(--mono);font-size:9.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)}

.drop{border:1.5px dashed var(--line-2);border-radius:var(--r-s);padding:14px;text-align:center;background:var(--surface);margin-bottom:10px}
.drop.has{border-style:solid;border-color:color-mix(in srgb,var(--good) 45%,var(--line-2));text-align:left;display:flex;gap:11px;align-items:center}
.drop .nm{font-size:12.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.drop .sz{font-family:var(--mono);font-size:10.5px;color:var(--ink-3)}
.drop .lbl{margin-bottom:5px}
.drop img{width:62px;height:35px;object-fit:cover;border-radius:5px;flex-shrink:0;border:1px solid var(--line)}
.drop input[type=file]{display:none}
.aload{display:flex;align-items:center;gap:8px;margin-top:6px;height:34px;padding:0 12px;border-radius:17px;background:var(--surface-2);font-size:12.5px;color:var(--ink-3)}
.aload.bad{color:var(--crit);background:var(--crit-soft);height:auto;min-height:34px;padding:6px 12px}.aload.bad .aspin{display:none}
.aspin{width:13px;height:13px;flex:0 0 13px;border-radius:50%;border:2px solid color-mix(in srgb,var(--accent) 25%,transparent);border-top-color:var(--accent);animation:aspin .8s linear infinite;display:inline-block}
@keyframes aspin{to{transform:rotate(360deg)}}
.rawbox,.rawclean{transition:background .15s,box-shadow .15s;border-radius:var(--r-s)}
.rawbox.dropon,.rawclean.dropon{background:var(--accent-soft,color-mix(in srgb,var(--accent) 10%,transparent));box-shadow:0 0 0 2px var(--accent) inset}
.rawbin{display:flex;gap:10px;align-items:center;margin:12px 0 4px;padding:10px 12px;border-radius:var(--r-s);border:1px dashed color-mix(in srgb,var(--crit) 45%,var(--line));background:var(--crit-soft);font-size:13px}
.rawaudio{margin-top:8px;padding:9px 11px;border:1px solid var(--line);border-radius:var(--r-s);background:var(--surface)}
.rawclean{margin-top:10px;padding-top:9px;border-top:1px dashed var(--line)}
.rawaudio-h{display:flex;align-items:center;gap:8px;font-size:12.5px;flex-wrap:wrap}
.rawseg{display:inline-flex;margin:2px 0 9px}
.rawseg button{padding:5px 12px;font-size:11.5px}
.rawbox .pp-bar{height:6px;background:var(--surface-2);border-radius:999px;overflow:hidden;margin-top:8px}
.rawbox .pp-bar i{display:block;height:100%;width:0;background:var(--accent)}
.filebtn{display:inline-block;border:1px solid var(--line-2);border-radius:var(--r-s);padding:6px 12px;font-size:12px;font-weight:600;color:var(--ink-2);cursor:pointer;background:var(--surface-2)}

.cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;min-width:660px}
.cal .dow{font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);text-align:center;padding:5px 0}
.day{border:1px solid var(--line);border-radius:var(--r-s);min-height:92px;padding:7px;background:var(--surface);display:flex;flex-direction:column;gap:4px}
.day.pad{background:transparent;border-color:transparent}
.day.today{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.day.dropon,.wday.dropon{background:var(--accent-soft);border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.evt[draggable=true],.wevt[draggable=true]{cursor:grab}
.evt.dragging,.wevt.dragging{opacity:.4}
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
.evrow{display:flex;align-items:flex-end;justify-content:space-between;gap:4px}.evrow .ktags,.evrow .meta{min-width:0}
.inits{display:inline-flex;flex:none;margin-left:auto}.inits i{font-style:normal;width:17px;height:17px;border-radius:50%;color:#fff;font-size:9.5px;font-weight:700;display:inline-grid;place-items:center;border:1.5px solid var(--surface);margin-left:-4px;font-family:var(--sans,inherit)}
.inits i:first-child{margin-left:0}.inits i.more{background:var(--ink-3);font-size:8px}
/* a card that's Live is green, on the Schedule and on the board */
.evt.live,.wevt.live{background:var(--good-soft,#E4F2EA);border-left-color:var(--good)!important}
.evt.live b,.wevt.live h6{color:var(--good)}
.kcard.live{background:var(--good-soft,#E4F2EA);border-color:color-mix(in srgb,var(--good) 35%,transparent)}
.wevt .meta{display:flex;gap:4px;flex-wrap:wrap}

.rvgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}
.rvcard{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:15px 16px;display:flex;flex-direction:column;gap:10px}
.rvcard h4{font-size:15px;margin:0}
.rvcard a.chip{text-decoration:none}
.rvtry{background:var(--accent-soft);border-radius:var(--r-s);padding:9px 11px}
.rvtry p{margin:3px 0 8px;font-size:12.5px;color:var(--ink);line-height:1.45}
.rvtab{min-width:860px}
.rvtab tr.us td{background:var(--good-soft)}
.rvname{font-weight:600;text-align:left;color:var(--ink)}
.rvname:hover{color:var(--accent)}
.note{background:var(--note);border:1px solid var(--note-line);border-radius:var(--r);padding:16px 18px;font-family:var(--sans);font-size:14px;color:var(--note-ink);line-height:1.55}
.note .lbl{color:var(--note-lbl);margin-bottom:7px}
.note b{font-weight:700}
.note em{font-style:normal;text-decoration:underline;text-decoration-color:var(--note-lbl);text-underline-offset:3px}

.toast{position:fixed;left:50%;transform:translateX(-50%) translateY(14px);bottom:calc(22px + env(safe-area-inset-bottom,0px));background:var(--ink);color:var(--bg);font-size:12.5px;font-weight:600;padding:10px 16px;border-radius:999px;z-index:9995;opacity:0;pointer-events:none;transition:all .18s;max-width:90vw;text-align:center;font-family:var(--sans)}
.toast.on{opacity:1;transform:translateX(-50%)}

@media (max-width:860px){
  .grid2{grid-template-columns:1fr}
  .kwed,.kwhead{grid-template-columns:minmax(0,1fr) 70px 74px 92px 28px}
  .livegrid{grid-template-columns:1fr 1fr}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/* ------------------------------------------------------------ fixed lists */
const DEFAULT_REG = {
  platform: { ig:"Instagram", yt:"YouTube" },
  vtype:    { reel:"Reel", long:"Long video", short:"Short", carousel:"Carousel", live:"Live", image:"Image", story:"Story" },
  source:   { keyword:"Keyword research", comment:"Student comment", trend:"Trend", product:"Product" },
  tool:     { vidiq:"vidIQ", trends:"Google Trends", suggest:"YouTube suggest", ahrefs:"Ahrefs", manual:"Manual / none" },
  // what kind of idea it is: counted in 🎯 Individual OKRs ("research 25 helpful ideas a month"); anyone can add their own
  ideacat:  { helpful:"Helpful", product:"Product", experimental:"Experimental" }
};
/* Content types: what an idea becomes. Each has its own icon, the platforms it can go to, its video types, and
   whether Claude can edit it (only vertical videos that go to Shorts / Reels). Kept in space.sx.formats; the team
   can add more (⚙ Content types on the Ideation tab). */
const DEFAULT_FORMATS = [
  { key:"short", name:"Shorts / Reels", icon:"📱", plats:["yt","ig"], defPlats:["yt","ig"], vtypes:["short","reel"], video:true, claude:true,
    hint:"Vertical video up to 60s — a YouTube Short and/or an Instagram Reel. Claude can edit it." },
  { key:"long", name:"Long video", icon:"🎬", plats:["yt"], defPlats:["yt"], vtypes:["long","live"], video:true, claude:false,
    hint:"A full YouTube video (or a live stream). YouTube only." },
  { key:"post", name:"Post", icon:"🖼️", plats:["yt","ig"], defPlats:["ig"], vtypes:["image","carousel"], video:false, claude:false,
    hint:"An image or carousel — an Instagram post or a YouTube community post." },
  { key:"story", name:"Story", icon:"⏳", plats:["ig"], defPlats:["ig"], vtypes:["story"], video:true, claude:false,
    hint:"An Instagram story. Instagram doesn't share stories after 24 hours, so this card is the record of it." },
  { key:"live", name:"Live session", icon:"🔴", plats:["yt","ig"], defPlats:["yt"], vtypes:["live"], video:true, claude:false, live:true,
    hint:"A YouTube or Instagram live session." },
];
let FORMATS=DEFAULT_FORMATS;
const fmtOf = x => FORMATS.find(f=>f.key===(x&&x.format)) || FORMATS[0];
// a live session / stream: planned, then streamed — nothing to upload or edit (types marked live, or named "… Live …", or a live video type)
// the type's own "It's live" switch decides; types made before the switch existed go by their name
const isLiveFmt = F => !!F && (F.live!==undefined ? !!F.live : /\blive\b/i.test(F.name||""));
const isLive = x => isLiveFmt(fmtOf(x)) || (x&&x.vtype)==="live";
// older records had no type: work it out from the video type
function guessFormat(vtype){ return vtype==="long"||vtype==="live" ? "long" : vtype==="image"||vtype==="carousel" ? "post"
  : (FORMATS.find(f=>(f.vtypes||[]).includes(vtype))||FORMATS[0]).key; }
const fmtIcon = x => `<span class="ficon" title="${esc(fmtOf(x).name)}">${fmtOf(x).icon}</span>`;

const STAGES = [
  // the work as it really happens; ids kept from the old board (To Do · Draft · In Progress · In Review · Approved · Published)
  {id:"todo",label:"Ideas"},{id:"draft",label:"To shoot"},{id:"inprogress",label:"Editing"},
  {id:"inreview",label:"Your check"},{id:"approved",label:"Scheduled"},{id:"published",label:"Live"}
];
/* columns a space leaves off its board: MK YAPS has only Ideas → To shoot → Live (no Editing, Your check or Scheduled).
   The stages still exist (Claude's pipeline still passes cards through them); a card in a hidden stage shows in the
   nearest column before it (here: To shoot), and the card's Status buttons step over them */
function stageHidden(id){ return !!SPACE && /^\s*mk\s*yaps\s*$/i.test(SPACE.name||"") && (id==="inprogress"||id==="inreview"||id==="approved"); }
function boardStages(){ return STAGES.filter(s=>!stageHidden(s.id)); }
function boardStageOf(st){ let i=STAGES.findIndex(s=>s.id===st); if(i<0) return st; while(i>0 && stageHidden(STAGES[i].id)) i--; return STAGES[i].id; }
const OLD_COL = { todo:"todo", draft:"draft", progress:"inprogress", review:"inreview", approved:"approved", published:"published" };
const REJECT_REASONS = ["Keyword too broad","Search volume too low","Already covered","Off-brand for Dubuddy","Wrong format for the topic","Not enough to say","Timing is wrong"];
const STATUS_UI = { new:{label:"New",cls:""}, under_review:{label:"Under review",cls:"warn"},
  accepted:{label:"Accepted",cls:"good"}, rejected:{label:"Rejected",cls:"crit"}, parked:{label:"Parked",cls:""} };

/* ------------------------------------------------------------ data shape */
// space.sx = { ideas, cards, reg, igFollowers:[{d,v}], targets:{yt,ig}, culture }
function normalize(space){
  let s = space.sx;
  if(!s || typeof s!=="object"){
    s = { ideas:[], cards:[] };
    // carry over anything typed into the older Social Media board
    (space.ideas||[]).forEach(o=>{ if(!o || !o.title) return;
      s.ideas.push(blankIdea({ id:o.id||uid("i"), idea:String(o.title), why:String(o.note||"") })); });
    (space.cards||[]).forEach(o=>{ if(!o || !o.title) return;
      const c = blankCard({ id:o.id||uid("c"), idea:String(o.title), stage:OLD_COL[o.col]||"todo" });
      if(o.fromIdea && s.ideas.some(i=>i.id===o.fromIdea)){ c.ideaId=o.fromIdea; const i=s.ideas.find(x=>x.id===o.fromIdea); i.status="accepted"; }
      s.cards.push(c); });
  }
  s.ideas = Array.isArray(s.ideas) ? s.ideas : [];
  // content types: the built-in three (their settings can be changed) + any the team added
  const fm = Array.isArray(s.formats) ? s.formats.filter(f=>f&&f.key&&f.name) : [];
  s.formats = DEFAULT_FORMATS.map(d=>Object.assign({}, d, fm.find(f=>f.key===d.key)||{})).concat(fm.filter(f=>!DEFAULT_FORMATS.some(d=>d.key===f.key)));
  FORMATS = s.formats.filter(f=>!f.hidden).length ? s.formats : DEFAULT_FORMATS;
  s.cards = Array.isArray(s.cards) ? s.cards : [];
  s.tasks = Array.isArray(s.tasks) ? s.tasks : [];   // ✅ Tasks: general jobs for the content team, not tied to a card
  // 🗑 recycle bin: deleted cards wait here 7 days (Restore), then they and their files are gone: [{card, at, by}]
  s.bin = Array.isArray(s.bin) ? s.bin.filter(x=>x && x.card && x.card.id && x.at) : [];
  s.reg = s.reg && typeof s.reg==="object" ? s.reg : {};
  Object.keys(DEFAULT_REG).forEach(k=>{ s.reg[k] = Object.assign({}, DEFAULT_REG[k], s.reg[k]||{}); });
  s.igFollowers = Array.isArray(s.igFollowers) ? s.igFollowers.filter(f=>f && f.d && f.v!=null) : [];
  s.targets = Object.assign({ yt:80000, ig:20000 }, s.targets||{});
  // other targets: [{id, platform:"yt"|"ig", metric, period:"week"|"month"|"quarter", target}]
  s.goals = Array.isArray(s.goals) ? s.goals.filter(g=>g && GOAL_METRICS[g.metric]) : [];
  s.culture = typeof s.culture==="string" ? s.culture : "";
  // Keep an Eye on 2nd Love: competitor accounts [{id, name, ig, yt, readings:[{d,ig,yt,igPosts,ytPosts,topViews}], f:{…}, ideaId}]
  s.rivals = Array.isArray(s.rivals) ? s.rivals.filter(r=>r && r.name) : [];
  s.rivals.forEach(r=>{ if(!r.id) r.id=uid("rv"); r.f = r.f && typeof r.f==="object" ? r.f : {}; r.readings = Array.isArray(r.readings) ? r.readings.filter(x=>x && x.d) : []; });
  s.manual = s.manual && typeof s.manual==="object" ? s.manual : {};   // typed-in counts: "yt:webinars:2026-10-06" -> n
  s.proofs = s.proofs && typeof s.proofs==="object" ? s.proofs : {};   // proof behind each: same key -> [{id, n, link, img, note, by, at}]
  s.postTags = s.postTags && typeof s.postTags==="object" ? s.postTags : {};
  // Reels' new followers, typed in from Instagram Insights (Meta's API won't give them): post key -> n
  s.typedFollows = s.typedFollows && typeof s.typedFollows==="object" ? s.typedFollows : {};   // post key -> {tag name: value}
  s.views = Array.isArray(s.views) ? s.views.filter(v=>v && Array.isArray(v.rules)) : [];   // saved post filters
  // any field missing on an older record gets its default, so nothing below can trip on it
  const fill=(o,d)=>{ Object.keys(d).forEach(k=>{ if(o[k]===undefined || o[k]===null && typeof d[k]==="string") o[k]=d[k]; }); return o; };
  s.ideas.forEach(i=>{ fill(i, blankIdea({ id:i.id||uid("i"), created:i.created||today() }));
    i.comments = Array.isArray(i.comments) ? i.comments : []; i.keywords = Array.isArray(i.keywords) ? i.keywords : [];
    i.extra = Array.isArray(i.extra) ? i.extra.filter(x=>x && x.label) : [];
    if(!STATUS_UI[i.status]) i.status="new";
    i.platforms=plats(i); i.platform=i.platforms[0];
    if(!i.format || !s.formats.some(f=>f.key===i.format)) i.format=guessFormat(i.vtype); });
  s.cards.forEach(c=>{ fill(c, blankCard({ id:c.id||uid("c") })); c.extra = Array.isArray(c.extra) ? c.extra.filter(x=>x && x.label) : []; c.pre = c.pre || {}; c.pre.keywords = Array.isArray(c.pre.keywords) ? c.pre.keywords : [];
    c.post = c.post || {reel:null,thumb:null,postUrl:""}; if(!STAGES.some(x=>x.id===c.stage)) c.stage="todo";
    c.platforms=plats(c); c.platform=c.platforms[0];
    if(!c.format || !s.formats.some(f=>f.key===c.format)) c.format=guessFormat(c.vtype);
    c.post.links = c.post.links && typeof c.post.links==="object" ? c.post.links : (c.post.postUrl ? {[c.platform]:c.post.postUrl} : {}); });
  space.sx = s;
  return s;
}
function uid(p){ return p + Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
/* "Your own boxes" on an idea or a card: [{label, value}] — anything the fixed boxes don't cover */
function ownBoxes(list){
  return `<div class="block" id="ownBoxes"><div class="block-h"><h4>Your own boxes</h4><span class="hint">Thumbnail text, pinned comment, anything the boxes above don't cover</span></div>
    ${list.map((x,k)=>`<div class="fld" data-xbox="${k}" data-label="${esc(x.label)}"><label for="xb-${k}" style="display:flex;gap:8px;align-items:center">${esc(x.label)}
        <button type="button" class="linkbtn" data-xdel="${k}" data-w="1" style="margin-left:auto">remove</button></label>
      <textarea id="xb-${k}">${esc(x.value||"")}</textarea></div>`).join("")}
    <button type="button" class="btn sm" data-xadd data-w="1">+ Add a box</button></div>`;
}
// 🤖 what Claude gets from a card: every box on it, by step, with the box's own label, plus every box of its idea.
// Read from the open card itself (and the idea's fields + own boxes), so boxes added or renamed later come along too.
/* 📎 a text box that also takes pictures for reference: each picture is uploaded (the page's uploadPhoto) and kept as a link */
// a picture is either a link (older ones: a smaller copy) or an original kept in the card's storage: { file, name, size, w, h }
function picsHtml(imgs){ return (imgs||[]).map((u,k)=>{ const o=u&&typeof u==="object";
  return `<span class="pic${o?" orig":""}" ${o?`data-picf="${esc(u.file)}"`:""}>${o?`<a data-picview target="_blank" rel="noopener"><img data-picimg alt="Reference picture ${k+1}: ${esc(u.name||"")}" loading="lazy"></a>`
      :`<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Reference picture ${k+1}" loading="lazy"></a>`}
    ${o?`<a class="picdl" data-picdl aria-disabled="true" title="Download the original${u.w?` (${u.w}×${u.h})`:""}" aria-label="Download ${esc(u.name||"picture "+(k+1))}">⬇</a>`
      :`<a class="picdl" href="${esc(u)}" target="_blank" rel="noopener" download title="Open the saved copy (a smaller copy — attach the original again for full quality)" aria-label="Open picture ${k+1}">⬇</a>`}
    ${canEdit()?`<button type="button" class="picx" data-picx="${k}" title="Remove this picture" aria-label="Remove picture ${k+1}">×</button>`:""}</span>`; }).join(""); }
function picBox(id, label, text, imgs, ph){
  return `<div class="fld"><label for="${id}">${esc(label)}</label><div class="picbox">
    <textarea id="${id}" placeholder="${esc(ph||"")}">${esc(text||"")}</textarea>
    <div class="picrow" data-pics="${id}">${picsHtml(imgs)}${canEdit()?`<label class="picadd">📎 Add picture<input type="file" accept="image/*" multiple hidden></label><span class="hint">or drop / paste a picture here</span>`:""}<span class="hint" data-picst></span></div></div></div>`;
}
// store: { card } — pictures go to that card's storage as originals (no shrinking), each with a Download;
// without it (or without the file storage) they're uploaded as before
function wirePicBox(root, id, arr, onChange, store){
  const row=root.querySelector(`[data-pics="${id}"]`); if(!row) return;
  const st=row.querySelector("[data-picst]");
  const toStore = store && store.card && window.PIPE && PIPE.mode()!=="off";
  const links=()=>{ const objs=arr.filter(u=>u&&typeof u==="object"); if(!objs.length || !(window.PIPE && PIPE.mode()!=="off") || !store || !store.card) return;
    PIPE.designLinks(store.card.id, objs.map(o=>({ file:o.file, name:o.name })), "pics").then(L=>{ if(!row.isConnected) return;
      row.querySelectorAll("[data-picf]").forEach(p=>{ const l=L[p.dataset.picf]; if(!l) return;
        const im=p.querySelector("[data-picimg]"); if(im) im.src=l.view; const v=p.querySelector("[data-picview]"); if(v) v.href=l.view;
        const d=p.querySelector("[data-picdl]"); if(d){ d.href=l.dl; d.removeAttribute("aria-disabled"); } }); })
      .catch(e=>{ if(st) st.textContent="Couldn't get the picture links: "+e.message; }); };
  const bind=()=>{ row.querySelectorAll("[data-picx]").forEach(b=>b.onclick=()=>{ arr.splice(+b.dataset.picx,1); redraw(); onChange(); }); links(); };
  const redraw=()=>{ row.querySelectorAll(".pic").forEach(e=>e.remove()); row.insertAdjacentHTML("afterbegin", picsHtml(arr)); bind(); };
  bind();
  const inp=row.querySelector("input[type=file]"); if(!inp) return;
  const add=async files=>{ const fs=[...files].filter(f=>/^image\//.test(f.type)); if(!fs.length){ st.textContent="Only pictures can go here."; return; }
    if(toStore){ for(const f of fs){ st.textContent="Uploading…";   // the original file, as it is
      try{ const dim=await new Promise(ok=>{ const u=URL.createObjectURL(f), im=new Image(); im.onload=()=>{ ok({ w:im.naturalWidth, h:im.naturalHeight }); URL.revokeObjectURL(u); }; im.onerror=()=>{ ok({}); URL.revokeObjectURL(u); }; im.src=u; });
        if(!/\.(png|jpe?g|webp)$/i.test(f.name)){ st.textContent="Add a PNG, JPG or WebP picture."; return; }
        const up=await PIPE.designUpload(store.card.id, f, pc=>{ st.textContent=`Uploading ${f.name} — ${pc}%`; }, "pics");
        arr.push(Object.assign({ file:up.file, name:f.name, size:f.size, at:new Date().toISOString() }, dim.w?{ w:dim.w, h:dim.h }:{})); redraw(); onChange(); }
      catch(e){ st.textContent="Couldn't upload the picture: "+(e.message||e); return; } }
      st.textContent=""; return; }
    if(typeof uploadPhoto!=="function"){ st.textContent="Uploading isn't available here."; return; }
    for(const f of fs){ st.textContent="Uploading…";
      try{ arr.push(await uploadPhoto(f)); redraw(); onChange(); }catch(e){ st.textContent="Couldn't upload the picture: "+(e.message||e); return; } }
    st.textContent=""; };
  inp.onchange=()=>{ const fs=[...inp.files]; inp.value=""; if(fs.length) add(fs); };
  // drop pictures anywhere on the box, or paste one into the text
  const box=row.closest(".picbox"), ta=box.querySelector("textarea");
  const hasFiles=e=>e.dataTransfer && [...(e.dataTransfer.types||[])].includes("Files");
  box.addEventListener("dragover",e=>{ if(!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect="copy"; box.classList.add("dropping"); });
  box.addEventListener("dragleave",e=>{ if(!box.contains(e.relatedTarget)) box.classList.remove("dropping"); });
  box.addEventListener("drop",e=>{ if(!hasFiles(e)) return; e.preventDefault(); box.classList.remove("dropping"); add(e.dataTransfer.files); });
  if(ta) ta.addEventListener("paste",e=>{ const fs=[...((e.clipboardData&&e.clipboardData.files)||[])].filter(f=>/^image\//.test(f.type)); if(fs.length){ e.preventDefault(); add(fs); } });
}
const IDEA_BOX = { idea:"Idea", studentWhy:"Why should students watch this video?", hook:"Hook", cta:"CTA (call to action)",
  title:"Title", desc:"Description", hashtags:"Hashtags", why:"Why this topic (research)", source:"Research source", tool:"Research tool",
  keywords:"Keywords", platform:"Post on", platforms:"Post on", vtype:"Video type", format:"Format" };
const IDEA_SKIP = ["id","by","created","status","comments","extra","cardId","card","updated","at"];
function boxValue(el){
  if(el.tagName === "SELECT"){ const o = el.selectedOptions && el.selectedOptions[0]; return o ? o.textContent.trim() : el.value; }
  if(/^(file|checkbox|radio|hidden|button|submit)$/i.test(el.type || "")) return "";
  return String(el.value || "").trim();
}
function cardContext(c){
  const out = { card: [], idea: [] }, D = $("#drawer");
  if(D){
    const groups = [...D.querySelectorAll("details.stp")].map(st => ({ step: (st.querySelector("summary b")||{}).textContent || st.dataset.step, el: st.querySelector(".stp-b") }));
    const side = D.querySelector(".cv-side"); if(side) groups.push({ step: "Details (side panel)", el: side });
    groups.forEach(g => {
      if(!g.el) return; const boxes = [];
      g.el.querySelectorAll(".fld").forEach(f => {
        if(f.closest("#pipePanel,.ebrief,[data-cmthost]")) return;
        const l = f.querySelector("label"), inp = f.querySelector("textarea,input,select"); if(!l || !inp) return;
        const label = (f.dataset.label || l.textContent || "").replace(/✕/g, "").trim(), v = boxValue(inp);
        if(label && v) boxes.push({ box: label, value: v.slice(0, 4000) });
      });
      if(boxes.length) out.card.push({ step: g.step.trim(), boxes });
    });
  }
  const i = c.ideaId ? IDEAS.find(x => x.id === c.ideaId) : null;
  if(i){
    Object.keys(i).forEach(k => { if(IDEA_SKIP.includes(k)) return; let v = i[k];
      if(Array.isArray(v)) v = v.map(x => typeof x === "string" ? x : x && (x.kw || x.keyword || x.term || x.text)).filter(Boolean).join(", ");
      if(typeof v !== "string" && typeof v !== "number") return; v = String(v).trim();
      if(v) out.idea.push({ box: IDEA_BOX[k] || k, value: v.slice(0, 4000) }); });
    (i.extra || []).forEach(x => { if(x.value && String(x.value).trim()) out.idea.push({ box: x.label, value: String(x.value).trim().slice(0, 4000) }); });
  }
  return out;
}
const readOwn = () => [...$("#drawer").querySelectorAll("[data-xbox]")].map(el=>({ label:el.dataset.label, value:el.querySelector("textarea").value.trim() }));
function wireOwn(obj, read, markDirty, redraw){
  const a=$("#drawer").querySelector("[data-xadd]");
  if(a) a.onclick=()=>{ const label=(prompt("What should the new box be called?","Thumbnail text")||"").trim(); if(!label) return;
    read(); obj.extra.push({ label, value:"" }); markDirty(); redraw();
    setTimeout(()=>{ const t=$("#xb-"+(obj.extra.length-1)); if(t) t.focus(); }, 60); };
  $("#drawer").querySelectorAll("[data-xdel]").forEach(b=>b.onclick=()=>{ read();
    const x=obj.extra[Number(b.dataset.xdel)]; if(x && x.value && !confirm(`Remove the box “${x.label}” and what's written in it?`)) return;
    obj.extra.splice(Number(b.dataset.xdel),1); markDirty(); redraw(); });
}
function blankIdea(o){ return Object.assign({ id:uid("i"), idea:"", by:"", created:today(), hook:"", cta:"", platform:"ig", vtype:"reel",
  source:"", tool:"", cat:"", keywords:[], title:"", desc:"", hashtags:"", why:"", studentWhy:"", status:"new", comments:[], extra:[] }, o||{}); }
function blankCard(o){ return Object.assign({ id:uid("c"), ideaId:null, idea:"", platform:"ig", vtype:"reel", stage:"todo", raw:null,
  pre:{source:"",tool:"",keywords:[],why:"",title:"",desc:"",hashtags:""},
  post:{reel:null,thumb:null,postUrl:"",links:{}}, scheduled:null, published:null, acceptedOn:today(), metrics:null, override:null }, o||{}); }

/* ------------------------------------------------------------ module state */
let SPACE=null, S=null, IDEAS=[], CARDS=[], REG=DEFAULT_REG, HOST=null, R=null, OPT={};
let TAB="summary", CHARTMODE="bar";
const FILTERS = { period:"thismonth", from:"", to:"", vtypes:null, platforms:null };   // opens on this month: the 1st → today
let IDEA_WHO = "";   // Summary → Ideas submitted: one person, or "" for everyone
/* filter chips folded away under one "🔎 Filters · … ▾" line (stays open once opened) */
const FDROP_OPEN = {};
function fdrop(key, label, inner){
  return `<details class="fdrop" data-fdrop="${key}" ${FDROP_OPEN[key]?"open":""}><summary>${esc(label)} <span class="fdc">▾</span></summary><div class="fdb">${inner}</div></details>`;
}
function wireFdrop(root){ root.querySelectorAll("details.fdrop").forEach(d=>{ d.ontoggle=()=>{ FDROP_OPEN[d.dataset.fdrop]=d.open; }; }); }
const SCHED = { view:"month", cursor:null, vtypes:null, platforms:null };
const LIVE = { team:null, status:"idle", posts:[], snaps:[], geo:[], lastAt:null, lastBy:{}, since:null, err:"", syncing:false, result:null };

/* ------------------------------------------------------------ helpers */
const $ = s => R.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = n => n==null ? "—" : Number(n).toLocaleString("en-IN");
const kfmt = n => n==null ? "—" : n>=1000 ? (n/1000).toFixed(n>=10000?0:1)+"k" : String(n);
/* 🖼 the Design step's files: c.post.files = [{ file, name, size, type, w, h, at, by }] in the order they were added (stored in
   the pipeline's file storage, byte-for-byte). Old cards may only have c.post.reel = { name, size, preview } (a small preview). */
const DLINKS={};   // card id → { at, links } — download links for its Design files (good for 6 h; refreshed after 4)
async function designLinks(c){ const k=c.id, have=DLINKS[k], files=designOf(c).map(f=>({ file:f.file, name:f.name }));
  if(have && Date.now()-have.at<4*3600e3 && files.every(f=>have.links[f.file])) return have.links;
  const links=await PIPE.designLinks(c.id, files); DLINKS[k]={ at:Date.now(), links }; return links; }
const designOf = c => (c && c.post && Array.isArray(c.post.files)) ? c.post.files : [];
const hasEditFile = c => !!(c && c.post && (c.post.reel || designOf(c).length));
const mb = b => b==null ? "" : b>=1e9 ? (b/1e9).toFixed(1)+" GB" : b>=1e6 ? (b/1e6).toFixed(b>=1e8?0:1)+" MB" : Math.max(1,Math.round(b/1e3))+" KB";
const dmy = s => s ? new Date(s+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"}) : "—";
const dow = s => s ? new Date(s+"T00:00:00").toLocaleDateString("en-GB",{weekday:"long"}) : "";

// text from a rich-text box (richtext.js keeps light markdown): shown formatted
const rich = v => window.RT ? RT.html(v) : esc(v);
const days = (a,b) => Math.round((new Date(b)-new Date(a))/86400000);
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
function today(){ return iso(new Date()); }
function addDays(s,n){ const d=new Date(s+"T00:00:00"); d.setDate(d.getDate()+n); return iso(d); }
const mmss = s => s==null ? "—" : Math.floor(s/60)+":"+String(Math.round(s%60)).padStart(2,"0");
function ago(t){ if(!t) return "never"; const m=Math.round((Date.now()-new Date(t).getTime())/60000);
  return m<2 ? "just now" : m<60 ? m+" min ago" : m<1440 ? Math.round(m/60)+" h ago" : Math.round(m/1440)+" days ago"; }
function canEdit(){ return !!(OPT.canEdit && OPT.canEdit()); }
function meName(){ try{ return (OPT.me && OPT.me()) || ""; }catch(_){ return ""; } }

function hue(name){ let h=0; for(const ch of String(name)) h=(h*31+ch.charCodeAt(0))%360; return h; }
function avatar(name){ const n=String(name||"?").trim()||"?";
  return `<span class="av" style="background:hsl(${hue(n)} 48% 42%)">${esc(n[0].toUpperCase())}</span>`; }
const who = n => `<span class="who">${avatar(n)}${esc(n||"—")}</span>`;
const VBASE = {reel:"var(--c1)",long:"var(--c2)",short:"var(--c3)",carousel:"var(--c4)",live:"var(--crit)",image:"var(--good)",story:"#B3417A"};
function vtypeColor(k){ return VBASE[k] || ["var(--c2)","var(--c4)","var(--c1)","var(--c3)"][hue(k)%4]; }
const regLabel = (kind,k) => REG[kind][k] || "";
const vtypeLabel = k => regLabel("vtype",k) || k;
const vtag = v => `<span class="tag" style="background:color-mix(in srgb,${vtypeColor(v)} 15%,transparent);color:${vtypeColor(v)}">${esc(vtypeLabel(v).toLowerCase())}</span>`;
function platColor(k){ return k==="yt"?"var(--c1)":k==="ig"?"var(--c3)":(hue(k)%2?"var(--c2)":"var(--c4)"); }
function platShort(k){ const l=regLabel("platform",k)||k; return k==="yt"?"YT":k==="ig"?"INSTA":l.toUpperCase().slice(0,7); }
const ptag = k => `<span class="plat" style="background:color-mix(in srgb,${platColor(k)} 15%,transparent);color:${platColor(k)}">${esc(platShort(k))}</span>`;
/* One video can go to several platforms (a vertical video = a YouTube Short AND an Instagram Reel).
   .platforms holds them all; .platform stays the first one, which the numbers and filters still use. */
const plats = x => (x && Array.isArray(x.platforms) && x.platforms.length) ? x.platforms : [(x && x.platform) || "ig"];
const both = x => plats(x).includes("yt") && plats(x).includes("ig");
const ptags = x => plats(x).map(ptag).join("");
// "short" on a card going to both = one vertical video, posted as a Short and as a Reel
const vtagFor = x => both(x) && (x.vtype==="short"||x.vtype==="reel")
  ? `<span class="tag" style="background:color-mix(in srgb,${vtypeColor("short")} 15%,transparent);color:${vtypeColor("short")}">short + reel</span>` : vtag(x.vtype);
/* Category tags: one per platform the post went to, named the way the team says it —
   YT Short, YT Long video, YT Live, YT Community post, Insta Reel, Insta Post, Insta Story, Insta Live.
   A vertical video posted on both gets two: YT Short + Insta Reel. */
function kindOf(pl, vt){
  const vert = vt==="short"||vt==="reel", post = vt==="image"||vt==="carousel";
  if(pl==="yt") return vert?"YT Short":vt==="long"?"YT Long video":vt==="live"?"YT Live":post||vt==="community"?"YT Community post":"YT "+vtypeLabel(vt);
  if(pl==="ig") return vert?"Insta Reel":post?"Insta Post":vt==="story"?"Insta Story":vt==="live"?"Insta Live":"Insta "+vtypeLabel(vt);
  return platShort(pl)+" "+vtypeLabel(vt);
}
function kindColor(pl, vt){ const post=vt==="image"||vt==="carousel"; return vt==="live"?"var(--crit)":vt==="story"?VBASE.story:post?(pl==="yt"?"var(--c4)":"var(--good)")
  : vt==="long"?"var(--c2)":pl==="yt"?"var(--c1)":"var(--c3)"; }
const ktag = (pl, vt, faded) => `<span class="ktag ${faded?"faded":""}" style="--kc:${kindColor(pl,vt)}">${esc(kindOf(pl,vt))}</span>`;
const ktags = x => plats(x).map(pl=>ktag(pl, x.vtype)).join("");
// a tag from its label alone (for the category filter)
const ktagFromLabel = l => `<span class="ktag" style="--kc:${/Story$/.test(l)?VBASE.story:/Live$/.test(l)?"var(--crit)":/Long video$/.test(l)?"var(--c2)":/^YT /.test(l)?"var(--c1)":"var(--c3)"}">${esc(l)}</span>`;
let PROCF=[], PROCOPEN=false;
/* the assigned people's initials (S for Shivam…), each person in their own colour; the full names on hover */
const INI_COLORS=["#C8511B","#6246D4","#0F7F86","#B3417A","#17784F","#9A7C00","#3B6FB6","#AE2318"];
function initials(c){ const names=String(c.owner||"").split(",").map(x=>x.trim()).filter(Boolean); if(!names.length) return "";
  return `<span class="inits" title="${esc(names.join(", "))}">${names.slice(0,3).map(n=>`<i style="background:${INI_COLORS[hue(n.toLowerCase())%INI_COLORS.length]}">${esc(n.charAt(0).toUpperCase())}</i>`).join("")}${names.length>3?`<i class="more">+${names.length-3}</i>`:""}</span>`; }   // Content Process: categories shown ([] = all), and whether the dropdown is open
// which video types make sense for the chosen platforms (a type tied to one platform only shows for it)
function vtypeOptions(pl,fmt){
  if(fmt && (fmt.vtypes||[]).length){   // the type decides; on two platforms a Short and a Reel are the same vertical video
    let v=fmt.vtypes.filter(k=>REG.vtype[k]!==undefined || k===fmt.key);
    const set=new Set(pl);
    v=v.filter(k=>!TYPE_PLAT[k] || set.has(TYPE_PLAT[k]) || (set.has("yt")&&set.has("ig")&&(k==="short"||k==="reel")));
    if(set.has("yt")&&set.has("ig")) v=v.filter(k=>k!=="reel");
    return v.length?v:[fmt.vtypes[0]];
  }
  const set=new Set(pl), on=k=>!TYPE_PLAT[k] || set.has(TYPE_PLAT[k]) || (k==="live");
  const out=Object.keys(REG.vtype).filter(on);
  if(set.has("yt")&&set.has("ig")) return out.filter(k=>k!=="reel" && k!=="long" && k!=="carousel" && k!=="image");
  return out;
}
function vtypeSelect(id,val,pl,fmt){
  const isBoth=pl.includes("yt")&&pl.includes("ig"), opts=vtypeOptions(pl,fmt);
  if(isBoth && val==="reel") val="short";
  if(!opts.includes(val)) val=opts[0];
  return `<select id="${id}">${opts.map(k=>`<option value="${k}" ${val===k?"selected":""}>${esc(isBoth&&k==="short"?"Short + Reel (vertical video)":vtypeLabel(k))}</option>`).join("")}
    <option value="__other">+ Write another…</option></select>
   <input id="${id}-other" class="otherin" placeholder="e.g. Podcast clip, Story" hidden>`;
}
// platform checkboxes (YouTube, Instagram, and any the team added)
function platPicker(id,pl,fmt){
  const allowed=fmt&&(fmt.plats||[]).length?fmt.plats:Object.keys(REG.platform);
  return `<div class="platpick" id="${id}">${allowed.filter(k=>REG.platform[k]!==undefined).map(k=>`<label class="pp-chk ${pl.includes(k)?"on":""}">
    <input type="checkbox" value="${k}" ${pl.includes(k)?"checked":""}> ${ptag(k)} ${esc(regLabel("platform",k))}</label>`).join("")}</div>`;
}
function readPlats(id,fallback){ const el=$("#"+id); if(!el) return fallback;
  const v=[...el.querySelectorAll("input:checked")].map(x=>x.value); return v.length?v:fallback; }
function toast(m){ const t=$("#toast"); if(!t) return; t.textContent=m; t.classList.add("on"); clearTimeout(t._x); t._x=setTimeout(()=>t.classList.remove("on"),m.length>80?6000:2600); }

// every change goes through here: the app re-draws and saves for the team
function save(){
  if(!canEdit()){ toast("You can view this space but not edit it"); return false; }
  try{ histDiff(); }catch(e){ console.warn("history", e); }
  if(OPT.save) OPT.save();
  return true;
}
/* ---- 🕘 History: every saved change to a card or idea — who, which field, old → new (team_activity; comments.js shows it) ---- */
const at=(o,p)=>p.split(".").reduce((x,k)=>x==null?x:x[k],o);
const H_CARD=[["stage","Status",v=>(STAGES.find(x=>x.id===v)||{}).label||v],["idea","Idea"],["pre.title","Title"],["pre.desc","Description"],["pre.script","Script"],
  ["pre.hashtags","Hashtags"],[x=>plats(x),"Post on",v=>v.map(k=>regLabel("platform",k)||k).join(", ")],["vtype","Video type",v=>regLabel("vtype",v)||v],
  ["scheduled","Goes live on",v=>v?dmy(v):""],["time","Time"],["shoot.hook","Hook"],["shoot.points","Talking points"],["shoot.cta","Closing line"],
  ["shoot.tips","Shooting notes"],["raw","Raw video",v=>!v?"":v.kind==="link"?v.url:v.name],["raw.audio","Audio (WAV)",v=>v?"made":""],
  ["raw.clean","Cleaned audio",v=>v?v.name:""],["post.reel","Edited video",v=>v?v.name:""],["post.files","Design files",v=>(v||[]).map(f=>f.name).join(", ")],["post.thumb","Thumbnail",v=>v?v.name:""],
  ["post.postUrl","Post link"],["extra","Own boxes",v=>(v||[]).map(x=>x.label+": "+(x.value||"")).join(" · ")]];
const H_IDEA=[["status","Status",v=>(STATUS_UI[v]||{}).label||v],["idea","Idea"],["by","Reported by"],["cat","Idea category",v=>regLabel("ideacat",v)||v],["hook","Hook"],["cta","CTA"],["title","Title"],
  ["desc","Description"],["hashtags","Hashtags"],["why","Why this idea"],[x=>plats(x),"Post on",v=>v.map(k=>regLabel("platform",k)||k).join(", ")],
  ["vtype","Video type",v=>regLabel("vtype",v)||v],["extra","Own boxes",v=>(v||[]).map(x=>x.label+": "+(x.value||"")).join(" · ")]];
const H_TASK=[["title","Title"],["status","Status",v=>(tkStages().find(x=>x[0]===v)||[,v])[1]],[x=>(x.ownerIds||[]).map(taskName).filter(Boolean).join(", "),"Assigned to"],
  ["due","Due"],[x=>(x.labels||[]).join(", "),"Labels"],["details","Details"],[x=>(x.imgs||[]).length,"Pictures"]];
const HIST={ src:null, card:new Map(), idea:new Map(), task:new Map() };
const hSnap=(o,spec)=>{ const out={}; spec.forEach(([g,l,f])=>{ const v=typeof g==="function"?g(o):at(o,g);
  let t=f?f(v):v; t=t==null?"":typeof t==="object"?JSON.stringify(t):String(t); out[l]=t.slice(0,600); }); return out; };
function histBase(){ HIST.src=S; HIST.card=new Map(CARDS.map(c=>[c.id,hSnap(c,H_CARD)])); HIST.idea=new Map(IDEAS.map(i=>[i.id,hSnap(i,H_IDEA)])); HIST.task=new Map((S.tasks||[]).map(t=>[t.id,hSnap(t,H_TASK)])); }
function histDiff(){
  if(!window.CMT || !CMT.log || !SPACE) return;
  if(HIST.src!==S){ histBase(); return; }
  const ev=[], scope="cs:"+SPACE.id;
  [["card",CARDS,H_CARD,c=>c.pre&&c.pre.title||c.idea],["idea",IDEAS,H_IDEA,i=>i.idea],["task",S.tasks||[],H_TASK,t=>t.title]].forEach(([kind,list,spec,name])=>{
    const base=HIST[kind], seen=new Set();
    list.forEach(o=>{ seen.add(o.id); const now=hSnap(o,spec), old=base.get(o.id), place="card:"+kind+":"+o.id, label=(kind==="idea"?"idea":kind==="task"?"task":"card")+" “"+String(name(o)||o.id).slice(0,80)+"”";
      if(!old){ ev.push({ place, scope, place_label:label, field:"created", old_val:"", new_val:String(name(o)||"") }); }
      else Object.keys(now).forEach(l=>{ if(now[l]!==old[l]) ev.push({ place, scope, place_label:label, field:l, old_val:old[l], new_val:now[l] }); });
      base.set(o.id, now); });
    [...base.keys()].filter(id=>!seen.has(id)).forEach(id=>{ const old=base.get(id);
      ev.push({ place:"card:"+kind+":"+id, scope, place_label:(kind==="idea"?"idea":kind==="task"?"task":"card")+" “"+String(old.Title||old.Idea||id).slice(0,80)+"”", field:"deleted", old_val:"", new_val:"" });
      base.delete(id); });
  });
  if(ev.length) CMT.log(ev.slice(0,200));
}
const slug = s => "x_"+String(s).toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,28);
function regAdd(kind,label){
  label=String(label).trim(); if(!label) return "";
  const hit=Object.entries(REG[kind]).find(([,v])=>v.toLowerCase()===label.toLowerCase());
  if(hit) return hit[0];
  const k=slug(label)||("x_"+Date.now()); REG[kind][k]=label;
  if(kind==="platform"){ if(!FILTERS.platforms.includes(k)) FILTERS.platforms.push(k); if(!SCHED.platforms.includes(k)) SCHED.platforms.push(k); }
  if(kind==="vtype"){ if(!FILTERS.vtypes.includes(k)) FILTERS.vtypes.push(k); if(!SCHED.vtypes.includes(k)) SCHED.vtypes.push(k); }
  return k;
}

/* --- gates --- */
function gResearch(p){ const k=p.keywords||[]; const prim=k.find(x=>x.rank==="primary")||k[0];
  return !!(p.source && p.tool && prim && prim.kw && prim.vol!=null && p.why); }
function gCopy(p){ return !!(p.title && p.desc && p.hashtags); }
function gEdited(c){   // an edited video (Claude's or your own) + a thumbnail where YouTube needs one
  if(isLive(c)) return true;   // a live session has no edit
  const j=window.PIPE&&PIPE.job(c.id), byClaude=!!(j&&j.media&&(j.media.yt||j.media.ig));
  return !!((hasEditFile(c)||byClaude) && (!plats(c).includes("yt") || c.vtype!=="long" || c.post?.thumb)); }
function gAssets(c){
  if(isLive(c)) return !!c.post?.postUrl;
  const j=window.PIPE&&PIPE.job(c.id), byClaude=!!(j&&j.media&&(j.media.yt||j.media.ig));   // Claude's render counts as the edited file
  return !!((hasEditFile(c)||byClaude) && c.post?.postUrl && (!plats(c).includes("yt") || c.vtype!=="long" || c.post?.thumb)); }
// Ideas → To shoot → Editing are free (the research block is off for now) · leaving Editing needs the edited video ·
// leaving Your check needs the copy · going Live needs the link
function gateFor(f){ return f==="inreview"?"copy":f==="approved"?"live":null; }   // leaving Editing no longer needs the edited video
function prepMissing(c){ const p=c.pre||{}, k=p.keywords||[], prim=k.find(x=>x.rank==="primary")||k[0], out=[];
  if(!(gResearch(p)||c.override)){
    if(!p.source) out.push("idea source"); if(!p.tool) out.push("research tool");
    if(!prim||!prim.kw) out.push("primary keyword"); else if(prim.vol==null) out.push("keyword volume");
    if(!p.why) out.push("why this idea"); }
  if(!p.title) out.push("title"); if(!p.desc) out.push("description"); if(!p.hashtags) out.push("hashtags");
  return out; }
function gatePass(c,g){ if(g==="research") return gResearch(c.pre)||!!c.override;
  if(g==="prep") return !prepMissing(c).length;
  if(g==="copy") return gCopy(c.pre); if(g==="edited") return gEdited(c); if(g==="live") return !!c.post?.postUrl;
  if(g==="assets") return gAssets(c); return true; }
const GATE_MSG = { research:"Research block incomplete — needs idea source, research tool, a primary keyword with its volume, and why this idea.",
  copy:"Title, description and hashtags must be set before it's scheduled.",
  edited:"Needs the edited video (Claude's or your own) — and a thumbnail for long YouTube videos.",
  live:"Needs the live post link — Claude adds it when it posts.",
  assets:"Post-production incomplete — needs the edited video (Claude's or your own), the post link, and a thumbnail for long YouTube videos." };
// what a gate still needs, in words for this card's type (a post has a design, not an edit; only long YouTube videos need a thumbnail)
function gateMsg(c,g){ const F=fmtOf(c), thumb=F.video&&c.vtype==="long"&&plats(c).includes("yt");
  if(g==="edited"){ const need=[!(hasEditFile(c)||(window.PIPE&&PIPE.job(c.id)&&(PIPE.job(c.id).media||{}).yt)||(window.PIPE&&PIPE.job(c.id)&&(PIPE.job(c.id).media||{}).ig))&&(F.video?(F.claude?"the edited video (Claude's or your own)":"the edited video"):"the finished design"),
      thumb&&!c.post?.thumb&&"the thumbnail"].filter(Boolean);
    return "Needs "+(need.join(" and ")||"the edited video")+"."; }
  if(g==="live") return "Needs the "+plats(c).map(pl=>regLabel("platform",pl)||pl).join(" / ")+" link"+(F.claude?" — Claude adds it when it posts.":".");
  return GATE_MSG[g]; }
const forceMove = () => { try{ return !!(OPT.canForceMove && OPT.canForceMove()); }catch(_){ return false; } };
function canMove(c,to){ const fi=STAGES.findIndex(s=>s.id===c.stage), ti=STAGES.findIndex(s=>s.id===to);
  if(ti<=fi || forceMove()) return {ok:true};   // backwards is always fine; Aditya and Mannat may move any card anywhere
  for(let i=fi;i<ti;i++){ const g=gateFor(STAGES[i].id); if(g&&!gatePass(c,g))
    return {ok:false,msg:g==="prep"?`Fill in the research and copy before Editing. Missing: ${prepMissing(c).join(", ")}.`:gateMsg(c,g)}; }
  return {ok:true}; }
function moveCard(c,to){ if(!canEdit()){ toast("You can view this space but not edit it"); return false; }
  const v=canMove(c,to); if(!v.ok){ toast(v.msg); return false; }
  if(to==="published"&&!c.published){ c.published=today();
    if(!c.metrics) c.metrics={views:null,likes:null,comments:null,shares:null,watch:null,ctr:null}; }
  c.stage=to; save(); return true; }

/* Summary date range. Presets count today as a day ("Last 7 days" = today and the 6 before it);
   "custom" uses FILTERS.from / FILTERS.to, both inclusive. */
const PERIODS = [["thismonth","This month"],["lastmonth","Last month"],["week","Last 7 days"],["month","Last 30 days"],["quarter","Last 90 days"],["custom","Custom range"]];
function periodRange(){
  const t=today(), d=new Date(t+"T00:00:00");
  switch(FILTERS.period){
    case "week": return { from:addDays(t,-6), to:t };
    case "quarter": return { from:addDays(t,-89), to:t };
    case "thismonth": return { from:iso(new Date(d.getFullYear(), d.getMonth(), 1)), to:t };
    case "lastmonth": return { from:iso(new Date(d.getFullYear(), d.getMonth()-1, 1)), to:iso(new Date(d.getFullYear(), d.getMonth(), 0)) };
    case "custom": { let f=FILTERS.from||addDays(t,-29), e=FILTERS.to||t; if(e>t) e=t; if(f>e) [f,e]=[e,f]; return { from:f, to:e }; }
    default: return { from:addDays(t,-29), to:t };
  }
}
function periodStart(){ return periodRange().from; }
function periodEnd(){ return periodRange().to; }
const inPeriod = d => { if(!d) return false; const r=periodRange(); return d>=r.from && d<=r.to; };
const periodDays = () => { const r=periodRange(); return days(r.from, r.to)+1; };
// the same number of days just before the range, for "vs previous period"
function prevRange(){ const r=periodRange(), n=periodDays();
  if(FILTERS.period==="thismonth"||FILTERS.period==="lastmonth"){   // a month: the same days of the month before (1–5 Dec → 1–5 Nov)
    const f=new Date(r.from+"T00:00:00"), pf=new Date(f.getFullYear(), f.getMonth()-1, 1), pe=new Date(f.getFullYear(), f.getMonth(), 0);
    const end=FILTERS.period==="lastmonth" ? pe : new Date(pf.getFullYear(), pf.getMonth(), Math.min(Number(r.to.slice(8)), pe.getDate()));
    return { from:iso(pf), to:iso(end) }; }
  return { from:addDays(r.from,-n), to:addDays(r.from,-1) }; }
const dmyY = s => s ? new Date(s+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}) : "—";
function periodLabel(){ const p=PERIODS.find(x=>x[0]===FILTERS.period); return p && FILTERS.period!=="custom" ? p[1] : rangeText(); }
function rangeText(r){ r=r||periodRange(); const y=r.from.slice(0,4)===r.to.slice(0,4); return (y?dmy(r.from):dmyY(r.from))+" – "+dmyY(r.to); }
function toggle(a,v){ const i=a.indexOf(v); if(i<0)a.push(v); else if(a.length>1)a.splice(i,1); }

/* --- growable select --- */
function regSelect(kind,id,val,placeholder,allowBlank=true){
  return `<select id="${id}">
    ${allowBlank?`<option value="">— choose —</option>`:""}
    ${Object.entries(REG[kind]).map(([k,v])=>`<option value="${k}" ${val===k?"selected":""}>${esc(v)}</option>`).join("")}
    <option value="__other">+ Write another…</option></select>
   <input id="${id}-other" class="otherin" placeholder="${esc(placeholder)}" hidden>`;
}
function wireReg(id){ const s=$("#"+id), o=$("#"+id+"-other"); if(!s||!o) return;
  s.addEventListener("change",()=>{ o.hidden = s.value!=="__other"; if(!o.hidden) o.focus(); }); }
function readReg(kind,id,fallback=""){ const s=$("#"+id); if(!s) return fallback;
  if(s.value==="__other"){ const t=$("#"+id+"-other").value.trim(); return t?regAdd(kind,t):fallback; }
  return s.value; }

/* ------------------------------------------------------------ live numbers */
function ytId(url){
  const m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(String(url||""));
  return m ? m[1] : null;
}
// Instagram links: /p/<code>/, /reel/<code>/, /reels/<code>/, /tv/<code>/
function igCode(url){ const m=/instagram\.com\/(?:[^/]+\/)?(?:p|reels?|tv)\/([A-Za-z0-9_-]+)/.exec(String(url||"")); return m?m[1]:null; }
function livePost(c){ if(!c) return null; const u=(c.post&&c.post.links&&c.post.links[c.platform])||(c.post&&c.post.postUrl);
  if(c.platform==="yt"){ const id=ytId(u); return id ? LIVE.posts.find(p=>p.platform==="youtube"&&p.external_id===id) || null : null; }
  if(c.platform==="ig"){ const k=igCode(u); return k ? LIVE.posts.find(p=>p.platform==="instagram"&&igCode(p.url)===k) || null : null; }
  return null; }
const linkOf = (c,pl) => (c.post&&c.post.links&&c.post.links[pl]) || (c.platform===pl&&c.post&&c.post.postUrl) || "";
function cardForVideo(id){ return CARDS.find(c=>plats(c).includes("yt") && ytId(linkOf(c,"yt"))===id) || null; }
function cardForIg(url){ const k=igCode(url); return k ? CARDS.find(c=>plats(c).includes("ig") && igCode(linkOf(c,"ig"))===k) || null : null; }
// Instagram counts as connected once the sync has brought anything back
function igLive(){ return LIVE.snaps.some(r=>r.platform==="instagram") || LIVE.posts.some(p=>p.platform==="instagram"); }

// Supabase hands back at most 1,000 rows per request, so read in pages until a short page comes back
async function allRows(make, page=1000, max=20000){
  const out=[];
  for(let i=0;i<max;i+=page){ const r=await make().range(i, i+page-1); if(r.error) throw r.error; const d=r.data||[]; out.push(...d); if(d.length<page) break; }
  return out;
}
// how far back the follower history has to go: 130 days, or further for an older custom range
const liveSince = () => [addDays(today(),-130), addDays(periodStart(),-8), addDays(monthRange().from,-40)].sort()[0];
async function loadLive(force){
  const team = OPT.team || "";
  if(!OPT.supa || !team){ LIVE.status="error"; LIVE.err="Not signed in"; return; }
  const since = liveSince();
  if(!force && LIVE.team===team && (LIVE.status==="ok" || LIVE.status==="loading") && LIVE.since && LIVE.since<=since) return;
  LIVE.team=team; LIVE.status="loading";
  try{
    const [posts, snaps] = await Promise.all([
      allRows(()=>OPT.supa.from("social_posts").select("platform,external_id,title,url,thumbnail,post_type,published_at,duration_s,views,likes,comments,shares,watch_minutes,avg_view_s,avg_view_pct,impressions,followers_gained,updated_at")
        .eq("team_slug", team).order("published_at", {ascending:false}).order("external_id", {ascending:true})),
      allRows(()=>OPT.supa.from("social_snapshots").select("platform,day,followers,gained,updated_at")
        .eq("team_slug", team).gte("day", since).order("day", {ascending:true}).order("platform", {ascending:true}))
    ]);
    LIVE.posts = posts; LIVE.snaps = snaps; LIVE.since = since;
    // where the audience is (stage 9a); missing table = no location charts, nothing else breaks
    const g = await OPT.supa.from("social_geo").select("platform,kind,level,name,state,value,period,updated_at").eq("team_slug", team).limit(3000);
    LIVE.geo = g.error ? [] : (g.data || []);
    // when each platform last synced (YouTube and Instagram fail separately, so one can be fresh and the other stuck)
    LIVE.lastBy = {};
    LIVE.snaps.forEach(r=>{ const k=r.platform==="youtube"?"yt":r.platform==="instagram"?"ig":r.platform; if(r.followers!=null && (!LIVE.lastBy[k] || r.updated_at>LIVE.lastBy[k].at)) LIVE.lastBy[k]={ at:r.updated_at, day:r.day }; });
    LIVE.lastAt = Object.values(LIVE.lastBy).reduce((m,x)=>!m||x.at>m?x.at:m, null);
    LIVE.status="ok"; LIVE.err="";
  }catch(e){ LIVE.status="error"; LIVE.err=(e && e.message) || "Could not load"; }
  if(HOST && HOST.isConnected) refresh();
}
// a platform whose newest reading is more than a day and a half old has stopped syncing
const STALE_H = 36;
function syncAge(k){ const x=LIVE.lastBy[k]; return x ? (Date.now()-new Date(x.at).getTime())/36e5 : null; }
const isStale = k => { const h=syncAge(k); return h==null || h>STALE_H; };
async function syncNow(){
  if(LIVE.syncing) return;
  LIVE.syncing=true; refresh(); toast("Syncing YouTube and Instagram — this takes about a minute");
  try{
    const { data, error } = await OPT.supa.functions.invoke("sync-social", { body:{} });
    if(error) throw error;
    LIVE.result = data || null;
    const errs=[data&&data.youtube&&data.youtube.error&&"YouTube: "+data.youtube.error, data&&data.instagram&&data.instagram.error&&"Instagram: "+data.instagram.error].filter(Boolean);
    if(data && data.skipped) toast("Synced "+ago(data.last_sync)+" — numbers are already fresh");
    else if(errs.length) toast("Sync problem — "+errs.join(" · "));
    else toast("YouTube and Instagram numbers updated");
  }catch(e){ toast("Sync failed: "+((e && e.message)||"try again")); }
  LIVE.syncing=false;
  await loadLive(true);
}
function ytSeries(){ return LIVE.snaps.filter(r=>r.platform==="youtube" && r.followers!=null).map(r=>({d:r.day, v:Number(r.followers)})); }
function igSeries(){ if(igLive()) return LIVE.snaps.filter(r=>r.platform==="instagram" && r.followers!=null).map(r=>({d:r.day, v:Number(r.followers)}));
  return [...S.igFollowers].sort((a,b)=>a.d.localeCompare(b.d)).map(f=>({d:f.d, v:Number(f.v)})); }
// value on (or just before) a date
function valueAt(series, d){ let v=null; for(const p of series){ if(p.d<=d) v=p.v; else break; } return v; }
function weekly(series, weeks){
  if(!series.length) return [];
  const end = series[series.length-1].d, out=[];
  for(let w=weeks-1; w>=0; w--){ const d=addDays(end, -7*w); const v=valueAt(series, d); if(v!=null) out.push({d, v}); }
  return out;
}

// every post the platforms report (synced), in one shape — for matching numbers to cards, Compare and "Cards from published posts"
function syncedRows(){
  return LIVE.posts.map(p=>{
    const plat = p.platform==="youtube" ? "yt" : p.platform==="instagram" ? "ig" : p.platform;
    const vt = {"Short":"short","Long video":"long","Live":"live","Reel":"reel","Carousel":"carousel","Image":"image"}[p.post_type] || "long";
    const c = plat==="yt" ? cardForVideo(p.external_id) : plat==="ig" ? cardForIg(p.url) : null;
    return { key:"v:"+p.external_id, live:true, platform:plat, vtype:vt, title:p.title, url:p.url, thumb:p.thumbnail,
      date:p.published_at ? iso(new Date(p.published_at)) : null, views:p.views, likes:p.likes, comments:p.comments, shares:p.shares,
      watch:p.avg_view_s!=null ? mmss(p.avg_view_s) : null, viewed:p.avg_view_pct, card:c,
      watchMin:p.watch_minutes, dur:p.duration_s, at:p.published_at, avgS:p.avg_view_s, reach:p.impressions,
      gained: p.followers_gained!=null ? p.followers_gained : ((S.typedFollows||{})["v:"+p.external_id] ?? null),
      gainedTyped: p.followers_gained==null && (S.typedFollows||{})["v:"+p.external_id]!=null };
  });
}
// the synced post behind one platform of a card (by its link), or null
function syncedFor(c, pl){ const u=linkOf(c,pl);
  if(pl==="yt"){ const id=ytId(u); return id ? LIVE.posts.find(p=>p.platform==="youtube"&&p.external_id===id) || null : null; }
  if(pl==="ig"){ const k=igCode(u); return k ? LIVE.posts.find(p=>p.platform==="instagram"&&igCode(p.url)===k) || null : null; }
  return null; }
/* 📊 WHAT THE ANALYSIS COUNTS: only green cards — the ones marked Live (published) in Content Process / the Schedule —
   on the day they sit on the Schedule calendar. A card going to YouTube and Instagram counts once on each (YT Short +
   Insta Reel). Views, likes… come from that card's linked post when the sync has it, else from the card. A post on the
   platform with no green card is NOT counted: the team decides what's published by turning the card green. */
function postRows(){
  const rows=[];
  CARDS.filter(c=>c.stage==="published").forEach(c=>{
    const date=c.scheduled||c.published||null;
    plats(c).forEach(pl=>{
      let vt = pl==="ig" && c.vtype==="short" ? "reel" : pl==="yt" && c.vtype==="reel" ? "short" : c.vtype;
      // a type the team made (Poster, Community post…): a picture post → Insta Post / YT Community post; a video → long video
      if(!["short","reel","long","live","image","carousel","story","community"].includes(vt)) vt = /story/i.test(vt) ? "story" : /webinar|live/i.test(vt+" "+fmtOf(c).name) ? "live" : fmtOf(c).video ? "long" : "image";
      const p=syncedFor(c, pl), m=c.metrics||{};
      rows.push({ key:"c:"+c.id+":"+pl, fkey:p?"v:"+p.external_id:"", live:!!p, platform:pl, vtype:vt, title:c.pre.title||c.idea, url:linkOf(c,pl)||(p&&p.url)||"",
        thumb:p?p.thumbnail:null, date, card:c,
        views:p?p.views:m.views, likes:p?p.likes:m.likes, comments:p?p.comments:m.comments, shares:p?p.shares:m.shares,
        watch:p&&p.avg_view_s!=null?mmss(p.avg_view_s):(m.watch||null), viewed:p?p.avg_view_pct:null, ctr:m.ctr,
        avgS:p&&p.avg_view_s!=null?p.avg_view_s:parseDur(m.watch), dur:p?p.duration_s:null, at:p?p.published_at:null,
        watchMin:p?p.watch_minutes:null, reach:p?p.impressions:null,
        gained: p ? (p.followers_gained!=null ? p.followers_gained : ((S.typedFollows||{})["v:"+p.external_id] ?? null)) : null,
        gainedTyped: !!p && p.followers_gained==null && (S.typedFollows||{})["v:"+p.external_id]!=null });
    });
  });
  return rows;
}
// Summary platform switch: "all" | "yt" | "ig" — scopes the whole Summary
let PLATVIEW = "all";
const platOK = x => PLATVIEW==="all" || x.platform===PLATVIEW;
const TYPE_PLAT = { long:"yt", short:"yt", reel:"ig", carousel:"ig", image:"ig", story:"ig" };
const typeVisible = k => PLATVIEW==="all" || !TYPE_PLAT[k] || TYPE_PLAT[k]===PLATVIEW;
const inF = r => FILTERS.vtypes.includes(r.vtype) && FILTERS.platforms.includes(r.platform) && platOK(r);
function publishedInPeriod(){ return postRows().filter(r=>inPeriod(r.date) && inF(r)).sort((a,b)=>b.date.localeCompare(a.date)); }

/* ------------------------------------------------------------ charts */
function activateTips(root){ const tt=$("#tt"); root.querySelectorAll("[data-tip]").forEach(el=>{ const t=el.getAttribute("data-tip");
  el.addEventListener("pointerenter",()=>{ tt.textContent=t; tt.style.opacity="1"; });
  el.addEventListener("pointermove",e=>{ tt.style.left=(e.clientX+13)+"px"; tt.style.top=(e.clientY-10)+"px"; });
  el.addEventListener("pointerleave",()=>{ tt.style.opacity="0"; }); }); }

function barChart(rows,w=330,h=180){
  if(!rows.some(r=>r.v)) return `<p class="hint">No posts match these filters.</p>`;
  const max=Math.max(...rows.map(r=>r.v),1),padL=14,padB=30,padT=16,gap=14;
  const bw=(w-padL*2-gap*(rows.length-1))/rows.length, ch=h-padB-padT;
  const grid=[0,.5,1].map(t=>{const y=padT+ch-t*ch;return `<line x1="${padL}" y1="${y}" x2="${w-padL}" y2="${y}" stroke="var(--line)" stroke-width="1"/>`;}).join("");
  const bars=rows.map((r,i)=>{const bh=r.v?Math.max(r.v/max*ch,3):0,x=padL+i*(bw+gap),y=padT+ch-bh;
    return `<g data-tip="${esc(r.label)}\n${r.v} ${r.v===1?"post":"posts"}">
      <rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="4" fill="${r.color}"/>
      <rect x="${x}" y="${padT}" width="${bw}" height="${ch}" fill="transparent"/>
      <text x="${x+bw/2}" y="${y-5}" text-anchor="middle" font-family="var(--mono)" font-size="11" fill="var(--ink-2)">${r.v}</text>
      <text x="${x+bw/2}" y="${h-11}" text-anchor="middle" font-family="var(--mono)" font-size="10" fill="var(--ink-3)">${esc(r.short)}</text></g>`;}).join("");
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="Posts by video type">${grid}${bars}</svg>`;
}
function donutChart(rows,w=330,h=180,center="POSTS",vf=String){
  const total=rows.reduce((s,r)=>s+r.v,0); if(!total) return `<p class="hint">No posts match these filters.</p>`;
  const cx=90,cy=h/2,R0=62,r0=38; let a0=-Math.PI/2,paths=""; const live=rows.filter(r=>r.v>0);
  live.forEach(r=>{ let a1=a0+(r.v/total)*Math.PI*2; if(live.length===1) a1-=0.0001; const big=(a1-a0)>Math.PI?1:0;
    const p=(a,rad)=>[cx+Math.cos(a)*rad,cy+Math.sin(a)*rad];
    const [x1,y1]=p(a0,R0),[x2,y2]=p(a1,R0),[x3,y3]=p(a1,r0),[x4,y4]=p(a0,r0);
    paths+=`<path d="M${x1} ${y1} A${R0} ${R0} 0 ${big} 1 ${x2} ${y2} L${x3} ${y3} A${r0} ${r0} 0 ${big} 0 ${x4} ${y4} Z"
      fill="${r.color}" stroke="var(--surface)" stroke-width="2" data-tip="${esc(r.label)}\n${vf(r.v)} of ${vf(total)} (${Math.round(r.v/total*100)}%)"/>`; a0=a1; });
  const keys=live.map((r,i)=>`<g transform="translate(176 ${cy-((live.length-1)*20)/2-5+i*20})">
    <rect width="9" height="9" rx="3" fill="${r.color}"/>
    <text x="16" y="9" font-size="11.5" fill="var(--ink-2)" font-family="var(--sans)">${esc(r.label.length>17?r.label.slice(0,16)+"…":r.label)}</text>
    <text x="140" y="9" text-anchor="end" font-size="11.5" font-family="var(--mono)" fill="var(--ink-3)">${vf(r.v)}</text></g>`).join("");
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="Share of posts by video type">${paths}
    <text x="${cx}" y="${cy+1}" text-anchor="middle" font-size="19" font-weight="700" fill="var(--ink)" font-family="var(--sans)">${vf(total)}</text>
    <text x="${cx}" y="${cy+16}" text-anchor="middle" font-size="9.5" font-family="var(--mono)" fill="var(--ink-3)">${center}</text>${keys}</svg>`;
}
function lineChart(series,color,label,w=320,h=168){
  if(series.length<2) return `<p class="hint" style="padding:40px 0;text-align:center">${series.length?"One reading so far — the trend appears from the second week.":"No readings yet."}</p>`;
  const padL=44,padR=14,padT=16,padB=26,cw=w-padL-padR,ch=h-padT-padB;
  const vals=series.map(p=>p.v),lo=Math.min(...vals),hi=Math.max(...vals),pd=(hi-lo)*0.22||hi*0.05||10;
  const step = hi>20000?500:hi>2000?100:10;
  const min=Math.max(0,Math.floor((lo-pd)/step)*step),max=Math.max(min+step,Math.ceil((hi+pd)/step)*step);
  const X=i=>padL+(i/(series.length-1))*cw, Y=v=>padT+ch-((v-min)/(max-min))*ch;
  const grid=[min,Math.round((min+max)/2/step)*step,max].map(t=>
    `<line x1="${padL}" y1="${Y(t)}" x2="${w-padR}" y2="${Y(t)}" stroke="var(--line)" stroke-width="1"/>
     <text x="${padL-7}" y="${Y(t)+3.5}" text-anchor="end" font-size="9.5" font-family="var(--mono)" fill="var(--ink-3)">${kfmt(t)}</text>`).join("");
  const d=series.map((p,i)=>`${i?"L":"M"}${X(i).toFixed(1)} ${Y(p.v).toFixed(1)}`).join(" ");
  const last=series[series.length-1];
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="${esc(label)} audience trend">${grid}
    <path d="${d} L${X(series.length-1).toFixed(1)} ${padT+ch} L${padL} ${padT+ch} Z" fill="${color}" opacity="0.1"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${X(series.length-1).toFixed(1)}" cy="${Y(last.v).toFixed(1)}" r="4" fill="${color}" stroke="var(--surface)" stroke-width="2"/>
    ${series.map((p,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="9" fill="transparent" data-tip="${esc(label)} · ${dmy(p.d)}\n${fmt(p.v)} ${label==="YouTube"?"subscribers":"followers"}"/>`).join("")}
    <text x="${padL}" y="${h-8}" font-size="9.5" font-family="var(--mono)" fill="var(--ink-3)">${dmy(series[0].d)}</text>
    <text x="${w-padR}" y="${h-8}" text-anchor="end" font-size="9.5" font-family="var(--mono)" fill="var(--ink-3)">${dmy(last.d)}</text></svg>`;
}
function funnelChart(steps,w=330,h=180){
  const max=steps[0].v||1,padL=96,padR=42,bh=20,gap=12,top=14,cw=w-padL-padR;
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="Idea funnel">${
    steps.map((s,i)=>{const bw=Math.max(s.v/max*cw,3),y=top+i*(bh+gap);
      return `<g data-tip="${esc(s.label)}\n${s.v} ideas (${Math.round(s.v/max*100)}% of all logged)">
        <text x="${padL-9}" y="${y+14}" text-anchor="end" font-size="11" fill="var(--ink-2)" font-family="var(--sans)">${esc(s.label)}</text>
        <rect x="${padL}" y="${y}" width="${cw}" height="${bh}" rx="4" fill="var(--surface-2)"/>
        <rect x="${padL}" y="${y}" width="${bw}" height="${bh}" rx="4" fill="${s.color}"/>
        <text x="${padL+cw+7}" y="${y+14}" font-size="11" font-family="var(--mono)" fill="var(--ink-2)">${s.v}</text></g>`;}).join("")}</svg>`;
}

/* ------------------------------------------------------------ TARGETS
   Laid out like an SLA screen: one card per platform, one field per target
   (number + "per week/month…"), plus posting time and any extra targets.
   Stored apart from the rest of the space (team_data "socialTargets"), and the
   database only lets people whose role has "Edit social targets" save it. */
const GOAL_METRICS = {
  posts:    { label:"Posts published", calc:r=>r.length },
  longs:    { label:"Long videos", only:"yt", calc:r=>r.filter(x=>x.vtype==="long").length },
  shorts:   { label:"Shorts", only:"yt", calc:r=>r.filter(x=>x.vtype==="short").length },
  lives:    { label:"Live sessions", only:"yt", calc:r=>r.filter(x=>x.vtype==="live").length },
  webinars: { label:"Webinars", only:"yt", untracked:true },
  community:{ label:"Community posts", only:"yt", untracked:true },
  reels:    { label:"Reels", only:"ig", calc:r=>r.filter(x=>x.vtype==="reel").length },
  carousels:{ label:"Carousels", only:"ig", calc:r=>r.filter(x=>x.vtype==="carousel").length },
  images:   { label:"Single-image posts", only:"ig", calc:r=>r.filter(x=>x.vtype==="image").length },
  stories:  { label:"Stories", only:"ig", untracked:true },
  iglives:  { label:"Live sessions", only:"ig", untracked:true },
  views:    { label:"Views", calc:r=>sum(r,x=>x.views) },
  likes:    { label:"Likes", calc:r=>sum(r,x=>x.likes) },
  comments: { label:"Comments", calc:r=>sum(r,x=>x.comments) },
  shares:   { label:"Shares", calc:r=>sum(r,x=>x.shares) },
  watchh:   { label:"Watch hours", only:"yt", calc:r=>Math.round(sum(r,x=>x.watchMin)/60) },
  avgviews: { label:"Average views per post", noRate:true, calc:r=>r.length?Math.round(sum(r,x=>x.views)/r.length):0 },
  viewedpct:{ label:"Average % viewed", only:"yt", pct:true, noRate:true, calc:r=>{ const a=avg(r,x=>x.viewed); return a==null?0:Math.round(a); } },
  engage:   { label:"Engagement rate", pct:true, noRate:true, calc:r=>{ const v=sum(r,x=>x.views); return v?Math.round((sum(r,x=>x.likes)+sum(r,x=>x.comments)+sum(r,x=>x.shares))/v*1000)/10:0; } },
};
// the fields every platform card always shows, in order
const FIXED = { yt:["longs","shorts","lives","webinars","community","views"], ig:["reels","carousels","images","stories","iglives","views"] };
const GOAL_PERIODS = { day:"per day", week:"per week", month:"per month", quarter:"per quarter" };
const PERIOD_NOW = { day:"today", week:"this week", month:"this month", quarter:"this quarter" };
const POST_DAYS = { all:"Every day", weekdays:"Weekdays", weekends:"Weekends" };
const PLAT_NAME = { yt:"YouTube", ig:"Instagram" };
function calStart(period){ const d=new Date(); d.setHours(0,0,0,0);
  if(period==="week") d.setDate(d.getDate()-((d.getDay()+6)%7));
  else if(period==="month") d.setDate(1);
  else if(period==="quarter"){ d.setDate(1); d.setMonth(Math.floor(d.getMonth()/3)*3); }
  return iso(d); }
function calEnd(period){ const d=new Date(calStart(period)+"T00:00:00");
  if(period==="week") d.setDate(d.getDate()+6); else if(period==="month"){ d.setMonth(d.getMonth()+1); d.setDate(0); }
  else if(period==="quarter"){ d.setMonth(d.getMonth()+3); d.setDate(0); } return iso(d); }
function platRows(pl, from){ return postRows().filter(r=>r.platform===pl && r.date && r.date>=from); }

let TG = { targets:{yt:80000, ig:20000}, goals:[], plan:{yt:{time:"",days:"all"}, ig:{time:"",days:"all"}} };
function normTargets(o){
  o = o && typeof o==="object" ? JSON.parse(JSON.stringify(o)) : {};
  const t = { targets:Object.assign({yt:80000, ig:20000}, o.targets||{}),
    goals:(Array.isArray(o.goals)?o.goals:[]).filter(g=>g && GOAL_METRICS[g.metric] && GOAL_PERIODS[g.period] && (g.platform==="yt"||g.platform==="ig")),
    plan:{ yt:Object.assign({time:"",days:"all"}, (o.plan||{}).yt||{}), ig:Object.assign({time:"",days:"all"}, (o.plan||{}).ig||{}) },
    by:{ yt:((o.by||{}).yt)||"", ig:((o.by||{}).ig)||"" },   // the date the total should be reached by ("" = the old 12-week pace)
    /* who's accountable: ⭐ one manager-level person per platform, and 👥 people ticked on each line
       (keys "yt:total", "yt:time", "yt:<metric>"), counted in their 📈 My Performance */
    lead:{ yt:((o.lead||{}).yt)||"", ig:((o.lead||{}).ig)||"" },
    /* where the subscriber / follower target started: {v, d} — set when the target is saved, so progress
       counts from there (not from zero) */
    start:{ yt:((o.start||{}).yt)||null, ig:((o.start||{}).ig)||null },
    /* "counting from" date per platform ("" = the first day of this quarter) */
    from:{ yt:((o.from||{}).yt)||"", ig:((o.from||{}).ig)||"" },
    who:(o.who && typeof o.who==="object") ? o.who : {},
    /* 🎯 Individual OKRs, per person: objectives, each with key results that count themselves (see OKR_TYPES)
       [{email, name, objectives:[{id, title, pl, total, krs:[{id, title, type, cat, plat, pl, vtype, target, period, log:{period: value}}]}],
         mail:{mid, end}}] */
    people:(Array.isArray(o.people)?o.people:[]).filter(x=>x && x.email).map(x=>({ email:String(x.email).toLowerCase(), name:x.name||"",
      objectives:(Array.isArray(x.objectives)?x.objectives:[]).map(ob=>({ id:ob.id||uid("ob"), title:ob.title||"", pl:ob.pl||"", total:ob.total??null, pl2:ob.pl2||"", total2:ob.total2??null,
        krs:(Array.isArray(ob.krs)?ob.krs:[]).map(k=>Object.assign({ id:k.id||uid("kr"), title:"", type:"manual_pct", cat:"", plat:"", pl:"", vtype:"", target:null, period:"month", log:{} }, k)) })),
      mail:Object.assign({ mid:true, end:true }, x.mail||{}) })) };
  t.goals.forEach(g=>{ if(!g.id) g.id=uid("g"); });
  return t;
}
/* the subscriber / follower deadline: "End of this quarter" or N months from today, stored as a date */
function quarterStart(){ const d=new Date(); return iso(new Date(d.getFullYear(), Math.floor(d.getMonth()/3)*3, 1)); }
/* where a platform's total target counts from: the count on the "counting from" day (default: 1st of this quarter),
   or the first count after it */
function startOf(k, series){
  const d=(TG.from && TG.from[k]) || quarterStart();
  let v=valueAt(series, d), at=d;
  if(v==null){ const f=series.find(p=>p.d>=d); if(!f) return series[0]; v=f.v; at=f.d; }
  return { v, d:at };
}
/* the date the total should be reached by: the chosen deadline, else the end of this quarter */
function deadlineOf(k){ return (TG.by && TG.by[k]) || quarterEnd(); }
function quarterEnd(){ const d=new Date(); const m=Math.floor(d.getMonth()/3)*3+3; return iso(new Date(d.getFullYear(), m, 0)); }
function monthsOn(n){ const d=new Date(); d.setMonth(d.getMonth()+n); return iso(d); }
const BY_CHOICES = ()=>[["q","By end of this quarter ("+dmy(quarterEnd())+")",quarterEnd()],["1","In 1 month",monthsOn(1)],["2","In 2 months",monthsOn(2)],["3","In 3 months",monthsOn(3)],["6","In 6 months",monthsOn(6)],["12","In 12 months",monthsOn(12)]];
function weeksTo(by, from){ return by ? Math.max(1, Math.ceil((new Date(by+"T00:00:00") - new Date((from||today())+"T00:00:00")) / (7*864e5))) : 12; }
/* the pace the total needs from the latest count: +n a week until the deadline (or over 12 weeks without one) */
function paceNeeded(pl, cur, tgt){ const w=weeksTo(deadlineOf(pl)); return { w, need: Math.max(0, Math.ceil((tgt-cur)/w)) }; }
function canDeleteCards(){ return canEdit() && !!(OPT.canDeleteCards && OPT.canDeleteCards()); }
function canEditTargets(){ return !!(OPT.canEditTargets && OPT.canEditTargets()); }

const manualKey=g=>`${g.platform}:${g.metric}:${calStart(g.period)}`;
function goalValue(g){ const m=GOAL_METRICS[g.metric];
  if(m.untracked){ const v=S.manual[manualKey(g)]; return v==null?0:Number(v); }
  return m.calc(platRows(g.platform, calStart(g.period))); }
function goalHTML(g,col){
  const m=GOAL_METRICS[g.metric], cur=goalValue(g), tgt=Number(g.target)||0, unit=m.pct?"%":"";
  const name=`${esc(m.label)} · ${fmt(tgt)}${unit} ${GOAL_PERIODS[g.period]}`;
  const pc=tgt?Math.min(100,cur/tgt*100):0, left=days(today(),calEnd(g.period))+1;
  return `<div class="goal"><div class="gt"><span>${name}</span><b>${fmt(cur)}${unit} / ${fmt(tgt)}${unit} ${PERIOD_NOW[g.period]}</b></div>
    <div class="meter"><i style="width:${pc}%;background:${cur>=tgt&&tgt?"var(--good)":col}"></i></div>
    ${m.untracked?proofHTML(g):""}
    <div class="gf"><span>${Math.round(pc)}%</span><span>${cur>=tgt&&tgt?"reached 🎉":m.noRate?`${left} day${left===1?"":"s"} left`:`${fmt(Math.max(0,tgt-cur))} to go · ${left} day${left===1?"":"s"} left`}</span></div></div>`;
}
/* 🗓 the end-of-month and end-of-quarter checkpoints: where the count should be by then, on a straight line from
   the starting count to the target on its deadline */
function checkpoints(k, st, cur, tgt){
  const dl=deadlineOf(k), span=Math.max(1, days(st.d, dl));
  const at=d=>Math.round(st.v + (tgt-st.v)*Math.min(1, Math.max(0, days(st.d, d))/span));
  const me=(()=>{ const x=new Date(); return iso(new Date(x.getFullYear(), x.getMonth()+1, 0)); })(), qe=quarterEnd();
  const row=(lbl, d, v)=>{ const short=v-cur; return `<div class="cp-r"><span>${lbl} <small>${dmy(d)}</small></span>
      <b>${fmt(v)}</b><span class="${short>0?"cp-bad":"cp-ok"}">${short>0?fmt(short)+" to go":"on track ✓"}</span></div>`; };
  return `<div class="cp">${row("By end of month", me, at(me))}${row("By end of quarter", qe, qe>=dl?tgt:at(qe))}${dl!==qe&&dl<qe?"":""}</div>`;
}
/* 📅 week by week since the target started: each week's gain against the gain needed per week */
function weekLog(k, series, st, tgt){
  const mon=d=>{ const x=new Date(d+"T00:00:00"); x.setDate(x.getDate()-((x.getDay()+6)%7)); return iso(x); };
  const need=Math.max(0, Math.ceil((tgt-st.v)/weeksTo(deadlineOf(k), st.d)));
  const rows=[]; let w=mon(st.d); const end=today();
  while(w<=end && rows.length<60){ const we=addDays(w,6);
    const a=valueAt(series, addDays(w,-1)) ?? (w<=st.d?st.v:null), b=valueAt(series, we<end?we:end);
    if(a!=null && b!=null) rows.push({ w, we, gain:b-a, now: we>=end, at:b, i:rows.length+1 });
    w=addDays(w,7); }
  if(!rows.length) return "";
  const met=rows.filter(r=>!r.now && r.gain>=need).length, done=rows.filter(r=>!r.now).length;
  /* "should be at": where the count had to be by the end of that week to stay on pace from the start */
  const head=`<div class="wl-r wl-h"><span>Week</span><span>Change</span><span>Needed</span><span title="Where the count had to be by the end of that week to stay on pace">Should be</span><span title="The actual count at the end of that week">Reached</span><span></span></div>`;
  const dl=deadlineOf(k), span=Math.max(1, days(st.d, dl));
  const body=rows.slice().reverse().map(r=>{ const should=Math.round(st.v+(tgt-st.v)*Math.min(1, Math.max(0, days(st.d, r.we))/span)), behind=r.at<should;
    return `<div class="wl-r ${r.now?"now":r.gain>=need?"ok":"miss"}">
      <span>${r.now?"This week":"Week of "+dmy(r.w)}</span>
      <b>${r.gain>=0?"+":"−"}${fmt(Math.abs(r.gain))}</b>
      <span class="wl-n">+${fmt(need)}</span>
      <span class="wl-n">${fmt(should)}</span>
      <span class="wl-at ${behind?"behind":"ahead"}" title="${behind?fmt(should-r.at)+" behind pace":"on or ahead of pace"}">${fmt(r.at)}</span>
      <span class="wl-m">${r.now?"…":r.gain>=need?"✓":"✕"}</span></div>`; }).join("");
  return fdrop("wl-"+k, `📅 Week by week · ${done?met+" of "+done+" weeks on pace":"first week running"}`, `<div class="wl">${head}${body}</div>`);
}
/* 📆 day by day, one calendar month at a time (starts on the 1st; a month picker shows earlier ones):
   Gain = new followers / subscribers that day (synced), Change = that day's count minus the day before,
   Loss = Gain − Change (for YouTube that is exactly its "subscribers lost") */
const DLMONTH = {};
function dayLog(k, series){
  if(!series.length) return "";
  const plat = k==="yt" ? "youtube" : "instagram";
  const gainOf = new Map(LIVE.snaps.filter(r=>r.platform===plat && r.gained!=null).map(r=>[r.day, Number(r.gained)]));
  const have = new Map(series.map(p=>[p.d, p.v]));
  const nowM = today().slice(0,7), firstM = series[0].d.slice(0,7);
  const months=[]; { const d=new Date(nowM+"-01T00:00:00"); for(let i=0;i<24;i++){ const m=iso(d).slice(0,7); if(m<firstM) break; months.push(m); d.setMonth(d.getMonth()-1); } }
  const mk = months.includes(DLMONTH[k]) ? DLMONTH[k] : nowM;
  const [y,m] = mk.split("-").map(Number), last = iso(new Date(y, m, 0)), end = last>today() ? today() : last;
  const rows=[]; let tg=0, tl=0, tc=0, anyG=false, anyC=false;
  for(let d=mk+"-01"; d<=end; d=addDays(d,1)){
    const v=have.get(d), pv=have.get(addDays(d,-1)), ch = v!=null && pv!=null ? v-pv : null, g = gainOf.has(d) ? gainOf.get(d) : null;
    const l = g!=null && ch!=null ? Math.max(0, g-ch) : null;
    if(g!=null){ tg+=g; anyG=true; } if(l!=null) tl+=l; if(ch!=null){ tc+=ch; anyC=true; }
    rows.push({ d, g, l, ch });
  }
  const num = (x, sign) => x==null ? `<span class="wl-n">—</span>` : sign ? `${x>0?"+":x<0?"−":""}${fmt(Math.abs(x))}` : fmt(x);
  const head=`<div class="dl-r wl-h"><span>Date</span><span>Gain</span><span>Loss</span><span>Change</span></div>`;
  const body=rows.map(r=>`<div class="dl-r ${r.d===today()?"now":""}">
      <span>${new Date(r.d+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"})}${r.d===today()?" · today":""}</span>
      <b class="dl-g">${r.g ? `<button type="button" class="dl-gbtn" data-dlday="${k}|${r.d}" title="Which ${k==="yt"?"videos":"posts"} brought them">${num(r.g)}</button>` : num(r.g)}</b><b class="dl-l">${num(r.l)}</b>
      <b class="${r.ch>0?"dl-up":r.ch<0?"dl-dn":""}">${num(r.ch,true)}</b></div>`).join("")
    + `<div class="dl-r tot"><span>${monthName(mk).split(" ")[0]} total</span><b class="dl-g">${anyG?`<button type="button" class="dl-gbtn" data-dlday="${k}|${mk}-01|${end}" title="Which ${k==="yt"?"videos":"posts"} brought them this month">${fmt(tg)}</button>`:"—"}</b><b class="dl-l">${anyG&&anyC?fmt(tl):"—"}</b><b class="${tc>0?"dl-up":tc<0?"dl-dn":""}">${anyC?num(tc,true):"—"}</b></div>`;
  const pick=`<label class="dl-pick">Month <select data-dlmonth="${k}" aria-label="Month">${months.map(x=>`<option value="${x}" ${x===mk?"selected":""}>${monthName(x)}</option>`).join("")}</select></label>`;
  return fdrop("dl-"+k, `📆 Day by day · ${monthName(mk)}${anyC?` · ${tc>0?"+":tc<0?"−":""}${fmt(Math.abs(tc))}`:""}`, `${pick}<div class="wl dl">${head}${body}</div>`);
}
/* a day's Gain → which videos / posts brought them. YouTube: exact (Analytics, per video per day, saved by the sync).
   Instagram: an estimate — Meta doesn't say, so the sync splits each day's new followers by the views each post got that day. */
async function openGainSources(k, d, d2){
  const plat = k==="yt" ? "youtube" : "instagram", yt = k==="yt", to = d2 || d, range = to!==d;
  const lab = x => new Date(x+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"});
  const day = range ? `${lab(d)} – ${lab(to)} ${to.slice(0,4)}` : new Date(d+"T00:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
  const snaps = LIVE.snaps.filter(r=>r.platform===plat && r.day>=d && r.day<=to && r.gained!=null);
  const total = snaps.length ? snaps.reduce((a,r)=>a+Number(r.gained),0) : null;
  const head = `<div class="dr-h"><div><div class="lbl">${yt?"YouTube subscribers":"Instagram followers"} · ${esc(day)}</div><h3 style="margin-top:4px">${total!=null?fmt(total)+" gained":"Gained"}</h3></div><button class="btn sm" id="xClose">Close</button></div>`;
  openDrawer(head+`<p class="hint">Loading…</p>`, false, "gain:"+k+d+to); $("#xClose").onclick=()=>closeDrawer(true);
  let rows=[];
  try{ const r = await OPT.supa.from("social_post_daily").select("external_id,est_follows,subs_gained,subs_lost").eq("team_slug", LIVE.team || OPT.team).eq("platform", plat).gte("day", d).lte("day", to).limit(10000);
    if(r.error) throw r.error; rows = r.data || []; }
  catch(e){ openDrawer(head+`<p class="hint">Couldn't load this: ${esc(e.message||String(e))}</p>`, false, "gain:"+k+d+to); $("#xClose").onclick=()=>closeDrawer(true); return; }
  const post = id => LIVE.posts.find(p=>p.platform===plat && p.external_id===id);
  const agg = new Map();   // one line per video / post, summed over the day(s)
  rows.forEach(r=>{ if(r.external_id==="_none") return; const g = yt ? Number(r.subs_gained)||0 : Number(r.est_follows)||0, l = yt ? Number(r.subs_lost)||0 : 0;
    if(!g && !l) return; const x = agg.get(r.external_id) || { id:r.external_id, g:0, l:0, days:0 }; x.g+=g; x.l+=l; x.days++; agg.set(r.external_id, x); });
  const list = [...agg.values()].sort((a,b)=>b.g-a.g || a.l-b.l);
  const sum = list.reduce((s,x)=>s+x.g,0), saved = yt ? rows.length>0 : list.length>0;
  const item = x => { const p = post(x.id) || {}, title = p.title || (yt ? "Video "+x.id : "Post "+x.id), url = p.url || (yt ? "https://www.youtube.com/watch?v="+x.id : "");
    return `<div class="gs-r">${p.thumbnail?`<img src="${esc(p.thumbnail)}" alt="" loading="lazy">`:`<span class="gs-ph"></span>`}
      <div class="gs-t">${url?`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(title)}</a>`:esc(title)}<small>${p.post_type?`<b class="gs-type">${esc(p.post_type)}</b>`:""}${p.published_at?" · posted "+esc(dmy(String(p.published_at).slice(0,10))):""}${range&&x.days>1?" · on "+x.days+" days":""}</small></div>
      <b class="gs-g">${yt?"+"+fmt(x.g):"≈ +"+(Math.round(x.g*10)/10)}</b>${yt?`<b class="gs-l">${x.l?"−"+fmt(x.l):""}</b>`:""}</div>`; };
  const byType = {}; list.forEach(x=>{ const t=(post(x.id)||{}).post_type||"Other"; byType[t]=(byType[t]||0)+x.g; });
  const split = Object.keys(byType).length ? `<p class="gs-split">${Object.entries(byType).sort((a,b)=>b[1]-a[1]).map(([t,v])=>`<span><b>${yt?fmt(v):"≈"+Math.round(v)}</b> from ${esc(t.toLowerCase())}${t==="Other"?"":"s"}</span>`).join("")}</p>` : "";
  let body;
  if(!saved) body = `<p class="hint">${yt ? (range?"These days aren't":"This day isn't")+" loaded yet — the daily sync fills a few weeks of history per run. Try again tomorrow." : "Instagram's estimate only covers about the last 30–40 days, and not "+(range?"these days.":"this day.")}</p>`;
  else {
    const rest = total!=null ? Math.round((total - sum)*10)/10 : null;
    body = `${split}${yt?`<div class="gs-r gs-h"><span></span><span>Video</span><span>Gained</span><span>Lost</span></div>`:""}
      ${list.map(item).join("") || `<p class="hint">No ${yt?"video":"post"} is credited with new ${yt?"subscribers":"followers"} ${range?"in these days":"on this day"}.</p>`}
      ${rest!=null && rest>0.5 ? `<div class="gs-r gs-rest"><span class="gs-ph"></span><div class="gs-t">${yt?"Not from a video":"Not linked to a post"}<small>${yt?"channel page, search, other places on YouTube":"profile visits, other places on Instagram"}</small></div><b class="gs-g">+${fmt(Math.round(rest))}</b>${yt?"<b></b>":""}</div>` : ""}
      <p class="hint" style="margin-top:12px">${yt ? "Exact numbers from YouTube Analytics." : "≈ Estimate: Meta doesn't say which post brought a follower, so each day's new followers are split across posts by the views they got that day."}</p>`;
  }
  openDrawer(head+`<div class="gs ${yt?"yt":""}">${body}</div>`, false, "gain:"+k+d+to); $("#xClose").onclick=()=>closeDrawer(true);
}
/* 📅 the agreement week by week, for the whole quarter: for each weekly (or daily ×7) target, how many were posted
   in each week from the "counting from" date to the end of the quarter (weeks still to come show what's needed),
   with the quarter's total at the bottom — like the subscriber log above */
function postLog(k, gs){
  gs=gs.filter(g=>g.period==="week"||g.period==="day");
  if(!gs.length) return "";
  const mon=d=>{ const x=new Date(d+"T00:00:00"); x.setDate(x.getDate()-((x.getDay()+6)%7)); return iso(x); };
  const end=today(), qEnd=quarterEnd(), weeks=[]; let w=mon((TG.from&&TG.from[k])||quarterStart());
  while(w<=qEnd && weeks.length<60){ weeks.push(w); w=addDays(w,7); }
  if(!weeks.length) return "";
  const valIn=(g,ws)=>{ const m=GOAL_METRICS[g.metric], we=addDays(ws,6);
    if(m.untracked){ if(g.period!=="week") return null; const v=S.manual[`${g.platform}:${g.metric}:${ws}`]; return v==null?0:Number(v); }
    return m.calc(postRows().filter(r=>r.platform===g.platform && r.date && r.date>=ws && r.date<=we)); };
  const tgtOf=g=>(Number(g.target)||0)*(g.period==="day"?7:1);
  const cols=`minmax(92px,1fr) ${gs.map(()=>"minmax(64px,auto)").join(" ")} 54px`;
  const short=g=>{ const l=GOAL_METRICS[g.metric].label; return l.length>14?l.split(" ")[0]:l; };
  const head=`<div class="wl-r wl-h" style="grid-template-columns:${cols}"><span>Week</span>${gs.map(g=>`<span title="${esc(GOAL_METRICS[g.metric].label)} · ${fmt(tgtOf(g))} a week">${esc(short(g))}</span>`).join("")}<span>Kept</span></div>`;
  const sum=gs.map(()=>0); let kept=0, full=0, past=0;
  const body=weeks.map(ws=>{ const we=addDays(ws,6), future=ws>end, now=!future && we>=end;
    if(future) return `<div class="wl-r up" style="grid-template-columns:${cols}"><span>Week of ${dmy(ws)}</span>${gs.map(g=>`<span class="wl-n">–/${fmt(tgtOf(g))}</span>`).join("")}<span class="wl-m wl-n">·</span></div>`;
    past++; let ok=0, n=0;
    const cells=gs.map((g,gi)=>{ const v=valIn(g,ws), t=tgtOf(g); if(v==null) return `<span class="wl-n">—</span>`; n++; sum[gi]+=v; const hit=v>=t; if(hit) ok++;
      return `<span class="wl-at ${hit?"ahead":now?"":"behind"}" title="${esc(GOAL_METRICS[g.metric].label)}: ${fmt(v)} of ${fmt(t)}">${fmt(v)}<small style="color:var(--ink-3);font-weight:400">/${fmt(t)}</small></span>`; }).join("");
    if(!now){ full++; if(n && ok===n) kept++; }
    return `<div class="wl-r ${now?"now":n&&ok===n?"ok":"miss"}" style="grid-template-columns:${cols}">
      <span>${now?"This week":"Week of "+dmy(ws)}</span>${cells}<span class="wl-m">${now?"…":n?ok+"/"+n:"—"}</span></div>`; }).join("");
  /* the quarter: posted so far against what the weeks so far needed, and against the whole quarter */
  const tot=(lbl, wk, cls)=>`<div class="wl-r ${cls}" style="grid-template-columns:${cols}"><span><b style="font-family:inherit;text-align:left">${lbl}</b></span>${gs.map((g,gi)=>{
      if(GOAL_METRICS[g.metric].untracked && g.period!=="week") return `<span class="wl-n">—</span>`;
      const t=tgtOf(g)*wk, hit=sum[gi]>=t;
      return `<span class="wl-at ${hit?"ahead":"behind"}" title="${esc(GOAL_METRICS[g.metric].label)}: ${fmt(sum[gi])} of ${fmt(t)}">${fmt(sum[gi])}<small style="color:var(--ink-3);font-weight:400">/${fmt(t)}</small></span>`; }).join("")}<span></span></div>`;
  const foot=tot(`Quarter so far (${past} wk${past===1?"":"s"})`, past, "tot")+tot(`Whole quarter (${weeks.length} wks)`, weeks.length, "tot");
  return fdrop("pl-"+k, `📅 Posted week by week · this quarter · ${full?kept+" of "+full+" weeks fully kept":"first week running"}`, `<div class="wl" style="max-height:none">${head}${body}${foot}</div>`);
}
/* 📎 hand-counted targets (webinars, community posts…) need proof: each one done is added with a link and/or a
   screenshot, and the count is the proofs added (plus any number typed before proofs existed) */
function proofHTML(g){
  const k=manualKey(g), list=S.proofs[k]||[];
  const items=list.map(p=>`<div class="pf-item">
      ${p.img?`<img src="${esc(p.img)}" data-pfimg="${esc(p.img)}" alt="proof">`:`<span class="pf-ic">🔗</span>`}
      <div class="pf-t"><b>${p.n>1?p.n+" × ":""}${esc(p.note||GOAL_METRICS[g.metric].label)}</b>
        <span>${esc(dmy(String(p.at).slice(0,10)))}${p.by?" · "+esc(p.by):""}${p.link?` · <a href="${esc(p.link)}" target="_blank" rel="noopener">open link ↗</a>`:""}</span></div>
      ${canEdit()?`<button class="x" data-pfdel="${esc(k)}|${esc(p.id)}" title="Remove this proof">×</button>`:""}</div>`).join("");
  return `<div class="gf" style="margin-top:6px"><span>counted from proof · ${list.length} added ${PERIOD_NOW[g.period]}</span>
      ${canEdit()?`<button class="btn sm" data-pfadd="${esc(k)}" data-pfmetric="${esc(g.metric)}" style="padding:2px 10px">＋ Add proof</button>`:""}</div>
    ${items?`<div class="pf-list">${items}</div>`:""}`;
}
function openProof(k, metric){
  const m=GOAL_METRICS[metric]||{label:"it"};
  const ov=document.createElement("div"); ov.className="overlay show"; ov.style.zIndex="480";
  ov.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" style="max-width:460px"><h3></h3><div class="dlg-body">
      <div class="hint" style="margin-bottom:12px">Show that it happened: a link (the post, the recording, the event page) and/or a screenshot. At least one is needed.</div>
      <div class="field"><label>What was it?</label><input type="text" id="pf-note" maxlength="140" placeholder="e.g. CUET strategy webinar with 120 students"></div>
      <div class="field"><label>Link</label><input type="url" id="pf-link" placeholder="https://…"></div>
      <div class="field"><label>Screenshot / photo</label><input type="file" id="pf-file" accept="image/*"><div class="hint" id="pf-st" style="margin-top:4px"></div></div>
      <div class="field"><label>How many does this prove?</label><input type="number" id="pf-n" min="1" value="1" style="max-width:100px"></div>
      <div class="hint" id="pf-err" style="color:var(--blocked,#B42318);min-height:16px"></div></div>
      <div class="btns"><button class="btn" data-k="c">Cancel</button><button class="btn save" data-k="s">Add proof</button></div></div>`;
  ov.querySelector("h3").textContent="📎 Proof — "+m.label;
  document.body.appendChild(ov);
  const close=()=>ov.remove();
  ov.querySelector('[data-k="c"]').onclick=close;
  ov.onmousedown=e=>{ if(e.target===ov) close(); };
  const sv=ov.querySelector('[data-k="s"]'), err=ov.querySelector("#pf-err");
  sv.onclick=async ()=>{
    const link=ov.querySelector("#pf-link").value.trim(), file=ov.querySelector("#pf-file").files[0];
    const note=ov.querySelector("#pf-note").value.trim(), n=Math.max(1, Math.round(Number(ov.querySelector("#pf-n").value)||1));
    if(!link && !file){ err.textContent="Add a link or a screenshot."; return; }
    if(link && !/^https?:\/\//i.test(link)){ err.textContent="The link should start with https://"; return; }
    let img="";
    if(file){
      if(typeof uploadPhoto!=="function"){ err.textContent="Uploading isn't available here — add a link instead."; return; }
      sv.disabled=true; ov.querySelector("#pf-st").textContent="Uploading…";
      try{ img=await uploadPhoto(file); }catch(e){ sv.disabled=false; ov.querySelector("#pf-st").textContent=""; err.textContent="Couldn't upload the picture: "+(e.message||e); return; }
    }
    (S.proofs[k]=S.proofs[k]||[]).push({ id:uid("pf"), n, link, img, note, by:meName(), at:new Date().toISOString() });
    S.manual[k]=(Number(S.manual[k])||0)+n;
    close(); if(save()) toast("Proof added"); renderSummary();
  };
  setTimeout(()=>ov.querySelector("#pf-note").focus(),30);
}
// how many of this week's posts went out within an hour of the planned time
function postingTimeHTML(pl,col){
  const pt=TG.plan[pl]; if(!pt||!pt.time) return "";
  const [hh,mm]=pt.time.split(":").map(Number), want=hh*60+mm;
  const rows=platRows(pl, calStart("week")).filter(r=>r.at);
  const ok=rows.filter(r=>{ const d=new Date(r.at), m=d.getHours()*60+d.getMinutes(); return Math.abs(m-want)<=60; }).length;
  const label=new Date(2000,0,1,hh,mm).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"});
  return `<div class="goal"><div class="gt"><span>Posting time · ${esc(label)} · ${POST_DAYS[pt.days]||""}</span>
      <b>${rows.length?`${ok} of ${rows.length} on time`:"no posts yet this week"}</b></div>
    ${rows.length?`<div class="meter"><i style="width:${ok/rows.length*100}%;background:${col}"></i></div>
    <div class="gf"><span>${Math.round(ok/rows.length*100)}%</span><span>within an hour of ${esc(label)}, this week</span></div>`:""}</div>`;
}

let OKR_OPEN={}, TDRAFT=null, TG_KEY="", TDIRTY=false, TD_SPACE=null;
function canonJSON(v){ return JSON.stringify(v, (k, x)=> x && typeof x==="object" && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, kk)=>{ o[kk]=x[kk]; return o; }, {}) : x); }
function renderTargets(){
  const ro=!canEditTargets();
  if(!TDRAFT) TDRAFT=normTargets(TG);
  const D=TDRAFT;
  const unitSel=(attrs,val)=>`<select ${attrs}>${Object.entries(GOAL_PERIODS).map(([k,l])=>`<option value="${k}" ${val===k?"selected":""}>${l.replace("per ","Per ")}</option>`).join("")}</select>`;
  const field=(pl,metric)=>{ const g=D.goals.find(x=>x.platform===pl&&x.metric===metric)||{}; const m=GOAL_METRICS[metric];
    return `<div class="tf"><label>${esc(m.label)}${m.untracked?` <span class="hint" title="Not available from the ${PLAT_NAME[pl]} API — the team types in how many were done, on the Summary">· filled in by hand</span>`:""}<span class="twho" data-who="${pl}:${metric}"></span></label>
      <div class="tin"><input type="number" min="0" step="any" data-fx="${pl}:${metric}" value="${g.target??""}" placeholder="—">
      ${unitSel(`data-fxp="${pl}:${metric}"`, g.period||"week")}</div></div>`; };
  const card=(pl,col,dot)=>{ const extra=D.goals.map((g,i)=>({g,i})).filter(x=>x.g.platform===pl && !FIXED[pl].includes(x.g.metric));
    const set=D.goals.filter(g=>g.platform===pl&&g.target>0).length+(D.plan[pl].time?1:0)+1;
    return `<div class="slacard">
      <div class="slah"><span class="sdot" style="background:${dot}"></span><h4>${PLAT_NAME[pl]}</h4>
        <span class="slalead" data-lead-slot="${pl}"></span>
        <span class="hint" style="margin-left:auto">${set} agreement${set===1?"":"s"} set</span></div>
      <div class="slab">
        <div class="tgrid">
          <div class="tf"><label>${pl==="yt"?"Subscribers":"Followers"} (total)<span class="req">*</span><span class="twho" data-who="${pl}:total"></span></label>
            <div class="tin"><input type="number" min="1" data-fol="${pl}" value="${D.targets[pl]}">
            <select data-by="${pl}">${(()=>{ const cur=D.by[pl]||""; const ch=BY_CHOICES();
              const known=ch.find(x=>x[2]===cur);
              return (cur&&!known?`<option value="d:${cur}" selected>By ${dmy(cur)}</option>`:"")
                + `<option value="" ${!cur?"selected":""}>By end of this quarter (default)</option>`
                + ch.map(([k,l,d])=>`<option value="d:${d}" ${cur===d?"selected":""}>${esc(l)}</option>`).join(""); })()}</select></div>
            <div class="hint tpace" data-pace="${pl}">${paceText(pl, D)}</div>
            <div class="tin" style="margin-top:8px"><span class="hint" style="white-space:nowrap">Counting from</span><input type="date" data-from="${pl}" value="${esc(D.from[pl]||quarterStart())}" title="Progress, the week-by-week log and the month / quarter checkpoints count from the count on this day"></div></div>
          <div class="tf"><label>Posting time<span class="twho" data-who="${pl}:time"></span></label>
            <div class="tin"><input type="time" data-pt="${pl}" value="${esc(D.plan[pl].time)}">
            <select data-pd="${pl}">${Object.entries(POST_DAYS).map(([k,l])=>`<option value="${k}" ${D.plan[pl].days===k?"selected":""}>${l}</option>`).join("")}</select></div></div>
          ${FIXED[pl].map(m=>field(pl,m)).join("")}
        </div>
        ${extra.length?`<div class="lbl" style="margin:16px 0 8px">More agreements</div>`+extra.map(({g,i})=>`<div class="trow" data-gi="${i}">
          <select data-gk="metric">${Object.entries(GOAL_METRICS).filter(([k,m])=>(!m.only||m.only===pl)&&!FIXED[pl].includes(k)).map(([k,m])=>`<option value="${k}" ${k===g.metric?"selected":""}>${esc(m.label)}</option>`).join("")}</select>
          <input data-gk="target" type="number" min="0" step="any" value="${g.target??""}" placeholder="target">
          ${unitSel('data-gk="period"', g.period)}
          <span class="twho" data-who="${pl}:${esc(g.metric)}"></span>
          <button class="x" data-gdel="${i}" title="Remove">×</button></div>`).join(""):""}
        ${ro?"":`<button class="btn sm" data-tadd="${pl}" style="margin-top:12px">+ Add another agreement</button>`}
      </div></div>`; };

  $("#pane-targets").innerHTML=`
    ${ro?`<div class="apibar"><span class="ic">VIEW ONLY</span><p><b>Only people allowed to edit targets can change these.</b>
      An owner can give a role the <b>Edit social targets</b> permission in Administration → Roles &amp; permissions.</p></div>`
      :`<div class="apibar live"><span class="ic">TARGETS</span><p><b>Set what the team is aiming for.</b> Progress shows on the Summary,
      under each platform's card (<b>Agreement status ▾</b>). Counts come from posts published in the chosen period — weeks start Monday.
      Leave a field empty for no target.</p></div>`}
    <div class="apibar wkmail"><span class="ic">✉️ WEEKLY</span><p>Every <b>Monday at 9 AM</b> the ⭐ main accountable and 👥 people below get this space's progress by email
      (subscribers / followers, month and quarter checkpoints, week by week). Save the people first.</p>
      ${ro?"":`<button class="btn sm" id="wkSend" style="margin-left:auto;white-space:nowrap">Send it now</button>`}</div>
    <div class="sec">${card("yt","var(--c1)","var(--c1)")}${card("ig","var(--c3)","var(--c3)")}</div>
    ${ro?"":`<div class="row" style="justify-content:flex-end;gap:8px"><button class="btn" id="tReset">Undo changes</button><button class="btn pri" id="tSave">Save agreements</button></div>`}`;

  const P=$("#pane-targets");
  /* ⭐ main accountable per platform, 👥 people on each line (the pickers come from the app: magPeopleBtn) */
  const team = (typeof assigneeMembers==="function") ? assigneeMembers().slice().sort((a,b)=> userDisplayName(a).localeCompare(userDisplayName(b))) : [];
  P.querySelectorAll("[data-lead-slot]").forEach(slot=>{
    const pl=slot.dataset.leadSlot; if(!team.length) return;
    slot.innerHTML=`<label>⭐ Main accountable</label><select data-lead="${pl}"><option value="">— nobody yet —</option>${team.map(u=>`<option value="${esc(u.email)}" ${D.lead[pl]===u.email?"selected":""}>${esc(userDisplayName(u))}</option>`).join("")}</select>`;
    const sel=slot.querySelector("select"); sel.disabled=ro; sel.onchange=()=>{ TDRAFT.lead[pl]=sel.value; TDIRTY=true; };
  });
  if(typeof magPeopleBtn==="function") P.querySelectorAll("[data-who]").forEach(slot=>{
    const k=slot.dataset.who;
    slot.appendChild(magPeopleBtn(D.who[k]||[], ro, v=>{ TDRAFT.who[k]=v; TDIRTY=true; }));
  });
  if(ro){ P.querySelectorAll("input,select").forEach(e=>e.disabled=true); return; }
  P.oninput=()=>{ TDIRTY=true; }; P.onchange=()=>{ TDIRTY=true; };
  const ws=$("#wkSend"); if(ws) ws.onclick=async ()=>{
    if(TDIRTY){ toast("Save agreements first, so the email goes to the right people"); return; }
    if(!OPT.supa){ toast("Sign in first"); return; }
    ws.disabled=true; const r=await OPT.supa.rpc("social_weekly_send_now", { p_team: OPT.team });
    ws.disabled=false; toast(r.error ? "Couldn't send: "+r.error.message : "Sending the weekly email to the accountable people…"); };
  P.querySelectorAll("[data-tadd]").forEach(b=>b.onclick=()=>{ readTargets(); const pl=b.dataset.tadd;
    const free=Object.entries(GOAL_METRICS).find(([k,m])=>(!m.only||m.only===pl)&&!FIXED[pl].includes(k)&&!TDRAFT.goals.some(g=>g.platform===pl&&g.metric===k));
    TDRAFT.goals.push({id:uid("g"),platform:pl,metric:free?free[0]:"posts",period:"month",target:null}); renderTargets(); });
  P.querySelectorAll("[data-gdel]").forEach(b=>b.onclick=()=>{ readTargets(); TDRAFT.goals.splice(Number(b.dataset.gdel),1); renderTargets(); });
  P.querySelectorAll("[data-fol],[data-by]").forEach(e=>{ const up=()=>{ readTargets(); const pl=e.dataset.fol||e.dataset.by; const h=P.querySelector(`[data-pace="${pl}"]`); if(h) h.innerHTML=paceText(pl, TDRAFT); }; e.oninput=up; e.onchange=up; });
  $("#tReset").onclick=()=>{ TDRAFT=null; TDIRTY=false; renderTargets(); toast("Changes undone"); };
  $("#tSave").onclick=()=>{ readTargets();
    if(!(TDRAFT.targets.yt>0)||!(TDRAFT.targets.ig>0)){ toast("Subscriber and follower targets must be numbers above zero"); return; }
    TDRAFT.goals=TDRAFT.goals.filter(g=>g.target>0);
    TG=normTargets(TDRAFT); TDRAFT=null; TDIRTY=false;
    if(OPT.saveTargets){ OPT.saveTargets(SPACE, normTargets(TG)); toast("Agreements saved"); } };
}
/* "Needs +284 a week — 76,600 now, 12 weeks to 31 Dec" under the total, worked out as you type */
function paceText(pl, D){
  const ser = pl==="yt" ? ytSeries() : igSeries(), last = ser.length ? ser[ser.length-1].v : null, tgt = Number(D.targets[pl])||0;
  if(last==null || !tgt) return tgt ? "The pace shows once there's a first count." : "";
  if(last>=tgt) return "Already reached 🎉";
  const dl = D.by[pl] || quarterEnd(), w = weeksTo(dl), need = Math.ceil((tgt-last)/w);
  return `Needs <b>+${fmt(need)} a week</b> — ${fmt(last)} now, ${w} week${w===1?"":"s"} to ${dmy(dl)}`;
}
function readTargets(){ const P=$("#pane-targets"); if(!TDRAFT||!P) return;
  P.querySelectorAll("[data-fol]").forEach(e=>TDRAFT.targets[e.dataset.fol]=Number(e.value));
  P.querySelectorAll("[data-by]").forEach(e=>TDRAFT.by[e.dataset.by]=e.value.startsWith("d:") ? e.value.slice(2) : "");
  P.querySelectorAll("[data-from]").forEach(e=>TDRAFT.from[e.dataset.from]=e.value===quarterStart() ? "" : e.value);
  P.querySelectorAll("[data-pt]").forEach(e=>TDRAFT.plan[e.dataset.pt].time=e.value);
  P.querySelectorAll("[data-pd]").forEach(e=>TDRAFT.plan[e.dataset.pd].days=e.value);
  P.querySelectorAll("[data-fx]").forEach(e=>{ const [pl,metric]=e.dataset.fx.split(":"), per=P.querySelector(`[data-fxp="${pl}:${metric}"]`).value;
    let g=TDRAFT.goals.find(x=>x.platform===pl&&x.metric===metric);
    if(!g){ g={id:uid("g"),platform:pl,metric,period:per,target:null}; TDRAFT.goals.push(g); }
    g.target=e.value===""?null:Number(e.value); g.period=per; });
  P.querySelectorAll(".trow[data-gi]").forEach(row=>{ const o=TDRAFT.goals[Number(row.dataset.gi)];
    row.querySelectorAll("[data-gk]").forEach(e=>{ o[e.dataset.gk]= e.dataset.gk==="target" ? (e.value===""?null:Number(e.value)) : e.value; }); });
}

/* ------------------------------------------------------------ KEYWORD PERFORMANCE
   Every published post that has a card with a primary keyword, grouped by that
   keyword: how its videos did against how many people search for it. */
const KW_COLORS=["var(--c1)","var(--c2)","var(--c3)","var(--c4)","var(--good)","var(--crit)","var(--ink-3)"];
let KW_SCOPE="all", KW_SORT="views", KW_CHART="views";
function keywordStats(){
  const inS=d=>KW_SCOPE==="period"?inPeriod(d):!!d;
  const map={};
  postRows().filter(r=>r.card && inS(r.date) && inF(r)).forEach(r=>{
    const ks=r.card.pre.keywords||[], p=ks.find(k=>k.rank==="primary")||ks[0]; if(!p||!p.kw) return;
    const key=p.kw.trim().toLowerCase();
    const g=map[key]||(map[key]={kw:p.kw.trim(),vol:null,rows:[],secondary:new Set()});
    if(p.vol!=null) g.vol=Math.max(g.vol||0,Number(p.vol));
    ks.filter(k=>k!==p&&k.kw).forEach(k=>g.secondary.add(k.kw));
    g.rows.push(r);
  });
  const list=Object.values(map).map(g=>{ const v=sum(g.rows,x=>x.views), eng=sum(g.rows,x=>x.likes)+sum(g.rows,x=>x.comments)+sum(g.rows,x=>x.shares);
    return { kw:g.kw, vol:g.vol, posts:g.rows.length, views:v, avgViews:Math.round(v/g.rows.length), eng:v?eng/v*100:null,
      viewed:avg(g.rows,x=>x.viewed), perK:g.vol?v/g.vol*1000:null, rows:g.rows, secondary:[...g.secondary] }; });
  const med=median(list.map(x=>x.avgViews))||0;
  list.forEach(x=>{ x.verdict = list.length<2 ? null : x.avgViews>=med*1.5 ? "strong" : x.avgViews<=med*0.6 ? "weak" : "average"; });
  return list;
}
function keywordSection(){
  const list=keywordStats();
  const sorted=[...list].sort((a,b)=>KW_SORT==="vol"?(b.vol||0)-(a.vol||0):KW_SORT==="avg"?b.avgViews-a.avgViews:KW_SORT==="eng"?(b.eng||0)-(a.eng||0):KW_SORT==="perk"?(b.perK||0)-(a.perK||0):b.views-a.views);
  const unlinked=postRows().filter(r=>!r.card && (KW_SCOPE==="period"?inPeriod(r.date):!!r.date) && inF(r)).length;
  const head=`<div class="sec-h"><h3>Keyword performance</h3>
    <span class="hint">Primary keyword of each published video, from its card — which searches bring the views</span>
    <div class="seg" style="margin-left:auto"><button data-kwscope="all" class="${KW_SCOPE==="all"?"on":""}">All time</button><button data-kwscope="period" class="${KW_SCOPE==="period"?"on":""}">Selected period</button></div></div>`;
  if(!list.length) return `<div class="sec">${head}<div class="card"><p class="hint" style="margin:0;max-width:80ch">
    No published video is linked to a card with a primary keyword yet. A video shows up here once its card in Content Process has a
    <b>primary keyword</b> (Research block) and its <b>Final post link</b> is the YouTube or Instagram link — accepted ideas carry their keyword over automatically.
    ${unlinked?`<br>${unlinked} published post${unlinked===1?" is":"s are"} not linked to a card yet.`:""}</p></div></div>`;
  const top=[...list].sort((a,b)=>(KW_CHART==="vol"?(b.vol||0)-(a.vol||0):b.views-a.views));
  const pie=top.slice(0,6).map((x,i)=>({label:x.kw,v:KW_CHART==="vol"?(x.vol||0):x.views,color:KW_COLORS[i]}));
  const rest=top.slice(6).reduce((t,x)=>t+(KW_CHART==="vol"?(x.vol||0):x.views),0); if(rest) pie.push({label:"Other keywords",v:rest,color:KW_COLORS[6]});
  const best=[...list].sort((a,b)=>b.avgViews-a.avgViews)[0], eff=[...list].filter(x=>x.perK!=null).sort((a,b)=>b.perK-a.perK)[0];
  const vb=v=>v==="strong"?`<span class="badge good">strong</span>`:v==="weak"?`<span class="badge crit">weak</span>`:v?`<span class="badge mute">average</span>`:"—";
  const th=(k,l)=>`<th><button data-kwsort="${k}" style="font:inherit;letter-spacing:inherit;text-transform:inherit;color:${KW_SORT===k?"var(--accent)":"inherit"}">${l}${KW_SORT===k?" ▾":""}</button></th>`;
  return `<div class="sec">${head}
    ${dstats([["Keywords tracked",list.length,`${sum(list,x=>x.posts)} linked video${sum(list,x=>x.posts)===1?"":"s"}`],
      ["Best performer",esc(best.kw.length>22?best.kw.slice(0,21)+"…":best.kw),`${fmt(best.avgViews)} views per video`],
      ["Best return on search",eff?esc(eff.kw.length>22?eff.kw.slice(0,21)+"…":eff.kw):"—",eff?`${fmt(Math.round(eff.perK))} views per 1,000 monthly searches`:"add search volumes"],
      ["Search volume covered",fmt(sum(list,x=>x.vol||0)),"monthly searches, all keywords"],
      ["Not linked yet",unlinked,"published posts with no card"]])}
    <div class="charts" style="margin-bottom:13px">
      <div class="chart-card"><div class="chart-head"><h4>${KW_CHART==="vol"?"Search volume by keyword":"Views by keyword"}</h4>
        <div class="seg"><button data-kwchart="views" class="${KW_CHART==="views"?"on":""}">Views</button><button data-kwchart="vol" class="${KW_CHART==="vol"?"on":""}">Search volume</button></div></div>
        <p class="chart-sub">${KW_CHART==="vol"?"Monthly searches for the keywords we targeted":"Share of views from videos targeting each keyword"}</p>
        ${donutChart(pie,330,180,KW_CHART==="vol"?"SEARCHES":"VIEWS",kfmt)}</div>
      <div class="chart-card"><div class="chart-head"><h4>Views per video vs search volume</h4></div>
        <p class="chart-sub">Bar = average views per video · grey figure = monthly searches</p>
        ${hbars("",[...list].sort((a,b)=>b.avgViews-a.avgViews).slice(0,8).map((x,i)=>({label:x.kw,v:x.avgViews,color:KW_COLORS[i%6],
          text:`${kfmt(x.avgViews)} · ${x.vol!=null?kfmt(x.vol)+" srch":"no vol"}`,tip:`${fmt(x.avgViews)} views per video · ${x.vol!=null?fmt(x.vol)+" monthly searches":"no search volume"}`})))}</div></div>
    <div class="tw"><table class="mini" style="min-width:1000px"><thead><tr><th>Primary keyword</th>${th("vol","Search vol / mo")}<th>Videos</th>${th("views","Total views")}${th("avg","Views / video")}
      ${th("perk","Views per 1k searches")}${th("eng","Engagement")}<th>Avg viewed</th><th>Verdict</th></tr></thead>
      <tbody>${sorted.map((x,i)=>`<tr data-kwrow="${i}" style="cursor:pointer"><td class="td-idea">${esc(x.kw)}${x.secondary.length?`<div class="hint" style="font-weight:400;margin-top:3px">also: ${esc(x.secondary.slice(0,3).join(", "))}</div>`:""}</td>
        <td class="vol">${x.vol!=null?fmt(x.vol):"—"}</td><td class="vol">${x.posts}</td><td class="vol">${fmt(x.views)}</td><td class="vol">${fmt(x.avgViews)}</td>
        <td class="vol">${x.perK!=null?fmt(Math.round(x.perK)):"—"}</td><td class="vol">${x.eng!=null?r1(x.eng)+"%":"—"}</td>
        <td class="vol">${x.viewed!=null?Math.round(x.viewed)+"%":"—"}</td><td>${vb(x.verdict)}</td></tr>`).join("")}</tbody></table></div>
    <p class="hint" style="margin-top:8px">Verdict compares views per video with the middle keyword: <b>strong</b> = 1.5× or more, <b>weak</b> = 0.6× or less.
      "Views per 1k searches" shows which keywords turn search demand into views best. Click a keyword to see its videos.</p></div>`;
}
function wireKeywords(P){
  P.querySelectorAll("[data-kwscope]").forEach(b=>b.onclick=()=>{ KW_SCOPE=b.dataset.kwscope; renderSummary(); });
  P.querySelectorAll("[data-kwsort]").forEach(b=>b.onclick=()=>{ KW_SORT=b.dataset.kwsort; renderSummary(); });
  P.querySelectorAll("[data-kwchart]").forEach(b=>b.onclick=()=>{ KW_CHART=b.dataset.kwchart; renderSummary(); });
  const list=keywordStats(), sorted=[...list].sort((a,b)=>KW_SORT==="vol"?(b.vol||0)-(a.vol||0):KW_SORT==="avg"?b.avgViews-a.avgViews:KW_SORT==="eng"?(b.eng||0)-(a.eng||0):KW_SORT==="perk"?(b.perK||0)-(a.perK||0):b.views-a.views);
  P.querySelectorAll("tr[data-kwrow]").forEach(tr=>tr.onclick=()=>{
    const x=sorted[Number(tr.dataset.kwrow)], open=tr.nextElementSibling&&tr.nextElementSibling.classList.contains("kwvids");
    P.querySelectorAll("tr.kwvids").forEach(e=>e.remove()); if(open) return;
    const row=document.createElement("tr"); row.className="kwvids";
    row.innerHTML=`<td colspan="9" style="background:var(--surface-4)">${x.rows.sort((a,b)=>(b.views||0)-(a.views||0)).map(r=>`<div class="row" style="gap:10px;padding:4px 0;flex-wrap:nowrap">
      ${vtag(r.vtype)}<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)}</a>`:esc(r.title)}</span>
      <span class="vol">${dmy(r.date)}</span><span class="vol">${fmt(r.views)} views</span><span class="vol">${r.viewed!=null?Math.round(r.viewed)+"% viewed":""}</span>
      <button class="btn sm" data-kwcard="${r.card.id}">Card</button></div>`).join("")}</td>`;
    tr.after(row); row.querySelectorAll("[data-kwcard]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); openCard(b.dataset.kwcard); });
  });
}

/* ------------------------------------------------------------ POST FILTERS
   Zoho-style: any number of conditions (field · operator · value), matched all
   or any, sortable columns, saved filters (kept with the space) and CSV export. */
function parseDur(v){ if(v==null||v==="") return null; if(typeof v==="number") return v;
  const t=String(v).trim(); if(/^\d+(\.\d+)?$/.test(t)) return Number(t);
  const p=t.split(":").map(Number); if(p.some(isNaN)) return null; return p.reduce((a,x)=>a*60+x,0); }
const kwOf=r=>{ const ks=r.card?(r.card.pre.keywords||[]):[]; return ks.find(k=>k.rank==="primary")||ks[0]||null; };
const engOf=r=>r.views?((Number(r.likes)||0)+(Number(r.comments)||0)+(Number(r.shares)||0))/r.views*100:null;
const WEEKDAYS={mon:"Monday",tue:"Tuesday",wed:"Wednesday",thu:"Thursday",fri:"Friday",sat:"Saturday",sun:"Sunday"};
const PFIELDS = {
  title:   {label:"Title", type:"text", get:r=>r.title||""},
  keyword: {label:"Primary keyword", type:"text", get:r=>(kwOf(r)||{}).kw||""},
  platform:{label:"Platform", type:"enum", opts:()=>REG.platform, get:r=>r.platform},
  vtype:   {label:"Video type", type:"enum", opts:()=>REG.vtype, get:r=>r.vtype},
  research:{label:"Research", type:"enum", opts:()=>({full:"Full",skipped:"Skipped",nocard:"No card"}), get:r=>r.card?(gResearch(r.card.pre)?"full":"skipped"):"nocard"},
  date:    {label:"Published date", type:"date", get:r=>r.date},
  weekday: {label:"Day of the week", type:"enum", opts:()=>WEEKDAYS, get:r=>r.date?Object.keys(WEEKDAYS)[(new Date(r.date+"T00:00:00").getDay()+6)%7]:null},
  hour:    {label:"Posting hour (0–23)", type:"num", get:r=>r.at?new Date(r.at).getHours():null},
  length:  {label:"Video length", type:"dur", get:r=>r.dur},
  views:   {label:"Views", type:"num", get:r=>r.views},
  likes:   {label:"Likes", type:"num", get:r=>r.likes},
  comments:{label:"Comments", type:"num", get:r=>r.comments},
  shares:  {label:"Shares", type:"num", get:r=>r.shares},
  avgwatch:{label:"Average watch time", type:"dur", get:r=>r.avgS},
  viewed:  {label:"Average % viewed", type:"num", get:r=>r.viewed},
  watchh:  {label:"Watch hours", type:"num", get:r=>r.watchMin!=null?Math.round(r.watchMin/6)/10:null},
  eng:     {label:"Engagement %", type:"num", get:engOf},
  likerate:{label:"Likes per 1,000 views", type:"num", get:r=>r.views?(Number(r.likes)||0)/r.views*1000:null},
  gained:  {label:"New followers / subscribers", type:"num", get:r=>r.gained},
  gainrate:{label:"New followers / subscribers per 1,000 views", type:"num", get:r=>r.views&&r.gained!=null?r.gained/r.views*1000:null},
  reach:   {label:"Reach (Instagram)", type:"num", get:r=>r.reach},
  kwvol:   {label:"Keyword search volume", type:"num", get:r=>{ const k=kwOf(r); return k&&k.vol!=null?Number(k.vol):null; }},
};
// post tags: S.postTags = { postKey: { "Creator":"Sivam", ... } } — any tag name, any value
const tagsOf=r=>(S.postTags||{})[r.key]||{};
function tagNames(){ const n=new Set(); Object.values(S.postTags||{}).forEach(t=>Object.keys(t).forEach(k=>n.add(k))); return [...n].sort((a,b)=>a.localeCompare(b)); }
function tagValues(name){ const v=new Set(); Object.values(S.postTags||{}).forEach(t=>{ if(t[name]) v.add(t[name]); }); return [...v].sort((a,b)=>a.localeCompare(b)); }
function FD(k){ if(PFIELDS[k]) return PFIELDS[k];
  if(typeof k==="string" && k.startsWith("tag:")){ const name=k.slice(4);
    return { label:"Tag · "+name, type:"enum", tag:true, opts:()=>{ const o={"":"(not tagged)"}; tagValues(name).forEach(v=>o[v]=v); return o; }, get:r=>tagsOf(r)[name]||"" }; }
  return null; }
function allFields(){ const o=Object.assign({}, PFIELDS); tagNames().forEach(n=>o["tag:"+n]=FD("tag:"+n)); return o; }
const POPS = {
  text:[["contains","contains"],["ncontains","doesn't contain"],["is","is"],["isnt","isn't"],["starts","starts with"],["ends","ends with"],["empty","is empty"],["nempty","is not empty"]],
  num: [["eq","="],["neq","≠"],["lt","<"],["lte","≤"],["gt",">"],["gte","≥"],["between","between"],["empty","is empty"],["nempty","is not empty"]],
  dur: [["lt","shorter than"],["lte","at most"],["gt","longer than"],["gte","at least"],["between","between"],["eq","exactly"],["empty","is empty"],["nempty","is not empty"]],
  date:[["on","on"],["before","before"],["after","after"],["between","between"],["lastn","in the last … days"],["empty","is empty"]],
  enum:[["in","is any of"],["nin","is none of"]],
};
// a condition only counts once it has something to compare with
const ruleActive=r=>{ const F=FD(r.f); if(!F) return false; if(r.op==="empty"||r.op==="nempty") return true;
  return Array.isArray(r.v) ? r.v.length>0 : (r.v!=null && String(r.v).trim()!==""); };
let SEL = new Set(), TAGBY = "";
let PF = { scope:"period", match:"all", rules:[], sort:{k:"date",dir:-1}, limit:50, open:false, saved:"", quick:"" };
// Content list quick filters: one tap for a kind of post
const PQUICK = [["","All posts",()=>true],["igreel","Instagram Reels",r=>r.platform==="ig"&&r.vtype==="reel"],["igimg","Instagram images",r=>r.platform==="ig"&&(r.vtype==="image"||r.vtype==="carousel")],
  ["ytshort","YouTube Shorts",r=>r.platform==="yt"&&r.vtype==="short"],["ytlong","YouTube long videos",r=>r.platform==="yt"&&r.vtype==="long"],["ytlive","YouTube lives",r=>r.platform==="yt"&&r.vtype==="live"]];
function ruleTest(rule, r){
  const F=FD(rule.f); if(!F) return true; const op=rule.op, raw=F.get(r);
  if(op==="empty") return raw==null||raw==="";
  if(op==="nempty") return !(raw==null||raw==="");
  if(F.type==="text"){ const a=String(raw||"").toLowerCase(), b=String(rule.v||"").toLowerCase().trim(); if(!b) return true;
    return op==="contains"?a.includes(b):op==="ncontains"?!a.includes(b):op==="is"?a===b:op==="isnt"?a!==b:op==="starts"?a.startsWith(b):op==="ends"?a.endsWith(b):true; }
  if(F.type==="enum"){ const set=Array.isArray(rule.v)?rule.v:(rule.v?[rule.v]:[]); if(!set.length) return true;
    return op==="nin"?!set.includes(raw):set.includes(raw); }
  if(F.type==="date"){ if(!raw) return false; if(op==="lastn"){ const n=Number(rule.v); return !n||raw>=addDays(today(),-n); }
    const a=rule.v||"", b=rule.v2||""; if(!a) return true;
    return op==="on"?raw===a:op==="before"?raw<a:op==="after"?raw>a:op==="between"?raw>=a&&(!b||raw<=b):true; }
  // num / dur
  const conv=F.type==="dur"?parseDur:(x=>x===""||x==null?null:Number(x));
  const a=conv(rule.v), b=conv(rule.v2); if(a==null||isNaN(a)) return true; if(raw==null) return false; const x=Number(raw);
  return op==="eq"?x===a:op==="neq"?x!==a:op==="lt"?x<a:op==="lte"?x<=a:op==="gt"?x>a:op==="gte"?x>=a:op==="between"?x>=a&&(b==null||isNaN(b)||x<=b):true;
}
// how many posts a quick filter would show, with everything else as it is
function filteredPostsQ(k){ const keep=PF.quick; PF.quick=k; const n=filteredPosts(); PF.quick=keep; return n; }
function filteredPosts(){
  const base = PF.scope==="all" ? postRows().filter(r=>r.date && platOK(r)).sort((a,b)=>b.date.localeCompare(a.date)) : publishedInPeriod();
  const act=PF.rules.filter(ruleActive);
  let out = act.length ? base.filter(r=> PF.match==="any" ? act.some(x=>ruleTest(x,r)) : act.every(x=>ruleTest(x,r))) : base;
  const q=PQUICK.find(x=>x[0]===PF.quick); if(q && PF.quick) out=out.filter(q[2]);
  const k=PF.sort.k, dir=PF.sort.dir, F=FD(k);
  if(F) out=[...out].sort((a,b)=>{ let x=F.get(a), y=F.get(b);
    if(x==null&&y==null) return 0; if(x==null) return 1; if(y==null) return -1;
    if(typeof x==="string") return dir*x.localeCompare(y); return dir*(x-y); });
  return out;
}
const PRESETS = [
  {name:"Shorts under 30 sec", rules:[{f:"vtype",op:"in",v:["short"]},{f:"length",op:"lt",v:"0:30"}]},
  {name:"Long videos over 10k views", rules:[{f:"vtype",op:"in",v:["long"]},{f:"views",op:"gt",v:"10000"}]},
  {name:"Low retention (< 30% viewed)", rules:[{f:"viewed",op:"lt",v:"30"}]},
  {name:"High engagement (> 5%)", rules:[{f:"eng",op:"gt",v:"5"}]},
  {name:"Posted after 6 PM", rules:[{f:"hour",op:"gte",v:"18"}]},
  {name:"No card linked", rules:[{f:"research",op:"in",v:["nocard"]}]},
];
function ruleValueHTML(rule,i){
  const F=FD(rule.f)||PFIELDS.title, op=rule.op;
  if(op==="empty"||op==="nempty") return `<span class="hint">—</span>`;
  if(F.type==="enum"){ const sel=Array.isArray(rule.v)?rule.v:[];
    return `<div class="row" style="gap:5px">${Object.entries(F.opts()).map(([k,l])=>`<button class="chip ${sel.includes(k)?"on":""}" data-fenum="${i}" data-k="${esc(k)}">${esc(l)}</button>`).join("")}</div>`; }
  const t=F.type==="date"?(op==="lastn"?"number":"date"):F.type==="text"?"text":F.type==="dur"?"text":"number";
  const ph=F.type==="dur"?"m:ss":op==="lastn"?"days":F.type==="text"?"value":"number";
  return `<input data-fv="${i}" type="${t}" value="${esc(rule.v??"")}" placeholder="${ph}" ${t==="number"?'step="any"':""}>`
    + (op==="between"?`<span class="hint">and</span><input data-fv2="${i}" type="${t}" value="${esc(rule.v2??"")}" placeholder="${ph}" ${t==="number"?'step="any"':""}>`:"");
}
function postsSection(){
  const rows=filteredPosts(), act=PF.rules.filter(ruleActive).length, shown=rows.slice(0,PF.limit);
  const fieldOpts=sel=>Object.entries(allFields()).map(([k,f])=>`<option value="${k}" ${k===sel?"selected":""}>${esc(f.label)}</option>`).join("");
  const th=(k,l)=>`<th class="sortable ${PF.sort.k===k?"sorted":""}" data-psort="${k}">${l}${PF.sort.k===k?(PF.sort.dir<0?" ▾":" ▴"):""}</th>`;
  const ed=canEdit(); [...SEL].forEach(k=>{ if(!rows.some(r=>r.key===k)) SEL.delete(k); });
  const allOn=rows.length>0 && rows.every(r=>SEL.has(r.key));
  const names=tagNames();
  const bulk = ed && SEL.size ? `<div class="bulkbar"><b>${SEL.size} selected</b>
      <span style="opacity:.7">Tag</span><input id="tgName" list="tgNames" value="${esc(names[0]||"Creator")}" placeholder="e.g. Creator">
      <datalist id="tgNames">${["Creator",...names].filter((v,i,a)=>a.indexOf(v)===i).map(n=>`<option value="${esc(n)}">`).join("")}</datalist>
      <span style="opacity:.7">=</span><input id="tgVal" list="tgVals" placeholder="e.g. Sivam">
      <datalist id="tgVals">${tagValues(names[0]||"Creator").map(v=>`<option value="${esc(v)}">`).join("")}</datalist>
      <button class="btn sm pri" id="tgApply">Apply tag</button><button class="btn sm" id="tgRemove">Remove this tag</button>
      <span style="flex:1"></span><button class="btn sm" id="tgClear">Clear selection</button></div>` : "";
  const panel = !PF.open ? "" : `<div class="fpanel">
    <div class="fhead">Show posts that match
      <select id="pfMatch"><option value="all" ${PF.match==="all"?"selected":""}>all</option><option value="any" ${PF.match==="any"?"selected":""}>any</option></select>
      of these conditions, from
      <div class="seg"><button data-pscope="period" class="${PF.scope==="period"?"on":""}">the period &amp; chips above</button><button data-pscope="all" class="${PF.scope==="all"?"on":""}">all posts</button></div>
      <span style="flex:1"></span>
      <div class="fsaved"><select id="pfSaved"><option value="">Saved filters…</option>${S.views.map(v=>`<option value="${v.id}" ${PF.saved===v.id?"selected":""}>${esc(v.name)}</option>`).join("")}</select>
        ${canEdit()?`<button class="btn sm" id="pfSave">Save as…</button>${PF.saved?`<button class="btn sm danger" id="pfDelSaved">Delete</button>`:""}`:""}</div></div>
    ${PF.rules.map((r,i)=>{ const F=FD(r.f)||PFIELDS.title; return `<div class="frow" data-fi="${i}">
      <span class="fj">${i===0?"if":PF.match==="any"?"or":"and"}</span>
      <select data-ff="${i}">${fieldOpts(r.f)}</select>
      <select data-fo="${i}">${POPS[F.type].map(([k,l])=>`<option value="${k}" ${r.op===k?"selected":""}>${l}</option>`).join("")}</select>
      <div class="fv">${ruleValueHTML(r,i)}</div>
      <button class="x" data-fdel="${i}" title="Remove">×</button></div>`; }).join("")||`<p class="hint" style="margin:0 0 8px">No conditions yet — every post shows.</p>`}
    <div class="row" style="gap:8px"><button class="btn sm" id="pfAdd">+ Add condition</button>${act?`<button class="btn sm" id="pfClear">Clear all</button>`:""}</div>
    <div class="fpresets"><span class="lbl" style="align-self:center">Quick filters</span>${PRESETS.map((p,i)=>`<button class="chip" data-preset="${i}">${esc(p.name)}</button>`).join("")}</div></div>`;
  return `<div class="sec-h"><h3>Content list</h3><span class="badge good">YouTube live</span>${igLive()?`<span class="badge good">Instagram live</span>`:`<span class="badge mute">Instagram manual</span>`}
      <span class="hint">${rows.length} post${rows.length===1?"":"s"} ${act?"match":PF.scope==="all"?"in total":"in this period"} · click a column to sort, a row to open its card</span>
      <span style="flex:1"></span>
      <button class="btn sm" id="pfToggle">${PF.open?"Hide filters":"Filters"} ${act?`<span class="fcount">${act}</span>`:""}</button>
      <button class="btn sm" id="pfCsv">Download CSV</button></div>
    <div class="pquick">${PQUICK.filter(([k])=>!k || (PLATVIEW==="all" || k.startsWith(PLATVIEW))).map(([k,l,f])=>{ const n=(PF.quick===k?rows:filteredPostsQ(k)).length;
      return `<button class="chip ${PF.quick===k?"on":""}" data-pq="${k}">${l} · ${n}</button>`; }).join("")}</div>
    ${panel}
    ${bulk}
    <div class="tw"><table style="min-width:1400px">
      <thead><tr>${ed?`<th style="width:34px"><input type="checkbox" class="ck" id="selAll" ${allOn?"checked":""} title="Select all ${rows.length} matching posts"></th>`:""}${th("title","Post")}${th("platform","Platform")}${th("vtype","Type")}${th("keyword","Primary keyword")}${th("date","Date")}${th("length","Length")}
        ${th("views","Views")}${th("likes","Likes")}${th("comments","Comments")}${th("shares","Shares")}${th("eng","Engagement")}${th("gained","New "+(PLATVIEW==="yt"?"subscribers":PLATVIEW==="ig"?"followers":"followers / subs"))}${th("avgwatch","Avg watch")}${th("viewed","Avg viewed")}${th("research","Research")}<th>Tags</th></tr></thead>
      <tbody>${shown.length?shown.map(r=>{const c=r.card, p=kwOf(r), e=engOf(r);
       return `<tr class="${SEL.has(r.key)?"picked":""}" ${c?`data-card="${c.id}" style="cursor:pointer"`:""}>
        ${ed?`<td><input type="checkbox" class="ck" data-sel="${esc(r.key)}" ${SEL.has(r.key)?"checked":""}></td>`:""}
        <td class="td-idea"><div class="row" style="gap:9px;flex-wrap:nowrap">${r.thumb?`<img class="thumb" src="${esc(r.thumb)}" alt="" loading="lazy">`:""}
          <span>${r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener" data-ext="1">${esc(r.title)}</a>`:esc(r.title)}</span></div></td>
        <td>${ptag(r.platform)}</td><td><span class="ktags">${ktag(r.platform,r.vtype)}${c&&plats(c).length>1?plats(c).filter(pl=>pl!==r.platform).map(pl=>ktag(pl,c.vtype,1)).join(""):""}</span></td>
        <td class="vol">${p?esc(p.kw):"—"}${p&&p.vol!=null?`<small>${fmt(p.vol)}/mo</small>`:""}</td>
        <td class="vol">${dmy(r.date)}${r.at?`<small>${new Date(r.at).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"})}</small>`:""}</td>
        <td class="vol">${r.dur!=null?mmss(r.dur):"—"}</td>
        <td class="vol">${fmt(r.views)}</td><td class="vol">${fmt(r.likes)}</td>
        <td class="vol">${fmt(r.comments)}</td><td class="vol">${fmt(r.shares)}</td>
        <td class="vol">${e!=null?r1(e)+"%":"—"}</td>
        <td class="vol">${(()=>{ const typable = r.live && r.platform==="ig" && r.vtype==="reel" && (r.gainedTyped || r.gained==null);
          const shown = r.gained!=null ? `<b>+${fmt(r.gained)}</b>${r.gainedTyped?` <span title="Typed in from Instagram Insights">✎</span>`:""}` : "—";
          return typable && canEdit() ? `<button class="cbtn ${r.gained!=null?"has":""}" data-typefollow="${esc(r.fkey||r.key)}" title="Instagram doesn't share Reels' follows — type the number from Insights → Follows">${r.gained!=null?shown:"+ add"}</button>` : shown; })()}</td>
        <td class="vol">${r.watch||"—"}</td>
        <td class="vol">${r.viewed!=null?Math.round(r.viewed)+"%":`<span style="color:var(--ink-3)">${r.live?"pending":"n/a"}</span>`}</td>
        <td>${c?(gResearch(c.pre)?`<span class="badge good">full</span>`:`<span class="badge crit">skipped</span>`):`<span class="badge mute">no card</span>`}</td>
        <td style="min-width:120px">${Object.entries(tagsOf(r)).map(([k,v])=>`<span class="ptag">${esc(k)}: <b>${esc(v)}</b></span>`).join("")||`<span class="hint">—</span>`}</td></tr>`;}).join("")
       :`<tr><td colspan="17" style="color:var(--ink-3)">${LIVE.status==="loading"?"Loading…":"No posts match these filters."}</td></tr>`}</tbody></table></div>
    ${rows.length>shown.length?`<div class="row" style="justify-content:center;margin-top:10px"><button class="btn sm" id="pfMore">Show ${Math.min(50,rows.length-shown.length)} more (${rows.length-shown.length} left)</button></div>`:""}
    <p class="hint" style="margin-top:8px">A video joins its card when the card's <b>Final post link</b> is its YouTube or Instagram link — then the keyword and research columns fill in too.
      New videos show "pending" for a day or two while YouTube finishes counting. Length and average watch time take minutes:seconds, like 1:30.
      ${ed?"Tick posts to tag them in bulk (e.g. Creator = Sivam).":""}</p>
    ${tagCompare(rows)}`;
}
// how each tag value performs, over the posts currently in the table
function tagCompare(rows){
  const names=tagNames(); if(!names.length) return "";
  if(!names.includes(TAGBY)) TAGBY=names[0];
  const groups={}; rows.forEach(r=>{ const v=tagsOf(r)[TAGBY]||"(not tagged)"; (groups[v]=groups[v]||[]).push(r); });
  const list=Object.entries(groups).map(([v,rs])=>({v,rs,views:sum(rs,x=>x.views),avg:Math.round(sum(rs,x=>x.views)/rs.length),
    eng:(()=>{ const vv=sum(rs,x=>x.views); return vv?(sum(rs,x=>x.likes)+sum(rs,x=>x.comments)+sum(rs,x=>x.shares))/vv*100:null; })(),
    viewed:avg(rs,x=>x.viewed), watch:avg(rs,x=>x.avgS)})).sort((a,b)=>b.avg-a.avg);
  return `<div class="card" style="margin-top:14px"><div class="chart-head" style="margin-bottom:10px"><h4>Performance by tag</h4>
      <div class="row" style="gap:6px"><span class="hint">Compare by</span><select id="tagBy" style="background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r-s);padding:5px 8px;font-size:12.5px">
      ${names.map(n=>`<option ${n===TAGBY?"selected":""}>${esc(n)}</option>`).join("")}</select></div></div>
    <p class="chart-sub">Over the ${rows.length} post${rows.length===1?"":"s"} in the table above — change the period or filters to compare a different set.</p>
    <div class="dgrid">${hbars("Views per post",list.map((x,i)=>({label:x.v,v:x.avg,color:x.v==="(not tagged)"?"var(--ink-3)":KW_COLORS[i%6],text:`${kfmt(x.avg)} · ${x.rs.length} post${x.rs.length===1?"":"s"}`})))}
      ${hbars("Average % viewed",list.map((x,i)=>({label:x.v,v:x.viewed||0,color:x.v==="(not tagged)"?"var(--ink-3)":KW_COLORS[i%6],text:x.viewed!=null?Math.round(x.viewed)+"%":"—"})))}</div>
    <div class="tw"><table class="mini"><thead><tr><th>${esc(TAGBY)}</th><th>Posts</th><th>Total views</th><th>Views / post</th><th>Engagement</th><th>Avg watch</th><th>Avg viewed</th></tr></thead>
      <tbody>${list.map(x=>`<tr><td class="td-idea">${esc(x.v)}</td><td class="vol">${x.rs.length}</td><td class="vol">${fmt(x.views)}</td><td class="vol">${fmt(x.avg)}</td>
        <td class="vol">${x.eng!=null?r1(x.eng)+"%":"—"}</td><td class="vol">${x.watch!=null?mmss(x.watch):"—"}</td><td class="vol">${x.viewed!=null?Math.round(x.viewed)+"%":"—"}</td></tr>`).join("")}</tbody></table></div></div>`;
}
function rerenderPosts(){ const box=$("#postsSec"); if(!box) return; box.innerHTML=postsSection(); wirePosts(box); }
function readRules(box){
  box.querySelectorAll("[data-fv]").forEach(e=>{ const r=PF.rules[Number(e.dataset.fv)]; if(!r) return;
    r.v = e.value; });
  box.querySelectorAll("[data-fv2]").forEach(e=>{ const r=PF.rules[Number(e.dataset.fv2)]; if(r) r.v2=e.value; });
}
function wirePosts(box){
  const on=(id,f)=>{ const e=box.querySelector("#"+id); if(e) e.onclick=f; };
  box.querySelectorAll("[data-pq]").forEach(b=>b.onclick=()=>{ PF.quick=b.dataset.pq; PF.limit=50; SEL.clear(); rerenderPosts(); });
  on("pfToggle",()=>{ PF.open=!PF.open; if(PF.open&&!PF.rules.length) PF.rules.push({f:"views",op:"gt",v:""}); rerenderPosts(); });
  on("pfAdd",()=>{ readRules(box); PF.rules.push({f:"title",op:"contains",v:""}); PF.saved=""; rerenderPosts(); });
  on("pfClear",()=>{ PF.rules=[]; PF.saved=""; PF.limit=50; rerenderPosts(); });
  on("pfMore",()=>{ PF.limit+=50; rerenderPosts(); });
  on("pfCsv",()=>{ const rows=filteredPosts(), cols=["title","platform","vtype","keyword","kwvol","date","hour","length","views","likes","comments","shares","eng","gained","gainrate","reach","avgwatch","viewed","watchh","research"];
    const q=v=>{ const t=v==null?"":String(v); return /[",\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t; };
    tagNames().forEach(n=>cols.push("tag:"+n));
    const lines=[cols.map(k=>q(FD(k).label)).join(","), ...rows.map(r=>cols.map(k=>{ let v=FD(k).get(r);
      if(k==="platform") v=regLabel("platform",v); if(k==="vtype") v=vtypeLabel(v); if((k==="eng"||k==="viewed")&&v!=null) v=Math.round(v*10)/10; return q(v); }).join(","))];
    const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob(["﻿"+lines.join("\n")],{type:"text/csv"}));
    a.download="published-posts-"+today()+".csv"; box.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); toast(rows.length+" posts downloaded"); });
  const m=box.querySelector("#pfMatch"); if(m) m.onchange=()=>{ readRules(box); PF.match=m.value; rerenderPosts(); };
  box.querySelectorAll("[data-pscope]").forEach(b=>b.onclick=()=>{ readRules(box); PF.scope=b.dataset.pscope; PF.limit=50; rerenderPosts(); });
  box.querySelectorAll("[data-ff]").forEach(e=>e.onchange=()=>{ readRules(box); const r=PF.rules[Number(e.dataset.ff)]; r.f=e.value; r.op=POPS[FD(r.f).type][0][0]; r.v=FD(r.f).type==="enum"?[]:""; r.v2=""; PF.saved=""; rerenderPosts(); });
  box.querySelectorAll("[data-fo]").forEach(e=>e.onchange=()=>{ readRules(box); PF.rules[Number(e.dataset.fo)].op=e.value; PF.saved=""; rerenderPosts(); });
  box.querySelectorAll("[data-fv],[data-fv2]").forEach(e=>{ e.onchange=()=>{ readRules(box); PF.saved=""; PF.limit=50; rerenderPosts(); };
    if(e.tagName==="INPUT") e.onkeydown=ev=>{ if(ev.key==="Enter"){ ev.preventDefault(); e.onchange(); } }; });
  box.querySelectorAll("[data-fenum]").forEach(b=>b.onclick=()=>{ readRules(box); const r=PF.rules[Number(b.dataset.fenum)];
    const set=Array.isArray(r.v)?r.v:[]; const k=b.dataset.k; r.v=set.includes(k)?set.filter(x=>x!==k):[...set,k]; PF.saved=""; PF.limit=50; rerenderPosts(); });
  box.querySelectorAll("[data-fdel]").forEach(b=>b.onclick=()=>{ readRules(box); PF.rules.splice(Number(b.dataset.fdel),1); PF.saved=""; rerenderPosts(); });
  box.querySelectorAll("[data-preset]").forEach(b=>b.onclick=()=>{ const p=PRESETS[Number(b.dataset.preset)]; PF.rules=JSON.parse(JSON.stringify(p.rules)); PF.match="all"; PF.saved=""; PF.limit=50; rerenderPosts(); });
  box.querySelectorAll("[data-psort]").forEach(t=>t.onclick=()=>{ const k=t.dataset.psort; PF.sort = PF.sort.k===k ? {k, dir:-PF.sort.dir} : {k, dir:(FD(k).type==="text"||FD(k).type==="enum")?1:-1}; rerenderPosts(); });
  const sv=box.querySelector("#pfSaved"); if(sv) sv.onchange=()=>{ const v=S.views.find(x=>x.id===sv.value); PF.saved=sv.value;
    if(v){ PF.rules=JSON.parse(JSON.stringify(v.rules)); PF.match=v.match||"all"; PF.scope=v.scope||"period"; PF.limit=50; } rerenderPosts(); };
  on("pfSave",()=>{ readRules(box); if(!PF.rules.length){ toast("Add a condition first"); return; }
    const name=(prompt("Name this filter (e.g. \"Shorts that flopped\")")||"").trim(); if(!name) return;
    const v={id:uid("v"),name,match:PF.match,scope:PF.scope,rules:JSON.parse(JSON.stringify(PF.rules))};
    S.views.push(v); PF.saved=v.id; if(save()) toast("Filter saved for the team"); });
  on("pfDelSaved",()=>{ const i=S.views.findIndex(x=>x.id===PF.saved); if(i<0) return; if(!confirm("Delete the saved filter \""+S.views[i].name+"\"?")) return;
    S.views.splice(i,1); PF.saved=""; if(save()) toast("Saved filter deleted"); });
  box.querySelectorAll("tr[data-card]").forEach(r=>r.onclick=e=>{ if(e.target.closest("[data-ext]")||e.target.closest(".ck")) return; openCard(r.dataset.card); });
  box.querySelectorAll("[data-typefollow]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const k=b.dataset.typefollow, cur=S.typedFollows[k];
    const v=prompt("New followers from this Reel\n(open the Reel on Instagram → View insights → Follows)", cur!=null?String(cur):""); if(v===null) return;
    const t=v.trim(); if(t===""){ delete S.typedFollows[k]; if(save()) toast("Cleared"); return; }
    const n=Number(t); if(!(n>=0)||!Number.isFinite(n)){ toast("Type a number, e.g. 3"); return; }
    S.typedFollows[k]=Math.round(n); if(save()) toast("Saved — counts in “Which posts brought followers”"); });
  box.querySelectorAll("[data-sel]").forEach(c=>{ c.onclick=e=>e.stopPropagation(); c.onchange=()=>{ c.checked?SEL.add(c.dataset.sel):SEL.delete(c.dataset.sel); rerenderPosts(); }; });
  const sa=box.querySelector("#selAll"); if(sa) sa.onchange=()=>{ const rows=filteredPosts(); if(sa.checked) rows.forEach(r=>SEL.add(r.key)); else SEL.clear(); rerenderPosts(); };
  const tb=box.querySelector("#tagBy"); if(tb) tb.onchange=()=>{ TAGBY=tb.value; rerenderPosts(); };
  const tn=box.querySelector("#tgName"); if(tn) tn.onchange=()=>{ const dl=box.querySelector("#tgVals"); dl.innerHTML=tagValues(tn.value.trim()).map(v=>`<option value="${esc(v)}">`).join(""); };
  on("tgClear",()=>{ SEL.clear(); rerenderPosts(); });
  on("tgApply",()=>{ const name=box.querySelector("#tgName").value.trim(), val=box.querySelector("#tgVal").value.trim();
    if(!name||!val){ toast("Type a tag name and a value, e.g. Creator = Sivam"); return; }
    SEL.forEach(k=>{ S.postTags[k]=Object.assign({}, S.postTags[k], {[name]:val}); });
    const n=SEL.size; TAGBY=name; SEL.clear(); if(save()) toast(`Tagged ${n} post${n===1?"":"s"} ${name} = ${val}`); });
  on("tgRemove",()=>{ const name=box.querySelector("#tgName").value.trim(); if(!name) return; let n=0;
    SEL.forEach(k=>{ const t=S.postTags[k]; if(t&&t[name]!=null){ delete t[name]; n++; if(!Object.keys(t).length) delete S.postTags[k]; } });
    SEL.clear(); if(save()) toast(`Removed "${name}" from ${n} post${n===1?"":"s"}`); });
}

// YouTube says "subscribers", Instagram says "followers"
const AUD = pl => pl==="yt" ? "subscribers" : "followers";
const AUDV = () => PLATVIEW==="yt" ? "subscribers" : PLATVIEW==="ig" ? "followers" : "followers & subscribers";
const cap = t => t.charAt(0).toUpperCase()+t.slice(1);

/* ------------------------------------------------------------ AUDIENCE LOCATION
   Where viewers and followers/subscribers are, from social_geo (filled by
   sync-social). Platforms share cities, not districts; YouTube shares
   subscribers by country only; Instagram shares its top cities only. */
const GEO = { plat:"yt", kind:"viewers", state:null };
const METROS = new Set(["delhi","new delhi","mumbai","kolkata","chennai","bengaluru","bangalore","hyderabad","pune","ahmedabad",
  "gurugram","gurgaon","noida","greater noida","ghaziabad","faridabad","thane","navi mumbai","secunderabad","pimpri-chinchwad","howrah"]);
const COUNTRY = { IN:"India", US:"United States", AE:"UAE", GB:"United Kingdom", CA:"Canada", AU:"Australia", NP:"Nepal", BD:"Bangladesh",
  SA:"Saudi Arabia", QA:"Qatar", KW:"Kuwait", OM:"Oman", SG:"Singapore", PK:"Pakistan", DE:"Germany", MY:"Malaysia", BH:"Bahrain", LK:"Sri Lanka", NZ:"New Zealand", FR:"France" };
const cityOnly = n => { const i=String(n).lastIndexOf(", "); return i<0?String(n):String(n).slice(0,i); };
function geoSection(){
  const pl = PLATVIEW==="all" ? GEO.plat : PLATVIEW, plat = pl==="yt"?"youtube":"instagram";
  const aud = AUD(pl), kinds = [["viewers",pl==="yt"?"Viewers":"Reached accounts"],[pl==="yt"?"subscribers":"followers",cap(aud)]];
  if(!kinds.some(k=>k[0]===GEO.kind)) GEO.kind="viewers";
  const rows = (LIVE.geo||[]).filter(r=>r.platform===plat && r.kind===GEO.kind);
  const period = (rows[0]||{}).period || "";
  const head = `<div class="sec-h"><h3>Where your audience is</h3>
    <span class="hint">${PLAT_NAME[pl]} · ${esc(kinds.find(k=>k[0]===GEO.kind)[1].toLowerCase())}${period?" · "+esc(period):""}</span></div>
    <div class="row" style="margin-bottom:12px;gap:8px;flex-wrap:wrap">
      ${PLATVIEW==="all"?`<div class="seg"><button data-geoplat="yt" class="${pl==="yt"?"on":""}">YouTube</button><button data-geoplat="ig" class="${pl==="ig"?"on":""}">Instagram</button></div>`:""}
      <div class="seg">${kinds.map(([k,l])=>`<button data-geokind="${k}" class="${GEO.kind===k?"on":""}">${l}</button>`).join("")}</div></div>`;
  if(!(LIVE.geo||[]).length) return head+`<div class="card"><p class="hint" style="margin:0">No location numbers yet — they arrive with the next sync (every morning at 8:00 AM, or press <b>Sync now</b> above).</p></div>`;
  const countries = rows.filter(r=>r.level==="country").sort((a,b)=>b.value-a.value);
  const ctyBars = countries.slice(0,10).map(r=>({label:COUNTRY[r.name]||r.name,v:Number(r.value)||0,color:pl==="yt"?"var(--c1)":"var(--c3)"}));
  // YouTube subscribers: countries only
  if(pl==="yt" && GEO.kind==="subscribers") return head+`<div class="charts"><div class="chart-card">
      ${hbars("New subscribers by country ("+esc(period||"last 90 days")+")",ctyBars)}
      <p class="geo-note">YouTube doesn't share subscribers by state or city — only by country. For state and city, switch to <b>Viewers</b>: that's where the people watching you are.</p></div></div>`;
  const cities = rows.filter(r=>r.level==="city").map(r=>({name:cityOnly(r.name),state:r.state||"Not matched to a state",v:Number(r.value)||0})).filter(c=>c.v>0).sort((a,b)=>b.v-a.v);
  const india = Number((countries.find(r=>r.name==="IN")||{}).value)||0;
  const stMap = new Map(); cities.forEach(c=>stMap.set(c.state,(stMap.get(c.state)||0)+c.v));
  const states = [...stMap].map(([k,v])=>({k,v})).sort((a,b)=>(a.k==="Not matched to a state")-(b.k==="Not matched to a state")||b.v-a.v);
  if(GEO.state && !stMap.has(GEO.state)) GEO.state=null;
  const max = Math.max(1,...states.map(s=>s.v)), col = pl==="yt"?"var(--c1)":"var(--c3)";
  const stBars = states.map(s=>`<div class="hbar geo-bar ${GEO.state===s.k?"on":""}" data-geostate="${esc(s.k)}" role="button" tabindex="0" data-tip="${esc(s.k)}\n${fmt(s.v)} · click for its cities">
    <span class="hl">${esc(s.k)}</span><span class="ht"><i style="width:${s.v/max*100}%;background:${col}"></i></span><span class="hv">${fmt(s.v)}</span></div>`).join("");
  const inState = GEO.state ? cities.filter(c=>c.state===GEO.state) : cities.slice(0,15);
  const cityTitle = GEO.state ? `Cities in ${esc(GEO.state)}` : "Top cities (click a state to see its cities)";
  const metro = sum(cities.filter(c=>METROS.has(c.name.toLowerCase())),c=>c.v), other = sum(cities,c=>c.v)-metro;
  const rest = india ? Math.max(0, india-metro-other) : 0;
  const split = [{label:"Metros",v:metro,color:"var(--c1)"},{label:"Other cities",v:other,color:"var(--c2)"},
    ...(rest?[{label:"Towns & rural",v:rest,color:"var(--c3)"}]:[])];
  const unit = GEO.kind==="viewers" ? (pl==="yt"?"VIEWS":"REACHED") : "FOLLOWERS";
  return head+`<div class="charts">
    <div class="chart-card"><div class="dblock" style="margin:0"><span class="lbl">By state${pl==="ig"?" (top cities only)":""}</span>
      ${states.length?stBars:`<p class="hint">Nothing here yet.</p>`}</div>
      <p class="geo-note">${pl==="yt"?"YouTube gives cities, not states — each city is placed in its state here. ":"Instagram shares only your top cities, so smaller places aren't in these totals. "}Neither platform gives districts; cities are the closest.</p></div>
    <div class="chart-card">${hbars(cityTitle,inState.map(c=>({label:c.name,v:c.v,color:col,tip:fmt(c.v)+(GEO.state?"":" · "+c.state)})))}
      ${GEO.state?`<button class="btn sm" data-geostate="" style="margin-top:8px">← All states</button>`:""}</div>
    <div class="chart-card"><div class="chart-head"><h4>Metros vs other cities vs towns &amp; rural</h4></div>
      ${donutChart(split,330,180,unit,fmt)}
      <p class="geo-note">Metros = Delhi NCR, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Pune, Ahmedabad.
      ${rest?`"Towns & rural" (smaller towns and villages) is everything in India outside the top cities the platform lists (${fmt(india)} in India in total) — the platforms don't label urban or rural, so this is the closest honest split.`
        :`The platform didn't share an India total, so places outside its top cities can't be shown.`}
      ${india&&countries.length?` India is ${pct(india,sum(countries,r=>r.value))}% of the total.`:""}</p></div>
  </div>`;
}
function wireGeo(){
  const P=$("#geoSec"); if(!P) return;
  activateTips(P);
  P.querySelectorAll("[data-geoplat]").forEach(b=>b.onclick=()=>{ GEO.plat=b.dataset.geoplat; GEO.state=null; P.innerHTML=geoSection(); wireGeo(); });
  P.querySelectorAll("[data-geokind]").forEach(b=>b.onclick=()=>{ GEO.kind=b.dataset.geokind; GEO.state=null; P.innerHTML=geoSection(); wireGeo(); });
  P.querySelectorAll("[data-geostate]").forEach(b=>{ const go=()=>{ const k=b.dataset.geostate; GEO.state = !k||GEO.state===k ? null : k; P.innerHTML=geoSection(); wireGeo(); };
    b.onclick=go; b.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); go(); } }; });
}

/* ------------------------------------------------------------ FOLLOWER DRIVERS
   Which posts brought the new followers: YouTube "subscribers gained" per video,
   Instagram "follows" per post (both lifetime, as the platforms count them). */
function netGain(pl){ const ser=pl==="yt"?ytSeries():igSeries(); if(!ser.length) return null;
  const r=periodRange(), end=valueAt(ser, r.to), first=valueAt(ser, addDays(r.from,-1)); return first==null||end==null?null:end-first; }
function driversSection(){
  const pub=publishedInPeriod(), withG=pub.filter(r=>r.gained!=null);
  const head=`<div class="sec-h"><h3>Which posts brought ${AUDV()}</h3>
    <span class="hint">New ${AUDV()} each post brought in — posts from the ${periodName()}, as ${PLATVIEW==="all"?"YouTube and Instagram count":PLAT_NAME[PLATVIEW]+" counts"} them</span></div>`;
  if(!withG.length) return `<div class="sec">${head}<div class="card"><p class="hint" style="margin:0">No ${AUDV()} numbers for these posts yet —
    they arrive with the next sync (YouTube a day or two after posting).</p></div></div>`;
  const total=sum(withG,r=>r.gained), top=[...withG].sort((a,b)=>(b.gained||0)-(a.gained||0)).slice(0,10);
  const plats=PLATVIEW==="all"?["yt","ig"]:[PLATVIEW];
  const net=plats.map(pl=>({pl, net:netGain(pl), posts:sum(withG.filter(r=>r.platform===pl),r=>r.gained)}));
  const types=Object.keys(REG.vtype).filter(typeVisible).map(k=>{ const rs=withG.filter(r=>r.vtype===k); return {k,rs,g:sum(rs,r=>r.gained),v:sum(rs,r=>r.views)}; }).filter(x=>x.rs.length);
  return `<div class="sec">${head}
    ${dstats([["From these posts","+"+fmt(total),`${withG.length} post${withG.length===1?"":"s"} · ${r1(total/(withG.length||1))} per post`],
      ...net.map(x=>[PLAT_NAME[x.pl]+" change",x.net==null?"—":(x.net>=0?"+":"−")+fmt(Math.abs(x.net)),
        x.net==null?`no ${AUD(x.pl)} history yet`:`whole account, ${periodName()} · ${fmt(x.posts)} credited to these posts`]),
      [`Best ${PLATVIEW==="yt"?"subscriber":PLATVIEW==="ig"?"follower":"follower / subscriber"} driver`,esc((top[0].title||"").slice(0,24))+((top[0].title||"").length>24?"…":""),`+${fmt(top[0].gained)} · ${regLabel("platform",top[0].platform)} ${vtypeLabel(top[0].vtype).toLowerCase()}`]])}
    <div class="dgrid">
      ${hbars("Top posts by new "+AUDV(),top.map(r=>({label:r.title,v:r.gained,color:vtypeColor(r.vtype),tag:`<span class="tag" style="background:color-mix(in srgb,${vtypeColor(r.vtype)} 15%,transparent);color:${vtypeColor(r.vtype)}">${esc(vtypeLabel(r.vtype).split(" ")[0].toLowerCase())}</span>`,
        text:`+${fmt(r.gained)} · ${total?Math.round(r.gained/total*100):0}%`,tip:`${vtypeLabel(r.vtype)} · ${r.title}\n+${fmt(r.gained)} ${AUD(r.platform)} · ${fmt(r.views)} views · ${dmy(r.date)}`})))}
      ${hbars("Which type works better: new "+AUDV()+" per video",types.map(x=>({label:(PLATVIEW==="all"?platShort(TYPE_PLAT[x.k]||"")+" ":"")+vtypeLabel(x.k),v:x.rs.length?x.g/x.rs.length:0,color:vtypeColor(x.k),
        text:`${x.rs.length?r1(x.g/x.rs.length):"—"} each · +${fmt(x.g)} from ${x.rs.length} · ${x.v?r1(x.g/x.v*1000):"—"}/1k views`})))}
    </div>
    <p class="hint" style="margin:0">"Change" is the whole account's ${AUDV()} count over the period (it includes people who found you any other way, minus ${PLATVIEW==="yt"?"unsubscribes":"unfollows"}).
      Per-post numbers are what each platform credits to that post. Sort the Content list by <b>New ${PLATVIEW==="yt"?"subscribers":PLATVIEW==="ig"?"followers":"followers / subs"}</b> for the full list.
      ${PLATVIEW!=="yt"?"<br>Meta doesn't share Reels' follows with other apps (only images and carousels), so for Reels type the number from Instagram Insights → <b>Follows</b> in the <b>New followers</b> column of the Content list — typed numbers show ✎.":""}</p></div>`;
}

/* ------------------------------------------------------------ COMPARE
   Put an Instagram post next to a YouTube video (same reel posted twice, or any two)
   and see which did better on each measure. */
let CMP={ig:"", yt:""};
const cmpRows=()=>syncedRows().filter(r=>r.date).sort((a,b)=>b.date.localeCompare(a.date));
const words=t=>new Set(String(t||"").toLowerCase().replace(/#\S+/g," ").match(/[a-z0-9ऀ-ॿ]{3,}/g)||[]);
function suggestPairs(rows){
  const ig=rows.filter(r=>r.platform==="ig").slice(0,120), yt=rows.filter(r=>r.platform==="yt").slice(0,200), out=[];
  ig.forEach(a=>{ const wa=words(a.title); let best=null;
    yt.forEach(b=>{ const dd=Math.abs(days(a.date,b.date)); if(dd>3) return;
      const wb=words(b.title); let n=0; wa.forEach(w=>{ if(wb.has(w)) n++; });
      const sc=(wa.size+wb.size?n/Math.min(wa.size||1,wb.size||1):0) - dd*0.05;
      if(n>=2 && (!best||sc>best.sc)) best={a,b,sc}; });
    if(best) out.push(best); });
  return out.sort((x,y)=>y.sc-x.sc).slice(0,8);
}
function openCompare(){
  const rows=cmpRows(), ig=rows.filter(r=>r.platform==="ig"), yt=rows.filter(r=>r.platform==="yt");
  if(!CMP.ig && ig[0]) CMP.ig=ig[0].key; if(!CMP.yt && yt[0]) CMP.yt=yt[0].key;
  const A=rows.find(r=>r.key===CMP.ig), B=rows.find(r=>r.key===CMP.yt), pairs=suggestPairs(rows);
  const opt=(list,sel)=>list.map(r=>`<option value="${esc(r.key)}" ${r.key===sel?"selected":""}>${esc(dmy(r.date))} · ${esc(vtypeLabel(r.vtype))} · ${esc((r.title||"").slice(0,60))}</option>`).join("");
  const M=[["Views",r=>r.views,1],["Likes",r=>r.likes,1],["Comments",r=>r.comments,1],["Shares",r=>r.shares,1],
    ["Engagement %",engOf,1,"pct"],["New followers / subscribers",r=>r.gained,1],["New followers / subscribers per 1,000 views",r=>r.views&&r.gained!=null?r.gained/r.views*1000:null,1,"r1"],
    ["Likes per 1,000 views",r=>r.views?(r.likes||0)/r.views*1000:null,1,"r1"],["Average watch time",r=>r.avgS,1,"dur"],["Reach (Instagram only)",r=>r.reach,0],["Average % viewed (YouTube only)",r=>r.viewed,0,"pct"]];
  const show=(v,f)=>v==null?"—":f==="pct"?r1(v)+"%":f==="dur"?mmss(v):f==="r1"?r1(v):fmt(v);
  let wa=0, wb=0;
  const table = A&&B ? M.map(([l,g,cmp,f])=>{ const x=g(A), y=g(B); let ca="", cb="";
      if(cmp && x!=null && y!=null && x!==y){ if(x>y){ ca="good"; wa++; } else { cb="good"; wb++; } }
      return `<tr><td>${l}</td><td class="vol ${ca?"win":""}">${show(x,f)}${ca?" ✓":""}</td><td class="vol ${cb?"win":""}">${show(y,f)}${cb?" ✓":""}</td></tr>`; }).join("") : "";
  openDrawer(`<div class="dr-h"><div><div class="lbl">Compare</div><h3 style="margin-top:4px">Instagram vs YouTube</h3></div><button class="btn sm" id="xClose">Close</button></div>
    <p class="hint" style="margin:0 0 14px">Pick any Instagram post and any YouTube video — usually the same reel posted on both. Every number is lifetime, as each platform counts it.
      Meta doesn't share new followers for Reels — type them in the Published posts table (New followers column) and they show here.</p>
    ${pairs.length?`<div class="block"><div class="block-h"><h4>Same content on both?</h4><span class="hint">Matched by title words, posted within 3 days</span></div>
      ${pairs.map((p,i)=>`<button class="cpair" data-pair="${i}"><span>${ptag("ig")} ${esc((p.a.title||"").slice(0,48))}</span><span>${ptag("yt")} ${esc((p.b.title||"").slice(0,48))}</span><span class="hint">${dmy(p.a.date)}</span></button>`).join("")}</div>`:""}
    <div class="fld"><label>Instagram post</label><select id="cmpIg">${opt(ig,CMP.ig)||`<option>No Instagram posts synced yet</option>`}</select></div>
    <div class="fld"><label>YouTube video</label><select id="cmpYt">${opt(yt,CMP.yt)||`<option>No YouTube videos synced yet</option>`}</select></div>
    ${A&&B?`<div class="block" style="padding:0;overflow:hidden"><table class="mini cmpt" style="min-width:0"><thead><tr><th></th>
        <th>${ptag("ig")} ${vtag(A.vtype)}<div class="hint" style="text-transform:none;letter-spacing:0;margin-top:4px">${dmy(A.date)}${A.url?` · <a href="${esc(A.url)}" target="_blank" rel="noopener">open</a>`:""}</div></th>
        <th>${ptag("yt")} ${vtag(B.vtype)}<div class="hint" style="text-transform:none;letter-spacing:0;margin-top:4px">${dmy(B.date)}${B.url?` · <a href="${esc(B.url)}" target="_blank" rel="noopener">open</a>`:""}</div></th></tr></thead>
      <tbody>${table}</tbody></table></div>
      <div class="note" style="font-size:17px"><div class="lbl">Verdict</div>${wa===wb?`Even — each platform wins ${wa} measure${wa===1?"":"s"}.`
        :`<b>${wa>wb?"Instagram":"YouTube"}</b> did better on <b>${Math.max(wa,wb)} of ${wa+wb}</b> measures.`}
        ${A.views&&B.views?`<br>Views: ${A.views>B.views?"Instagram":"YouTube"} got ${r1(Math.max(A.views,B.views)/Math.max(1,Math.min(A.views,B.views)))}× more.`:""}</div>`:""}`);
  $("#xClose").onclick=closeDrawer;
  $("#cmpIg") && ($("#cmpIg").onchange=e=>{ CMP.ig=e.target.value; openCompare(); });
  $("#cmpYt") && ($("#cmpYt").onchange=e=>{ CMP.yt=e.target.value; openCompare(); });
  $("#drawer").querySelectorAll("[data-pair]").forEach(b=>b.onclick=()=>{ const p=pairs[Number(b.dataset.pair)]; CMP={ig:p.a.key, yt:p.b.key}; openCompare(); });
}

/* ------------------------------------------------------------ SUMMARY */
function liveBar(){
  const sync = canEdit() || (OPT.isMember && OPT.isMember());
  const btn = `<button class="btn sm" id="syncNow" ${LIVE.syncing?"disabled":""} style="flex-shrink:0">${LIVE.syncing?"Syncing…":"↻ Sync now"}</button>`;
  if(LIVE.status==="loading" || LIVE.status==="idle") return `<div class="syncbar"><span class="spill"><i class="sd"></i>Loading the latest numbers…</span></div>`;
  if(LIVE.status==="error") return `<div class="apibar bad"><span class="ic">OFFLINE</span>
    <p><b>Couldn't load the YouTube and Instagram numbers</b> (${esc(LIVE.err)}). Everything computed from this space below is still correct.</p>${sync?btn:""}</div>`;
  const err = k => { const r=LIVE.result&&LIVE.result[k==="yt"?"youtube":"instagram"]; return r&&r.error?r.error:""; };
  const pill = (k,name) => { const x=LIVE.lastBy[k], st=isStale(k), e=err(k);
    if(k==="ig" && !igLive()) return `<span class="spill mute"><i class="sd"></i><b>${name}</b> not connected · typed in by hand</span>`;
    if(!x) return `<span class="spill bad"><i class="sd"></i><b>${name}</b> hasn't synced yet</span>`;
    return `<span class="spill ${st?"bad":"ok"}" title="Newest reading: ${esc(dmyY(x.day))}"><i class="sd"></i><b>${name}</b> ${st?"stopped syncing · last ":"synced "}${esc(ago(x.at))}${st?` (${esc(dmy(x.day))})`:""}${e?` · ${esc(e)}`:""}</span>`; };
  const stuck = ["yt","ig"].filter(k=>(k==="yt"||igLive()) && LIVE.lastBy[k] && isStale(k));
  return `<div class="syncbar">${pill("yt","YouTube")}${pill("ig","Instagram")}<span class="hint">Fills in every morning at 8:00 AM · thumbnail CTR stays in YouTube Studio</span>${sync?btn:""}</div>
    ${stuck.length?`<div class="apibar bad"><span class="ic">STALE</span><p><b>${stuck.map(k=>PLAT_NAME[k]).join(" and ")} ${stuck.length>1?"have":"has"} not synced since ${stuck.map(k=>dmy(LIVE.lastBy[k].day)).join(" / ")}.</b>
      Counts, "this week" changes and posts after that day are missing, so they look flat. ${stuck.includes("yt")?`If Sync now says <i>Google sign-in failed</i>, the Google refresh token has expired: make a new one and replace <code>YT_REFRESH_TOKEN</code> in Supabase → Edge Functions → Secrets (see HANDOVER-social-media.md).`:""}</p></div>`:""}`;
}

/* ------------------------------------------------------------ SUMMARY: headline numbers, Shorts vs long, ideas */
// net change in followers / subscribers over a range: the count at its end minus the count the day before it began
function netIn(pl, r){ const ser=pl==="yt"?ytSeries():igSeries(); if(!ser.length) return null;
  const end=valueAt(ser, r.to), start=valueAt(ser, addDays(r.from,-1)); return end==null||start==null?null:end-start; }
const rowsIn = r => postRows().filter(x=>x.date && x.date>=r.from && x.date<=r.to && inF(x));
function dltHTML(now, before, unit){
  if(now==null || before==null) return `<span class="dlt">no earlier data</span>`;
  const d=now-before; if(!d) return `<span class="dlt">same as before</span>`;
  const p=before?Math.round(Math.abs(d)/Math.abs(before)*100):null;
  return `<span class="dlt ${d>0?"up":"dn"}">${d>0?"▲":"▼"} ${fmt(Math.abs(d))}${unit||""}${p!=null&&p<1000?` · ${p}%`:""}</span>`;
}
function kpiRow(vI){
  const r=periodRange(), pr=prevRange(), now=rowsIn(r), was=rowsIn(pr), yt=PLATVIEW!=="ig", ig=PLATVIEW!=="yt";
  const c=(list,pl,ks)=>list.filter(x=>x.platform===pl&&ks.includes(x.vtype)).length;
  const ideasNow=vI.filter(i=>i.created>=r.from&&i.created<=r.to).length, ideasWas=vI.filter(i=>i.created>=pr.from&&i.created<=pr.to).length;
  const k=(label,val,d,sub,col)=>`<div class="kpi">${col?`<i style="background:${col}"></i>`:""}<span class="lbl">${label}</span><b>${val}</b>${d}${sub?`<small>${sub}</small>`:""}</div>`;
  const t=(label,pl,ks,col,sub)=>k(label,fmt(c(now,pl,ks)),dltHTML(c(now,pl,ks),c(was,pl,ks)),sub,col);
  const net=pl=>{ const a=netIn(pl,r), b=netIn(pl,pr), st=pl==="yt"?isStale("yt"):(igLive()&&isStale("ig"));
    return k(pl==="yt"?"New subscribers":"New followers", a==null?"—":(a>0?"+":a<0?"−":"")+fmt(Math.abs(a)), dltHTML(a,b),
      st?`<span style="color:var(--crit)">⚠ data stops ${dmy((LIVE.lastBy[pl]||{}).day)}</span>`:(pl==="yt"?"YouTube":"Instagram")+", net (can be 0 or negative)", pl==="yt"?"var(--c1)":"var(--c3)"); };
  const v=sum(now,x=>x.views), vw=sum(was,x=>x.views);
  const vsub=[yt&&"YouTube "+kfmt(sum(now.filter(x=>x.platform==="yt"),x=>x.views)), ig&&"Instagram "+kfmt(sum(now.filter(x=>x.platform==="ig"),x=>x.views))].filter(Boolean).join(" · ")
    +(ig&&r.from<addDays(today(),-180)?" · Instagram only has views for posts from the last 180 days":"");
  return `<div class="kpis">
    ${k("Posts published",fmt(now.length),dltHTML(now.length,was.length),`${r1(now.length/periodDays()*7)} a week`)}
    ${yt?t("Long videos","yt",["long"],vtypeColor("long"),"YouTube"):""}
    ${yt?t("Shorts","yt",["short"],vtypeColor("short"),"YouTube"):""}
    ${yt&&c(now,"yt",["live"])?t("Lives","yt",["live"],vtypeColor("live"),"YouTube"):""}
    ${ig?t("Reels","ig",["reel"],vtypeColor("reel"),"Instagram"):""}
    ${ig?t("Images","ig",["image","carousel"],vtypeColor("image"),"Instagram images & carousels"):""}
    ${k("Views",kfmt(v),dltHTML(v,vw),vsub)}
    ${yt?net("yt"):""}${ig?net("ig"):""}
    ${k("Video ideas",fmt(ideasNow),dltHTML(ideasNow,ideasWas),"submitted in Ideation","var(--c4)")}
  </div>`;
}
// time buckets for a range: days up to a month, weeks up to ~6 months, months beyond
function buckets(r){
  const n=days(r.from,r.to)+1, out=[];
  if(n<=31){ for(let d=r.from; d<=r.to; d=addDays(d,1)) out.push({ from:d, to:d, label:String(Number(d.slice(8))), tip:dmy(d) }); return out; }
  if(n<=190){ const s=new Date(r.from+"T00:00:00"); s.setDate(s.getDate()-((s.getDay()+6)%7));
    for(let d=iso(s); d<=r.to; d=addDays(d,7)){ const e=addDays(d,6); out.push({ from:d<r.from?r.from:d, to:e>r.to?r.to:e, label:dmy(d<r.from?r.from:d), tip:"Week of "+dmy(d) }); } return out; }
  const s=new Date(r.from.slice(0,7)+"-01T00:00:00");
  for(let d=new Date(s); iso(d)<=r.to; d.setMonth(d.getMonth()+1)){ const f=iso(d), e=iso(new Date(d.getFullYear(), d.getMonth()+1, 0));
    out.push({ from:f<r.from?r.from:f, to:e>r.to?r.to:e, label:d.toLocaleDateString("en-GB",{month:"short"}), tip:d.toLocaleDateString("en-GB",{month:"long",year:"numeric"}) }); }
  return out;
}
// stacked columns: bk = buckets, ser = [{label,color,count(bucket)}]
function stackChart(bk, ser, w=520, h=190){
  const vals=bk.map(b=>ser.map(s=>s.count(b))), max=Math.max(1,...vals.map(v=>v.reduce((a,x)=>a+x,0)));
  if(!vals.some(v=>v.some(Boolean))) return `<p class="hint" style="padding:46px 0;text-align:center">Nothing published in this range.</p>`;
  const padL=26,padR=6,padT=12,padB=24,cw=w-padL-padR,ch=h-padT-padB,bw=cw/bk.length,gap=Math.min(6,bw*.28);
  const step=Math.max(1,Math.ceil(max/4)), ticks=[]; for(let t=0;t<=max;t+=step) ticks.push(t);
  const y=v=>padT+ch-v/max*ch, every=Math.ceil(bk.length/12);
  const grid=ticks.map(t=>`<line x1="${padL}" x2="${w-padR}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="${padL-6}" y="${y(t)+3.5}" text-anchor="end" font-size="9.5" font-family="var(--mono)" fill="var(--ink-3)">${t}</text>`).join("");
  const cols=bk.map((b,i)=>{ let acc=0; const x=padL+i*bw+gap/2, tot=vals[i].reduce((a,v)=>a+v,0);
    const segs=ser.map((s,j)=>{ const v=vals[i][j]; if(!v) return ""; const y0=y(acc+v), hh=y(acc)-y0; acc+=v;
      return `<rect x="${x}" y="${y0}" width="${Math.max(1,bw-gap)}" height="${Math.max(1,hh-1)}" rx="2" fill="${s.color}"/>`; }).join("");
    return `<g data-tip="${esc(b.tip)}\n${ser.map((s,j)=>s.label+": "+vals[i][j]).join("\n")}">${segs}<rect x="${padL+i*bw}" y="${padT}" width="${bw}" height="${ch}" fill="transparent"/>
      ${i%every===0?`<text x="${x+(bw-gap)/2}" y="${h-8}" text-anchor="middle" font-size="9.5" font-family="var(--mono)" fill="var(--ink-3)">${esc(b.label)}</text>`:""}</g>`; }).join("");
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="Posts over time">${grid}${cols}</svg>`;
}
function typeSection(){
  const r=periodRange(), rows=postRows().filter(x=>inPeriod(x.date) && platOK(x)), yt=PLATVIEW!=="ig", ig=PLATVIEW!=="yt";
  const T=[yt&&["long","YT Long videos",["long"],"yt"], yt&&["short","YT Shorts",["short"],"yt"], yt&&["live","YT Lives",["live"],"yt"], yt&&["community","YT Community posts",["image","carousel","community"],"yt"],
    ig&&["reel","Insta Reels",["reel"],"ig"], ig&&["image","Insta Posts",["image","carousel"],"ig"], ig&&["story","Insta Stories",["story"],"ig"], ig&&["iglive","Insta Lives",["live"],"ig"]].filter(Boolean)
    .map(([k,l,ks,pl])=>{ const rs=rows.filter(x=>x.platform===pl&&ks.includes(x.vtype)); return { k, l, rs, n:rs.length, v:sum(rs,x=>x.views), color:vtypeColor(k) }; })
    .map(t=>Object.assign(t,{ color:kindColor(t.k==="iglive"?"ig":t.k==="community"?"yt":(TYPE_PLAT[t.k]||"yt"), t.k==="iglive"?"live":t.k==="community"?"image":t.k) }))
    .filter(t=>["long","short","reel","image"].includes(t.k) || t.n);
  const tot=T.reduce((a,t)=>a+t.n,0), bk=buckets(r);
  return `<div class="chart-card"><div class="chart-head"><h4>Content type</h4><span class="hint">${esc(rangeText())}</span></div>
    <div class="fmtnums">${T.map(t=>`<div><span class="lbl"><i class="sq" style="background:${t.color}"></i>${t.l}</span><b>${fmt(t.n)}</b>
      <small>${t.n?`${kfmt(Math.round(t.v/t.n))} views each`:"none"}</small></div>`).join("")}
</div>
    ${tot?`<div class="sharebar">${T.map(t=>`<i style="width:${t.n/tot*100}%;background:${t.color}" data-tip="${esc(t.l)}: ${t.n} of ${tot} (${pct(t.n,tot)}%)"></i>`).join("")}</div>
      <p class="chart-sub" style="margin:6px 0 10px">${T.filter(t=>t.n).map(t=>`${pct(t.n,tot)}% ${t.l.toLowerCase()}`).join(" · ")} · ${bk.length&&bk[0].from===bk[0].to?"per day":days(r.from,r.to)>190?"per month":"per week"}</p>`:""}
    ${stackChart(bk, T.map(t=>({ label:t.l, color:t.color, count:b=>t.rs.filter(x=>x.date>=b.from&&x.date<=b.to).length })))}
    <p class="hint" style="margin:6px 0 0">A Short is a YouTube video up to 3 minutes; anything longer is a long video.${ig?" Stories, Instagram lives and community posts count from their cards (the platforms don't share them).":""}</p></div>`;
}
const PERSON_COLORS=["var(--c3)","var(--c1)","var(--c2)","var(--c4)","var(--good)","#B3417A","#3D6FB6","#7A6A55"];
function ideasSection(vI){
  const list=vI.filter(i=>inPeriod(i.created)), people={};
  list.forEach(i=>{ const n=(i.by||"").trim()||"Unnamed"; people[n]=(people[n]||0)+1; });
  const ranked=Object.entries(people).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const col=n=>PERSON_COLORS[ranked.findIndex(x=>x[0]===n)%PERSON_COLORS.length];
  if(IDEA_WHO && !people[IDEA_WHO]) IDEA_WHO="";
  const mine=list.filter(i=>!IDEA_WHO || ((i.by||"").trim()||"Unnamed")===IDEA_WHO).sort((a,b)=>b.created.localeCompare(a.created));
  const acc=mine.filter(i=>i.status==="accepted").length;
  const pie=donutChart(ranked.map(([n,c])=>({ label:n, v:c, color:IDEA_WHO&&IDEA_WHO!==n?"color-mix(in srgb,"+col(n)+" 22%,var(--surface))":col(n) })),330,180,"IDEAS");
  return `<div class="chart-card"><div class="chart-head"><h4>Ideas submitted</h4><span class="hint">by person · ${esc(rangeText())}</span></div>
    ${list.length?pie:`<p class="hint" style="padding:40px 0;text-align:center">No ideas logged in this range.</p>`}
    ${list.length?`<div class="pchips"><button class="chip ${IDEA_WHO?"":"on"}" data-who="">Everyone · ${list.length}</button>
      ${ranked.map(([n,c])=>`<button class="chip ${IDEA_WHO===n?"on":""}" data-who="${esc(n)}"><i class="sq" style="background:${col(n)}"></i>${esc(n)} · ${c}</button>`).join("")}</div>
    <p class="chart-sub" style="margin:10px 0 6px">${IDEA_WHO?`<b>${esc(IDEA_WHO)}</b> submitted ${mine.length} idea${mine.length===1?"":"s"}`:`${mine.length} idea${mine.length===1?"":"s"} from ${ranked.length} ${ranked.length===1?"person":"people"}`} · ${acc} accepted</p>
    <div class="idlist">${mine.map(i=>`<div class="idrow" data-idea="${esc(i.id)}" role="button" tabindex="0"><span class="idt">${esc(i.idea||"(untitled idea)")}</span>
      <span class="idm">${IDEA_WHO?"":who(i.by)}${ptags(i)} <span class="vol">${dmy(i.created)}</span> <span class="badge ${(STATUS_UI[i.status]||{}).cls||"mute"}">${esc((STATUS_UI[i.status]||{}).label||i.status)}</span></span></div>`).join("")}</div>`:""}
  </div>`;
}

/* ------------------------------------------------------------ MONTHLY OVERVIEW
   One calendar month at a glance: followers / subscribers gained (net, so it can be 0 or
   negative) and how many of each kind of post went out. Has its own month picker. */
let MONTH = "";   // "YYYY-MM"; empty = the last full month
function monthKey(){ if(MONTH) return MONTH; const d=new Date(); d.setDate(1); d.setMonth(d.getMonth()-1); return iso(d).slice(0,7); }
function monthRange(k){ k=k||monthKey(); const [y,m]=k.split("-").map(Number), f=iso(new Date(y,m-1,1)), e=iso(new Date(y,m,0)); return { from:f, to:e>today()?today():e, full:e<=today() }; }
const monthName = k => { const [y,m]=k.split("-").map(Number); return new Date(y,m-1,1).toLocaleDateString("en-GB",{month:"long",year:"numeric"}); };
function monthChoices(){ const out=[], d=new Date(); d.setDate(1); for(let i=0;i<13;i++){ out.push(iso(d).slice(0,7)); d.setMonth(d.getMonth()-1); } return out; }
// remember the chosen range and month for this browser tab, so a refresh keeps them
function saveRange(){ try{ sessionStorage.setItem("sx-range", JSON.stringify({ p:FILTERS.period, f:FILTERS.from, t:FILTERS.to, m:MONTH })); }catch(_){ } }
function loadRange(){ try{ const o=JSON.parse(sessionStorage.getItem("sx-range")||"null"); if(!o) return;
  MONTH=o.m||""; }catch(_){ } }   // the date range always starts again on this month (the 1st → today)
loadRange();
function renderSummary(){
  const vI=IDEAS.filter(platOK), vC=CARDS.filter(platOK);   // Summary platform switch
  const pub=publishedInPeriod();
  const ideasP=vI.filter(i=>inPeriod(i.created));
  const accepted=vI.filter(i=>i.status==="accepted");
  const decided=vI.filter(i=>["accepted","rejected"].includes(i.status));
  const acceptRate=decided.length?Math.round(accepted.length/decided.length*100):0;
  const allPub=vC.filter(c=>c.stage==="published");
  const conv=vI.length?Math.round(allPub.filter(c=>c.ideaId).length/vI.length*100):0;
  const cyc=allPub.filter(c=>c.acceptedOn&&c.published).map(c=>days(c.acceptedOn,c.published));
  const cycle=cyc.length?Math.round(cyc.reduce((a,b)=>a+b,0)/cyc.length):0;
  const onTime=allPub.length?Math.round(allPub.filter(c=>c.scheduled===c.published).length/allPub.length*100):0;
  const comp=allPub.length?Math.round(allPub.filter(c=>gResearch(c.pre)).length/allPub.length*100):0;
  const backlog=vC.filter(c=>c.stage==="todo").length;
  const counts=Object.keys(REG.vtype).filter(typeVisible).map(k=>({label:vtypeLabel(k),short:vtypeLabel(k).split(" ")[0],
    v:pub.filter(r=>r.vtype===k).length,color:vtypeColor(k)}));
  const byPerson={}; ideasP.forEach(i=>{ const n=i.by||"unnamed"; byPerson[n]=(byPerson[n]||0)+1; });
  const views=pub.reduce((s,r)=>s+(Number(r.views)||0),0);

  const yt=ytSeries(), ig=igSeries();
  const more=(k,col)=>{ const gs=TG.goals.filter(g=>g.platform===k&&g.target>0), n=gs.length+(TG.plan[k].time?1:0), open=!!OKR_OPEN[k];
    return `<div class="okr-more ${open?"open":""}"><button data-okrmore="${k}">${open?"▴":"▾"} Agreement status (${n})</button>
      ${open?(n?postingTimeHTML(k,col)+gs.map(g=>goalHTML(g,col)).join("")+postLog(k,gs):`<p class="hint" style="margin:8px 0 0">No agreement targets for ${PLAT_NAME[k]} yet — set them in the <b>Our agreement</b> tab.</p>`):""}</div>`; };
  const okr=(k,n,col,series,isLive)=>{
    const tgt=TG.targets[k], last=series.length?series[series.length-1]:null;
    if(!last) return `<div class="okr okr2"><div class="lbl">${n} ${AUD(k)}</div><p class="hint" style="margin:10px 0">${isLive?"Waiting for the first sync":"No count entered yet"}</p>
      ${isLive?"":`<button class="btn sm" data-updf="1">Add the first count</button>`}</div>`;
    const st=startOf(k, series), cur=last.v, ch=cur-st.v, stale=isLive && last.d<addDays(today(),-1);
    const pct=tgt?Math.max(0,Math.min(100,cur/tgt*100)):0, startPct=tgt?Math.max(0,Math.min(100,st.v/tgt*100)):0;
    return `<div class="okr okr2"><div class="okr2-h"><span class="lbl">${n} ${AUD(k)}</span>${isLive?`<span class="badge good">live</span>`:`<span class="badge mute">manual</span>`}
        <span class="hint" style="margin-left:auto">target <b>${fmt(tgt)}</b></span></div>
      <div class="okr2-row">
        <div><span class="lbl">On ${dmy(st.d)} (start)</span><b>${fmt(st.v)}</b></div>
        <div class="okr2-arrow">→</div>
        <div><span class="lbl">${stale?"Last reading "+dmy(last.d):"Today, "+dmy(last.d)}</span><b>${fmt(cur)}</b></div>
        <div class="okr2-ch ${ch>0?"up":ch<0?"dn":""}"><span class="lbl">Change</span><b>${ch>0?"+":ch<0?"−":"±"}${fmt(Math.abs(ch))}</b></div>
      </div>
      <div class="meter okr2-m" title="Start ${fmt(st.v)} · now ${fmt(cur)} · target ${fmt(tgt)}"><i style="width:${pct}%;background:${col}"></i><u style="left:${startPct}%"></u></div>
      <div class="okr-foot"><span>${cur>=tgt?"Target reached 🎉":`${fmt(tgt-cur)} to go · ${pct.toFixed(1)}% of ${fmt(tgt)}`}</span>${stale?`<span class="stalec">⚠ not synced since ${dmy(last.d)}</span>`:""}</div>
      ${dayLog(k, series)}</div>`; };
  $("#pane-summary").innerHTML=`
   <div class="sumbar">
     <div class="platsw">${[["all","Both platforms"],["yt","YouTube"],["ig","Instagram"]].map(([k,l])=>
       `<button data-pview="${k}" class="${PLATVIEW===k?"on":""}">${k==="yt"?`<span class="sdot" style="background:var(--c1)"></span>`:k==="ig"?`<span class="sdot" style="background:var(--c3)"></span>`:""}${l}</button>`).join("")}</div>
     <div class="rangebar">
       <select id="perSel" aria-label="Date range">${PERIODS.map(([k,l])=>`<option value="${k}" ${FILTERS.period===k?"selected":""}>${l}</option>`).join("")}</select>
       <label class="dfield"><span>From</span><input type="date" id="perFrom" value="${periodStart()}" max="${today()}"></label>
       <span class="hint">→</span>
       <label class="dfield"><span>To</span><input type="date" id="perTo" value="${periodEnd()}" max="${today()}"></label>
       <button class="btn dark" id="perGo" ${LIVE.status==="loading"?"disabled":""}>${LIVE.status==="loading"?"Loading…":"✓ Confirm dates"}</button>
     </div>
     <button class="btn pri" id="cmpOpen" style="margin-left:auto" title="Compare an Instagram post with a YouTube video">⇄ Compare IG vs YT</button>
   </div>
   <div class="rangeline">${PLATVIEW==="all"?"YouTube and Instagram together":PLAT_NAME[PLATVIEW]+" only"} · range <b>${esc(rangeText())}</b> (${periodDays()} day${periodDays()===1?"":"s"}), compared with the ${periodDays()} days before</div>

   <div class="sec">${liveBar()}
     ${fdrop("sum", `🔎 Post types · ${(()=>{ const all=Object.keys(REG.vtype).filter(typeVisible), on=all.filter(k=>FILTERS.vtypes.includes(k)); return on.length===all.length?"all types":on.length+" of "+all.length+" types"; })()}`, `<div class="row">
     <span class="lbl">Type</span>
     ${Object.keys(REG.vtype).filter(typeVisible).map(k=>`<button class="chip ${FILTERS.vtypes.includes(k)?"on":""}" data-vt="${k}">${esc(vtypeLabel(k))}</button>`).join("")}
   </div>`)}</div>

   ${kpiRow(vI)}

   <div class="sec"><div class="sec-h"><h3>OKR progress</h3>
     <span class="hint">${PLATVIEW==="yt"?"Subscribers":PLATVIEW==="ig"?"Followers":"Followers and subscribers"} at the start and today, against the target</span>
     ${igLive()?"":`<button class="btn sm" data-updf="1" style="margin-left:auto">Update Instagram count</button>`}</div>
     <div class="okrs">${PLATVIEW!=="ig"?okr("yt","YouTube","var(--c1)",yt,true):""}${PLATVIEW!=="yt"?okr("ig","Instagram","var(--c3)",ig,igLive()):""}</div></div>

   <div class="sec"><div class="charts two">${ideasSection(vI)}${typeSection()}</div></div>

   ${driversSection()}

   ${keywordSection()}

   <div class="sec" id="geoSec">${geoSection()}</div>

   <div class="sec" id="postsSec">${postsSection()}</div>`;

  const P=$("#pane-summary"); activateTips(P);
  const setRange=async()=>{ OPEN_TILE=null; PF.limit=50; saveRange(); renderSummary(); await loadLive(true); };
  const ps=$("#perSel"); if(ps) ps.onchange=()=>{ if(ps.value==="custom"){ const r=periodRange(); FILTERS.from=r.from; FILTERS.to=r.to; $("#perFrom").focus(); FILTERS.period="custom"; return; } FILTERS.period=ps.value; setRange(); };
  // typing a date only marks the button; nothing changes until Confirm
  [["#perFrom"],["#perTo"]].forEach(([id])=>{ const el=$(id); if(el) el.oninput=()=>{ const g=$("#perGo"); if(g) g.classList.add("pulse"); }; });
  const go=$("#perGo"); if(go) go.onclick=()=>{ let f=$("#perFrom").value, t=$("#perTo").value;
    if(!f||!t){ toast("Pick both a From and a To date"); return; }
    if(t>today()) t=today(); if(f>t) [f,t]=[t,f];
    FILTERS.from=f; FILTERS.to=t; FILTERS.period="custom"; toast("Showing "+rangeText()); setRange(); };
  P.querySelectorAll("[data-who]").forEach(b=>b.onclick=()=>{ IDEA_WHO=b.dataset.who; renderSummary(); });
  P.querySelectorAll("[data-idea]").forEach(r=>r.onclick=()=>openIdea(r.dataset.idea));
  const co=$("#cmpOpen"); if(co) co.onclick=openCompare;
  P.querySelectorAll("[data-pview]").forEach(b=>b.onclick=()=>{ PLATVIEW=b.dataset.pview; OPEN_TILE=null; PF.limit=50; SEL.clear(); renderSummary(); });
  P.querySelectorAll("[data-plat]").forEach(b=>b.onclick=()=>{toggle(FILTERS.platforms,b.dataset.plat);renderSummary();});
  P.querySelectorAll("[data-vt]").forEach(b=>b.onclick=()=>{toggle(FILTERS.vtypes,b.dataset.vt);renderSummary();});
  P.querySelectorAll("[data-cm]").forEach(b=>b.onclick=()=>{CHARTMODE=b.dataset.cm;renderSummary();});
  wireKeywords(P);
  P.querySelectorAll("tr[data-card]").forEach(r=>r.onclick=e=>{ if(e.target.closest("[data-ext]")) return; openCard(r.dataset.card); });
  wirePosts($("#postsSec"));
  wireGeo();
  P.querySelectorAll("[data-updf]").forEach(b=>b.onclick=openFollowers);
  const sn=$("#syncNow"); if(sn) sn.onclick=syncNow;
  P.querySelectorAll("[data-okrmore]").forEach(b=>b.onclick=()=>{ OKR_OPEN[b.dataset.okrmore]=!OKR_OPEN[b.dataset.okrmore]; renderSummary(); });
  wireFdrop(P);
  P.querySelectorAll("[data-dlday]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const [k,d,e2]=b.dataset.dlday.split("|"); openGainSources(k, d, e2); });
  P.querySelectorAll("[data-dlmonth]").forEach(sel=>{ sel.onclick=e=>e.stopPropagation(); sel.onchange=()=>{ DLMONTH[sel.dataset.dlmonth]=sel.value; FDROP_OPEN["dl-"+sel.dataset.dlmonth]=true; renderSummary(); }; });
  P.querySelectorAll("[data-pfadd]").forEach(b=>b.onclick=()=>openProof(b.dataset.pfadd, b.dataset.pfmetric));
  P.querySelectorAll("[data-pfimg]").forEach(i=>i.onclick=()=>{ if(typeof showPhoto==="function") showPhoto(i.dataset.pfimg); else window.open(i.dataset.pfimg,"_blank"); });
  P.querySelectorAll("[data-pfdel]").forEach(b=>b.onclick=()=>{ const [k,id]=b.dataset.pfdel.split("|"), list=S.proofs[k]||[], i=list.findIndex(p=>p.id===id); if(i<0) return;
    if(!confirm("Remove this proof? The count goes down with it.")) return;
    S.manual[k]=Math.max(0,(Number(S.manual[k])||0)-(list[i].n||1)); list.splice(i,1); if(save()) toast("Proof removed"); renderSummary(); });
  P.querySelectorAll("[data-tile]").forEach(t=>{
    const go=()=>{ OPEN_TILE = OPEN_TILE===t.dataset.tile ? null : t.dataset.tile; placeDetail(); };
    t.onclick=go; t.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); go(); } };
  });
  placeDetail();
}

/* ------------------------------------------------------------ TILE DETAILS
   Clicking a Process health box opens its breakdown right under that box's
   row, full width; clicking it again (or ×) closes it. */
let OPEN_TILE=null;
function tile(key,label,badge,value,desc){
  return `<div class="tile ${OPEN_TILE===key?"open":""}" data-tile="${key}" role="button" tabindex="0" aria-expanded="${OPEN_TILE===key}">
    <div class="k"><span class="lbl">${label}</span>${badge}</div><div class="v">${value}</div><div class="d">${desc}</div>
    <div class="more">${OPEN_TILE===key?"Hide details ▴":"Details ▾"}</div></div>`;
}
function placeDetail(){
  const grid=$("#tiles"); if(!grid) return;
  grid.querySelectorAll(".tdetail").forEach(e=>e.remove());
  grid.querySelectorAll("[data-tile]").forEach(t=>{ const on=t.dataset.tile===OPEN_TILE;
    t.classList.toggle("open",on); t.setAttribute("aria-expanded",on); t.querySelector(".more").textContent=on?"Hide details ▴":"Details ▾"; });
  if(!OPEN_TILE) return;
  const tiles=[...grid.querySelectorAll("[data-tile]")], me=tiles.find(t=>t.dataset.tile===OPEN_TILE); if(!me) return;
  // the last box on the same row as the clicked one
  const rowEnd=tiles.filter(t=>Math.abs(t.offsetTop-me.offsetTop)<4).pop()||me;
  const d=document.createElement("div"); d.className="tdetail"; d.innerHTML=detailHTML(OPEN_TILE);
  rowEnd.after(d);
  d.querySelector("[data-dclose]").onclick=()=>{ OPEN_TILE=null; placeDetail(); };
  d.querySelectorAll("tr[data-card]").forEach(r=>r.onclick=e=>{ if(e.target.closest("[data-ext]")) return; openCard(r.dataset.card); });
  activateTips(d);
}
const sum=(a,f)=>a.reduce((t,x)=>t+(Number(f(x))||0),0);
const avg=(a,f)=>{ const v=a.map(f).filter(x=>x!=null&&!isNaN(x)).map(Number); return v.length?v.reduce((t,x)=>t+x,0)/v.length:null; };
const median=a=>{ const v=a.filter(x=>x!=null).map(Number).sort((x,y)=>x-y); if(!v.length) return null; const m=Math.floor(v.length/2); return v.length%2?v[m]:(v[m-1]+v[m])/2; };
const pct=(a,b)=>b?Math.round(a/b*100):0;
const r1=n=>n==null?"—":(Math.round(n*10)/10).toLocaleString("en-IN");
function dstats(items){ return `<div class="dstats">${items.map(([k,v,d])=>`<div><span class="lbl">${k}</span><b>${v}</b>${d?`<small>${d}</small>`:""}</div>`).join("")}</div>`; }
function hbars(title,rows){ const max=Math.max(1,...rows.map(r=>Number(r.v)||0));
  return `<div class="dblock ${rows.some(r=>r.tag)?"tagged":""}"><span class="lbl">${title}</span>${rows.length?rows.map(r=>`<div class="hbar" data-tip="${esc(r.label)}\n${esc(String(r.tip??r.text??fmt(r.v)))}">
    <span class="hl">${r.tag?r.tag+" ":""}${esc(r.label)}</span><span class="ht"><i style="width:${(Number(r.v)||0)/max*100}%;background:${r.color||"var(--c2)"}"></i></span>
    <span class="hv">${r.text??fmt(r.v)}</span></div>`).join(""):`<p class="hint">Nothing here yet.</p>`}</div>`; }
function dtable(title,head,rows,empty){
  return `<div class="dblock"><span class="lbl">${title}</span>${rows.length?`<div class="tw"><table class="mini"><thead><tr>${head.map(h=>`<th>${h}</th>`).join("")}</tr></thead>
    <tbody>${rows.join("")}</tbody></table></div>`:`<p class="hint">${empty||"Nothing here yet."}</p>`}</div>`; }
const titleCell=r=>`<td class="td-idea" style="min-width:200px">${r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener" data-ext="1">${esc(r.title)}</a>`:esc(r.title)}</td>`;
const cardTitle=c=>esc(c.pre.title||c.idea||"Untitled");
const TYPES=()=>Object.keys(REG.vtype), PLATS=()=>Object.keys(REG.platform);
const periodName=()=>FILTERS.period==="custom"?rangeText():periodLabel().toLowerCase();

function detailHTML(key){
  const vI=IDEAS.filter(platOK), vC=CARDS.filter(platOK);   // Summary platform switch
  const pub=publishedInPeriod(), allPub=vC.filter(c=>c.stage==="published");
  const head=(t,sub)=>`<div class="dh"><div><h4>${t}</h4><span class="hint">${sub}</span></div><button class="btn sm" data-dclose="1">Close ×</button></div>`;
  const byType=rows=>TYPES().map(k=>({k,label:vtypeLabel(k),rows:rows.filter(r=>r.vtype===k),color:vtypeColor(k)})).filter(g=>g.rows.length);

  if(key==="published"){
    const n=pub.length, spanDays=periodDays();
    const g=byType(pub), wd=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
    const byDay=wd.map((d,i)=>({label:d,v:pub.filter(r=>((new Date(r.date+"T00:00:00").getDay()+6)%7)===i).length,color:"var(--c4)"}));
    const lenAvg=k=>avg(pub.filter(r=>r.vtype===k&&r.dur),r=>r.dur);
    return head(`${n} post${n===1?"":"s"} published`,`${periodName()} · ${FILTERS.platforms.map(k=>regLabel("platform",k)).join(" + ")}`)
      + dstats([["Posts",n,`${r1(n/spanDays*7)} a week`],
          ...g.map(x=>[x.label,x.rows.length,`${pct(x.rows.length,n)}% of posts${lenAvg(x.k)?` · avg ${mmss(lenAvg(x.k))} long`:""}`]),
          ...PLATS().map(k=>[regLabel("platform",k),pub.filter(r=>r.platform===k).length,k==="yt"?"synced":"from cards"]),
          ["Linked to a card",pub.filter(r=>r.card).length,"the rest have no idea/card behind them"]])
      + `<div class="dgrid">${hbars("By video type",g.map(x=>({label:x.label,v:x.rows.length,color:x.color})))}
         ${hbars("By day of the week",byDay)}</div>`
      + dtable("Every post in this period",["Post","Type","Date","Length","Views","Avg viewed"],
          pub.map(r=>`<tr ${r.card?`data-card="${r.card.id}" style="cursor:pointer"`:""}>${titleCell(r)}<td>${ptag(r.platform)} ${vtag(r.vtype)}</td>
            <td class="vol">${dmy(r.date)}</td><td class="vol">${r.dur?mmss(r.dur):"—"}</td><td class="vol">${fmt(r.views)}</td>
            <td class="vol">${r.viewed!=null?Math.round(r.viewed)+"%":"—"}</td></tr>`),"No posts in this period.");
  }

  if(key==="views"){
    const v=sum(pub,r=>r.views), likes=sum(pub,r=>r.likes), com=sum(pub,r=>r.comments), sh=sum(pub,r=>r.shares);
    const wm=sum(pub,r=>r.watchMin), g=byType(pub), top=[...pub].sort((a,b)=>(b.views||0)-(a.views||0)).slice(0,8);
    return head(`${fmt(v)} views`,`on the ${pub.length} posts from the ${periodName()} — counted all-time, so older posts have had longer to collect`)
      + dstats([["Views",fmt(v),`${fmt(Math.round(v/(pub.length||1)))} per post`],["Median post",fmt(median(pub.map(r=>r.views))),"half the posts got more, half less"],
          ["Likes",fmt(likes),`${r1(likes/(v||1)*100)}% of views`],["Comments",fmt(com),`${r1(com/(v||1)*100)}% of views`],
          ["Shares",fmt(sh),`${r1(sh/(v||1)*100)}% of views`],["Engagement",r1((likes+com+sh)/(v||1)*100)+"%","likes + comments + shares ÷ views"],
          ["Watch time",fmt(Math.round(wm/60))+" h",`${fmt(Math.round(wm))} minutes`],
          ["Avg viewed",avg(pub,r=>r.viewed)!=null?Math.round(avg(pub,r=>r.viewed))+"%":"—","of each video, on average"]])
      + `<div class="dgrid">${hbars("Views by video type",g.map(x=>({label:x.label,v:sum(x.rows,r=>r.views),color:x.color,
            text:`${kfmt(sum(x.rows,r=>r.views))} · ${kfmt(Math.round(sum(x.rows,r=>r.views)/x.rows.length))}/post`})))}
         ${hbars("Average % viewed by type",g.map(x=>({label:x.label,v:avg(x.rows,r=>r.viewed)||0,color:x.color,
            text:avg(x.rows,r=>r.viewed)!=null?Math.round(avg(x.rows,r=>r.viewed))+"%":"—"})))}</div>`
      + dtable("Top posts by views",["Post","Type","Views","Likes","Comments","Shares","Avg watch","Avg viewed"],
          top.map(r=>`<tr ${r.card?`data-card="${r.card.id}" style="cursor:pointer"`:""}>${titleCell(r)}<td>${vtag(r.vtype)}</td><td class="vol">${fmt(r.views)}</td>
            <td class="vol">${fmt(r.likes)}</td><td class="vol">${fmt(r.comments)}</td><td class="vol">${fmt(r.shares)}</td>
            <td class="vol">${r.watch||"—"}</td><td class="vol">${r.viewed!=null?Math.round(r.viewed)+"%":"—"}</td></tr>`),"No posts in this period.");
  }

  const ideasP=vI.filter(i=>inPeriod(i.created));
  const stBars=list=>Object.entries(STATUS_UI).map(([k,u])=>({label:u.label,v:list.filter(i=>i.status===k).length,
    color:k==="accepted"?"var(--good)":k==="rejected"?"var(--crit)":k==="under_review"?"var(--warn)":"var(--ink-3)"}));
  const ideaRow=i=>{ const c=vC.find(x=>x.ideaId===i.id);
    return `<tr ${c?`data-card="${c.id}" style="cursor:pointer"`:""}><td class="td-idea">${esc(i.idea)}</td><td>${who(i.by)}</td><td class="vol">${dmy(i.created)}</td>
      <td>${ktags(i)}</td><td><span class="badge ${STATUS_UI[i.status].cls||"mute"}">${STATUS_UI[i.status].label}</span></td>
      <td>${c?`<span class="badge mute">${esc(STAGES.find(s=>s.id===c.stage).label)}</span>`:"—"}</td></tr>`; };

  if(key==="ideas"){
    const people={}; ideasP.forEach(i=>{ const n=i.by||"unnamed"; people[n]=(people[n]||0)+1; });
    return head(`${ideasP.length} idea${ideasP.length===1?"":"s"} logged`,periodName())
      + dstats([["Logged",ideasP.length,`${vI.length} ever`],...Object.entries(STATUS_UI).map(([k,u])=>[u.label,ideasP.filter(i=>i.status===k).length,""]),
          ["With research",ideasP.filter(i=>gResearch(i)).length,"source, tool, keyword, volume, why"]])
      + `<div class="dgrid">${hbars("By person",Object.entries(people).sort((a,b)=>b[1]-a[1]).map(([n,c])=>({label:n,v:c,color:"var(--c3)"})))}
         ${hbars("By status",stBars(ideasP))}
         ${hbars("By video type",TYPES().map(k=>({label:vtypeLabel(k),v:ideasP.filter(i=>i.vtype===k).length,color:vtypeColor(k)})).filter(x=>x.v))}</div>`
      + dtable("Ideas in this period",["Idea","By","On","Platform","Status","Card"],[...ideasP].sort((a,b)=>b.created.localeCompare(a.created)).map(ideaRow),"No ideas logged in this period.");
  }

  if(key==="conv"){
    const acc=vI.filter(i=>i.status==="accepted"), pubIdeas=vI.filter(i=>allPub.some(c=>c.ideaId===i.id));
    const inPipe=acc.filter(i=>{ const c=vC.find(x=>x.ideaId===i.id); return c&&c.stage!=="published"; });
    return head(`${pct(pubIdeas.length,vI.length)}% of ideas became posts`,"every idea ever logged")
      + dstats([["Logged",vI.length,""],["Accepted",acc.length,`${pct(acc.length,vI.length)}%`],["In the pipeline",inPipe.length,"accepted, not out yet"],
          ["Published",pubIdeas.length,`${pct(pubIdeas.length,vI.length)}%`],["Published without an idea",allPub.filter(c=>!c.ideaId).length,"cards made directly"]])
      + `<div class="dgrid">${hbars("Where accepted ideas are now",boardStages().map(st=>({label:st.label,v:vC.filter(c=>c.ideaId&&boardStageOf(c.stage)===st.id).length,color:st.id==="published"?"var(--good)":"var(--c1)"})))}
         ${hbars("Every idea by status",stBars(vI))}</div>`
      + dtable("Accepted ideas and their cards",["Idea","By","On","Platform","Status","Card"],acc.map(ideaRow),"No accepted ideas yet.");
  }

  if(key==="accept"){
    const dec=vI.filter(i=>["accepted","rejected"].includes(i.status)), rej=vI.filter(i=>i.status==="rejected");
    const reasons={}; rej.forEach(i=>{ const r=i.rejectReason||"No reason"; reasons[r]=(reasons[r]||0)+1; });
    const people={}; dec.forEach(i=>{ const n=i.by||"unnamed"; people[n]=people[n]||{a:0,d:0}; people[n].d++; if(i.status==="accepted") people[n].a++; });
    return head(`${pct(dec.length-rej.length,dec.length)}% accepted`,"of every idea the head has decided on")
      + dstats(Object.entries(STATUS_UI).map(([k,u])=>[u.label,vI.filter(i=>i.status===k).length,k==="new"?"waiting for a decision":""]))
      + `<div class="dgrid">${hbars("Why ideas were rejected",Object.entries(reasons).sort((a,b)=>b[1]-a[1]).map(([r,c])=>({label:r,v:c,color:"var(--crit)"})))}
         ${hbars("Acceptance by person",Object.entries(people).map(([n,o])=>({label:n,v:pct(o.a,o.d),color:"var(--good)",text:`${pct(o.a,o.d)}% · ${o.a}/${o.d}`})))}</div>`
      + dtable("Rejected ideas",["Idea","By","Reason","Note"],rej.map(i=>`<tr><td class="td-idea">${esc(i.idea)}</td><td>${who(i.by)}</td>
          <td><span class="badge crit">${esc(i.rejectReason||"—")}</span></td><td class="td-txt">${esc(i.rejectNote||"")}</td></tr>`),"Nothing rejected yet.");
  }

  if(key==="cycle"){
    const done=allPub.filter(c=>c.acceptedOn&&c.published).map(c=>({c,d:days(c.acceptedOn,c.published)})).sort((a,b)=>b.d-a.d);
    const g=TYPES().map(k=>({k,label:vtypeLabel(k),list:done.filter(x=>x.c.vtype===k),color:vtypeColor(k)})).filter(x=>x.list.length);
    return head(`${done.length?Math.round(avg(done,x=>x.d)):0} days from accepted to published`,`average over ${done.length} published card${done.length===1?"":"s"}`)
      + dstats([["Average",done.length?r1(avg(done,x=>x.d))+" d":"—",""],["Median",done.length?r1(median(done.map(x=>x.d)))+" d":"—",""],
          ["Fastest",done.length?done[done.length-1].d+" d":"—",done.length?cardTitle(done[done.length-1].c):""],["Slowest",done.length?done[0].d+" d":"—",done.length?cardTitle(done[0].c):""]])
      + `<div class="dgrid">${hbars("Average days by video type",g.map(x=>({label:x.label,v:avg(x.list,y=>y.d),color:x.color,text:r1(avg(x.list,y=>y.d))+" d"})))}</div>`
      + dtable("Each published card",["Card","Type","Accepted","Published","Days"],done.map(x=>`<tr data-card="${x.c.id}" style="cursor:pointer"><td class="td-idea">${cardTitle(x.c)}</td>
          <td>${ktags(x.c)}</td><td class="vol">${dmy(x.c.acceptedOn)}</td><td class="vol">${dmy(x.c.published)}</td><td class="vol">${x.d}</td></tr>`),
          "No published cards yet. Cards count here once they are moved to Published.");
  }

  if(key==="ontime"){
    const rows=allPub.map(c=>({c,diff:c.scheduled&&c.published?days(c.scheduled,c.published):null}));
    const on=rows.filter(x=>x.diff===0).length, late=rows.filter(x=>x.diff>0).length, early=rows.filter(x=>x.diff<0).length, none=rows.filter(x=>x.diff==null).length;
    return head(`${pct(on,rows.length)}% shipped on the scheduled date`,`${rows.length} published card${rows.length===1?"":"s"}`)
      + dstats([["On time",on,""],["Late",late,late?`avg ${r1(avg(rows.filter(x=>x.diff>0),x=>x.diff))} days late`:""],["Early",early,""],["No date set",none,"never scheduled"]])
      + dtable("Scheduled vs published",["Card","Type","Scheduled","Published","Result"],rows.sort((a,b)=>(b.diff??-99)-(a.diff??-99)).map(x=>`<tr data-card="${x.c.id}" style="cursor:pointer">
          <td class="td-idea">${cardTitle(x.c)}</td><td>${ktags(x.c)}</td><td class="vol">${dmy(x.c.scheduled)}</td><td class="vol">${dmy(x.c.published)}</td>
          <td>${x.diff==null?`<span class="badge mute">no date</span>`:x.diff===0?`<span class="badge good">on time</span>`:x.diff>0?`<span class="badge crit">${x.diff} d late</span>`:`<span class="badge warn">${-x.diff} d early</span>`}</td></tr>`),
          "No published cards yet.");
  }

  if(key==="research"){
    const miss=c=>{ const p=c.pre, k=(p.keywords||[]), prim=k.find(x=>x.rank==="primary")||k[0], out=[];
      if(!p.source) out.push("Idea source"); if(!p.tool) out.push("Research tool"); if(!prim||!prim.kw) out.push("Primary keyword");
      else if(prim.vol==null) out.push("Keyword volume"); if(!p.why) out.push("Why this idea"); return out; };
    const skipped=allPub.filter(c=>!gResearch(c.pre)), counts={};
    skipped.forEach(c=>miss(c).forEach(m=>counts[m]=(counts[m]||0)+1));
    return head(`${pct(allPub.length-skipped.length,allPub.length)}% published with full research`,`${allPub.length} published card${allPub.length===1?"":"s"}`)
      + dstats([["Full research",allPub.length-skipped.length,""],["Skipped",skipped.length,""],["Overridden",allPub.filter(c=>c.override).length,"head let it through with a reason"],
          ["Cards in progress missing it",vC.filter(c=>c.stage!=="published"&&!gResearch(c.pre)).length,"needed before Editing"]])
      + `<div class="dgrid">${hbars("What was missing most",Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([m,c])=>({label:m,v:c,color:"var(--crit)"})))}</div>`
      + dtable("Published without full research",["Card","Missing","Override"],skipped.map(c=>`<tr data-card="${c.id}" style="cursor:pointer"><td class="td-idea">${cardTitle(c)}</td>
          <td class="td-txt">${miss(c).join(", ")}</td><td class="td-txt">${c.override?`${esc(c.override.by)}: ${esc(c.override.reason)}`:"—"}</td></tr>`),"Every published card had its research done.");
  }

  if(key==="backlog"){
    const todo=vC.filter(c=>c.stage==="todo").map(c=>({c,age:c.acceptedOn?days(c.acceptedOn,today()):null})).sort((a,b)=>(b.age??0)-(a.age??0));
    return head(`${todo.length} card${todo.length===1?"":"s"} waiting in Ideas`,"accepted, not started yet")
      + dstats([["In Ideas",todo.length,todo.length<3?"thin — log and accept more ideas":todo.length>20?"hoarding — too many waiting":"healthy"],
          ["Oldest",todo.length&&todo[0].age!=null?todo[0].age+" d":"—","since it was accepted"],
          ["Research not done",todo.filter(x=>!gatePass(x.c,"research")).length,"needed before Editing"],
          ...boardStages().filter(st=>st.id!=="todo"&&st.id!=="published").map(st=>[st.label,vC.filter(c=>boardStageOf(c.stage)===st.id).length,"further along"])])
      + `<div class="dgrid">${hbars("Waiting, by video type",TYPES().map(k=>({label:vtypeLabel(k),v:todo.filter(x=>x.c.vtype===k).length,color:vtypeColor(k)})).filter(x=>x.v))}
         ${hbars("Waiting, by platform",PLATS().map(k=>({label:regLabel("platform",k),v:todo.filter(x=>x.c.platform===k).length,color:platColor(k)})).filter(x=>x.v))}</div>`
      + dtable("Cards in Ideas",["Card","Type","Waiting","Research"],todo.map(x=>`<tr data-card="${x.c.id}" style="cursor:pointer"><td class="td-idea">${cardTitle(x.c)}</td>
          <td>${ktags(x.c)}</td><td class="vol">${x.age!=null?x.age+" days":"—"}</td>
          <td>${gatePass(x.c,"research")?`<span class="badge good">ready</span>`:`<span class="badge warn">not done</span>`}</td></tr>`),"Nothing waiting.");
  }
  return head("Details","")+`<p class="hint">No details for this box.</p>`;
}

/* ------------------------------------------------------------ IDEATION */
function kwCell(list){
  if(!list||!list.length) return `<span class="miss">not set</span>`;
  const p=list.filter(k=>k.rank==="primary"), s=list.filter(k=>k.rank!=="primary");
  const tot=list.reduce((a,k)=>a+(k.vol||0),0);
  return [...p,...s].map(k=>`<div class="kwrow ${k.rank==="primary"?"pri":"sec"}">
      <span class="k">${k.rank==="primary"?"◆ ":"· "}${esc(k.kw)}</span><span class="v">${fmt(k.vol)}</span></div>`).join("")
    + (list.length>1?`<div class="kwrow" style="border-top:1px solid var(--line);margin-top:4px;padding-top:4px">
      <span class="k" style="color:var(--ink-3);font-size:11px">combined</span><span class="v">${fmt(tot)}</span></div>`:"");
}

// Content Process only shows cards whose idea is still accepted. A card from an idea that was moved back
// (to decide, parked, rejected) is hidden — kept with all its work, and back on the board if the idea is accepted again.
function onBoard(c){ if(!c.ideaId) return true; const i=IDEAS.find(x=>x.id===c.ideaId); return !i || i.status==="accepted"; }
const boardCards=()=>CARDS.filter(onBoard);

// posting slots come from Targets → Posting time (time + every day / weekdays / weekends)
/* ---- moving a card to another day on the Schedule ---- */
const dragAttr = c => canEdit() && c.stage!=="published" ? `draggable="true" title="Drag to another day"` : "";
async function moveCardToDay(c, day){
  if(!canEdit()){ toast("You can view this space but not edit it"); return; }
  if(!day || c.scheduled===day) return;
  if(c.stage==="published"){ toast("This one is already live, so its date can't move"); return; }
  const time = c.time || slotPlan(c.platform).time;            // the time never changes on a move
  const at = new Date(`${day}T${time}:00`);
  const job = window.PIPE && PIPE.job(c.id);
  if(job && job.status==="posting"){ toast("It's being posted right now, so it can't move"); return; }
  const timed = job && job.status==="scheduled";               // Claude will post it by itself at the slot: move that too
  if(timed){
    if(at <= new Date(Date.now()+5*60000)){ toast("This post goes out by itself — pick a day still ahead"); return; }
    try{ await PIPE.reschedule(c.id, at.toISOString()); }
    catch(e){ toast("Couldn't move the scheduled post: "+(e.message||e)); return; }
  }
  c.scheduled=day; c.time=time;
  if(save()) toast(`Moved to ${dow(day).slice(0,3)} ${dmy(day)}, still at ${new Date(`${day}T${time}:00`).toLocaleTimeString("en-GB",{hour:"numeric",minute:"2-digit",hour12:true})}${timed?" · the scheduled post moved too":""}`);
}
function slotPlan(pl){ const p=(TG&&TG.plan&&TG.plan[pl])||{}; return { time:p.time||"18:00", days:p.days||"all" }; }
function nextSlot(pl,leadDays=3){   // pl: a platform or a list of them — a day is free only if none of them has a post that day
  const list=Array.isArray(pl)?pl:[pl], plan=slotPlan(list[0]), fits=d=>plan.days==="weekdays"?d.getDay()%6!==0:plan.days==="weekends"?d.getDay()%6===0:true;
  const taken=new Set(boardCards().filter(c=>plats(c).some(x=>list.includes(x))&&c.scheduled&&c.stage!=="published").map(c=>c.scheduled));
  const d=new Date(); d.setDate(d.getDate()+leadDays);
  for(let n=0;n<120;n++,d.setDate(d.getDate()+1)){ const k=iso(d); if(fits(d)&&!taken.has(k)) return k; }
  return null;
}
function slotOf(c){   // {at: Date, label} for the card's posting slot, or null
  if(!c.scheduled) return null;
  const at=new Date(`${c.scheduled}T${c.time||slotPlan(c.platform).time}:00`);
  return { at, iso:at.toISOString(), label:at.toLocaleString("en-GB",{weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit",hour12:true}) };
}

// moving an accepted idea back (to decide / parked / rejected): a card that's only booked (Ideas or To shoot,
// nothing done by Claude) is taken off the board; a card that's further along stays where it is.
function releaseCard(i){
  const card=CARDS.find(c=>c.ideaId===i.id); if(!card || i.status!=="accepted") return true;
  const label=STAGES.find(x=>x.id===card.stage).label, untouched=["todo","draft"].includes(card.stage) && !(window.PIPE&&PIPE.job(card.id));
  if(untouched){
    if(!confirm(`Move this idea back? Its card${card.scheduled?` (booked for ${dmy(card.scheduled)})`:""} comes off the board — nothing has been done on it yet.`)) return false;
    CARDS.splice(CARDS.indexOf(card),1); return true; }
  const running=window.PIPE && (PIPE.busy(card.id) || PIPE.busy(card.id+"__s"));
  if(!confirm(`This idea's card is in “${label}”. It leaves Content Process now — its work is kept, and it comes back if you accept the idea again.${running?"\n\nClaude is working on it right now; that job will be stopped.":""}`)) return false;
  if(running){ if(PIPE.busy(card.id)) PIPE.cancel(card.id).catch(()=>{}); if(PIPE.busy(card.id+"__s")) PIPE.cancel(card.id+"__s").catch(()=>{}); }
  return true;
}
function setStatus(i,st){
  if(!canEdit()){ toast("You can view this space but not edit it"); refresh(); return; }
  if(i.status===st){ refresh(); return; }
  if(st==="rejected"){ openReject(i); return; }
  if(st!=="accepted" && !releaseCard(i)){ refresh(); return; }
  i.status=st;
  if(st==="accepted"&&!CARDS.find(c=>c.ideaId===i.id)){
    const slot=nextSlot(plats(i));
    CARDS.push(blankCard({ ideaId:i.id, idea:i.idea, format:i.format, platform:plats(i)[0], platforms:[...plats(i)], vtype:i.vtype, stage:"todo",
      scheduled:slot, time:slotPlan(plats(i)[0]).time,
      pre:{ source:i.source, tool:i.tool, keywords:(i.keywords||[]).map(k=>({...k})),
            why:i.why, title:i.title, desc:i.desc, hashtags:i.hashtags, refImgs:(i.studentWhyImgs||[]).slice() },
      extra:(i.extra||[]).map(x=>({ label:x.label, value:x.value })) }));
    toast(slot?`Accepted — booked for ${dow(slot)} ${dmy(slot)}, in Content Process → Ideas`:"Accepted — card created in Content Process → Ideas");
  } else if(st==="accepted"){ const c=CARDS.find(x=>x.ideaId===i.id);
    toast(`Accepted — its card is back on the board in ${STAGES.find(x=>x.id===c.stage).label}`);
  } else toast(`Status set to ${STATUS_UI[st].label.toLowerCase()}`);
  save();
}

// "🔎 Research" on an idea row: vidIQ fills its keywords, volumes, score and a title idea
function ideaResearchCell(i){
  const j=PIPE.job(i.id+"__r"), st=j&&j.status;
  if(st==="researching") return `<div class="idea-rs"><span class="rs-spin"></span>vidIQ…</div>`;
  return `<div class="idea-rs">${i.researchScore!=null?`<span class="badge good" title="vidIQ score of the best keyword">score ${Math.round(i.researchScore)}</span>`:""}
    ${st==="failed"?`<span class="badge crit" title="${esc(j.error||"")}">failed</span>`:""}
    ${canEdit()?`<button class="btn sm" data-iresearch="${i.id}" title="${i.researchApplied?"Research again with vidIQ":"Research with vidIQ"}">${i.researchApplied?"↻":"🔎 Research"}</button>`:""}</div>`;
}
// Ideation: a short table per section (To decide · Accepted · Parked · Rejected). Everything else about an
// idea lives in its window, so Accept / Park / Reject sit right in the row without scrolling sideways.
const IDEA_SECTIONS=[
  { key:"open",     title:"To decide", hint:"new and under review — accept, park or reject", test:i=>i.status==="new"||i.status==="under_review", open:true },
  { key:"accepted", title:"Accepted",  hint:"on the Content Process board", test:i=>i.status==="accepted" },
  { key:"parked",   title:"Parked",    hint:"good ideas kept for a better moment", test:i=>i.status==="parked" },
  { key:"rejected", title:"Rejected",  hint:"with the reason, so rejections stay countable", test:i=>i.status==="rejected" },
];
let IDEA_OPEN_SECS=null;   // which sections are unfolded (remembered while the page is open)
// "+ New idea": pick the type first; the idea page then fits that type
function pickFormat(then, what){
  openDrawer(`<div class="dr-h"><div><div class="lbl">${esc(what||"New idea")}</div><h3 style="margin-top:4px">What kind of content is it?</h3></div>
      <button class="btn sm" id="xClose">Close</button></div>
    <div class="fpick">${FORMATS.filter(f=>!f.hidden).map(f=>`<button class="fpick-c" data-fmt="${esc(f.key)}">
      <span class="fpick-i">${f.icon}</span><b>${esc(f.name)}</b>
      <span class="fpick-p">${(f.plats||[]).map(ptag).join("")}${f.claude?`<span class="badge good">🤖 Claude edit</span>`:""}</span>
      <span class="hint">${esc(f.hint||"")}</span></button>`).join("")}
      ${canEdit()?`<button class="fpick-c add" data-fmt-add><span class="fpick-i">＋</span><b>Add a type</b><span class="hint">e.g. Story, Podcast clip, Webinar</span></button>`:""}</div>`);
  $("#xClose").onclick=()=>closeDrawer();
  $("#drawer").querySelectorAll("[data-fmt]").forEach(b=>b.onclick=()=>then(b.dataset.fmt));
  const ad=$("#drawer").querySelector("[data-fmt-add]"); if(ad) ad.onclick=()=>openFormats(null, ()=>pickFormat(then, what));
}

// "+ New card": pick the type first (like a new idea), then the card opens set to that type
function newCardOfType(preset){
  pickFormat(k=>{ const F=fmtOf({format:k}), pl=[...(F.defPlats||F.plats||["ig"])];
    let vt=(F.vtypes||[])[0]||F.key; if(pl.length>1 && vt==="reel") vt="short";
    openCard(null, false, Object.assign({ format:k, platforms:pl, platform:pl[0], vtype:vt }, preset||{})); }, "New card");
}
// ⚙ Content types: change the built-in ones, add new ones
function openFormats(editKey, back){
  const f0=editKey?FORMATS.find(f=>f.key===editKey):null;
  const f=f0?{...f0}:{ key:"", name:"", icon:"✨", plats:["yt","ig"], defPlats:["ig"], vtypes:[], video:true, claude:false, hint:"" };
  const isBuiltin=!!f0 && DEFAULT_FORMATS.some(d=>d.key===f0.key);
  openDrawer(`<div class="dr-h"><div><div class="lbl">Content types</div><h3 style="margin-top:4px">${f0?esc(f0.icon+" "+f0.name):"Add a type"}</h3></div>
      <button class="btn sm" id="xClose">Close</button></div>
    ${!f0?`<div class="ftypes">${FORMATS.map(x=>`<button class="btn sm" data-fedit="${esc(x.key)}">${x.icon} ${esc(x.name)}${x.hidden?" (hidden)":""}</button>`).join("")}</div>
      <p class="hint" style="margin:6px 0 14px">Click one to change it, or fill in below to add a new one.</p>`:""}
    <div class="grid2"><div class="fld"><label for="f-name">Name</label><input id="f-name" value="${esc(f.name)}" placeholder="e.g. Story"></div>
      <div class="fld"><label for="f-icon">Icon (an emoji)</label><input id="f-icon" value="${esc(f.icon)}" maxlength="4" style="font-size:20px;width:80px"></div></div>
    <div class="fld"><label>Can be posted on</label><div class="platpick" id="f-plats">${Object.keys(REG.platform).map(k=>`<label class="pp-chk ${f.plats.includes(k)?"on":""}">
      <input type="checkbox" value="${k}" ${f.plats.includes(k)?"checked":""}> ${ptag(k)} ${esc(regLabel("platform",k))}</label>`).join("")}</div></div>
    <div class="fld"><label for="f-hint">One-line description</label><input id="f-hint" value="${esc(f.hint||"")}" placeholder="Shown when someone picks a type"></div>
    <div class="fld"><label class="pp-chk ${f.video?"on":""}"><input type="checkbox" id="f-video" ${f.video?"checked":""}> It's a video (gets a Shoot plan)</label></div>
    <div class="fld"><label class="pp-chk ${f.claude?"on":""}"><input type="checkbox" id="f-claude" ${f.claude?"checked":""}> 🤖 Claude can edit it (vertical video for Shorts / Reels only)</label></div>
    <div class="fld"><label class="pp-chk ${isLiveFmt(f)?"on":""}"><input type="checkbox" id="f-live" ${isLiveFmt(f)?"checked":""}> 🔴 It's live (a stream / session — planned, no raw video or edit)</label></div>
    <p class="hint" style="margin:-4px 0 12px">The card shows only the steps that fit: <b>video</b> → Shoot, Raw video, Edit, Post Production · <b>live</b> → Plan the session, Go live · <b>neither</b> (image, poster, carousel) → Design, Post Production.</p>
    ${f0?`<div class="fld"><label class="pp-chk ${f.hidden?"on":""}"><input type="checkbox" id="f-hidden" ${f.hidden?"checked":""}> Hide this type from "+ New idea" (ideas already made keep it)</label></div>`:""}
    <div class="row" style="margin-top:14px"><button class="btn pri" id="f-save">${f0?"Save type":"Add type"}</button>
      <button class="btn" id="f-back">Back</button></div>`);
  $("#xClose").onclick=()=>closeDrawer();
  $("#f-back").onclick=()=>back?back():closeDrawer();
  $("#drawer").querySelectorAll("[data-fedit]").forEach(b=>b.onclick=()=>openFormats(b.dataset.fedit, back));
  $("#f-save").onclick=()=>{
    const name=$("#f-name").value.trim(); if(!name){ toast("Give the type a name"); return; }
    // one list with the campaigns' types: "community post", "Community Post 2", "YT Community Post" are the same
    const tk=n=>(window.CX&&CX.typeKey)?CX.typeKey(n):String(n||"").trim().toLowerCase();
    const dup=(S.formats||FORMATS).find(x=>x.key!==(f0&&f0.key)&&tk(x.name)===tk(name));
    if(dup){ toast(`“${dup.name}” already exists — use that one`); return; }
    const pl=[...$("#f-plats").querySelectorAll("input:checked")].map(x=>x.value); if(!pl.length){ toast("Pick at least one platform"); return; }
    const key=f0?f0.key:("f_"+name.toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,20)+"_"+Date.now().toString(36).slice(-3));
    const out=Object.assign({}, f, { key, name, icon:$("#f-icon").value.trim()||"✨", plats:pl, defPlats:f.defPlats.filter(x=>pl.includes(x)).length?f.defPlats.filter(x=>pl.includes(x)):[pl[0]],
      hint:$("#f-hint").value.trim(), video:$("#f-video").checked||$("#f-live").checked, claude:$("#f-claude").checked&&!$("#f-live").checked, live:$("#f-live").checked, hidden:!!($("#f-hidden")&&$("#f-hidden").checked) });
    if(!isBuiltin && !f0){ REG.vtype[key]=name; out.vtypes=[key]; }   // its own video type, so the numbers can tell it apart
    const list=(S.formats||[]).filter(x=>x.key!==key); list.push(out);
    S.formats=DEFAULT_FORMATS.map(d=>list.find(x=>x.key===d.key)||d).concat(list.filter(x=>!DEFAULT_FORMATS.some(d=>d.key===x.key)));
    FORMATS=S.formats;
    if(save()){ toast(f0?"Type saved":`“${name}” added`); back?back():closeDrawer(); }
  };
}

let IDEA_FMT="all";
function renderIdeation(){
  const ro=!canEdit();
  if(!IDEA_OPEN_SECS) IDEA_OPEN_SECS={ open:true, accepted:true };
  const kwShort=i=>{ const k=(i.keywords||[]).find(x=>x.rank==="primary")||(i.keywords||[])[0];
    return k&&k.kw?`<div class="kw1"><b>${esc(k.kw)}</b>${k.vol!=null?` <span>${kfmt(k.vol)}/mo</span>`:""}</div>`:`<span class="miss">no keyword yet</span>`; };
  const row=(i,sec)=>{ const card=CARDS.find(c=>c.ideaId===i.id);
    const decide = sec==="open" && !ro
      ? `<div class="qdec"><button class="btn sm pri" data-qst="accepted" data-qid="${i.id}" title="Accept — books the next free posting slot">✓ Accept</button>
          <button class="btn sm" data-qst="parked" data-qid="${i.id}" title="Park for later">⏸</button>
          <button class="btn sm danger" data-qst="rejected" data-qid="${i.id}" title="Reject — pick a reason">✕</button></div>`
      : `${sec==="accepted" ? (card?`<div><span class="badge mute">→ ${esc(STAGES.find(x=>x.id===card.stage).label)}</span>${card.scheduled?` <span class="hint">${esc(dmy(card.scheduled))}</span>`:""}</div>`:"")
          : sec==="rejected" ? `<div><span class="badge crit">${esc(i.rejectReason||"rejected")}</span></div>` : ""}
        ${ro?"":`<select class="stsel movesel" data-stidea="${i.id}" title="Move this idea">
          <option value="" selected>Move to…</option>${Object.entries(STATUS_UI).filter(([k])=>k!==i.status).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join("")}</select>`}`;
    return `<tr class="rowlink" data-open="${i.id}" title="Open this idea">
      <td class="td-idea">${fmtIcon(i)} ${esc(i.idea)}${i.cat?` <span class="catag">${esc(regLabel("ideacat",i.cat)||i.cat)}</span>`:""}${i.title?`<div class="sub">${esc(i.title)}</div>`:""}</td>
      <td>${who(i.by)}<div class="sub vol">${dmy(i.created)}</div></td>
      <td>${ktags(i)}</td>
      <td>${decide}${sec==="open"&&i.status==="under_review"?`<div class="sub">under review</div>`:""}</td>
      <td><button class="cbtn ${i.comments.length?"has":""}" data-cmt="${i.id}">💬 ${i.comments.length||""}</button></td></tr>`; };

  // one block per content type: tabs on top, the ideas of the chosen type below
  if(IDEA_FMT && IDEA_FMT!=="all" && !FORMATS.some(f=>f.key===IDEA_FMT)) IDEA_FMT="all";
  const inFmt=i=>IDEA_FMT==="all"||i.format===IDEA_FMT;
  const ftabs=`<div class="ftabs"><button class="ftab ${IDEA_FMT==="all"?"on":""}" data-ftab="all">All <span class="count">${IDEAS.length}</span></button>
    ${FORMATS.filter(f=>!f.hidden||IDEAS.some(i=>i.format===f.key)).map(f=>`<button class="ftab ${IDEA_FMT===f.key?"on":""}" data-ftab="${esc(f.key)}">${f.icon} ${esc(f.name)}
      <span class="count">${IDEAS.filter(i=>i.format===f.key).length}</span></button>`).join("")}
    ${ro?"":`<button class="ftab ghost" id="fmtManage" title="Add or change content types">⚙ Types</button>`}</div>`;
  const secs=IDEA_SECTIONS.map(S2=>{ const list=IDEAS.filter(S2.test).filter(inFmt); const open=!!IDEA_OPEN_SECS[S2.key];
    if(!list.length && S2.key!=="open") return "";
    return `<details class="isec" data-isec="${S2.key}" ${open?"open":""}>
      <summary><h3>${S2.title}</h3><span class="count">${list.length}</span><span class="hint">${S2.hint}</span></summary>
      ${list.length?`<div class="tw"><table class="ideas"><thead><tr><th>Idea</th><th>By</th><th>Platform</th><th>${S2.key==="open"?"Decide":"Status"}</th><th>💬</th></tr></thead>
        <tbody>${list.map(i=>row(i,S2.key)).join("")}</tbody></table></div>`
      :`<p class="hint" style="margin:6px 0 0">Nothing waiting.${ro?"":" Press <b>+ New idea</b> to log one."}</p>`}</details>`; }).join("");

  $("#pane-ideation").innerHTML=`
    <div class="sec"><div class="sec-h"><h3>Ideas</h3>
      <span class="hint">${IDEAS.length} idea${IDEAS.length===1?"":"s"} · click one to see and edit everything about it</span>
      ${ro?"":`<button class="btn pri" id="newIdea" style="margin-left:auto">+ New ${IDEA_FMT!=="all"?esc(fmtOf({format:IDEA_FMT}).name.toLowerCase())+" ":""}idea</button>`}</div>
      ${ftabs}
      ${secs}</div>`;

  const ni=$("#newIdea"); if(ni) ni.onclick=()=> IDEA_FMT!=="all" ? openIdea(null,false,IDEA_FMT) : pickFormat(k=>openIdea(null,false,k));
  $("#pane-ideation").querySelectorAll("[data-ftab]").forEach(b=>b.onclick=()=>{ IDEA_FMT=b.dataset.ftab; renderIdeation(); });
  const fmm=$("#fmtManage"); if(fmm) fmm.onclick=()=>openFormats(null);
  const P=$("#pane-ideation");
  P.querySelectorAll("details.isec").forEach(d=>d.ontoggle=()=>{ IDEA_OPEN_SECS[d.dataset.isec]=d.open; });
  P.querySelectorAll("[data-qst]").forEach(b=>b.onclick=()=>{ const i=IDEAS.find(x=>x.id===b.dataset.qid); if(i) setStatus(i,b.dataset.qst); });
  P.querySelectorAll("[data-iresearch]").forEach(b=>b.onclick=async()=>{ const i=IDEAS.find(x=>x.id===b.dataset.iresearch); if(!i) return;
    b.disabled=true; b.textContent="…";
    try{ await PIPE.research({ id:i.id, idea:i.idea, platform:i.platform, vtype:i.vtype, scheduled:null,
        pre:{ title:i.title, desc:i.desc, hashtags:i.hashtags, keywords:i.keywords, why:i.why, refImgs:(i.studentWhyImgs||[]).slice() } }, { idea:()=>i });
      refresh(); toast("vidIQ is researching this idea — results land in the row in a minute"); }
    catch(e){ toast(e.message); b.disabled=false; b.textContent="🔎 Research"; } });
  // the whole row opens the idea, except clicks on its own controls
  P.querySelectorAll("tr[data-open]").forEach(tr=>tr.onclick=e=>{
    if(e.target.closest("button,select,a,input,label")) return;
    openIdea(tr.dataset.open); });
  P.querySelectorAll("[data-cmt]").forEach(b=>b.onclick=()=>openIdea(b.dataset.cmt,true));
  P.querySelectorAll("[data-stidea]").forEach(s=>s.onchange=()=>{ if(!s.value) return;
    const i=IDEAS.find(x=>x.id===s.dataset.stidea); setStatus(i,s.value); });
}

/* ------------------------------------------------------------ CONTENT PROCESS */
let DRAG=null;
function gateChips(c){ const r=gResearch(c.pre)||!!c.override, e=gEdited(c), cp=gCopy(c.pre);
  return `<div class="gates">
    <span class="gchip ${e?"ok":""}">${e?"✓":"·"} edited</span>
    <span class="gchip ${cp?"ok":"no"}">${cp?"✓":"×"} copy</span></div>`; }

function renderProcess(){
  const ro=!canEdit();
  const ALL=boardCards();
  const cardTags = c => plats(c).map(pl=>kindOf(pl,c.vtype));
  const fOpts = [...new Map(ALL.map(c=>{ const F=fmtOf(c); return ["f:"+F.key, F.icon+" "+F.name]; })).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
  const tOpts = [...new Set(ALL.flatMap(cardTags))].sort().map(t=>["t:"+t, t]);
  PROCF = PROCF.filter(v=>fOpts.some(o=>o[0]===v)||tOpts.some(o=>o[0]===v));
  const passCat = c => !PROCF.length || PROCF.some(v=> v.startsWith("f:") ? fmtOf(c).key===v.slice(2) : cardTags(c).includes(v.slice(2)));
  const BC=ALL.filter(passCat);
  const catLabel = !PROCF.length ? "All categories" : PROCF.length<=2 ? PROCF.map(v=>([...fOpts,...tOpts].find(o=>o[0]===v)||[v,v.slice(2)])[1]).join(", ") : PROCF.length+" selected";
  const catSel = `<div class="pmsel ${PROCF.length?"on":""}"><button type="button" class="pmbtn" id="pmBtn" aria-haspopup="true" aria-expanded="${PROCOPEN}">🏷 ${esc(catLabel)}</button>
    <div class="pmpop" ${PROCOPEN?"":"hidden"} role="group" aria-label="Category">
      <div class="lbl" style="padding:4px 8px">Type</div>${fOpts.map(([v,t])=>`<label><input type="checkbox" value="${esc(v)}" ${PROCF.includes(v)?"checked":""}>${esc(t)}</label>`).join("")}
      <div class="lbl" style="padding:8px 8px 4px">Tag</div>${tOpts.map(([v,t])=>`<label><input type="checkbox" value="${esc(v)}" ${PROCF.includes(v)?"checked":""}>${ktagFromLabel(t)}</label>`).join("")}
      <div class="pmft"><button type="button" class="btn sm" id="pmAll">All categories</button><button type="button" class="btn sm pri" id="pmOk">Done</button></div></div></div>`;
  const cols=boardStages().map(s=>{ const items=BC.filter(c=>boardStageOf(c.stage)===s.id);
    return `<div class="col" data-stage="${s.id}">
      <div class="col-h"><h4>${s.label}</h4><span class="count">${items.length}</span></div>
      ${items.map(c=>{ const lp=livePost(c); return `<div class="kcard ${ro?"ro":""} ${c.priority==="high"?"hot":""} ${c.stage==="published"?"live":""}" draggable="${ro?"false":"true"}" data-card="${c.id}">
        ${c.priority==="high"?`<div class="hotbar">🔔 High priority${c.fromCampaign?` · from ${esc(c.fromCampaign)}`:""}</div>`:""}${c.owner?`<div class="hotbar" style="background:var(--surface-2);color:var(--ink-2)">👤 ${esc(c.owner)}</div>`:""}
        <h5>${fmtIcon(c)} ${esc(c.pre.title||c.idea)}</h5>
        <div class="meta">${ktags(c)}
          ${c.override?`<span class="badge crit">override</span>`:""}
          ${c.scheduled?`<span class="chip">${dmy(c.scheduled)}</span>`:""}
          ${lp?`<span class="badge good">${kfmt(lp.views)} views</span>`:""}
          ${window.PIPE?PIPE.badge(c.id):""}</div>
        ${gateChips(c)}${c.owner?`<div style="display:flex;justify-content:flex-end;margin-top:6px">${initials(c)}</div>`:""}
</div>`; }).join("")||`<div class="dashed" style="margin:0">${ro?"empty":"drop here"}</div>`}
      </div>`;}).join("");

  $("#pane-process").innerHTML=`
    <div class="apibar" style="background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 30%,transparent)">
      <span class="ic" style="color:var(--accent);border-color:var(--accent)">FLOW</span>
      ${boardStages().length<STAGES.length
        ? `<p><b>${boardStages().map(st=>esc(st.label)).join(" → ")}.</b> Accepting an idea books the next free posting slot.
      A card moves from <b>Ideas</b> to <b>To shoot</b> freely, and goes <b>Live</b> once it has its title, description, hashtags and post link.</p>`
        : `<p><b>Ideas → To shoot → Editing → Your check → Scheduled → Live.</b> Accepting an idea books the next free posting slot.
      Claude moves cards through Editing and Your check by itself; you approve the edit, then post now or at the slot.
      A card moves through <b>Ideas</b>, <b>To shoot</b> and <b>Editing</b> freely,
      leaves <b>Your check</b> only with the title, description and hashtags, and goes <b>Live</b> with its post link.</p>`}</div>
    <div class="sec"><div class="sec-h"><h3>Content Process</h3>
      <span class="hint">${BC.length}${PROCF.length?" of "+ALL.length:""} card${BC.length===1?"":"s"} · ${ro?"click a card to open it":"drag cards between columns, or click one to open it"}</span>
      ${catSel}
      <span style="margin-left:auto;display:flex;gap:8px">${S.bin.length&&canDeleteCards()?`<button class="btn" id="openBin">🗑 Recycle bin (${S.bin.length})</button>`:""}
      ${ro?"":`<button class="btn" id="rebuildCards" title="Make a card for every published post that has none">🔁 Cards from published posts</button><button class="btn pri" id="newCard">+ New card</button>`}</span></div>
      <div class="board">${cols}</div></div>`;

  const nc=$("#newCard"); if(nc) nc.onclick=()=>newCardOfType();
  { const P0=$("#pane-process"), pop=P0.querySelector(".pmpop");
    P0.querySelector("#pmBtn").onclick=e=>{ e.stopPropagation(); PROCOPEN=!PROCOPEN; renderProcess(); };
    pop.onclick=e=>e.stopPropagation();
    pop.querySelectorAll("input[type=checkbox]").forEach(cb=>cb.onchange=()=>{ PROCF=[...pop.querySelectorAll("input:checked")].map(x=>x.value); PROCOPEN=true; renderProcess(); });
    pop.querySelector("#pmAll").onclick=()=>{ PROCF=[]; PROCOPEN=true; renderProcess(); };
    pop.querySelector("#pmOk").onclick=()=>{ PROCOPEN=false; renderProcess(); };
    P0.onclick=e=>{ if(PROCOPEN && !(e.target.closest && e.target.closest(".pmsel"))){ PROCOPEN=false; renderProcess(); } }; }
  const rb=$("#rebuildCards"); if(rb) rb.onclick=()=>openRebuild();
  const ob=$("#openBin"); if(ob) ob.onclick=()=>openBin();
  const P=$("#pane-process");
  P.querySelectorAll(".kcard").forEach(el=>{
    el.addEventListener("click",()=>{ if(!DRAG) openCard(el.dataset.card); });
    if(ro) return;
    el.addEventListener("dragstart",e=>{ DRAG=el.dataset.card; el.classList.add("dragging");
      e.dataTransfer.effectAllowed="move"; try{e.dataTransfer.setData("text/plain",DRAG);}catch(x){} });
    el.addEventListener("dragend",()=>{ el.classList.remove("dragging"); setTimeout(()=>DRAG=null,30);
      P.querySelectorAll(".col").forEach(c=>c.classList.remove("over","no")); });
  });
  if(ro) return;
  P.querySelectorAll(".col").forEach(col=>{
    // a blocked column still accepts the drop, so we can say why and open the card
    col.addEventListener("dragover",e=>{ if(!DRAG) return; e.preventDefault();
      const c=CARDS.find(x=>x.id===DRAG); const ok=canMove(c,col.dataset.stage).ok;
      e.dataTransfer.dropEffect="move";
      col.classList.toggle("over",ok); col.classList.toggle("no",!ok); });
    col.addEventListener("dragleave",()=>col.classList.remove("over","no"));
    col.addEventListener("drop",e=>{ e.preventDefault(); col.classList.remove("over","no");
      const id=DRAG||e.dataTransfer.getData("text/plain"); const c=CARDS.find(x=>x.id===id); if(!c) return;
      const to=col.dataset.stage; if(boardStageOf(c.stage)===to) return;   // already shown in this column
      const v=canMove(c,to);
      if(!v.ok){ openCard(c.id,true); toast("Can't move yet — "+v.msg.charAt(0).toLowerCase()+v.msg.slice(1)); return; }
      if(moveCard(c,to)) toast(`Moved to ${STAGES.find(s=>s.id===to).label}`); });
  });
}

/* ------------------------------------------------------------ SCHEDULE */
const schedCards=()=>boardCards().filter(c=>c.scheduled&&SCHED.vtypes.includes(c.vtype)&&plats(c).some(p=>SCHED.platforms.includes(p)));
function weekRange(cur){ const d=new Date(cur+"T00:00:00"), off=(d.getDay()+6)%7;
  const s=new Date(d); s.setDate(d.getDate()-off); const e=new Date(s); e.setDate(s.getDate()+6); return [s,e]; }

function schedSummary(){
  const all=schedCards(), TODAY=today(); let list,label;
  if(SCHED.view==="week"){ const [s,e]=weekRange(SCHED.cursor), a=iso(s), b=iso(e);
    list=all.filter(c=>c.scheduled>=a&&c.scheduled<=b);
    label=`the week of ${s.toLocaleDateString("en-GB",{day:"numeric",month:"long"})}`;
  } else { const d=new Date(SCHED.cursor+"T00:00:00"), n=new Date(d.getFullYear(), d.getMonth()+1, 1);
    const ym=x=>`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}`, a=ym(d), b=ym(n);
    list=all.filter(c=>c.scheduled.startsWith(a)||c.scheduled.startsWith(b));
    label=`${d.toLocaleDateString("en-GB",{month:"long"})} – ${n.toLocaleDateString("en-GB",{month:"long",year:"numeric"})}`; }

  if(!list.length) return `<div class="note"><div class="lbl">Scheduled content</div>
    Nothing on the calendar for ${label} with these filters. <em>A thin week is a planning problem, not a calendar problem.</em></div>`;

  const byType={}; list.forEach(c=>byType[c.vtype]=(byType[c.vtype]||0)+1);
  const typeStr=Object.entries(byType).map(([k,n])=>`<b>${n} ${esc(vtypeLabel(k).toLowerCase())}${n>1?"s":""}</b>`).join(", ");
  const byPlat={}; list.forEach(c=>byPlat[c.platform]=(byPlat[c.platform]||0)+1);
  const platStr=Object.entries(byPlat).map(([k,n])=>`<b>${n} on ${esc(regLabel("platform",k)||k)}</b>`).join(", ");
  const sorted=[...list].sort((a,b)=>a.scheduled.localeCompare(b.scheduled));
  const next=sorted.find(c=>c.scheduled>=TODAY);
  const dayNames=[...new Set(sorted.map(c=>dow(c.scheduled)))];
  const notReady=list.filter(c=>c.stage!=="published"&&!gEdited(c)).length;
  const unsched=boardCards().filter(c=>!c.scheduled&&c.stage!=="published").length;

  return `<div class="note"><div class="lbl">Scheduled content · ${label}</div>
    ${typeStr} going out across ${dayNames.length} day${dayNames.length>1?"s":""} — ${platStr},
    running ${dmy(sorted[0].scheduled)} to ${dmy(sorted[sorted.length-1].scheduled)}.
    ${next?`Next up is <em>${esc(next.pre.title||next.idea)}</em> on ${dow(next.scheduled)} ${dmy(next.scheduled)}.`:`Everything here has already gone out.`}
    ${notReady?`<br>${notReady} of them still ${notReady>1?"have":"has"} no final file or post link.`:``}
    ${unsched?`<br>${unsched} card${unsched>1?"s are":" is"} in the process with no date at all.`:``}</div>`;
}

function renderSchedule(){
  const all=schedCards(), TODAY=today(); const cur=new Date(SCHED.cursor+"T00:00:00");
  let grid="",heading="";
  if(SCHED.view==="week"){
    const [s]=weekRange(SCHED.cursor);
    heading=`Week of ${s.toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})}`;
    let cells="";
    for(let i=0;i<7;i++){ const d=new Date(s); d.setDate(s.getDate()+i); const key=iso(d);
      const evts=all.filter(c=>c.scheduled===key);
      cells+=`<div class="wday ${key===TODAY?"today":""}" data-date="${key}">
        <div class="wh"><span class="lbl">${d.toLocaleDateString("en-GB",{weekday:"short"})}</span><b>${d.getDate()}</b></div>
        ${evts.map(c=>`<button class="wevt ${c.stage==="published"?"live":""}" style="border-left-color:${c.stage==="published"?"var(--good)":vtypeColor(c.vtype)}" data-card="${c.id}" ${dragAttr(c)}>
          <h6>${esc(c.pre.title||c.idea)}</h6><div class="evrow"><div class="meta">${ktags(c)}</div>${initials(c)}</div></button>`).join("")
          ||`<span class="hint" style="font-size:11px">—</span>`}</div>`; }
    grid=`<div style="overflow-x:auto"><div class="weekgrid">${cells}</div></div>`;
  } else {
    // two months, one under the other: this one and the next (cards drag between them). "Today" puts the current month
    // on top, so when a month is over the next one moves up and the one after appears below.
    const months=[0,1].map(k=>new Date(cur.getFullYear(), cur.getMonth()+k, 1));
    const mname=d=>d.toLocaleDateString("en-GB",{month:"long",year:"numeric"});
    heading=months[0].getFullYear()===months[1].getFullYear()
      ? `${months[0].toLocaleDateString("en-GB",{month:"long"})} – ${mname(months[1])}` : `${mname(months[0])} – ${mname(months[1])}`;
    grid=months.map((md,k)=>{ const y=md.getFullYear(), m=md.getMonth();
      const start=(new Date(y,m,1).getDay()+6)%7, dim=new Date(y,m+1,0).getDate();
      let cells=""; for(let i=0;i<start;i++) cells+=`<div class="day pad"></div>`;
      for(let dd=1;dd<=dim;dd++){ const key=iso(new Date(y,m,dd)); const evts=all.filter(c=>c.scheduled===key);
        cells+=`<div class="day ${key===TODAY?"today":""}" data-date="${key}"><span class="dn">${dd}</span>
          ${evts.map(c=>`<button class="evt ${c.stage==="published"?"live":""}" style="border-left-color:${c.stage==="published"?"var(--good)":vtypeColor(c.vtype)}" data-card="${c.id}" ${dragAttr(c)} ${c.stage==="published"?'title="Live"':""}>
            <b>${c.stage==="published"?"✓ ":""}${esc(c.pre.title||c.idea)}</b><span class="evrow"><span class="ktags">${ktags(c)}</span>${initials(c)}</span></button>`).join("")}</div>`; }
      return `<h4 class="cal-month" style="margin:${k?"22px":"4px"} 0 8px">${mname(md)}</h4>
        <div style="overflow-x:auto"><div class="cal">
        ${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>`<div class="dow">${d}</div>`).join("")}${cells}</div></div>`; }).join("");
  }

  $("#pane-schedule").innerHTML=`
    <div class="sec"><div class="row" style="margin-bottom:14px">
      <span class="lbl">View</span>
      <div class="seg"><button data-sv="week" class="${SCHED.view==="week"?"on":""}">Week</button>
        <button data-sv="month" class="${SCHED.view==="month"?"on":""}">Month</button></div>
      <span style="width:8px"></span><span class="lbl">Platform</span>
      ${Object.keys(REG.platform).map(k=>`<button class="chip ${SCHED.platforms.includes(k)?"on":""}" data-splat="${k}">${esc(regLabel("platform",k))}</button>`).join("")}
      <span style="width:8px"></span><span class="lbl">Type</span>
      ${Object.keys(REG.vtype).map(k=>`<button class="chip ${SCHED.vtypes.includes(k)?"on":""}" data-svt="${k}">${esc(vtypeLabel(k))}</button>`).join("")}
    </div></div>

    <div class="sec" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;align-items:start">
      ${schedSummary()}
      <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:9px"><span class="lbl">Content culture</span>
        ${canEdit()?`<button class="btn sm" id="editCulture">Edit</button>`:""}</div>
        <p style="margin:0;font-size:14px;line-height:1.55">${S.culture?esc(S.culture):`<span style="color:var(--ink-3)">Not set yet — e.g. 2 long videos a week, 4 reels, post at 7 PM.</span>`}</p>
        <p class="hint" style="margin:10px 0 0">The rhythm the schedule is measured against. Change it here and the summary beside it
        starts telling you when a week falls short.</p></div></div>

    <div class="sec"><div class="sec-h">
      <button class="btn sm" id="prev">←</button><h3>${heading}</h3><button class="btn sm" id="next">→</button>
      <button class="btn sm" id="todayBtn">Today</button>
      <span class="hint" style="margin-left:auto">${canEdit()?"Drag a card to another day to move it — its time stays the same · double-click a day to add a card on it · ":""}${all.length} scheduled card${all.length===1?"":"s"} match these filters</span>
      ${canEdit()?`<button class="btn pri" id="schedNew">+ New card</button>`:""}</div>
      ${grid}
      <div class="legend" style="margin-top:14px">
        ${Object.keys(REG.vtype).map(k=>`<span><i style="background:${vtypeColor(k)}"></i>${esc(vtypeLabel(k))}</span>`).join("")}</div></div>`;

  const P=$("#pane-schedule");
  P.querySelectorAll("[data-sv]").forEach(b=>b.onclick=()=>{SCHED.view=b.dataset.sv;renderSchedule();});
  P.querySelectorAll("[data-splat]").forEach(b=>b.onclick=()=>{toggle(SCHED.platforms,b.dataset.splat);renderSchedule();});
  P.querySelectorAll("[data-svt]").forEach(b=>b.onclick=()=>{toggle(SCHED.vtypes,b.dataset.svt);renderSchedule();});
  P.querySelectorAll("[data-card]").forEach(b=>b.onclick=()=>openCard(b.dataset.card));
  const sn=P.querySelector("#schedNew"); if(sn) sn.onclick=()=>newCardOfType();
  if(canEdit()) P.querySelectorAll("[data-date]").forEach(d=>d.ondblclick=e=>{ if(e.target.closest("[data-card]")) return; newCardOfType({ scheduled:d.dataset.date }); });
  // drag a card onto another day: the date changes, the time doesn't
  let dragId=null;
  P.querySelectorAll("[data-card][draggable=true]").forEach(b=>{
    b.addEventListener("dragstart",e=>{ dragId=b.dataset.card; b.classList.add("dragging"); e.dataTransfer.effectAllowed="move"; try{ e.dataTransfer.setData("text/plain",dragId); }catch(_){ } });
    b.addEventListener("dragend",()=>{ b.classList.remove("dragging"); P.querySelectorAll(".dropon").forEach(x=>x.classList.remove("dropon")); });
  });
  P.querySelectorAll("[data-date]").forEach(day=>{
    day.addEventListener("dragover",e=>{ if(!dragId) return; e.preventDefault(); e.dataTransfer.dropEffect="move"; day.classList.add("dropon"); });
    day.addEventListener("dragleave",e=>{ if(!day.contains(e.relatedTarget)) day.classList.remove("dropon"); });
    day.addEventListener("drop",e=>{ e.preventDefault(); day.classList.remove("dropon");
      const c=CARDS.find(x=>x.id===dragId); dragId=null; if(c) moveCardToDay(c, day.dataset.date); });
  });
  const step=n=>{ const d=new Date(SCHED.cursor+"T00:00:00");
    if(SCHED.view==="week") d.setDate(d.getDate()+7*n); else { d.setDate(1); d.setMonth(d.getMonth()+n); }
    SCHED.cursor=iso(d); renderSchedule(); };
  $("#prev").onclick=()=>step(-1); $("#next").onclick=()=>step(1);
  $("#todayBtn").onclick=()=>{SCHED.cursor=today();renderSchedule();};
  const ec=$("#editCulture"); if(ec) ec.onclick=openCulture;
}

/* ------------------------------------------------------------ DRAWERS */
const RAWMODE={};   // card id → "link" | "file": which Raw video option is showing
let OPEN=null;   // what the window shows ({kind:"card"|"idea", id}), so a refresh can reopen it
let CLOSE_GUARD=null;   // the open card's "discard unsaved changes?" check
// raw video audio: a job in progress per card ("Pulling out the audio…"), and short-lived play/download links
const AUDIOJOB={}, RAWLINKS={}, CLEANJOB={};
const STEPOPEN={};    // card id → { step: open? } — which steps someone opened or folded (kept while the page is open)
const IMPORTJOB={};   // card id → { msg, stop, files? }: a link being copied into storage (survives redraws)
// where a pasted link can be watched inside the app: Drive's own player, a plain video, or only in a new tab
function watchOf(link){
  let u; try{ u=new URL(link); }catch(_){ return null; }
  const h=u.hostname, folder=/\/folders\/([\w-]{10,})/.exec(u.pathname), id=(/\/(?:file\/)?d\/([\w-]{10,})/.exec(u.pathname)||[])[1]||u.searchParams.get("id");
  if(/google\.com$/.test(h)){ if(folder) return { frame:"https://drive.google.com/embeddedfolderview?id="+folder[1]+"#grid" };
    if(id) return { frame:"https://drive.google.com/file/d/"+id+"/preview" }; }
  if(/dropbox\.com$/.test(h)) return { video: link.replace(/([?&])dl=[01]/,"$1raw=1")+(/[?&](dl|raw)=/.test(link)?"":(link.includes("?")?"&":"?")+"raw=1") };
  if(/\.(mp4|mov|m4v|webm)(\?|$)/i.test(u.pathname)) return { video: link };
  return { tab: link };   // OneDrive / others: their own page
}
// a simple full-screen player over the card
function watchVideo(w, title){
  if(w.tab){ window.open(w.tab,"_blank","noopener"); return; }
  const o=document.createElement("div");
  o.setAttribute("style","position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px");
  o.innerHTML=`<div style="width:min(980px,100%);display:flex;align-items:center;gap:10px;color:#fff;margin-bottom:10px">
      <b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">▶ ${esc(title||"Raw video")}</b>
      ${w.open?`<a href="${esc(w.open)}" target="_blank" rel="noopener" style="color:#fff;font-size:13px">Open ↗</a>`:""}
      <button type="button" data-x style="background:#fff;color:#111;border:0;border-radius:8px;padding:6px 12px;font-weight:600;cursor:pointer">Close ✕</button></div>
    ${w.frame?`<iframe src="${esc(w.frame)}" allow="autoplay; fullscreen" allowfullscreen style="width:min(980px,100%);height:min(78vh,620px);border:0;border-radius:10px;background:#000"></iframe>`
      :`<video src="${esc(w.video)}" controls autoplay playsinline style="max-width:min(980px,100%);max-height:78vh;border-radius:10px;background:#000"></video>`}`;
  const close=()=>{ const v=o.querySelector("video"); if(v) v.pause(); o.remove(); document.removeEventListener("keydown",key); };
  const key=e=>{ if(e.key==="Escape") close(); };
  o.onclick=e=>{ if(e.target===o||e.target.closest("[data-x]")) close(); };
  document.addEventListener("keydown",key); R.appendChild(o);
}
// 🗑 recycle bin for Content Process cards
const BIN_DAYS = 7;
const binLeft = x => Math.max(0, Math.ceil((new Date(x.at).getTime() + BIN_DAYS*864e5 - Date.now()) / 864e5));
function binCard(c){   // Delete: the card leaves the board for the bin; its files stay until the bin lets it go
  const k=CARDS.findIndex(x=>x.id===c.id); if(k<0) return false;
  CARDS.splice(k,1); S.bin.unshift({ card:c, at:new Date().toISOString(), by:meName() });
  return true; }
function restoreCard(id){
  const k=S.bin.findIndex(x=>x.card.id===id); if(k<0) return false;
  const c=S.bin[k].card; S.bin.splice(k,1); if(!CARDS.some(x=>x.id===c.id)) CARDS.push(c); return true; }
function purgeBinned(id){   // gone for good: out of the bin, and every file it has out of storage
  const k=S.bin.findIndex(x=>x.card.id===id); if(k<0) return false;
  S.bin.splice(k,1); freeCardFiles(id); return true; }
// cards that sat in the bin 7 days leave by themselves, the next time an editor has the space open
let BIN_SWEEP=0;
function sweepBin(){
  if(!S || !S.bin.length || !canEdit() || Date.now()-BIN_SWEEP < 60000) return;
  const old=S.bin.filter(x=>binLeft(x)<=0); if(!old.length) return;
  BIN_SWEEP=Date.now(); old.forEach(x=>purgeBinned(x.card.id)); save(); }
// a deleted card: remove its raw video, audio, Claude edit files and finished videos from storage
function freeCardFiles(id, after){
  if(!window.PIPE || PIPE.mode()==="off") return;
  Promise.resolve(after).then(()=>PIPE.purge(id)).then(r=>{ if(r && r.deleted) toast(`Freed ${(r.bytes/1e6).toFixed(r.bytes>1e8?0:1)} MB of storage (${r.deleted} file${r.deleted===1?"":"s"})`); })
    .catch(e=>toast("The card's files are still in storage: "+e.message+" — see Administration → System stats")); }
function closeDrawer(force){
  if(force!==true && CLOSE_GUARD && !CLOSE_GUARD()) return;
  CLOSE_GUARD=null; OPEN=null; $("#drawer").classList.remove("on"); $("#scrim").classList.remove("on"); }
// key: what's in the drawer ("card:<id>", "idea:<id>"). Drawing the same thing again while it's open (a button that
// redraws the card, Claude's status coming in) keeps the scroll exactly where it was; anything new starts at the top.
let DRAWER_KEY=null;
function openDrawer(h,wide,key){ const d=$("#drawer"), same=!!key&&key===DRAWER_KEY&&d.classList.contains("on"), y=same?d.scrollTop:0;
  d.oninput=d.onchange=null; CLOSE_GUARD=null; d.innerHTML=h; d.classList.toggle("wide",!!wide); d.classList.add("on"); $("#scrim").classList.add("on");
  DRAWER_KEY=key||null; d.scrollTop=y;
  if(same) requestAnimationFrame(()=>{ if(Math.abs(d.scrollTop-y)>1) d.scrollTop=y; });   // rich-text boxes settle a frame later
}
// the team's members, from the app's user list (profiles + memberships)
function teamNames(){ let l=[]; try{ l=(OPT.people && OPT.people()) || []; }catch(_){ }
  return [...new Set(l.filter(Boolean))].sort((a,b)=>a.localeCompare(b)); }
// a dropdown of team members; a name saved earlier that is no longer on the team stays selectable
function peopleSelect(id,val){
  const names=teamNames(); if(val && !names.includes(val)) names.unshift(val);
  return `<select id="${id}"><option value="">— choose a team member —</option>
    ${names.map(n=>`<option value="${esc(n)}" ${n===val?"selected":""}>${esc(n)}</option>`).join("")}</select>`;
}

function kwEditor(list,prefix){
  const rows=(list.length?list:[{kw:"",vol:null,rank:"primary"}]).map((k,i)=>`
    <div class="kwed ${k.rank==="primary"?"prim":""}"><input data-kk="kw" value="${esc(k.kw)}" placeholder="keyword">
      <input data-kk="vol" type="number" value="${k.vol??""}" placeholder="volume">
      <select data-kk="comp"><option value="">—</option>${["low","medium","high"].map(v=>`<option value="${v}" ${k.comp===v?"selected":""}>${v}</option>`).join("")}</select>
      <select data-kk="rank"><option value="primary" ${k.rank==="primary"?"selected":""}>★ Primary</option>
        <option value="secondary" ${k.rank!=="primary"?"selected":""}>Secondary</option></select>
      <button class="x" data-kwdel="${i}" title="Remove">×</button></div>`).join("");
  return `<div class="kwhead"><span>Keyword</span><span>Vol / month</span><span>Competition</span><span>Rank</span><span></span></div>
    <div id="${prefix}kwlist">${rows}</div>
    <button class="btn sm" id="${prefix}kwadd" style="margin-top:4px">+ Add keyword</button>`;
}
function readKw(prefix){
  const out=[];
  $("#drawer").querySelectorAll(`#${prefix}kwlist .kwed`).forEach(row=>{
    const g=k=>row.querySelector(`[data-kk="${k}"]`).value;
    const t=g("kw").trim(); if(!t) return;
    const v=g("vol"), cp=row.querySelector('[data-kk="comp"]'); out.push({kw:t,vol:v===""?null:Number(v),comp:cp?cp.value||null:null,rank:g("rank"),on:today()});
  });
  if(out.length&&!out.some(k=>k.rank==="primary")) out[0].rank="primary";
  const pi=out.findIndex(k=>k.rank==="primary"); out.forEach((k,i)=>{ if(i!==pi) k.rank="secondary"; });
  return out;
}
function wireKw(prefix,cb){
  const add=$("#"+prefix+"kwadd");
  if(add) add.onclick=()=>{ const l=readKw(prefix); l.push({kw:"",vol:null,rank:l.length?"secondary":"primary"}); cb(l); };
  $("#drawer").querySelectorAll("[data-kwdel]").forEach(b=>b.onclick=()=>{ const l=readKw(prefix); l.splice(Number(b.dataset.kwdel),1); cb(l); });
}
// 💬 the shared comment thread at the bottom of a card / idea (comments.js; the page says where it is, for email links)
function mountComments(kind,id,title){ const h=$("#drawer").querySelector("[data-cmthost]");
  if(h && window.CMT && window.cmtCardPlace) try{ CMT.mount(h, cmtCardPlace(kind,id,title)); }catch(e){ console.warn("comments",e); } }
// viewers see the drawers but not the buttons that change anything
// 🗑 the Recycle bin: restore a deleted card, or delete it (and its files in storage) for good
function openBin(){
  const rows=S.bin.map(x=>{ const c=x.card, left=binLeft(x);
    return `<div class="bin-row"><div style="min-width:0;flex:1"><b>${fmtIcon(c)} ${esc(c.pre&&c.pre.title||c.idea||"Untitled")}</b>
        <div class="hint">${esc((STAGES.find(s=>s.id===c.stage)||{}).label||c.stage)} · deleted ${dmy(x.at.slice(0,10))}${x.by?" by "+esc(x.by):""} ·
          ${left>0?`deleted for good in ${left} day${left===1?"":"s"}`:"deleted for good today"}</div></div>
      <button class="btn sm" data-binrestore="${esc(c.id)}">↩ Restore</button>
      <button class="btn sm danger" data-binpurge="${esc(c.id)}">Delete forever</button></div>`; }).join("");
  openDrawer(`<div class="dr-h"><div><div class="dr-k">CONTENT PROCESS</div><h3>🗑 Recycle bin</h3></div><button class="btn sm" id="xClose">Close</button></div>
    <p class="hint" style="margin:0 0 12px">Deleted cards stay here ${BIN_DAYS} days, then they and their files (raw video, audio, Claude's edit and finished videos) are deleted for good.
      “Delete forever” does that now and frees the storage on Cloudflare.</p>
    ${rows||`<p class="hint">The bin is empty.</p>`}`,false,"bin");
  const D=$("#drawer");
  D.querySelector("#xClose").onclick=()=>closeDrawer(true);
  D.querySelectorAll("[data-binrestore]").forEach(b=>b.onclick=()=>{ if(restoreCard(b.dataset.binrestore) && save()){ toast("Card restored to the board"); refresh(); S.bin.length?openBin():closeDrawer(true); } });
  D.querySelectorAll("[data-binpurge]").forEach(b=>b.onclick=()=>{
    if(!confirm("Delete this card for good? Its files are removed from storage now. This can't be undone.")) return;
    if(purgeBinned(b.dataset.binpurge) && save()){ toast("Deleted for good"); refresh(); S.bin.length?openBin():closeDrawer(true); } });
}
function lockDrawer(){ if(canEdit()) return;
  $("#drawer").querySelectorAll("input,select,textarea").forEach(e=>e.disabled=true);
  $("#drawer").querySelectorAll("[data-w]").forEach(e=>e.remove()); }

/* ---- idea drawer ---- */
let IDEA_REDRAW=null;   // the open idea's redraw, for when its vidIQ research comes back
function openIdea(id,focusComments,fmtKey){
  if(id) setTimeout(()=>{ OPEN={kind:"idea",id}; });
  const isNew=!id;
  const F0=fmtOf({format:fmtKey});
  const i=isNew ? blankIdea({ by:meName(), format:F0.key, platforms:[...(F0.defPlats||F0.plats)], platform:(F0.defPlats||F0.plats)[0], vtype:(F0.vtypes||[])[0]||F0.key }) : IDEAS.find(x=>x.id===id);
  if(!i) return;
  // the form's fields as they were when opened, so "discard changes" really discards
  const FORM=["idea","studentWhy","studentWhyImgs","by","created","format","platform","platforms","vtype","hook","cta","source","tool","keywords","title","desc","hashtags","why"];
  const snap=()=>JSON.stringify(FORM.map(k=>i[k])), restore=t=>JSON.parse(t).forEach((v,n)=>{ i[FORM[n]]=v; });
  let opened=snap(), dirty=false;
  const markDirty=()=>{ if(dirty) return; dirty=true; const d=$("#dirtyDot"); if(d) d.hidden=false; };
  const whyImgs=(i.studentWhyImgs||[]).slice();   // 📎 pictures in "Why should students watch this video?"

  const draw=(kwList0)=>{ let kwList=kwList0;
    // vidIQ research for this idea ("<idea>__r"): new results go straight in, like on a card
    const rjob=(!isNew&&window.PIPE)?PIPE.job(i.id+"__r"):null;
    const rBusy=!!rjob&&rjob.status==="researching", rFail=!!rjob&&rjob.status==="failed";
    const rData=rjob&&rjob.status==="research_ready"?rjob.research:null;
    if(rData && i.researchApplied!==rData.at && canEdit() && !isNew){
      applyResearch(i,rData); i.researchApplied=rData.at;
      const pk=(rData.keywords||[]).find(k=>k.keyword===rData.primary)||(rData.keywords||[])[0]; i.researchScore=pk&&pk.score!=null?Number(pk.score):null;
      if(save()){ dirty=false; opened=snap(); } kwList=i.keywords;
      setTimeout(()=>toast("vidIQ research added to the idea"),50); }
    const F=fmtOf(i);
    const prim=(kwList||[]).find(k=>k.rank==="primary")||(kwList||[])[0];
    const researched=!!(prim&&prim.kw&&prim.vol!=null), decided=["accepted","rejected","parked"].includes(i.status);
    const card=CARDS.find(c=>c.ideaId===i.id), slotNext=!(card&&i.status==="accepted")?nextSlot(plats(i)):null;
    const missing=[!(prim&&prim.kw)&&"a primary keyword",prim&&prim.kw&&prim.vol==null&&`volume for “${prim.kw}”`,!i.why&&"why this idea",
      !i.title&&"title",!i.desc&&"description",!i.hashtags&&"hashtags"].filter(Boolean);
    const cpOk=!!(i.title&&i.desc&&i.hashtags);
    const steps=[["Logged",!isNew],[decided?STATUS_UI[i.status].label:"Decided",decided]];
    const next = isNew ? "Write the idea in one line, then Log idea."
      : card&&i.status==="accepted" ? `It's on the board in <b>${esc(STAGES.find(x=>x.id===card.stage).label)}</b>${card.scheduled?` — goes live ${esc(dow(card.scheduled).slice(0,3))} ${esc(dmy(card.scheduled))}`:""}. Open the card to carry on.`
      : i.status==="rejected" ? `Rejected${i.rejectReason?" — "+esc(i.rejectReason):""}. Accept it later if things change.`
      : i.status==="parked" ? "Parked for a better moment. Accept it when it's time."
      : `Next: decide. <b>Accept</b> books the next free slot${slotNext?` (${esc(dow(slotNext).slice(0,3))} ${esc(dmy(slotNext))})`:""}.`;

    openDrawer(`
    <div class="dr-h"><div style="min-width:0;flex:1"><div class="lbl">${esc(F.icon+" "+F.name)} · ${isNew?"new idea":"idea"}${i.by?" · by "+esc(i.by):""}
        ${canEdit()?`<button class="linkbtn" id="i-fmt" data-w="1">change type</button>`:""}</div>
      <h3 style="margin-top:4px">${isNew?`Log a ${esc(F.name.toLowerCase())} idea`:esc(i.idea)}</h3>
      <div class="steps">${steps.map(([l,ok],k)=>`<span class="step ${ok?"done":steps.findIndex(x=>!x[1])===k?"now":""}">${ok?"✓ ":""}${l}</span>`).join('<span class="step-sep">›</span>')}
        ${card&&i.status==="accepted"?`<span class="step-sep">›</span><span class="step now">On the board · ${esc(STAGES.find(x=>x.id===card.stage).label)}</span>`:""}</div>
      <p class="idea-next">${next}</p></div>
      <button class="btn sm" id="xClose">Close</button></div>

    <div class="dr-cols"><div class="dr-col">
    <div class="fld"><label for="i-idea">Idea</label>
      <input id="i-idea" value="${esc(i.idea)}" placeholder="${F.video?"What is the video, in one line?":"What is the post about, in one line?"}"></div>
    ${picBox("i-studentwhy","Why should students watch this video?", i.studentWhy, whyImgs, "Would you suggest this video to your little brother or cousin? Why?")}
    <div class="grid2">
      <div class="fld"><label for="i-by">Reported by</label>${peopleSelect("i-by",i.by)}</div>
      <div class="fld"><label for="i-created">Reported on</label><input id="i-created" type="date" value="${esc(i.created||today())}"></div>
      <div class="fld"><label for="i-cat">Idea category</label>${regSelect("ideacat","i-cat",i.cat||"","e.g. Trend, Festival, Exam update")}</div>
      <div class="fld"><label>Post on</label>${platPicker("i-platform",plats(i),F)}</div>
      <div class="fld" ${vtypeOptions(plats(i),F).length<2?"hidden":""}><label for="i-vtype">${F.video?"Video type":"Format"}</label>${vtypeSelect("i-vtype",i.vtype,plats(i),F)}</div>
    </div>

    <div class="block">
      <div class="block-h"><h4>${F.video?"Hook &amp; CTA":"What the post shows &amp; CTA"}</h4><span class="hint">${F.video?"The first three seconds and the ask":"The image or slides, and the ask"}</span></div>
      <div class="fld"><label for="i-hook">${F.video?"Hook":"Image / slides idea"}</label>
        <textarea id="i-hook" class="hookin" placeholder="${F.video?"What stops the scroll?":"e.g. Slide 1: the question · Slides 2–5: one tip each · Last: the CTA"}">${esc(i.hook)}</textarea></div>
      <div class="fld" style="margin-bottom:0"><label for="i-cta">CTA</label>
        <input id="i-cta" value="${esc(i.cta)}" placeholder="What do they do next?"></div></div>

    ${isNew?"":`<div id="cmtBlock">${i.comments.length?`<div class="block">
      <div class="block-h"><h4>Earlier comments</h4><span class="hint">from before the new comments below</span></div>
      ${i.comments.map(c=>`<div class="cmt">${who(c.by)}<p style="margin-top:3px">${rich(c.text)}</p></div>`).join("")}</div>`:""}
      <div data-cmthost></div></div>`}
    ${i.extra.length||canEdit()?ownBoxes(i.extra):""}
    </div><div class="dr-col">

    ${isNew?`<p class="hint" style="margin:0 0 14px;padding:11px 13px;background:var(--surface-2);border-radius:var(--r)">
      A new idea is logged with no status. Then the head accepts, parks or rejects it.</p>`
    :`<div class="block decide">
      <div class="block-h"><h4>Decision</h4><span class="badge ${STATUS_UI[i.status].cls||"mute"}">${STATUS_UI[i.status].label}</span></div>
      ${i.status==="rejected"&&i.rejectReason?`<p class="hint" style="margin:0 0 10px"><b style="color:var(--crit)">${esc(i.rejectReason)}</b> — ${esc(i.rejectNote||"")}</p>`:""}
      ${card&&i.status!=="accepted"?`<p class="hint" style="margin:0 0 10px">Its card (${esc(STAGES.find(x=>x.id===card.stage).label)}) is hidden from Content Process — accept the idea again to bring it back.</p>`:""}
      ${card&&i.status==="accepted"?`<div class="pp-row"><button class="btn pri" data-opencard="${card.id}">Open card →</button>
          <span class="hint">On the board in ${esc(STAGES.find(x=>x.id===card.stage).label)}${card.scheduled?` · goes live ${esc(dow(card.scheduled).slice(0,3))} ${esc(dmy(card.scheduled))}`:""}</span></div>
        <div class="pp-row" style="margin-top:10px" data-w="1"><span class="hint">Move back to:</span>
          <button class="btn sm" data-st="new">To decide</button><button class="btn sm" data-st="parked">Park</button><button class="btn sm danger" data-st="rejected">Reject</button></div>`
        :`<div class="decide-row" data-w="1">
          <button class="btn pri decide-acc" data-st="accepted">✓ Accept<small>${slotNext?`books ${esc(dow(slotNext).slice(0,3))} ${esc(dmy(slotNext))}`:"creates the card"}</small></button>
          <button class="btn" data-st="parked">⏸ Park<small>keep for later</small></button>
          <button class="btn danger" data-st="rejected">✕ Reject<small>pick a reason</small></button></div>
        <div class="pp-row" style="margin-top:8px" data-w="1">
          ${i.status!=="under_review"?`<button class="btn sm" data-st="under_review">Mark as under review</button>`:""}
          ${["parked","rejected"].includes(i.status)?`<button class="btn sm" data-st="new">Back to To decide</button>`:""}</div>
`}
      </div>`}

    <div class="block">
      <div class="block-h"><h4>Draft copy</h4>
        <span class="hint">${window.PIPE?"Claude polishes this at the final check":"The card inherits it"}</span></div>
      <p class="hint" style="margin:-4px 0 10px">Written once here — the card copies it when the idea is accepted.</p>
        <div class="fld"><label for="i-title">Title</label>
          <input id="i-title" value="${esc(i.title)}" placeholder="The title as it will appear"></div>
        <div class="fld"><label for="i-desc">Description</label>
          <textarea id="i-desc" placeholder="The description / caption as it will be posted">${esc(i.desc)}</textarea></div>
        <div class="fld" style="margin-bottom:0"><label for="i-hashtags">Hashtags</label>
          <input id="i-hashtags" value="${esc(i.hashtags)}" placeholder="#delhiuniversity #csas …"></div>
    </div>
    </div></div>

    <div class="row dr-foot">
      <button class="btn pri" id="saveIdea" data-w="1">${isNew?"Log idea":"Save changes"}</button>
      <button class="btn" id="xClose2">${canEdit()?"Cancel":"Close"}</button>
      <span id="dirtyDot" class="dirty" ${dirty?"":"hidden"}>● Unsaved changes</span>
      ${!isNew?`<button class="btn danger" id="delIdea" style="margin-left:auto" data-w="1">Delete</button>`:""}</div>`,true,"idea:"+(isNew?"new":i.id));

    const read=()=>{
      i.idea=$("#i-idea").value.trim(); i.studentWhy=$("#i-studentwhy").value.trim(); i.studentWhyImgs=whyImgs.slice(); i.by=$("#i-by").value.trim(); i.created=$("#i-created").value||today(); i.cat=readReg("ideacat","i-cat",i.cat||"");
      i.platforms=readPlats("i-platform",plats(i)); i.platform=i.platforms[0]; i.vtype=readReg("vtype","i-vtype",i.vtype)||(fmtOf(i).vtypes||[])[0]||i.format;
      i.hook=$("#i-hook").value.trim(); i.cta=$("#i-cta").value.trim();
      i.title=$("#i-title").value.trim(); i.desc=$("#i-desc").value.trim();   // research fields are off the form for now: what's stored stays
      i.hashtags=$("#i-hashtags").value.trim();
      i.extra=readOwn();
    };
    const exists=()=>!!IDEAS.find(x=>x.id===i.id);
    const persist=()=>{ if(!exists()) IDEAS.unshift(i); };
    const saved=()=>{ dirty=false; opened=snap(); };

    $("#xClose").onclick=$("#xClose2").onclick=()=>closeDrawer();
    wirePicBox($("#drawer"), "i-studentwhy", whyImgs, markDirty);
    $("#drawer").oninput=$("#drawer").onchange=e=>{ if(!e.target.closest("#cmtBlock")) markDirty(); };
    wireOwn(i, read, markDirty, ()=>draw(i.keywords));
    const fb=$("#i-fmt"); if(fb) fb.onclick=()=>{ read(); const keep={...i};
      pickFormat(k=>{ Object.assign(i,keep); const nf=fmtOf({format:k}); i.format=k;
        i.platforms=plats(i).filter(x=>nf.plats.includes(x)); if(!i.platforms.length) i.platforms=[...(nf.defPlats||nf.plats)]; i.platform=i.platforms[0];
        if(!(nf.vtypes||[]).includes(i.vtype)) i.vtype=(nf.vtypes||[])[0]||k; dirty=true; draw(i.keywords); }); };
    CLOSE_GUARD=()=>{ if(!dirty || !canEdit()) return true;
      if(!confirm("Discard your unsaved changes to this idea?")) return false;
      restore(opened); return true; };
    IDEA_REDRAW=()=>{ const a=R.activeElement;          // research came back: redraw unless someone is typing
      if(!$("#drawer").classList.contains("on") || !exists()) return;
      if(a && $("#drawer").contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
      if(dirty) read(); draw(i.keywords); };
    ["i-vtype","i-source","i-tool","i-cat"].forEach(wireReg);
    $("#i-platform").onchange=()=>{ const pl=readPlats("i-platform",plats(i)); const box=$("#i-vtype").parentElement;
      const v=$("#i-vtype").value; box.querySelector("select").remove(); box.querySelector(".otherin").remove();
      box.insertAdjacentHTML("beforeend", vtypeSelect("i-vtype",v,pl)); wireReg("i-vtype");
      $("#i-platform").querySelectorAll(".pp-chk").forEach(l=>l.classList.toggle("on", l.querySelector("input").checked)); };
    wireKw("i-", l=>{ read(); markDirty(); draw(l); });
    const si=$("#saveIdea"); if(si) si.onclick=()=>{ read(); if(!i.idea){toast("An idea needs a one-line summary");return;}
      if(!i.by){toast("Add who is reporting this idea");return;}
      persist(); if(save()){ saved(); closeDrawer(true); toast(isNew?"Idea logged — research it, then the head decides":"Saved"); } };
    $("#drawer").querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{
      read(); if(!i.idea){toast("An idea needs a one-line summary");return;}
      persist(); const st=b.dataset.st; saved();
      if(st==="rejected"){ closeDrawer(true); setStatus(i,st); return; }   // the reject form opens instead
      setStatus(i,st); draw(i.keywords); });
    const di=$("#delIdea"); if(di) di.onclick=()=>{
      // an idea and its Content Process card go together: deleting the idea deletes the card too
      const card=CARDS.find(c=>c.ideaId===i.id);
      const where=card?(STAGES.find(x=>x.id===card.stage)||{}).label||card.stage:"";
      if(card && !canDeleteCards()){ toast(`This idea has a card in Content Process (${where}). Only Admins can delete it, because the card goes too.`); return; }
      const running=card && window.PIPE && (PIPE.busy(card.id) || PIPE.busy(card.id+"__r") || PIPE.busy(card.id+"__s"));
      if(!confirm(card?`Delete this idea and its card in Content Process (${where})?${running?"\n\nClaude is working on that card right now; the job will be stopped.":""}\n\nThis can't be undone.`
        :"Delete this idea? This can't be undone.")) return;
      if(window.PIPE && PIPE.busy(i.id+"__r")) PIPE.cancel(i.id+"__r").catch(()=>{});
      if(running) [card.id, card.id+"__r", card.id+"__s"].forEach(k=>{ if(PIPE.busy(k)) PIPE.cancel(k).catch(()=>{}); });
      const k=IDEAS.findIndex(x=>x.id===i.id); if(k>=0) IDEAS.splice(k,1);
      if(card) binCard(card);
      if(save()){ dirty=false; closeDrawer(true); toast(card?`Idea deleted — its card is in the Recycle bin for ${BIN_DAYS} days`:"Idea deleted"); } };
    const oc=$("#drawer").querySelector("[data-opencard]");
    if(oc) oc.onclick=()=>{ if(CLOSE_GUARD && !CLOSE_GUARD()) return; openCard(oc.dataset.opencard); };
    const rb=$("#drawer").querySelector("[data-research]");
    if(rb) rb.onclick=async()=>{ read(); persist(); if(save()) saved();
      rb.disabled=true; rb.textContent="Asking vidIQ…";
      try{ await PIPE.research({ id:i.id, idea:i.idea, platform:i.platform, vtype:i.vtype, scheduled:null,
          pre:{ title:i.title, desc:i.desc, hashtags:i.hashtags, keywords:i.keywords, why:i.why, refImgs:(i.studentWhyImgs||[]).slice() } }, { idea:()=>i }); draw(i.keywords); }
      catch(e){ toast(e.message); rb.disabled=false; rb.textContent="🔎 Fill with vidIQ"; } };
    $("#drawer").querySelectorAll("[data-rs-title]").forEach(b=>b.onclick=()=>{ read(); i.title=b.dataset.rsTitle; markDirty(); draw(i.keywords);
      toast("Title filled in — press Save to keep it"); });
    lockDrawer();
    mountComments("idea", i.id, i.idea);
    if(focusComments) setTimeout(()=>{ const cb=$("#cmtBlock"); if(cb) cb.scrollIntoView({block:"center"}); },60);
  };
  draw(i.keywords||[]);
}

function openReject(i){
  openDrawer(`<div class="dr-h"><div><div class="lbl">Reject idea</div>
      <h3 style="margin-top:4px">${esc(i.idea)}</h3></div></div>
    <p class="hint" style="margin-bottom:16px">A rejection needs a reason from the list. The list is what makes rejections
      countable — if a third of them say "keyword too broad", that is a brief for the creator, not a statistic.</p>
    <div class="fld"><label for="r-reason">Reason</label><select id="r-reason">
      ${REJECT_REASONS.map(r=>`<option value="${esc(r)}">${esc(r)}</option>`).join("")}</select></div>
    <div class="fld"><label for="r-note">Note to ${esc(i.by||"the creator")}</label>
      <textarea id="r-note" placeholder="What would make this work instead?"></textarea></div>
    <div class="row" style="margin-top:14px"><button class="btn danger" id="doReject">Reject idea</button>
      <button class="btn" id="cancelReject">Back</button></div>`);
  $("#cancelReject").onclick=()=>{ closeDrawer(); refresh(); };
  $("#doReject").onclick=()=>{ if(!releaseCard(i)) return;
    i.status="rejected"; i.rejectReason=$("#r-reason").value; i.rejectNote=$("#r-note").value.trim();
    if(save()){ closeDrawer(); toast("Rejected with a reason on record"); } };
}

/* ---- Claude pipeline → board ----
   A card moves forward by itself as its Claude job does. Never backwards, and only once per job step,
   so a card moved back by hand stays there until the job moves on. */
const PIPE_STAGE = { proposing:"inprogress", proposal_ready:"inprogress", planning:"inprogress", brief_ready:"inprogress", rendering:"inprogress", seo_running:"inprogress",
  final_review:"inreview", post_failed:"inreview", scheduled:"approved", posting:"approved", posted:"published" };
let IDEA_JOBS_SIG="";
function syncPipelineStages(jobs){
  if(!canEdit() || !CARDS) return;
  let moved=0;
  CARDS.forEach(c=>{
    const j=jobs[c.id]; if(!j || c.pipeSeen===j.status) return;
    c.pipeSeen=j.status;
    if(j.status==="posted"){ const p=j.posted||{}, url=(p[c.platform]&&p[c.platform].url)||(p.yt&&p.yt.url)||(p.ig&&p.ig.url)||"";
      c.post.links=c.post.links||{}; ["yt","ig"].forEach(t=>{ if(p[t]&&p[t].url&&!c.post.links[t]){ c.post.links[t]=p[t].url; moved++; } });
      if(url && !c.post.postUrl){ c.post.postUrl=url; moved++; }
      if(!c.published){ c.published=today(); moved++; }
      // the card shows what actually went live (the earlier draft is kept in preDraft)
      const pr=j.post_request||{}, ok=t=>p[t]&&p[t].status==="posted";
      const title=ok("yt")&&pr.yt?pr.yt.title:null, desc=ok("yt")&&pr.yt?pr.yt.description:ok("ig")&&pr.ig?pr.ig.caption:null;
      const tags=[...new Set(((ok("yt")&&pr.yt?pr.yt.description:"")+" "+(ok("ig")&&pr.ig?pr.ig.caption:"")).match(/#[\p{L}\p{N}_]+/gu)||[])].join(" ");
      if(title||desc||tags){ c.preDraft=c.preDraft||{ title:c.pre.title, desc:c.pre.desc, hashtags:c.pre.hashtags };
        if(title) c.pre.title=title; if(desc) c.pre.desc=desc; if(tags) c.pre.hashtags=tags; moved++; } }
    let t=PIPE_STAGE[j.status];
    const at=s=>STAGES.findIndex(x=>x.id===s);
    if(t && at(t) > at(c.stage)){ c.stage=t; moved++; }
  });
  // ideas: vidIQ research results go into the idea itself
  const openIdeaId=OPEN&&OPEN.kind==="idea"?OPEN.id:null;
  IDEAS.forEach(i=>{ const j=jobs[i.id+"__r"], r=j&&j.status==="research_ready"&&j.research; if(!r || i.researchApplied===r.at || i.id===openIdeaId) return;
    applyResearch(i,r); i.researchApplied=r.at;
    const pk=(r.keywords||[]).find(k=>k.keyword===r.primary)||(r.keywords||[])[0]; i.researchScore=pk&&pk.score!=null?Number(pk.score):null;
    if(!i.title && r.titles && r.titles[0]) i.title=r.titles[0].title;
    moved++; });
  if(moved) save();
  else{ const sig=IDEAS.map(i=>{ const j=jobs[i.id+"__r"]; return j?j.status:""; }).join("|");   // show running / failed in the table
    if(sig!==IDEA_JOBS_SIG){ IDEA_JOBS_SIG=sig; if(TAB==="ideation") refresh(); if(openIdeaId && IDEA_REDRAW) IDEA_REDRAW(); } }
}

/* "✍️ Draft hook & talking points": Claude's speaking plan for the shoot */
function applyScript(c,r){
  c.shoot={ hook:r.hook||"", points:(r.points||[]).join("\n"), cta:r.cta||"", tips:(r.tips||[]).join(" · ") };
  c.scriptApplied=r.at;
}

/* "🔎 Fill with vidIQ": Claude asks vidIQ for keywords, volumes and titles. The results go straight into the
   card's research: vidIQ's keywords lead the table (its best one is the primary), keywords typed by hand stay
   below them, and source / why / hashtags are filled only where they're still empty. */
function applyResearch(pre,r){   // pre = a card's .pre, or an idea (same field names)
  const c={pre};
  const found=(r.keywords||[]).filter(k=>k&&k.keyword).slice(0,6).map(k=>({ kw:k.keyword, vol:Number(k.volume)||null,
    comp:["low","medium","high"].includes(String(k.competition).toLowerCase())?String(k.competition).toLowerCase():null,
    rank:k.keyword===r.primary?"primary":"secondary", on:today(), by:"vidiq" }));
  if(found.length && !found.some(k=>k.rank==="primary")) found[0].rank="primary";
  const mine=(c.pre.keywords||[]).filter(k=>k.kw && k.by!=="vidiq" && !found.some(f=>f.kw.toLowerCase()===k.kw.toLowerCase()))
    .map(k=>({...k,rank:found.length?"secondary":k.rank}));
  c.pre.keywords=found.concat(mine).slice(0,8);
  if(!c.pre.source) c.pre.source="keyword";
  c.pre.tool="vidiq";
  if(!c.pre.why && r.why) c.pre.why=r.why;
  if(!c.pre.hashtags && r.hashtags) c.pre.hashtags=String(r.hashtags).trim();
}

/* ---- card drawer ---- */
/* ------------------------------------------------------------ 🔁 CARDS FROM PUBLISHED POSTS
   Every synced post between two dates that has no card gets one: title, platform, type, publish date
   (so it sits on the Schedule calendar) and its live link. A YouTube Short and an Instagram Reel posted
   within 45 minutes of each other are the same vertical video, so they share one card (YT Short + Insta Reel). */
const REB = { from:"2026-10-01", to:"" };
const cleanTitle = t => String(t||"").replace(/\s*#[\p{L}\p{N}_]+/gu,"").replace(/\s{2,}/g," ").trim();
function rebuildPlan(from, to){
  const rows=syncedRows().filter(r=>r.date && r.date>=from && r.date<=to && !r.card).sort((a,b)=>(a.at||"").localeCompare(b.at||""));
  const used=new Set(), plan=[];
  rows.forEach(r=>{ if(used.has(r.key)) return; used.add(r.key);
    let twin=null;
    if((r.platform==="yt"&&r.vtype==="short") || (r.platform==="ig"&&r.vtype==="reel")){
      const want=r.platform==="yt"?"ig":"yt", wt=r.platform==="yt"?"reel":"short";
      twin=rows.filter(x=>!used.has(x.key) && x.platform===want && x.vtype===wt && x.at && r.at && Math.abs(new Date(x.at)-new Date(r.at))<=45*60000)
        .sort((a,b)=>Math.abs(new Date(a.at)-new Date(r.at))-Math.abs(new Date(b.at)-new Date(r.at)))[0]||null;
      if(twin) used.add(twin.key);
    }
    const yt=[r,twin].find(x=>x&&x.platform==="yt"), ig=[r,twin].find(x=>x&&x.platform==="ig");
    const first=yt||r, vt=twin?"short":r.vtype;
    plan.push({ rows:[r,twin].filter(Boolean), platforms:twin?["yt","ig"]:[r.platform], vtype:vt,
      title:cleanTitle(first.title)||first.title||"(no title)", igCaption:twin&&ig?ig.title:"", date:[r,twin].filter(Boolean).map(x=>x.date).sort()[0],
      time:first.at?new Date(first.at).toTimeString().slice(0,5):"", links:Object.fromEntries([r,twin].filter(Boolean).map(x=>[x.platform,x.url])) });
  });
  return plan;
}
function cardFromPlan(p){
  const fmt=p.vtype==="live"?"live":p.vtype==="long"?"long":p.vtype==="image"||p.vtype==="carousel"?"post":p.vtype==="story"?"story":"short";
  return blankCard({ idea:p.title, platform:p.platforms[0], platforms:p.platforms, vtype:p.vtype, format:fmt, stage:"published",
    pre:{source:"",tool:"",keywords:[],why:"",title:p.title,desc:"",hashtags:""},
    post:{reel:null,thumb:null,postUrl:p.links[p.platforms[0]]||"",links:p.links},
    scheduled:p.date, published:p.date, time:p.time, acceptedOn:p.date, rebuilt:today(),
    extra:p.igCaption?[{label:"Instagram caption",value:p.igCaption}]:[] });
}
function openRebuild(){
  if(!REB.to) REB.to=today();
  const plan=rebuildPlan(REB.from, REB.to), n=plan.length;
  const cnt=k=>plan.reduce((a,p)=>a+p.platforms.filter(pl=>kindOf(pl,p.vtype)===k).length,0);
  const kinds=[...new Set(plan.flatMap(p=>p.platforms.map(pl=>kindOf(pl,p.vtype))))];
  openDrawer(`<div class="dr-h"><div><div class="lbl">Content Process</div><h3 style="margin-top:4px">Cards from published posts</h3></div><button class="btn sm" id="xClose">Close</button></div>
    <p class="hint" style="margin:0 0 12px">Every post YouTube and Instagram synced between these dates that has no card yet gets one, in <b>Live</b>, on its publish date in the Schedule,
      with its 🔗 published link. A Short and a Reel posted within 45 minutes of each other share one card. Video files can't be brought back, only the cards.</p>
    <div class="row" style="margin-bottom:12px"><label class="dfield"><span>From</span><input type="date" id="rbFrom" value="${REB.from}" max="${today()}"></label>
      <span class="hint">→</span><label class="dfield"><span>To</span><input type="date" id="rbTo" value="${REB.to}" max="${today()}"></label>
      <button class="btn sm" id="rbGo">Show</button></div>
    ${dstats([["Cards",n,`for ${plan.reduce((a,p)=>a+p.rows.length,0)} posts`],["On both",plan.filter(p=>p.platforms.length>1).length,"YT Short + Insta Reel"],
      ...kinds.map(k=>[k,cnt(k),""])])}
    <div class="block" style="padding:0;overflow:hidden"><table class="mini" style="min-width:0"><thead><tr><th>Card title</th><th>Tags</th><th>Date</th><th>Links</th></tr></thead><tbody>
      ${plan.map(p=>`<tr><td class="td-idea">${esc(p.title)}${p.igCaption?`<div class="hint">Insta: ${esc(p.igCaption.slice(0,90))}</div>`:""}</td>
        <td><span class="ktags">${p.platforms.map(pl=>ktag(pl,p.vtype)).join("")}</span></td><td class="vol">${dmy(p.date)}${p.time?`<div class="hint">${p.time}</div>`:""}</td>
        <td>${Object.entries(p.links).map(([pl,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener">${pl==="yt"?"YouTube":"Instagram"} ↗</a>`).join("<br>")}</td></tr>`).join("")
        ||`<tr><td colspan="4" class="hint">Every post in these dates already has a card.</td></tr>`}</tbody></table></div>
    ${n&&canEdit()?`<button class="btn pri" id="rbMake" style="margin-top:14px">Create ${n} card${n===1?"":"s"}</button>`:""}`, true);
  $("#xClose").onclick=closeDrawer;
  $("#rbGo").onclick=()=>{ REB.from=$("#rbFrom").value||REB.from; REB.to=$("#rbTo").value||REB.to; if(REB.from>REB.to) [REB.from,REB.to]=[REB.to,REB.from]; openRebuild(); };
  const mk=$("#rbMake"); if(mk) mk.onclick=()=>{ if(!confirm(`Create ${n} cards in Content Process → Live?`)) return;
    plan.forEach(p=>CARDS.push(cardFromPlan(p))); if(save()){ toast(`${n} cards created in Live`); closeDrawer(true); refresh(); } };
}
// the live post(s) a card became: one line per platform, with its tag and an Open button
function pubLinkHtml(c){
  const rows=plats(c).map(pl=>({pl, url:linkOf(c,pl)})).filter(x=>x.url);
  if(!rows.length) return "";
  return `<div class="block publink"><div class="block-h"><h4>🔗 Published link</h4><span class="hint">${c.published?"went live "+dmy(c.published):""}</span></div>
    ${rows.map(x=>`<div class="pl-row">${ktag(x.pl,c.vtype)}<a href="${esc(x.url)}" target="_blank" rel="noopener" class="pl-url">${esc(x.url.replace(/^https?:\/\/(www\.)?/,""))}</a>
      <a class="btn sm" href="${esc(x.url)}" target="_blank" rel="noopener">Open ↗</a></div>`).join("")}</div>`;
}
function openCard(id,showGate,preset){
  if(id) setTimeout(()=>{ OPEN={kind:"card",id}; });
  const isNew=!id;
  const c=isNew ? blankCard(preset||undefined) : CARDS.find(x=>x.id===id);
  if(!c) return;
  // the form's fields as they were when opened, so "discard changes" really discards
  const FORM=["idea","format","platform","platforms","vtype","scheduled","time","pre","metrics","shoot","ownerId","ownerIds","owner","editDate","editorId","editor","posterId","poster","editedAt"];
  const snap=()=>JSON.stringify(FORM.map(k=>c[k])), restore=t=>JSON.parse(t).forEach((v,i)=>{ c[FORM[i]]=v; });
  let opened=snap(), dirty=false, scrolledToReview=false;
  const refImgs=(c.pre && c.pre.refImgs || []).slice();   // 📎 pictures in "Comments & reference"
  // 👥 who the card is assigned to (several people); a card from before has just a name
  const TEAM_=(OPT.teamPeople && OPT.teamPeople()) || [];
  const asg = (Array.isArray(c.ownerIds) && c.ownerIds.length ? c.ownerIds : c.ownerId ? [c.ownerId]
    : String(c.owner||"").split(",").map(n=>(TEAM_.find(p=>p.name.toLowerCase()===n.trim().toLowerCase())||{}).id)).filter(Boolean);
  const jobsAtOpen = { editor: c.editorId||"", poster: c.posterId||(c.editorId?"":asg[0]||"") };   // who already knows they're on it, and as what
  const markDirty=()=>{ if(dirty) return; dirty=true; const d=$("#dirtyDot"); if(d) d.hidden=false; };

  const draw=(kwList0)=>{ let kwList=kwList0;
    let rOk=gResearch(c.pre)||!!c.override, cOk=gCopy(c.pre), aOk=gAssets(c);
    const idx=STAGES.findIndex(s=>s.id===c.stage);
    // Claude pipeline (pipeline.js): at a check, the review takes the whole window and the card details fold away
    const F=fmtOf(c), useClaude=!!F.claude&&!!window.PIPE;   // Claude edits only types marked for it (Shorts / Reels)
    const job=(!isNew&&window.PIPE)?PIPE.job(c.id):null, jobM=(job&&job.media)||{}, claudeDone=!!(jobM.yt||jobM.ig);
    const reviewing=!!job&&["proposal_ready","brief_ready","final_review","post_failed"].includes(job.status);
    const rjob=(!isNew&&window.PIPE)?PIPE.job(c.id+"__r"):null;   // "🔎 Fill with vidIQ" research
    const sjob=(!isNew&&window.PIPE)?PIPE.job(c.id+"__s"):null;   // "✍️ Draft hook & talking points"
    c.shoot=c.shoot||{hook:"",points:"",cta:"",tips:""};
    const sData=sjob&&sjob.status==="script_ready"?sjob.script:null, sBusy=!!sjob&&sjob.status==="scripting";
    const shootEmpty=!c.shoot.hook&&!c.shoot.points&&!c.shoot.cta;
    if(sData && c.scriptApplied!==sData.at && shootEmpty && canEdit()){    // a first draft goes straight in; later ones wait for "Replace"
      applyScript(c,sData); if(save()){ dirty=false; opened=snap(); } }
    const slot=slotOf(c), due=c.scheduled?(()=>{ const d=new Date(c.scheduled+"T00:00:00"); d.setDate(d.getDate()-2); return iso(d); })():null;
    const rBusy=!!rjob&&rjob.status==="researching", rFail=!!rjob&&rjob.status==="failed";
    const rData=rjob&&rjob.status==="research_ready"?rjob.research:null;
    if(rData && c.researchApplied!==rData.at && canEdit()){            // new results: put them in the card and keep them
      applyResearch(c.pre,rData); c.researchApplied=rData.at;
      if(save()){ dirty=false; opened=snap(); } kwList=c.pre.keywords;
      setTimeout(()=>toast("vidIQ research added to the card"),50); }
    // post-production: what's edited, what's live, what's still missing
    const edited=claudeDone||hasEditFile(c), needThumb=plats(c).includes("yt")&&F.video&&c.vtype==="long";
    const pj=job&&job.posted||{}, posts=["yt","ig"].filter(t=>pj[t]&&pj[t].status&&pj[t].status!=="skipped")
      .map(t=>({ pl:t==="yt"?"YouTube":"Instagram", status:pj[t].status, url:pj[t].url, error:pj[t].error }));
    const pMissing=[!edited&&(fmtOf(c).video?"edited video":"finished design"),needThumb&&!c.post.thumb&&"thumbnail",
      ...plats(c).filter(pl=>!linkOf(c,pl)).map(pl=>`${regLabel("platform",pl)||pl} link`)].filter(Boolean);
    const prim=(kwList||[]).find(k=>k.rank==="primary")||(kwList||[])[0];
    const missing=[!c.pre.source&&"idea source",!c.pre.tool&&"research tool",!(prim&&prim.kw)&&"a primary keyword",
      prim&&prim.kw&&prim.vol==null&&`volume for “${prim.kw}”`,!c.pre.why&&"why this idea",
      !c.pre.title&&"title",!c.pre.desc&&"description",!c.pre.hashtags&&"hashtags"].filter(Boolean);
    if(rData){ rOk=gResearch(c.pre)||!!c.override; cOk=gCopy(c.pre); }
    const srcIdea=c.ideaId?IDEAS.find(x=>x.id===c.ideaId):null;
    const lp=livePost(c);
    // the raw footage, before any edit: a shared link, or the file itself uploaded to the video storage (the one Claude edits)
    const rawBox=()=>{ const r=c.raw||null, mode=RAWMODE[c.id]||(r&&r.kind)||"link", link=r&&r.kind==="link"?r.url:"";
      const off=!window.PIPE||PIPE.mode()==="off", okUrl=/^https?:\/\//i.test(link);
      const bin=c.rawBin&&new Date(c.rawBin.due)>Date.now()?c.rawBin:null;
      const binLine=bin?`<div class="rawbin"><span style="font-size:18px">🗑</span><div style="flex:1;min-width:0">
          <b>${esc((bin.raw&&bin.raw.name)||"The raw video")}</b> was deleted${bin.by?" by "+esc(bin.by):""}.
          <div class="hint">It stays in storage until <b>${esc(new Date(bin.due).toLocaleTimeString([], { hour:"numeric", minute:"2-digit" }))}</b> (${Math.max(1,Math.round((new Date(bin.due)-Date.now())/60000))} min) — restore it until then. Uploading a new video deletes it for good straight away.</div></div>
          <button type="button" class="btn sm pri" data-rawrestore data-w="1">↩ Restore</button></div>`:"";
      return `<div class="rawbox">${binLine}
        <div class="seg rawseg" data-w="1"><button type="button" data-rawmode="link" class="${mode==="link"?"on":""}">🔗 Paste a link</button>
          <button type="button" data-rawmode="file" class="${mode==="file"?"on":""}">⬆ Upload the file</button></div>
        ${mode==="link"?`<div class="fld" style="margin:0"><input id="raw-url" value="${esc(link)}" placeholder="Google Drive or OneDrive link — a video, or a folder with the video in it">
            <div class="pp-row" style="margin-top:7px;gap:6px;display:flex;flex-wrap:wrap;align-items:center">
              <button type="button" class="btn sm" data-rawwatch ${okUrl?"":"disabled"}>▶ Watch the video</button>
              ${isNew||off?"":IMPORTJOB[c.id]?`<button type="button" class="btn sm danger" data-rawimpstop data-w="1">Stop copying</button>`
                :`<button type="button" class="btn sm pri" data-rawimport data-w="1" ${okUrl?"":"disabled"}>⬇ Copy the video into storage</button>`}
              ${okUrl?`<a class="hint" href="${esc(link)}" target="_blank" rel="noopener">Open the link ↗</a>`:""}</div>
            <div class="hint" data-rawimp-st style="margin:6px 0 0">${IMPORTJOB[c.id]?esc(IMPORTJOB[c.id].msg):isNew?"Create the card first, then copy the video into storage.":"Share the link as “Anyone with the link”. Copying puts the file in storage and makes the audio"+(useClaude?", and Claude edit can use it.":" — the editor can download both from here.")+" Have the file? Drop it on this box."}</div>
            ${IMPORTJOB[c.id]&&IMPORTJOB[c.id].files?`<div class="rawpick" style="display:flex;flex-direction:column;gap:5px;margin-top:6px">${IMPORTJOB[c.id].files.map((f,i)=>`<button type="button" class="btn sm" data-rawpick="${i}" data-w="1" style="justify-content:flex-start;text-align:left">🎞️ ${esc(f.name)} <span class="hint" style="margin-left:auto">${mb(f.size)}</span></button>`).join("")}</div>`:""}
            <div class="pp-bar" data-rawimpbar ${IMPORTJOB[c.id]&&IMPORTJOB[c.id].pc!=null?"":"hidden"}><i style="width:${(IMPORTJOB[c.id]&&IMPORTJOB[c.id].pc)||0}%"></i></div></div>`
        :r&&r.kind==="file"?`<div class="drop has"><span style="font-size:22px">🎞️</span>
            <div style="flex:1;min-width:0"><div class="lbl" style="margin:0 0 2px">Raw video · uploaded</div>
              <div class="nm">${esc(r.name)}</div><div class="sz">${mb(r.size)}${r.by?" · by "+esc(r.by):""}${r.at?" · "+esc(dmy(r.at)):""}${r.link?` · <a href="${esc(r.link)}" target="_blank" rel="noopener">from a link ↗</a>`:""}</div></div>
            <button type="button" class="btn sm pri" data-rawwatch>▶ Watch</button>
            <button type="button" class="btn sm danger" data-rawdel data-w="1" title="Moves it to the bin for an hour — restore it until then">Delete</button></div>
            <div class="rawaudio">
              ${r.audio?`<div class="rawaudio-h">🎵 <b>Audio (WAV)</b> <span class="hint">${mb(r.audio.size)}${r.audio.seconds?" · "+Math.floor(r.audio.seconds/60)+":"+String(r.audio.seconds%60).padStart(2,"0"):""}</span>
                  <a class="hint" data-rawaudio-dl style="margin-left:auto" hidden>⬇ Download</a></div>
                <div class="aload" data-aload="audio"><span class="aspin"></span><span data-aload-t>Loading the audio…</span></div>
                <audio controls preload="metadata" data-rawaudio-play style="width:100%;height:34px;margin-top:6px" hidden></audio>
                <div class="rawclean">
                  ${r.clean?`<div class="rawaudio-h">✨ <b>Cleaned audio</b> <span class="hint">${esc(r.clean.name)} · ${mb(r.clean.size)}${CLEANJOB[c.id]?" · "+esc(CLEANJOB[c.id]):""}</span>
                      <a class="hint" data-rawclean-dl style="margin-left:auto" hidden>⬇ Download</a>
                      <label class="btn sm" data-w="1" style="cursor:pointer">Replace<input type="file" accept="audio/*,.wav,.mp3,.m4a,.flac" data-rawcleanfile hidden></label>
                      <button type="button" class="btn sm danger" data-rawcleandel data-w="1">Delete</button></div>
                    <div class="aload" data-aload="clean"><span class="aspin"></span><span data-aload-t>Loading the cleaned audio…</span></div>
                    <audio controls preload="metadata" data-rawclean-play style="width:100%;height:34px;margin-top:6px" hidden></audio>
                    <p class="hint" style="margin:4px 0 0">${useClaude?"🤖 Claude edit uses this clean voice instead of the camera sound (press Request changes if the edit was made before).":"Give this clean voice to the editor with the video."}</p>`
                  :`<div class="rawaudio-h">✨ <b>Clean the voice</b> <span class="hint">${CLEANJOB[c.id]?esc(CLEANJOB[c.id]):"optional — Adobe Podcast removes background noise"}</span>${CLEANJOB[c.id]?`<span class="aspin"></span>`:""}</div>
                    <div class="pp-row" style="margin-top:6px;gap:6px;display:flex;flex-wrap:wrap">
                      <button type="button" class="btn sm" data-adobe data-w="1">1 · Clean in Adobe Podcast ↗</button>
                      <label class="btn sm" data-w="1" style="cursor:pointer">2 · Upload cleaned audio<input type="file" accept="audio/*,.wav,.mp3,.m4a,.flac" data-rawcleanfile hidden></label>
                      <span class="hint" data-w="1">or drop the audio file here</span></div>
                    <p class="hint" style="margin:6px 0 0">Step 1 downloads the WAV and opens Enhance Speech: drop the WAV in, then download Adobe's result. Step 2: upload that file here${useClaude?" — Claude's edit then uses the clean voice":" — it stays next to the video for the editor"}.</p>`}
                </div>`
              :`<div class="rawaudio-h">🎵 <b>Audio (WAV)</b> ${AUDIOJOB[c.id]?`<span class="aspin"></span>`:""}<span class="hint">${AUDIOJOB[c.id]?esc(AUDIOJOB[c.id]):"not made yet"}</span>
                  ${AUDIOJOB[c.id]?"":`<button type="button" class="btn sm" data-getaudio data-w="1" style="margin-left:auto">Get the audio</button>`}</div>`}
            </div>
            ${useClaude?`<p class="hint" style="margin:6px 0 0">🤖 Claude edit uses this file.</p>`:""}`
        :isNew?`<p class="hint pre-note">Create the card first, then upload the raw video here.</p>`
        :off?`<p class="hint pre-note">Uploading needs the video storage switched on (an owner sets it up once — <b>routine/SETUP.md</b>). Paste a link for now.</p>`
        :`<div class="drop" data-rawdrop><div class="lbl">Raw video</div>
            <label class="filebtn" data-w="1">Choose file<input type="file" accept="video/*" data-rawfile></label>
            <div class="hint" style="margin-top:7px" data-rawup>Drop the video here, or choose it. MP4 or MOV, straight from the phone or camera. It's stored for the team${useClaude?" and Claude edit uses it":""}.</div>
            <div class="pp-bar" data-rawbar hidden><i></i></div></div>`}
      </div>`; };
    const fileSlot=(key,label,accept,note)=>{ const f=c.post[key];
      return `<div class="drop ${f?"has":""}">
        ${f?`${f.preview?`<img src="${f.preview}" alt="">`:`<span style="font-size:22px">${key==="reel"?"🎬":"🖼"}</span>`}
            <div style="flex:1;min-width:0"><div class="lbl" style="margin:0 0 2px">${label}</div>
              <div class="nm">${esc(f.name)}</div><div class="sz">${mb(f.size)}</div></div>
            <button class="btn sm" data-clear="${key}" data-w="1">Replace</button>`
          :`<div class="lbl">${label}</div>
            <label class="filebtn" data-w="1">Choose file<input type="file" accept="${accept}" data-file="${key}"></label>
            <div class="hint" style="margin-top:7px">${note}</div>`}</div>`; };

    // ---- the layout: the work as numbered steps on the left (only the ones this type needs), the card's facts on the right
    const live=isLive(c);
    const VS=boardStages(), vIdx=Math.max(0,VS.findIndex(s=>s.id===boardStageOf(c.stage)));   // the board's columns (some spaces hide a few)
    const nextSt=vIdx<VS.length-1?VS[vIdx+1]:null, nextOk=nextSt?canMove(c,nextSt.id):{ok:true};
    const shot=!["todo","draft"].includes(c.stage);
    const copyMiss=[!c.pre.title&&"title",!c.pre.desc&&"description",!c.pre.hashtags&&"hashtags"].filter(Boolean);
    const linksMiss=plats(c).filter(pl=>!linkOf(c,pl));
    const CUR=live?({todo:["copy"],draft:["shoot"],inprogress:["shoot","publish"]})[c.stage]||["publish"]
      :({todo:["copy"],draft:[F.video?"shoot":"design"],inprogress:F.video?["raw","edit"]:["design"],
      inreview:F.video?["edit"]:["design"],approved:["publish"],published:["publish"]})[c.stage]||["copy"];
    if(reviewing&&useClaude&&!CUR.includes("edit")) CUR.push("edit");
    const chip=(t,cls)=>`<span class="badge ${cls||"mute"}">${esc(t)}</span>`;
    const later=(k)=>STAGES.findIndex(x=>x.id===({raw:"inprogress",edit:"inprogress",design:"draft",publish:"approved"})[k])>idx;
    const editDone=edited&&(!needThumb||!!c.post.thumb);
    const copyBody=`<div class="fld"><label for="c-idea">Idea</label>
        <input id="c-idea" value="${esc(c.idea)}" placeholder="What is this ${F.video?"video":"post"}, in one line?"></div>
      ${srcIdea?`<p class="hint" style="margin:-3px 0 11px;padding:8px 10px;background:var(--surface-2);border-radius:var(--r-s)">
        Copied from the idea when it was accepted. Edit freely here — the original idea is left untouched.
        <button class="btn sm" id="repull" style="margin-left:6px" data-w="1">Re-pull from idea</button></p>`:""}
      <div class="fld"><label for="r-title">Title</label><input id="r-title" value="${esc(c.pre.title)}"></div>
      <div class="fld"><label for="r-desc">${F.video?"Description":"Caption"}</label><textarea id="r-desc">${esc(c.pre.desc)}</textarea></div>
      <div class="fld"><label for="r-script">Script</label><textarea id="r-script" rows="6" placeholder="What gets said on camera — the hook, the points, the closing line…">${esc(c.pre.script||"")}</textarea></div>
      <div class="fld"><label for="r-hashtags">Hashtags</label>
        <input id="r-hashtags" value="${esc(c.pre.hashtags)}" placeholder="#cuet #du"></div>
      ${picBox("r-ref","Comments & reference", c.pre.refNote, refImgs, "Any comments for the team — what to keep in mind, what the reference picture shows…")}
      ${useClaude?`<p class="hint" style="margin:8px 0 0">Claude polishes these at the final check.</p>`:""}`;
    const shootBody=live?`<p class="hint pre-note" style="margin:12px 0 10px">${slot?`Goes live <b>${esc(slot.label)}</b>.`:`Set the “Goes live on” date on the right.`} Plan what you'll say — it's live, so there's no edit afterwards.</p>
      <div class="fld"><label for="s-hook">Opening (first minute)</label><input id="s-hook" value="${esc(c.shoot.hook)}" placeholder="Who you are, what this session answers"></div>
      <div class="fld"><label for="s-points">Run of show — one point per line</label><textarea id="s-points" rows="5">${esc(c.shoot.points)}</textarea></div>
      <div class="grid2">
        <div class="fld" style="margin-bottom:0"><label for="s-cta">Closing / call to action</label><input id="s-cta" value="${esc(c.shoot.cta)}" placeholder="Join the next session 👇"></div>
        <div class="fld" style="margin-bottom:0"><label for="s-tips">Setup notes</label><input id="s-tips" value="${esc(c.shoot.tips)}" placeholder="e.g. mic, screen share, Q&A at the end"></div></div>`
    :`<p class="hint pre-note" style="margin:12px 0 10px">${slot?`Goes live <b>${esc(slot.label)}</b> — the posting slot. Shoot two days before so the edit has time.`
        :`Set the “Goes live on” date on the right to book a posting slot.`}</p>
      ${!isNew&&window.PIPE?`<div class="pp-row" style="margin-bottom:10px">
        <button class="btn sm" data-script data-w="1" ${sBusy?"disabled":""}>${sBusy?"Claude is writing…":"✍️ Draft hook & talking points"}</button>
        ${sData&&c.scriptApplied!==sData.at&&!shootEmpty?`<button class="btn sm pri" data-script-use data-w="1">Replace with Claude's new draft</button>`:""}
        <span class="hint">optional — a speaking plan, not a word-for-word script</span></div>`:""}
      <div class="fld"><label for="s-hook">Hook (first ${c.vtype==="long"?"10":"2"} seconds)</label><input id="s-hook" value="${esc(c.shoot.hook)}" placeholder="A question or a surprising fact"></div>
      <div class="fld"><label for="s-points">${c.vtype==="long"?"Outline — one point per line":"Talking points — one per line"}</label><textarea id="s-points" rows="4">${esc(c.shoot.points)}</textarea></div>
      <div class="grid2">
        <div class="fld" style="margin-bottom:0"><label for="s-cta">Closing line</label><input id="s-cta" value="${esc(c.shoot.cta)}" placeholder="Comment your doubt 👇"></div>
        <div class="fld" style="margin-bottom:0"><label for="s-tips">Shooting notes</label><input id="s-tips" value="${esc(c.shoot.tips)}" placeholder="e.g. show the form on screen"></div></div>`;
    // 🎬 the edited videos live in Post Production (to watch, download and post); the Edit step keeps making them
    const vid=(k,l)=>jobM[k]?`<div><div class="lbl">${l}</div><video controls playsinline preload="metadata" src="${esc(jobM[k])}"></video>
        <a class="pp-dl" href="${esc(jobM[k])}" download="final_${k}.mp4" target="_blank" rel="noopener">⬇ Download</a></div>`:"";
    const editedVids=claudeDone?`<div class="lbl" style="margin:0 0 6px">Edited video${jobM.yt&&jobM.ig?"s":""}</div><div class="pp-mini">${vid("yt","YouTube")}${vid("ig","Instagram")}</div>`
      :c.post.reel?`<p class="hint" style="margin:0 0 10px">Edited video: <b>${esc(c.post.reel.name||"your own edit")}</b> (from the Edit step).</p>`:"";
    const started=!!job;
    // 📝 what you already know about the edit, before Claude plans it (goes to Claude with the idea, shoot plan and files)
    const briefBlock=isNew?"":`<details class="block ebrief" ${started&&!c.editBrief?"":"open"}><summary><b>📝 Your edit brief</b> <span class="hint">— Claude reads this first, before it plans</span></summary>
        <p class="hint" style="margin:8px 0">Anything you already have in mind: a comment screenshot that must appear, a moment to cut, a scene idea, the mood, a reference video.
          Add the photos, videos and files right here. Claude also gets everything written on this card and its idea (every box, with its name) and the clean audio if there is one — and tells you if anything planned is missing from the video.</p>
        <textarea id="e-brief" rows="4" placeholder="e.g. Put the comment screenshot (attached) on screen when I read the question · keep the joke at 0:40 · end on the CUET form">${esc(c.editBrief||"")}</textarea>
        <div id="briefFiles" style="margin-top:8px"></div>
        ${started?`<p class="hint" style="margin:6px 0 0">Claude got this when the edit started. Changes now → say them in the chat.</p>`:""}</details>`;
    const editBody=useClaude?`<div style="height:12px"></div>${isNew?`<p class="hint pre-note">Create the card first.</p>`:briefBlock+`<div id="pipePanel"></div>`}
        <details class="manual" ${c.post.reel?"open":""}><summary>${claudeDone?"Use my own edit instead":c.post.reel?"Your own edit":"I edited it myself"}</summary>
          ${fileSlot("reel","Edited reel","video/*","Pick the final cut. Its name and size are noted on the card — the file itself stays on your computer.")}
          ${plats(c).includes("yt")&&c.vtype==="short"?fileSlot("thumb","Thumbnail (optional)","image/*","Optional for Shorts — YouTube picks a frame if you skip it."):""}</details>`
      :`<div style="height:12px"></div>${fileSlot("reel", c.vtype==="long"?"Edited video":"Edited reel","video/*","Pick the final cut from the editor. Its name and size are noted on the card — the file itself stays on your computer.")}
        ${needThumb?fileSlot("thumb","Thumbnail","image/*","Needed for long YouTube videos. A small preview is kept on the card."):
          plats(c).includes("yt")&&c.vtype==="short"?fileSlot("thumb","Thumbnail (optional)","image/*","Optional for Shorts — YouTube picks a frame if you skip it."):""}`;
    const DF=designOf(c), legacy=!DF.length&&c.post.reel?c.post.reel:null, dEd=canEdit();
    const dIcon=f=>/\.pdf$/i.test(f.name)?"📄":/\.zip$/i.test(f.name)?"🗜":"🖼";
    const designBody=`<div style="height:12px"></div><div class="dsn" data-dsn>
      <div class="dsn-h"><div class="lbl" style="margin:0">Image / slides</div>
        <span class="hint">${DF.length?`${DF.length} file${DF.length===1?"":"s"}, in the order they were added · kept at original quality`:"Finished posters or carousel slides, kept exactly as uploaded"}</span>
        ${DF.length>1?`<button type="button" class="btn sm" data-dsnall disabled>⬇ Download all</button>`:""}</div>
      ${legacy?`<div class="dsn-f legacy">${legacy.preview?`<img class="dsn-th" src="${legacy.preview}" alt="">`:`<span class="dsn-th">🖼</span>`}
          <div class="dsn-m"><div class="nm">${esc(legacy.name||"Earlier file")}</div><div class="sz">${mb(legacy.size)} · only a small preview was kept (before files were stored) — attach the original to download it</div></div>
          ${dEd?`<button type="button" class="btn sm" data-dsnlegacy data-w="1" title="Remove the old preview">Remove</button>`:""}</div>`:""}
      ${DF.length?`<div class="dsn-list">${DF.map((f,i)=>`<div class="dsn-f" data-dsnf="${esc(f.file)}">
          <span class="dsn-n">${i+1}</span>${/\.(png|jpe?g|webp)$/i.test(f.name)?`<img class="dsn-th" data-dsnimg alt="Preview of ${esc(f.name)}">`:`<span class="dsn-th">${dIcon(f)}</span>`}
          <div class="dsn-m"><div class="nm">${esc(f.name)}</div><div class="sz">${mb(f.size)}${f.w?` · ${f.w}×${f.h}`:""}</div></div>
          <a class="btn sm dsn-dl" data-dsndl aria-disabled="true" title="Save the original file">⬇ Download</a>
          ${dEd?`<button type="button" class="btn sm dsn-x" data-dsnx data-w="1" title="Remove ${esc(f.name)}" aria-label="Remove ${esc(f.name)}">×</button>`:""}</div>`).join("")}</div>`:""}
      ${dEd?`<div class="dsn-add"><label class="filebtn" data-w="1">📎 Attach files<input type="file" multiple hidden data-dsnin
          accept=".png,.jpg,.jpeg,.webp,.pdf,.zip,image/png,image/jpeg,image/webp,application/pdf,application/zip"></label>
        <span class="hint">PNG, JPG, WebP, PDF or ZIP — several at once for a carousel, or drop them here</span></div>`:""}
      <div class="hint" data-dsnst style="margin-top:6px"></div></div>`;
    const publishBody=`<div style="height:10px"></div>${live?"":editedVids}
      ${posts.length?`<div class="pub-list">${posts.map(x=>`<div class="pub-row"><span class="pub-pl">${x.pl}</span>
          <span class="badge ${x.status==="posted"?"good":"crit"}">${esc(x.status)}</span>
          ${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.url.replace(/^https?:\/\//,""))}</a>`:`<span class="hint">${esc(x.error||"")}</span>`}</div>`).join("")}</div>`:""}
      ${plats(c).map(pl=>`<div class="fld" style="margin-bottom:6px"><label>${esc(regLabel("platform",pl)||pl)} link</label>
        <input data-plink="${pl}" value="${esc(linkOf(c,pl))}" placeholder="https://…"></div>`).join("")}
      <p class="hint" style="margin:0">${lp?`<b style="color:var(--good)">Linked</b> to “${esc(lp.title)}” — its views, likes and watch time update every morning.`
        :c.post.postUrl?`Linked. The views, likes and watch time show up here after the next morning sync.`
        :useClaude?`Filled in by itself when Claude posts. Posted it yourself? Paste the link — the views and likes on this card come from it.`
        :live?`Paste the live link (or the recording once it ends) — the views and likes on this card come from it.`
        :`Paste the link once it's live — the views and likes on this card come from it.`}</p>
      ${lp?`<div class="lbl" style="margin:14px 0 6px">Performance · live from ${c.platform==="ig"?"Instagram":"YouTube"}</div>
        <div class="livegrid">
          <div><span class="lbl">Views</span><b>${fmt(lp.views)}</b></div><div><span class="lbl">Likes</span><b>${fmt(lp.likes)}</b></div>
          <div><span class="lbl">Comments</span><b>${fmt(lp.comments)}</b></div><div><span class="lbl">Shares</span><b>${fmt(lp.shares)}</b></div>
          ${F.video?`<div><span class="lbl">Avg watch</span><b>${mmss(lp.avg_view_s)}</b></div>
          <div><span class="lbl">Avg viewed</span><b>${lp.avg_view_pct!=null?Math.round(lp.avg_view_pct)+"%":"—"}</b></div>`:""}</div>
        <p class="hint" style="margin:10px 0 0">Updated ${esc(ago(lp.updated_at))}.${F.video?" YouTube figures settle 48–72 hours after publishing.":""}</p>`
      :c.stage==="published"?`<div class="lbl" style="margin:14px 0 6px">Performance · typed in</div>
        <div class="grid2">
          <div class="fld"><label for="m-views">Views</label><input id="m-views" type="number" value="${c.metrics?.views??""}"></div>
          <div class="fld"><label for="m-likes">Likes</label><input id="m-likes" type="number" value="${c.metrics?.likes??""}"></div></div>
        <div class="grid2">
          <div class="fld"><label for="m-comments">Comments</label><input id="m-comments" type="number" value="${c.metrics?.comments??""}"></div>
          <div class="fld"><label for="m-shares">Shares</label><input id="m-shares" type="number" value="${c.metrics?.shares??""}"></div></div>
        ${F.video?`<div class="grid2">
          <div class="fld"><label for="m-watch">Avg watch time</label><input id="m-watch" value="${esc(c.metrics?.watch??"")}" placeholder="0:24"></div>
          <div class="fld"><label for="m-ctr">Thumbnail CTR %${c.platform!=="yt"?" (YouTube only)":""}</label>
            <input id="m-ctr" type="number" step="0.1" value="${c.metrics?.ctr??""}" ${c.platform!=="yt"?"disabled":""}></div></div>`:""}
        <p class="hint" style="margin:0">${c.platform==="yt"?"Paste the YouTube link above and these fill in by themselves.":"Read these off Instagram once a week until it is connected."}</p>`:""}`;
    const STEPS=[
      { k:"copy", t:F.video?"Idea & copy":"Idea & caption", done:!copyMiss.length&&!!c.idea, body:copyBody,
        sum:(c.idea?`“${c.idea}”`:"the idea in one line")+(copyMiss.length?` · needs ${copyMiss.join(", ")}`:` · ${F.video?"title, description":"title, caption"}, hashtags`),
        chip:copyMiss.length?chip(copyMiss.length===3?"To write":"Needs "+copyMiss.length,"warn"):chip("Done","good") },
      live&&{ k:"shoot", t:"Plan the session", done:!!(c.shoot.points||c.shoot.hook), body:shootBody,
        sum:c.shoot.hook?`opening: “${c.shoot.hook}”`:"opening, run of show, closing",
        chip:(c.shoot.points||c.shoot.hook)?chip("Planned","good"):later("raw")?chip("Later"):chip("To plan","warn") },
      F.video&&!live&&{ k:"shoot", t:"Shoot", done:shot, body:shootBody,
        sum:shot?(c.shoot.hook?`hook: “${c.shoot.hook}”`:"shot"):c.shoot.hook?`hook: “${c.shoot.hook}”`:"hook, talking points, closing line",
        chip:shot?chip("Shot","good"):slot?chip("Shoot by "+dmy(due),due<today()?"crit":"warn"):chip("No slot yet") },
      F.video&&!live&&{ k:"raw", t:"Raw video", done:!!c.raw, body:rawBox(),
        sum:c.raw?(c.raw.kind==="file"?`${c.raw.name} · ${mb(c.raw.size)} in storage${c.raw.audio?" · audio ready":""}`:"a link to the footage"):"the footage before editing — a Drive / OneDrive link or the file",
        chip:c.raw?chip(c.raw.kind==="file"?"Uploaded":"Link","good"):later("raw")?chip("Later"):chip("Needed","crit") },
      F.video&&!live&&{ k:"edit", t:"Edit", done:editDone, body:editBody,
        sum:claudeDone?"edited by Claude":c.post.reel?`your own edit: ${c.post.reel.name}`:useClaude?"🤖 Claude edit, or upload your own edit":"the editor's final cut"+(needThumb?" + the thumbnail":""),
        chip:editDone?chip("Done","good"):useClaude&&job?`<span data-stp-pipe>${PIPE.badge(c.id)}</span>`:!c.raw&&useClaude?chip("Waiting for raw video"):later("edit")?chip("Later"):chip(needThumb&&edited?"Needs thumbnail":"Needed","crit") },
      !F.video&&{ k:"design", t:"Design", done:hasEditFile(c), body:designBody,
        sum:designOf(c).length?(designOf(c).length===1?designOf(c)[0].name:`${designOf(c).length} files`):c.post.reel?c.post.reel.name:"the finished image or carousel slides",
        chip:hasEditFile(c)?chip("Done","good"):later("design")?chip("Later"):chip("Needed","crit") },
      { k:"publish", t:live?"Go live":"Post Production", done:!linksMiss.length, body:publishBody,
        sum:lp?`${fmt(lp.views)} views · ${fmt(lp.likes)} likes`:c.post.postUrl?"linked":claudeDone&&!live?`edited video ready · ${plats(c).map(pl=>regLabel("platform",pl)||pl).join(" + ")} link once it's live`:`${plats(c).map(pl=>regLabel("platform",pl)||pl).join(" + ")} link once it's live`,
        chip:!linksMiss.length?chip(c.stage==="published"?"Live":"Linked","good"):later("publish")?chip("Later"):chip("Needed","crit") },
    ].filter(Boolean);
    const SO=STEPOPEN[c.id]||(STEPOPEN[c.id]={});
    const stepsHtml=STEPS.map((st,n)=>{ const now=!isNew&&CUR.includes(st.k), open=SO[st.k]!==undefined?SO[st.k]:(isNew?st.k==="copy":now);
      return `<details class="stp ${now?"now":""} ${st.done&&!now?"done":""}" data-step="${st.k}" ${open?"open":""}>
        <summary><span class="stp-n">${st.done&&!now?"✓":n+1}</span><b>${esc(st.t)}</b><span class="stp-sum">${esc(st.sum)}</span>${isNew?"":st.chip}<span class="stp-chev"></span></summary>
        <div class="stp-b">${st.body}</div></details>`; }).join("");
    // the checklist: what each stage needs, in order — the one blocking the next move in red
    const blockTxt=nextOk.ok?"":String(nextOk.msg||"").toLowerCase();
    const CK=[[F.video?"Title, description, hashtags":"Title, caption, hashtags", !copyMiss.length, /title|description|hashtag/.test(blockTxt)],
      live&&["Session plan", !!(c.shoot.points||c.shoot.hook), false],
      F.video&&!live&&["Shot", shot, false], F.video&&!live&&["Raw video", !!c.raw, false],
      !live&&[F.video?"Edited video":"Finished design", edited, /edited|design/.test(blockTxt)],
      needThumb&&["Thumbnail", !!c.post.thumb, /thumbnail/.test(blockTxt)],
      ...plats(c).map(pl=>[`${regLabel("platform",pl)||pl} link`, !!linkOf(c,pl), /link/.test(blockTxt)])].filter(Boolean);
    const kv=(k,v)=>`<div class="kv"><span>${k}</span><span>${v}</span></div>`;
    const sideHtml=`<aside class="cv-side">
      ${isNew?"":`<div class="sbox"><h5>Status</h5>
        <div class="stat"><span class="stat-cur">${esc(VS[vIdx].label)}</span>${useClaude?PIPE.badge(c.id):""}</div>
        <div class="row stat-move" data-w="1">
          ${vIdx>0?`<button class="btn sm" data-move="${VS[vIdx-1].id}">← ${VS[vIdx-1].label}</button>`:""}
          ${nextSt?`<button class="btn sm pri" data-move="${nextSt.id}" ${nextOk.ok?"":"disabled"}>${nextSt.label} →</button>`:""}</div>
        ${nextSt&&!nextOk.ok?`<div class="stat-miss"><b>Before “${esc(nextSt.label)}”:</b> ${esc(nextOk.msg)}</div>`:""}
        <p class="hint" style="margin:8px 0 0">Or drag the card on the board.</p>
        ${canDeleteCards()?`<button class="btn sm danger" id="delCard" data-w="1" style="margin-top:10px">🗑 Delete card</button>
          <p class="hint" style="margin:4px 0 0">Goes to the Recycle bin for ${BIN_DAYS} days — restore it from the board.</p>`:""}</div>`}
      <div class="sbox"><h5>Details</h5>
        <div class="fld"><label>Post on</label>${platPicker("c-platform",plats(c),F)}</div>
        <div class="fld" ${vtypeOptions(plats(c),F).length<2?"hidden":""}><label for="c-vtype">${F.video?"Video type":"Format"}</label>
          ${vtypeSelect("c-vtype",c.vtype,plats(c),F)}</div>
        ${(()=>{ /* ✂️ who edits it and by when (it lands on the editing board), then 📤 when it goes live and who posts it */
          const who=(id,sel)=>`<select id="${sel}" ${canEdit()?"":"disabled"}><option value="">— nobody yet —</option>${TEAM_.map(p=>`<option value="${esc(p.id)}" ${p.id===id?"selected":""}>${esc(p.name)}</option>`).join("")}</select>`;
          return `<div class="fld"><label>✂️ Edited by</label><div class="grid2">
              <div class="fld"><label for="c-editdate">Date</label><input id="c-editdate" type="date" value="${esc(c.editDate||"")}"></div>
              <div class="fld"><label for="c-editor">Editor</label>${who(c.editorId||"","c-editor")}</div></div>
              ${c.editedAt?`<p class="hint" style="margin:2px 0 0">✅ Marked edited ${esc(dmy(c.editedAt))}${c.editedBy?` by ${esc(c.editedBy)}`:""}${c.editedLink?` · <a href="${esc(c.editedLink)}" target="_blank" rel="noopener">edited video ↗</a>`:""}</p>`
                :c.editorId&&c.editDate?`<p class="hint" style="margin:2px 0 0">On the editing board for ${esc(dmy(c.editDate))}.</p>`:""}</div>
            <div class="fld"><label>📤 Goes live on</label><div class="grid2">
              <div class="fld"><label for="c-sched">Date</label><input id="c-sched" type="date" value="${c.scheduled||""}"></div>
              <div class="fld"><label for="c-time">At</label><input id="c-time" type="time" value="${esc(c.time||slotPlan(c.platform).time)}"></div></div>
              <div class="fld"><label for="c-poster">Posted by</label>${who(c.posterId||(!c.editorId&&!c.posterId?(asg[0]||""):""),"c-poster")}</div></div>
            <p class="hint" style="margin:0 0 8px">The editor and the person posting each get an email, a 🔔 and a Slack message (if they use the same email there) when you save.</p>`; })()}
        <div class="kvs">${kv("Type",esc(F.icon+" "+F.name))}
          ${F.video&&!live&&slot&&!shot?kv("Shoot by",`<b style="color:${due<today()?"var(--crit)":"inherit"}">${esc(dow(due).slice(0,3))} ${esc(dmy(due))}</b>`):""}
          ${srcIdea?kv("From idea",`<button type="button" class="linkbtn" data-openidea>${esc(String(srcIdea.idea||"the idea").slice(0,40))} ↗</button>`):""}
          ${c.acceptedOn?kv("Accepted",esc(dmy(c.acceptedOn))):""}</div></div>
      ${isNew?"":`<div class="sbox ck-box"><h5>Checklist</h5><ul class="cvck">${CK.map(([l,ok,bl])=>`<li class="${ok?"ok":bl?"bl":""}"><span class="i">${ok?"✓":"○"}</span>${esc(l)}</li>`).join("")}</ul></div>`}
    </aside>`;

    openDrawer(`
    <div class="dr-h"><div style="min-width:0;flex:1"><div class="lbl">${esc(F.icon+" "+F.name)} · ${VS[vIdx].label}${srcIdea?" · from Ideation":""}</div>
      <h3 style="margin-top:4px">${isNew?"New card":esc(c.pre.title||c.idea)}</h3>
      ${isNew?"":`<div class="stgs">${VS.map((st,k)=>`<span class="stg ${k<vIdx?"done":k===vIdx?"now":""}"><i>${k<vIdx?"✓":k+1}</i>${st.label}</span>`).join("")}</div>`}</div>
      <button class="btn sm" id="xClose">Close</button></div>
    <div class="cv"><div class="cv-main">${stepsHtml}${pubLinkHtml(c)}${isNew?"":`<div data-cmthost></div>`}</div>${sideHtml}</div>
    <div class="row dr-foot">
      <button class="btn pri" id="saveCard" data-w="1">${isNew?"Create card":"Save changes"}</button>
      <button class="btn" id="xClose2">${canEdit()?"Cancel":"Close"}</button>
      <span id="dirtyDot" class="dirty" ${dirty?"":"hidden"}>● Unsaved changes</span></div>`,true,"card:"+(isNew?"new":c.id));
    // remember which steps are open / folded while the card is open
    $("#drawer").querySelectorAll("details.stp").forEach(d=>d.addEventListener("toggle",()=>{ SO[d.dataset.step]=d.open; }));
    const oi=$("#drawer").querySelector("[data-openidea]");
    if(oi&&srcIdea) oi.onclick=()=>{ if(CLOSE_GUARD && !CLOSE_GUARD()) return; openIdea(srcIdea.id); };
    // a Claude check waiting: bring its step into view once
    if(reviewing&&useClaude&&!scrolledToReview){ scrolledToReview=true; setTimeout(()=>{ const e=$("#drawer").querySelector('[data-step="edit"]'); if(e) e.scrollIntoView({block:"start"}); },80); }

    const read=()=>{
      c.idea=$("#c-idea").value.trim(); c.platforms=readPlats("c-platform",plats(c)); c.platform=c.platforms[0];
      c.vtype=readReg("vtype","c-vtype",c.vtype)||"short";
      if(both(c) && c.vtype==="reel") c.vtype="short";   // one vertical video for both
      c.scheduled=$("#c-sched").value||null; c.time=$("#c-time").value||null;
      { const ed=$("#c-editor"), po=$("#c-poster"), edd=$("#c-editdate");
        const nm=id=>(TEAM_.find(p=>p.id===id)||{}).name||"";
        const before=[c.editorId||"", c.editDate||""].join("|");
        if(ed){ c.editorId=ed.value; c.editor=nm(ed.value); }
        if(po){ c.posterId=po.value; c.poster=nm(po.value); }
        if(edd) c.editDate=edd.value||"";
        if(c.editedAt && [c.editorId||"", c.editDate||""].join("|")!==before){ delete c.editedAt; delete c.editedBy; }   // a new edit date / editor puts it back on the board
        // the card's people are now the editor and the person posting it
        if(ed||po){ asg.length=0; [c.editorId,c.posterId].forEach(id=>{ if(id && !asg.includes(id)) asg.push(id); }); } }
      if(TEAM_.length){ c.ownerIds=asg.slice(); c.ownerId=asg[0]||""; c.owner=asg.map(id=>(TEAM_.find(p=>p.id===id)||{}).name).filter(Boolean).join(", "); }
      c.pre.title=$("#r-title").value.trim();   // research fields are off the card for now: what's stored stays
      c.pre.desc=$("#r-desc").value.trim(); c.pre.hashtags=$("#r-hashtags").value.trim();
      { const sc=$("#r-script"); if(sc) c.pre.script=sc.value.trim(); }
      c.pre.refNote=$("#r-ref").value.trim(); c.pre.refImgs=refImgs.slice();
      c.post = c.post || {}; c.post.links = c.post.links && typeof c.post.links==="object" ? c.post.links : {};   // a brand-new card has none yet
      $("#drawer").querySelectorAll("[data-plink]").forEach(e=>{ c.post.links[e.dataset.plink]=e.value.trim(); });
      c.post.postUrl=c.post.links[c.platform]||Object.values(c.post.links).find(Boolean)||"";
      if($("#e-brief")) c.editBrief=$("#e-brief").value.trim();
      if($("#s-hook")) c.shoot={ hook:$("#s-hook").value.trim(), points:$("#s-points").value.trim(), cta:$("#s-cta").value.trim(), tips:$("#s-tips").value.trim() };
      const ru=$("#raw-url"); if(ru){ const u=ru.value.trim(); c.raw = u ? { kind:"link", url:u } : (c.raw && c.raw.kind==="file" ? c.raw : null); }
      if(c.stage==="published" && $("#m-views")){ const n=s=>{const e=$(s); return !e||e.value===""?null:Number(e.value);};
        c.metrics={ views:n("#m-views"), likes:n("#m-likes"), comments:n("#m-comments"),
          shares:n("#m-shares"), watch:($("#m-watch")&&$("#m-watch").value.trim())||null, ctr:n("#m-ctr") }; }
    };
    const persist=()=>{ if(!CARDS.find(x=>x.id===c.id)) CARDS.push(c); };

    $("#xClose").onclick=$("#xClose2").onclick=()=>closeDrawer();
    wirePicBox($("#drawer"), "r-ref", refImgs, markDirty, { card:c });   // 📎 originals, each with a ⬇ Download
    // typing anywhere in the card (not in the Claude panel) = unsaved changes; closing asks first
    $("#drawer").oninput=$("#drawer").onchange=e=>{ if(!e.target.closest("#pipePanel,[data-cmthost]")) markDirty(); };

    CLOSE_GUARD=()=>{ if(!dirty || !canEdit()) return true;
      if(!confirm("Discard your unsaved changes to this card?")) return false;
      restore(opened); return true; };
    const rb=$("#drawer").querySelector("[data-research]");
    if(rb) rb.onclick=async()=>{ read(); persist(); if(save()){ dirty=false; opened=snap(); }
      rb.disabled=true; rb.textContent="Asking vidIQ…";
      try{ await PIPE.research(c,{ idea:x=>x.ideaId?IDEAS.find(i=>i.id===x.ideaId):null }); }
      catch(e){ toast(e.message); rb.disabled=false; rb.textContent="🔎 Fill with vidIQ"; } };
    const sb=$("#drawer").querySelector("[data-script]");
    if(sb) sb.onclick=async()=>{ read(); persist(); if(save()){ dirty=false; opened=snap(); }
      sb.disabled=true; sb.textContent="Claude is writing…";
      try{ await PIPE.script(c,{ idea:x=>x.ideaId?IDEAS.find(i=>i.id===x.ideaId):null }); }
      catch(e){ toast(e.message); sb.disabled=false; sb.textContent="✍️ Draft hook & talking points"; } };
    const su=$("#drawer").querySelector("[data-script-use]");
    if(su) su.onclick=()=>{ read(); applyScript(c,sjob.script); dirty=true; draw(c.pre.keywords); toast("Claude's draft is in — press Save to keep it"); };
    $("#drawer").querySelectorAll("[data-rs-title]").forEach(b=>b.onclick=()=>{ read(); c.pre.title=b.dataset.rsTitle;
      dirty=true; draw(c.pre.keywords); toast("Title filled in — press Save to keep it"); });
    // Raw video box: switch link / upload, and upload the file to the video storage
    $("#drawer").querySelectorAll("[data-rawmode]").forEach(b=>b.onclick=()=>{ read(); RAWMODE[c.id]=b.dataset.rawmode; draw(c.pre.keywords); });
    const keepRaw=up=>{ read(); persist(); c.raw=Object.assign({ kind:"file" }, up, { at:today(), by:meName() }); RAWMODE[c.id]="file";
      if(save()){ dirty=false; opened=snap(); } draw(c.pre.keywords); toast("Raw video uploaded"); };
    // 🎵 the raw video's sound as a WAV, kept next to it (from the picked file, or the stored video)
    const getAudio=async src=>{
      if(AUDIOJOB[c.id]) return; const id=c.id;
      const step=m=>{ AUDIOJOB[id]=m; const el=$("#drawer").querySelector(".rawaudio .hint"); if(el && OPEN && OPEN.id===id){ el.textContent=m;
        if(!(el.previousElementSibling&&el.previousElementSibling.classList.contains("aspin"))) el.insertAdjacentHTML("beforebegin",'<span class="aspin"></span>'); } };
      try{ step("Starting…");
        if(!src){ const l=await PIPE.rawLinks(id); if(!l.video) throw new Error("The video isn't in storage any more"); src=l.video; }
        const a=await PIPE.makeAudio(id, src, step);
        const card=CARDS.find(x=>x.id===id); if(card&&card.raw){ card.raw.audio=a; save(); }
        delete RAWLINKS[id]; delete AUDIOJOB[id]; toast("Audio ready (WAV)"); }
      catch(e){ delete AUDIOJOB[id]; toast("Audio: "+e.message); }
      if(OPEN && OPEN.id===id){ if(dirty) read(); draw(c.pre.keywords); } };
    const ga=$("#drawer").querySelector("[data-getaudio]"); if(ga) ga.onclick=()=>getAudio(null);
    // play / download links for the stored audio (short-lived, fetched when the card opens)
    const ap=$("#drawer").querySelector("[data-rawaudio-play]");
    const base=(c.pre.title||c.idea||"raw").replace(/[^\w\- ]+/g,"").trim().slice(0,60)||"raw";
    const ready=(el,which)=>{ const ld=$("#drawer").querySelector(`[data-aload="${which}"]`);
      el.onloadedmetadata=()=>{ el.hidden=false; if(ld) ld.remove(); };
      el.onerror=()=>{ if(!ld) return; ld.classList.add("bad"); ld.querySelector("[data-aload-t]").innerHTML=`Couldn't load the audio. <button type="button" class="linkbtn" data-aretry>Try again</button>`;
        ld.querySelector("[data-aretry]").onclick=()=>{ delete RAWLINKS[c.id]; draw(c.pre.keywords); }; }; };
    if(ap && window.PIPE){ const fill=l=>{ if(!l) return;
        if(l.audio){ ready(ap,"audio"); ap.src=l.audio;
          const dl=$("#drawer").querySelector("[data-rawaudio-dl]"); if(dl){ dl.href=l.audio; dl.hidden=false; dl.setAttribute("download", base+" audio.wav"); } }
        const cp=$("#drawer").querySelector("[data-rawclean-play]"), cd=$("#drawer").querySelector("[data-rawclean-dl]");
        if(l.clean && cp){ ready(cp,"clean"); cp.src=l.clean; } if(l.clean && cd){ cd.href=l.clean; cd.hidden=false; cd.setAttribute("download", base+" clean"+((c.raw&&c.raw.clean&&c.raw.clean.file.match(/\.\w+$/))||[".wav"])[0]); } };
      const cached=RAWLINKS[c.id]; if(cached && Date.now()-cached.at<3e6) fill(cached.data);
      else PIPE.rawLinks(c.id).then(d=>{ if(!(c.raw&&c.raw.audio&&!d.audio)) RAWLINKS[c.id]={ at:Date.now(), data:d }; fill(d);
          if(!d.audio){ const ld=$("#drawer").querySelector('[data-aload="audio"]'); if(ld){ ld.classList.add("bad"); ld.querySelector("[data-aload-t]").textContent="The audio file is missing from storage — upload the video again to make it."; } } })
        .catch(e=>{ $("#drawer").querySelectorAll("[data-aload]").forEach(ld=>{ ld.classList.add("bad"); ld.querySelector("[data-aload-t]").textContent="Couldn't load the audio: "+e.message; }); }); }
    // ✨ Adobe Podcast, one click each way: download the WAV + open Enhance Speech; upload the cleaned file back
    const adb=$("#drawer").querySelector("[data-adobe]");
    if(adb) adb.onclick=async()=>{
      if(!c.raw||!c.raw.audio){ toast("Make the audio first (Get the audio above)"); return; }
      const tab=window.open("https://podcast.adobe.com/enhance","_blank");   // opened straight away so the browser doesn't block it
      try{ adb.disabled=true; adb.textContent="Downloading the WAV…";
        let l=await PIPE.rawLinks(c.id);   // always fresh: an older list may not have the audio in it yet
        if(!l.audio){   // the WAV isn't in storage (yet): make it again from the stored video, then carry on
          if(!l.video) throw new Error("the video isn't in storage any more — upload it again");
          adb.textContent="Making the WAV…";
          const a=await PIPE.makeAudio(c.id, l.video, m=>{ adb.textContent=m; });
          const card=CARDS.find(x=>x.id===c.id); if(card&&card.raw){ card.raw.audio=a; save(); }
          l=await PIPE.rawLinks(c.id); if(!l.audio) throw new Error("the WAV still isn't in storage");
        }
        delete RAWLINKS[c.id];
        const r=await fetch(l.audio); if(!r.ok) throw new Error("storage answered "+r.status);
        const blob=await r.blob(), head=new Uint8Array(await blob.slice(0,4).arrayBuffer());
        if(blob.size<1000 || String.fromCharCode(...head)!=="RIFF") throw new Error(`that wasn't a WAV (${blob.size} bytes) — press the button again`);
        const u=URL.createObjectURL(blob), a=document.createElement("a");
        a.href=u; a.download=base+" audio.wav"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),60000);
        toast("WAV downloaded — drop it into Adobe Podcast, then upload the result here"); }
      catch(e){ toast("Couldn't download the WAV: "+e.message); if(tab) tab.close(); }
      adb.disabled=false; adb.textContent="1 · Clean in Adobe Podcast ↗"; };
    const isAudio=f=>/^audio\//.test(f.type)||/\.(wav|mp3|m4a|aac|flac|ogg)$/i.test(f.name);
    const isVideo=f=>/^video\//.test(f.type)||/\.(mp4|mov|m4v|mkv)$/i.test(f.name);
    $("#drawer").querySelectorAll("[data-rawcleanfile]").forEach(inp=>inp.onchange=()=>{ if(inp.files[0]) cleanUpload(inp.files[0]); });
    const cleanUpload=async f=>{ const id=c.id;
      if(!isAudio(f)){ toast(isVideo(f)?"That's a video — drop it on the Raw video box":"Pick an audio file (.wav / .mp3 / .m4a)"); return; }
      const step=m=>{ CLEANJOB[id]=m; const el=$("#drawer").querySelector(".rawclean .hint"); if(el&&OPEN&&OPEN.id===id) el.textContent=m; };
      try{ step("Uploading…"); const up=await PIPE.uploadClean(id, f, pc=>step("Uploading… "+pc+"%"));
        const card=CARDS.find(x=>x.id===id); if(card&&card.raw){ card.raw.clean=Object.assign(up,{ at:today(), by:meName() }); save(); }
        delete RAWLINKS[id]; toast("Cleaned audio saved — Claude's edit will use it"); }
      catch(e){ toast("Upload didn't work: "+e.message); }
      delete CLEANJOB[id]; if(OPEN&&OPEN.id===id){ if(dirty) read(); draw(c.pre.keywords); } };
    const cdel=$("#drawer").querySelector("[data-rawcleandel]");
    if(cdel) cdel.onclick=async()=>{
      if(!confirm("Delete the cleaned audio from storage? Claude's edit goes back to the camera sound.")) return;
      try{ const r=await PIPE.deleteClean(c.id);
        if(r.still_there&&r.still_there.length){ toast("Storage still has: "+r.still_there.join(", ")+" — try again"); return; }
        read(); delete c.raw.clean; delete RAWLINKS[c.id]; if(save()){ dirty=false; opened=snap(); }
        toast("Cleaned audio deleted from storage (checked)"); draw(c.pre.keywords); }
      catch(e){ toast("Couldn't delete: "+e.message); } };
    // 🗑 Delete: the raw video + its audio go to the bin for an hour (still in storage, restorable), then leave storage for good
    const rdel=$("#drawer").querySelector("[data-rawdel]");
    if(rdel) rdel.onclick=async()=>{
      if(!confirm("Delete the raw video"+(c.raw&&c.raw.audio?" and its audio":"")+"?\n\nIt goes to the bin: you can restore it for 1 hour, then it's deleted from storage for good.")) return;
      rdel.disabled=true; rdel.textContent="Deleting…";
      try{ const r=await PIPE.binRaw(c.id);
        read(); c.rawBin=r.due?{ raw:c.raw, due:r.due, by:meName(), at:new Date().toISOString() }:null; c.raw=null; RAWMODE[c.id]="file"; delete RAWLINKS[c.id];
        if(save()){ dirty=false; opened=snap(); }
        toast(r.due?"Moved to the bin — restore it within the hour":"Nothing was in storage — removed from the card"); draw(c.pre.keywords); }
      catch(e){ toast("Couldn't delete: "+e.message); rdel.disabled=false; rdel.textContent="Delete"; } };
    const rres=$("#drawer").querySelector("[data-rawrestore]");
    if(rres) rres.onclick=async()=>{
      rres.disabled=true; rres.textContent="Restoring…";
      try{ await PIPE.restoreRaw(c.id);
        read(); c.raw=c.rawBin.raw; delete c.rawBin; RAWMODE[c.id]="file"; delete RAWLINKS[c.id];
        if(save()){ dirty=false; opened=snap(); } toast("Raw video restored ✓"); draw(c.pre.keywords); }
      catch(e){ toast(e.message); if(/too late/i.test(e.message)){ read(); delete c.rawBin; if(save()){ dirty=false; opened=snap(); } draw(c.pre.keywords); }
        else { rres.disabled=false; rres.textContent="↩ Restore"; } } };
    // a new raw video while one is in the bin: the bin is emptied for good (the server does it before the upload)
    const binOk=()=>{ if(!(c.rawBin&&new Date(c.rawBin.due)>Date.now())) return true;
      return confirm("The deleted video in the bin will be removed from storage for good now. Upload the new one?"); };
    const binDone=()=>{ const card=CARDS.find(x=>x.id===c.id); if(card) delete card.rawBin; delete c.rawBin; };
    // ▶ watch the raw video: the stored file, or the pasted link (Drive's player / a new tab for OneDrive)
    $("#drawer").querySelectorAll("[data-rawwatch]").forEach(b=>b.onclick=async()=>{
      const title=c.pre.title||c.idea||"Raw video", ru=$("#raw-url");
      if(ru){ const w=watchOf(ru.value.trim()); if(!w){ toast("Paste a full link (https://…)"); return; } watchVideo(Object.assign({ open: ru.value.trim() }, w), title); return; }
      try{ b.disabled=true; const l=await PIPE.rawLinks(c.id); b.disabled=false;
        if(!l.video){ toast("The video isn't in storage any more"); return; } watchVideo({ video:l.video }, title); }
      catch(e){ b.disabled=false; toast("Couldn't open the video: "+e.message); } });
    // ⬇ copy the video behind the link into storage (a folder: pick which video), then make its audio
    const impSt=m=>{ const id=c.id; IMPORTJOB[id]=Object.assign(IMPORTJOB[id]||{}, typeof m==="string"?{ msg:m }:m);
      if(OPEN&&OPEN.id===id){ const el=$("#drawer").querySelector("[data-rawimp-st]"); if(el) el.textContent=IMPORTJOB[id].msg;
        const bar=$("#drawer").querySelector("[data-rawimpbar]"); if(bar&&IMPORTJOB[id].pc!=null){ bar.hidden=false; bar.firstChild.style.width=IMPORTJOB[id].pc+"%"; } } };
    const redraw=()=>{ if(OPEN&&OPEN.id===c.id){ if(dirty) read(); draw(c.pre.keywords); } };
    const runImport=async(f, link)=>{ const id=c.id;
      IMPORTJOB[id]={ msg:"Starting the copy of "+f.name+"…", pc:0 }; redraw();
      try{ const up=await PIPE.importLink(id, f.pick, (done,size)=>impSt({ pc:Math.floor(done/size*100), msg:`Copying ${f.name}… ${Math.floor(done/size*100)}% (${mb(done)} of ${mb(size)})` }), ()=>IMPORTJOB[id]&&IMPORTJOB[id].stop);
        delete IMPORTJOB[id]; delete RAWLINKS[id]; { const cd=CARDS.find(x=>x.id===id); if(cd) delete cd.rawBin; if(c.id===id) delete c.rawBin; }
        if(OPEN&&OPEN.id===id){ keepRaw(Object.assign(up,{ link })); getAudio(null); }
        else { const card=CARDS.find(x=>x.id===id); if(card){ card.raw=Object.assign({ kind:"file" }, up, { link, at:today(), by:meName() }); RAWMODE[id]="file"; save(); } }
        toast("Video copied into storage ✓"); }
      catch(e){ delete IMPORTJOB[id]; toast("Copy didn't work: "+e.message); redraw(); } };
    const imp=$("#drawer").querySelector("[data-rawimport]");
    if(imp) imp.onclick=async()=>{ const link=$("#raw-url").value.trim(); if(!binOk()) return;
      read(); persist(); if(save()){ dirty=false; opened=snap(); }   // keep the link on the card either way
      IMPORTJOB[c.id]={ msg:"Looking at the link…" }; redraw();
      try{ const files=await PIPE.linkFiles(c.id, link);
        if(files.length===1) return runImport(files[0], link);
        IMPORTJOB[c.id]={ msg:`This folder has ${files.length} videos — pick the raw one:`, files, link }; redraw(); }
      catch(e){ delete IMPORTJOB[c.id]; toast(e.message); redraw(); } };
    $("#drawer").querySelectorAll("[data-rawpick]").forEach(b=>b.onclick=()=>{ const j=IMPORTJOB[c.id]; if(j&&j.files) runImport(j.files[+b.dataset.rawpick], j.link); });
    const impStop=$("#drawer").querySelector("[data-rawimpstop]");
    if(impStop) impStop.onclick=()=>{ const j=IMPORTJOB[c.id]; if(!j) return;
      if(j.files){ delete IMPORTJOB[c.id]; redraw(); return; }
      j.stop=true; impSt("Stopping after this piece…"); };
    // the Watch / Copy buttons switch on as soon as a link is typed
    const ruIn=$("#raw-url");
    if(ruIn) ruIn.addEventListener("input",()=>{ const ok=/^https?:\/\//i.test(ruIn.value.trim());
      $("#drawer").querySelectorAll("[data-rawwatch],[data-rawimport]").forEach(b=>b.disabled=!ok); });
    const rawUpload=async f=>{
      if(!window.PIPE || PIPE.mode()==="off"){ toast("Uploading needs the video storage set up first — paste a link for now"); return; }
      if(!(/^video\//.test(f.type) || /\.(mp4|mov|m4v|mkv)$/i.test(f.name))){ toast("Pick a video file (.mp4 / .mov)"); return; }
      if(!binOk()) return;
      const st=$("#drawer").querySelector("[data-rawup]"), bar=$("#drawer").querySelector("[data-rawbar]");
      if(bar) bar.hidden=false; if(st) st.textContent="Getting an upload link…";
      try{ const up=await PIPE.uploadRaw(c.id, f, pc=>{ if(bar) bar.firstChild.style.width=pc+"%"; if(st) st.textContent=`Uploading ${f.name}… ${pc}%`; });
        delete RAWLINKS[c.id]; binDone(); keepRaw(up); getAudio(f); }
      catch(e){ if(st) st.textContent=e.message; if(bar) bar.hidden=true; toast("Upload didn't work: "+e.message); } };
    $("#drawer").querySelectorAll("[data-rawfile]").forEach(inp=>inp.onchange=()=>{ if(inp.files[0]) rawUpload(inp.files[0]); });
    // 🖼 Design files: attach (several at once, kept in that order), download one or all, remove
    { const box=$("#drawer").querySelector("[data-dsn]");
      if(box){ const st=box.querySelector("[data-dsnst]"), say=m=>{ if(st) st.textContent=m; };
        const OKF=/\.(png|jpe?g|webp|pdf|zip)$/i;
        const sizeOf=f=>/^image\//.test(f.type)||/\.(png|jpe?g|webp)$/i.test(f.name) ? new Promise(ok=>{ const u=URL.createObjectURL(f), im=new Image();
          im.onload=()=>{ ok({ w:im.naturalWidth, h:im.naturalHeight }); URL.revokeObjectURL(u); }; im.onerror=()=>{ ok({}); URL.revokeObjectURL(u); }; im.src=u; }) : Promise.resolve({});
        const addDesign=async files=>{
          if(!canEdit()) return;
          if(!window.PIPE || PIPE.mode()==="off"){ toast("Attaching files needs the file storage set up first"); return; }
          const all=[...files], list=all.filter(f=>OKF.test(f.name)), skip=all.length-list.length;
          if(!list.length){ toast("Attach PNG, JPG, WebP, PDF or ZIP files"); return; }
          if(skip) toast(`${skip} file${skip===1?" isn't":"s aren't"} a PNG, JPG, WebP, PDF or ZIP — skipped`);
          box.classList.add("busy"); const added=[]; let err=null;
          for(let i=0;i<list.length;i++){ const f=list[i];   // one by one, so they stay in the order they were picked
            try{ const dim=await sizeOf(f);
              const up=await PIPE.designUpload(c.id, f, pc=>say(`Uploading ${i+1} of ${list.length}: ${f.name} — ${pc}%`));
              added.push(Object.assign({ file:up.file, name:f.name, size:f.size, type:f.type||"", at:new Date().toISOString(), by:meName() }, dim.w?{ w:dim.w, h:dim.h }:{})); }
            catch(e){ err=e; break; } }
          box.classList.remove("busy");
          if(added.length){ read(); persist(); c.post.files=designOf(c).concat(added); delete DLINKS[c.id];
            if(save()){ dirty=false; opened=snap(); } draw(c.pre.keywords); }
          if(err) toast(`${added.length?added.length+" attached, then: ":""}Upload didn't work: ${err.message}`);
          else toast(`${added.length} file${added.length===1?"":"s"} attached at original quality`); };
        const inp=box.querySelector("[data-dsnin]"); if(inp) inp.onchange=()=>{ const fs=[...inp.files]; inp.value=""; if(fs.length) addDesign(fs); };
        if(canEdit()){ const hasF=e=>[...(e.dataTransfer&&e.dataTransfer.types||[])].includes("Files");
          box.addEventListener("dragover",e=>{ if(!hasF(e)) return; e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect="copy"; box.classList.add("dropon"); });
          box.addEventListener("dragleave",e=>{ if(!box.contains(e.relatedTarget)) box.classList.remove("dropon"); });
          box.addEventListener("drop",e=>{ if(!hasF(e)) return; e.preventDefault(); e.stopPropagation(); box.classList.remove("dropon"); addDesign(e.dataTransfer.files); }); }
        box.querySelectorAll("[data-dsnx]").forEach(b=>b.onclick=async()=>{ const file=b.closest("[data-dsnf]").dataset.dsnf, f=designOf(c).find(x=>x.file===file); if(!f) return;
          if(!confirm(`Remove “${f.name}” from this card? The file is deleted from storage.`)) return;
          b.disabled=true; try{ await PIPE.designDelete(c.id, file); }catch(e){ b.disabled=false; toast("Couldn't remove it: "+e.message); return; }
          read(); persist(); c.post.files=designOf(c).filter(x=>x.file!==file); if(save()){ dirty=false; opened=snap(); } draw(c.pre.keywords); toast(`${f.name} removed`); });
        const lg=box.querySelector("[data-dsnlegacy]"); if(lg) lg.onclick=()=>{ read(); persist(); c.post.reel=null; if(save()){ dirty=false; opened=snap(); } draw(c.pre.keywords); };
        // links (they last a few hours): the preview shows the original file, Download saves it under its own name
        const DF=designOf(c);
        if(DF.length){ if(!window.PIPE || PIPE.mode()==="off") say("Downloads need the file storage set up.");
          else designLinks(c).then(L=>{ if(!box.isConnected) return;
            box.querySelectorAll("[data-dsnf]").forEach(row=>{ const l=L[row.dataset.dsnf]; if(!l) return;
              const im=row.querySelector("[data-dsnimg]"); if(im) im.src=l.view;
              const a=row.querySelector("[data-dsndl]"); a.href=l.dl; a.removeAttribute("aria-disabled"); });
            const all=box.querySelector("[data-dsnall]"); if(all){ all.disabled=false;
              all.onclick=async()=>{ all.disabled=true; const rows=[...box.querySelectorAll("[data-dsndl][href]")];
                for(const a of rows){ a.click(); await new Promise(ok=>setTimeout(ok,700)); }   // one after another; the browser may ask once to allow several downloads
                all.disabled=false; toast(`${rows.length} files downloading`); }; } })
            .catch(e=>say("Couldn't get the download links: "+e.message)); } } }
    // a drop target: lights up while a file is over it (only the innermost box — Clean the voice sits inside Raw video)
    const dropZone=(el,take)=>{ if(!el || !canEdit()) return;
      const files=e=>[...(e.dataTransfer&&e.dataTransfer.types||[])].includes("Files");
      el.addEventListener("dragover",e=>{ if(!files(e)) return; e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect="copy";
        el.classList.add("dropon"); clearTimeout(el._dt); el._dt=setTimeout(()=>el.classList.remove("dropon"),160); });
      el.addEventListener("drop",e=>{ if(!files(e)) return; e.preventDefault(); e.stopPropagation(); el.classList.remove("dropon");
        const f=(e.dataTransfer.files||[])[0]; if(f) take(f); }); };
    // the cleaned audio: on the Clean the voice box (needs the raw video's audio first)
    dropZone($("#drawer").querySelector(".rawclean"), f=>cleanUpload(f));
    // the raw video: anywhere on the Raw video box (link or upload mode) while there's none
    dropZone($("#drawer").querySelector(".rawbox"), f=>{
      if(isAudio(f)){ toast(c.raw?"Drop the cleaned audio on “Clean the voice”":"Add the raw video first — then drop the cleaned audio on “Clean the voice”"); return; }
      if(!isVideo(f)){ toast("Drop a video file (.mp4 / .mov)"); return; }
      if(c.raw&&c.raw.kind==="file"){ toast("Delete the current video first (it goes to the bin), then drop the new one"); return; }
      rawUpload(f); });
    // anything dropped elsewhere on the card doesn't open the file in the browser tab
    const dr=$("#drawer"); if(!dr._nodrop){ dr._nodrop=1; dr.addEventListener("dragover",e=>e.preventDefault()); dr.addEventListener("drop",e=>{ e.preventDefault(); toast("Drop the raw video on “Raw video”, the cleaned audio on “Clean the voice”"); }); }
    // Claude pipeline (pipeline.js): raw video → edit → your checks → post
    if(window.PIPE && $("#briefFiles")){ PIPE.briefFiles($("#briefFiles"), c, { toast });
      // a screenshot pasted anywhere in the brief box becomes one of its files
      $("#drawer").querySelector(".ebrief").addEventListener("paste", e=>{ const fs=[...((e.clipboardData&&e.clipboardData.files)||[])];
        if(fs.length){ e.preventDefault(); e.stopPropagation(); PIPE.addBriefFiles(fs); } }, true); }
    if(window.PIPE && $("#pipePanel")) PIPE.mount($("#pipePanel"), c, {
      raw: ()=>c.raw, onRaw: (up,f)=>{ delete RAWLINKS[c.id]; keepRaw(up); getAudio(f); },
      canEdit, toast, idea: x=>x.ideaId?IDEAS.find(i=>i.id===x.ideaId):null,
      beforeStart: ()=>{ read(); persist(); if(save()){ dirty=false; opened=snap(); } },
      brief: ()=>{ const e=$("#e-brief"); return e ? e.value.trim() : (c.editBrief||""); },
      context: ()=>cardContext(c),
      slot: ()=>slotOf(c),
      onJob: ()=>{ const a=R.activeElement;               // the job moved on: redraw the card, unless someone is typing in it
        if(!$("#drawer").classList.contains("on") || !CARDS.includes(c)) return true;   // closed or deleted: nothing to redraw
        if(a && $("#drawer").contains(a) && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable)) return false;
        if(dirty) read(); draw(c.pre.keywords); return true; },
      onPosted: (url,links)=>{ c.post.links=Object.assign({},c.post.links,links||{}); if(url) c.post.postUrl=url;
        c.published=c.published||today(); c.stage="published"; persist(); return save(); } });
    ["c-vtype","r-source","r-tool"].forEach(wireReg);
    wireKw("c-", l=>{ read(); draw(l); });
    ["c-platform","c-vtype"].forEach(id=>$("#"+id).addEventListener("change",()=>{
      if($("#"+id).value!=="__other"){ read(); draw(c.pre.keywords); } }));
    $("#c-time").addEventListener("change",()=>{ read(); draw(c.pre.keywords); });
    $("#drawer").querySelectorAll("[data-plink]").forEach(e=>e.addEventListener("change",()=>{ read(); draw(c.pre.keywords); }));

    const rp=$("#repull"); if(rp) rp.onclick=()=>{ const s=IDEAS.find(x=>x.id===c.ideaId);
      if(!s){toast("The source idea is gone");return;}
      c.pre={ source:s.source, tool:s.tool, keywords:(s.keywords||[]).map(k=>({...k})),
        why:s.why, title:s.title, desc:s.desc, hashtags:s.hashtags };
      draw(c.pre.keywords); toast("Re-pulled from the idea — press Save to keep it"); };

    $("#drawer").querySelectorAll("[data-file]").forEach(inp=>inp.onchange=e=>{
      const f=e.target.files[0]; if(!f) return; const key=inp.dataset.file; read();
      if(f.type.startsWith("image/")){
        const img=new Image(), url=URL.createObjectURL(f);
        img.onload=()=>{ const cv=document.createElement("canvas"), sc=Math.min(1,220/img.width);
          cv.width=img.width*sc; cv.height=img.height*sc; cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
          let prev=null; try{ prev=cv.toDataURL("image/jpeg",0.7); }catch(x){}
          URL.revokeObjectURL(url); c.post[key]={name:f.name,size:f.size,preview:prev};
          draw(c.pre.keywords); toast(`${f.name} attached — press Save to keep it`); };
        img.onerror=()=>{ URL.revokeObjectURL(url); c.post[key]={name:f.name,size:f.size,preview:null}; draw(c.pre.keywords); };
        img.src=url;
      } else { c.post[key]={name:f.name,size:f.size,preview:null}; draw(c.pre.keywords); toast(`${f.name} attached — press Save to keep it`); }
    });
    $("#drawer").querySelectorAll("[data-clear]").forEach(b=>b.onclick=()=>{ read(); c.post[b.dataset.clear]=null; draw(c.pre.keywords); });

    $("#drawer").querySelectorAll("[data-asg]").forEach(b=>b.onclick=()=>{ const id=b.dataset.asg, i=asg.indexOf(id);
      if(i>=0) asg.splice(i,1); else asg.push(id); b.classList.toggle("on", i<0); b.setAttribute("aria-pressed", String(i<0)); markDirty(); });
    const sc=$("#saveCard"); if(sc) sc.onclick=()=>{ const was=slotOf(c); read(); if(!c.idea&&!c.pre.title){toast("A card needs an idea or a title");return;}
      persist(); if(save()){ dirty=false; closeDrawer(true);
        // newly the editor or the one posting (someone already on the card in the other role is told too)
        const newEd=c.editorId&&c.editorId!==jobsAtOpen.editor, newPo=c.posterId&&c.posterId!==jobsAtOpen.poster;
        const jobs=newEd&&newPo&&c.editorId===c.posterId ? [{id:c.editorId,role:"both"}]
          : [newEd&&{id:c.editorId,role:"editor"}, newPo&&{id:c.posterId,role:"poster"}].filter(Boolean), fresh=jobs.map(j=>j.id);
        if(jobs.length && OPT.assigned) OPT.assigned(SPACE, c, jobs, F.name);
        toast((isNew?"Card created":"Saved") + (fresh.length?` · ${fresh.map(id=>(TEAM_.find(p=>p.id===id)||{}).name||"").filter(Boolean).join(", ")} notified`:""));
        // a post Claude will publish at the slot follows the card's new date / time
        const j=window.PIPE&&PIPE.job(c.id), now=slotOf(c);
        if(j && j.status==="scheduled" && now && (!was || was.iso!==now.iso))
          PIPE.reschedule(c.id, now.iso).then(()=>toast("Saved · the scheduled post moved to "+now.label))
            .catch(e=>toast("Saved, but the scheduled post didn't move: "+(e.message||e))); } };
    const del=$("#delCard"); if(del) del.onclick=()=>{
      if(!canDeleteCards()){ toast("Only Admins can delete cards"); return; }
      const running=window.PIPE && (PIPE.busy(c.id) || PIPE.busy(c.id+"__r"));   // a Claude job working on this card gets stopped first
      if(!confirm((running?"Claude is working on this card right now. Deleting it stops that job.\n\n":"")
        +`Move this card to the Recycle bin? You can restore it for ${BIN_DAYS} days; after that it and its files are deleted for good. The idea it came from stays in Ideation.`)) return;
      if(running) [c.id, c.id+"__r"].forEach(k=>{ if(PIPE.busy(k)) PIPE.cancel(k).catch(()=>{}); });
      if(binCard(c) && save()){ closeDrawer(true); toast(`Moved to the Recycle bin — restore it within ${BIN_DAYS} days`); } };
    const ov=$("#override"); if(ov) ov.onclick=()=>{ read(); persist(); openOverride(c); };
    $("#drawer").querySelectorAll("[data-move]").forEach(b=>b.onclick=()=>{
      read(); if(!c.idea&&!c.pre.title){toast("A card needs an idea or a title");return;}
      persist(); const to=b.dataset.move; if(moveCard(c,to)){ dirty=false; closeDrawer(true); toast(`Moved to ${STAGES.find(s=>s.id===to).label}`); } });
    lockDrawer();
    mountComments("card", c.id, c.pre.title||c.idea);   // 💬 after lockDrawer: viewers can comment too
  };
  draw(c.pre.keywords||[]);
  if(showGate) setTimeout(()=>{ const b=$("#drawer").querySelector('[data-gate="pre"]'); if(b) b.scrollIntoView({block:"start",behavior:"smooth"}); },80);
}

function openOverride(c){
  openDrawer(`<div class="dr-h"><div><div class="lbl">Override the research gate</div>
      <h3 style="margin-top:4px">${esc(c.pre.title||c.idea)}</h3></div></div>
    <p class="hint" style="margin-bottom:16px">This lets the card move without a complete research block. The reason is recorded
      against the card and shows on the board and in the summary. That is the point — a gate nobody can bypass just gets filled
      with "n/a".</p>
    <div class="fld"><label for="o-by">Your name</label>
      ${peopleSelect("o-by",meName())}</div>
    <div class="fld"><label for="o-reason">Why is this going ahead without research?</label>
      <textarea id="o-reason" placeholder="e.g. trend window closes in 48h"></textarea></div>
    <div class="row"><button class="btn danger" id="doOverride">Override and log it</button>
      <button class="btn" id="cancelOv">Back</button></div>`);
  $("#cancelOv").onclick=()=>openCard(c.id);
  $("#doOverride").onclick=()=>{ const r=$("#o-reason").value.trim(); if(!r){toast("An override needs a reason");return;}
    const n=$("#o-by").value.trim()||meName()||"Someone";
    c.override={by:n,reason:r,on:today()}; if(save()){ closeDrawer(); toast("Override logged"); } };
}

/* Instagram count (manual until connected) + the two targets */
function openFollowers(){
  const ig=igSeries(), last=ig[ig.length-1], yt=ytSeries(), ytLast=yt[yt.length-1];
  openDrawer(`<div class="dr-h"><div><div class="lbl">Follower counts</div>
      <h3 style="margin-top:4px">Instagram count</h3></div><button class="btn sm" id="xClose">Close</button></div>
    <div class="block"><div class="block-h"><h4>YouTube</h4><span class="badge good">live</span></div>
      <p class="hint" style="margin:0">${ytLast?`<b style="color:var(--ink)">${fmt(ytLast.v)}</b> subscribers on ${dmy(ytLast.d)} — `:""}filled in by itself every morning. Nothing to type.</p></div>
    <div class="block"><div class="block-h"><h4>Instagram</h4><span class="badge mute">manual</span></div>
      <p class="hint" style="margin:0 0 12px">Until Instagram is connected, someone reads the follower count off the profile once a
        week. Every reading is kept — the trend is built from the history, not from the latest number.</p>
      <div class="grid2" data-w="1">
        <div class="fld"><label for="f-date">Date</label><input id="f-date" type="date" value="${today()}"></div>
        <div class="fld"><label for="f-ig">Instagram followers</label><input id="f-ig" type="number" value="${last?last.v:""}"></div></div>
      <button class="btn pri sm" id="saveF" data-w="1">Save reading</button>
      ${ig.length?`<div style="margin-top:12px">${[...ig].reverse().slice(0,6).map(f=>`<div class="cmt" style="display:flex;justify-content:space-between;gap:10px">
        <span>${dmy(f.d)}</span><span style="font-family:var(--mono);font-size:12px;color:var(--ink-2)">${fmt(f.v)}</span></div>`).join("")}</div>`:""}</div>
    <p class="hint">Targets are set in the <b>Targets</b> card on the Summary.</p>`);
  $("#xClose").onclick=closeDrawer;
  const sf=$("#saveF"); if(sf) sf.onclick=()=>{ const d=$("#f-date").value, v=Number($("#f-ig").value);
    if(!d||!v){toast("Fill in the date and the count");return;}
    const e=S.igFollowers.findIndex(f=>f.d===d); if(e>=0) S.igFollowers[e]={d,v}; else S.igFollowers.push({d,v});
    if(save()){ toast("Instagram reading saved"); openFollowers(); } };

  lockDrawer();
}

function openCulture(){
  openDrawer(`<div class="dr-h"><div><div class="lbl">Schedule</div>
      <h3 style="margin-top:4px">Content culture</h3></div><button class="btn sm" id="xClose">Close</button></div>
    <div class="fld"><label for="cu">The rhythm, in one line</label>
      <textarea id="cu" class="hookin" placeholder="2 long videos a week, 4 reels, post at 7 PM.">${esc(S.culture)}</textarea></div>
    <div class="row"><button class="btn pri" id="saveCu">Save</button><button class="btn" id="xClose2">Cancel</button></div>`);
  $("#xClose").onclick=$("#xClose2").onclick=closeDrawer;
  $("#saveCu").onclick=()=>{ S.culture=$("#cu").value.trim(); if(save()){ closeDrawer(); toast("Saved"); } };
}

/* ------------------------------------------------------------ 🎯 INDIVIDUAL OKRs
   One person's objectives and key results, the same ones as on the OKRs page, counting themselves:
     ideas    — ideas they logged in Ideation in a category (Helpful / Product / Experimental…), for a platform
     posts    — Shorts / Reels / long videos published (synced YouTube + Instagram, plus published cards)
     manual_pct — a % someone updates (e.g. "post 100% of calendar content…")
     count    — "N of M done" ticked off by hand (e.g. "run 2 AI use cases")
   An objective with a platform and a total also shows the subscriber / follower total against it.
   Pick a month (or any dates and Confirm), or ↻ Refresh to today. Emails: the 15th (status so far), the
   last day of the month (summary), and ✍️ Write a mail — Edge Function "social-okr". */
const OKR_TYPES = { ideas:"Ideas logged (by category)", posts:"Posts published (by type)", manual_pct:"Percentage (updated by hand)", count:"Done count (ticked by hand)" };
function shivamTemplate(){
  const id=()=>uid("kr"), post="Post 100% of calendar content using the confirmed caption and hashtags, and add the post link in the calendar within 1 day";
  const ideas=pl=>[["helpful",25,"helpful content"],["product",10,"product based content"],["experimental",10,pl==="ig"?"experimental and trendy content":"experimental content"]]
    .map(([cat,n,w])=>({ id:id(), title:`Research ${n} ${w} ideas`, type:"ideas", cat, plat:pl, target:n, period:"month", log:{} }));
  return [
    { id:uid("ob"), title:"Increase YouTube subscribers to 80,000", pl:"yt", total:80000, krs:[...ideas("yt"),
      { id:id(), title:"Upload minimum 18 Shorts", type:"posts", pl:"yt", vtype:"short", target:18, period:"month", log:{} },
      { id:id(), title:"Upload minimum 8 long videos", type:"posts", pl:"yt", vtype:"long", target:8, period:"month", log:{} },
      { id:id(), title:post, type:"manual_pct", target:100, period:"month", log:{} },
      { id:id(), title:"Identify and run 2 AI use cases on your own", type:"count", target:2, period:"quarter", log:{} }] },
    { id:uid("ob"), title:"Increase Instagram followers to 20,000", pl:"ig", total:20000, krs:[...ideas("ig"),
      { id:id(), title:"Upload minimum 18 Reels (mix of YT Shorts and Insta-specific content)", type:"posts", pl:"ig", vtype:"reel", target:18, period:"month", log:{} },
      { id:id(), title:post, type:"manual_pct", target:100, period:"month", log:{} }] },
  ];
}
// ✉️ Emails to … (schedule, previews, Send now, Write a mail): only these logins see it — not the person it emails
const OKR_MAILERS = ["mannat.dubuddy@gmail.com", "aditya.dubuddy@gmail.com"];
const canMailOkrs = () => OKR_MAILERS.includes(myEmail());
let OKR_WHO = "", OKR_EDIT = false, OKR_R = { mode:"month", month:"", from:"", to:"" };
const myEmail = () => { try{ const u=typeof currentUser==="function"?currentUser():null; return u&&u.email?String(u.email).toLowerCase():""; }catch(_){ return ""; } };
function memberList(){ try{ return (typeof assigneeMembers==="function"?assigneeMembers():[]).map(u=>({ email:String(u.email||"").toLowerCase(), name:(typeof userDisplayName==="function"?userDisplayName(u):u.email) })).filter(u=>u.email); }catch(_){ return []; } }
const personName = p => p.name || ((memberList().find(u=>u.email===p.email)||{}).name) || p.email.split("@")[0];
const monthKeyOf = d => d.slice(0,7), quarterKeyOf = d => d.slice(0,4)+"-Q"+(Math.floor((Number(d.slice(5,7))-1)/3)+1);
function monthOf(k){ const [y,m]=k.split("-").map(Number); return { from:iso(new Date(y,m-1,1)), to:iso(new Date(y,m,0)), label:new Date(y,m-1,1).toLocaleDateString("en-GB",{month:"long",year:"numeric"}) }; }
// the range on screen: a month (up to today) or Confirmed custom dates; "asOf" is the day the status is shown for
function okrRange(){
  if(OKR_R.mode==="custom" && OKR_R.from && OKR_R.to){ const to=OKR_R.to>today()?today():OKR_R.to; return { from:OKR_R.from, to, asOf:to, custom:true, label:rangeText({from:OKR_R.from,to}), months:Math.max(1,Math.round((days(OKR_R.from,to)+1)/30.4)) }; }
  const M=monthOf(OKR_R.month||today().slice(0,7)), asOf=M.to<today()?M.to:today();
  return { from:M.from, to:M.to, asOf, custom:false, label:M.label, months:1, finished:M.to<today() };
}
// an idea counts for the person who logged it ("Reported by"), matched on their name
const ideaIsBy = (i,p) => { const a=String(i.by||"").trim().toLowerCase(), n=personName(p).trim().toLowerCase(); return !!a && (a===n || a.split(" ")[0]===n.split(" ")[0]); };
function krValue(k, p, R){
  if(k.type==="ideas") return IDEAS.filter(i=>ideaIsBy(i,p) && i.created>=R.from && i.created<=R.asOf && (!k.cat || i.cat===k.cat) && (!k.plat || plats(i).includes(k.plat))).length;
  if(k.type==="posts"){ const vert=k.vtype==="short"||k.vtype==="reel";
    const inR=r=>r.date && r.date>=R.from && r.date<=R.asOf;
    if(!vert) return postRows().filter(r=>inR(r) && r.platform===k.pl && r.vtype===k.vtype).length;
    return vertPieces(postRows().filter(r=>inR(r) && (r.vtype==="short"||r.vtype==="reel"))); }
  const key=k.period==="quarter"?quarterKeyOf(R.asOf):monthKeyOf(R.asOf);
  return Number((k.log||{})[key]||0);
}
/* Shorts / Reels key results count each video once, whether it went out as a YT Short, an Insta Reel or both:
   a Short and a Reel on the same card are one; without a card, a Short and a Reel posted within 45 minutes are one */
function vertPieces(rows){
  const seen=new Set(), loose=[]; let n=0;
  rows.forEach(r=>{ if(r.card){ if(!seen.has(r.card.id)){ seen.add(r.card.id); n++; } } else loose.push(r); });
  const used=new Set();
  loose.forEach((r,i)=>{ if(used.has(i)) return; used.add(i); n++;
    const j=loose.findIndex((x,jj)=>!used.has(jj) && x.platform!==r.platform && x.at && r.at && Math.abs(new Date(x.at)-new Date(r.at))<=45*60000);
    if(j>=0) used.add(j); });
  return n;
}
function krTarget(k, R){ const t=Number(k.target)||0; return k.period==="month" && k.type!=="manual_pct" && R.custom ? Math.ceil(t*R.months) : t; }
function okrCompute(p, R){
  return (p.objectives||[]).map(ob=>{
    const krs=ob.krs.filter(k=>Number(k.target)>0).map(k=>{ const v=krValue(k,p,R), t=krTarget(k,R); return { k, v, t, pct:t?Math.min(100,v/t*100):0, met:v>=t }; });
    const pct=krs.length?krs.reduce((a,x)=>a+x.pct,0)/krs.length:0;
    // up to two platform totals per objective (e.g. YouTube subscribers and Instagram followers)
    const tots=[[ob.pl,ob.total],[ob.pl2,ob.total2]].filter(([pl,t])=>pl && Number(t)>0).map(([pl,t])=>{ const ser=pl==="yt"?ytSeries():igSeries(), now=ser.length?valueAt(ser,R.asOf):null, st=ser.length?valueAt(ser,addDays(R.from,-1)):null;
      return { pl, now, st, target:Number(t), gained:now!=null&&st!=null?now-st:null, pct:now!=null?Math.min(100,now/Number(t)*100):0 }; });
    return { ob, krs, pct, tot:tots[0]||null, tots };
  });
}
const krKindTag = k => k.type==="posts" ? ((k.vtype==="short"||k.vtype==="reel") ? ktag("yt","short")+ktag("ig","reel") : ktag(k.pl,k.vtype)) : k.type==="ideas" ? `<span class="catag">💡 ${esc(regLabel("ideacat",k.cat)||k.cat||"any")}${k.plat?" · "+(k.plat==="yt"?"YT":"Insta"):""}</span>`
  : k.type==="count" ? `<span class="catag">✓ ticked by hand</span>` : `<span class="catag">% updated by hand</span>`;
function krRow(x, i, R, ed, oi){
  const k=x.k, auto=k.type==="ideas"||k.type==="posts", st=x.met?"done":R.finished?"miss":"open";
  const vtxt = k.type==="manual_pct" ? `${fmt(x.v)}% <span>/ ${fmt(x.t)}%</span>` : k.type==="count" ? `${x.v} <span>of ${x.t} done</span>` : `${fmt(x.v)} <span>/ ${fmt(x.t)}</span>`;
  const upd = !ed||auto ? "" : k.type==="count"
    ? `<span class="kr-upd"><button class="btn sm" data-krstep="${oi}:${i}:-1">−</button><button class="btn sm" data-krstep="${oi}:${i}:1">＋ 1 done</button></span>`
    : `<span class="kr-upd"><input type="number" min="0" max="100" value="${x.v}" data-krpct="${oi}:${i}"><button class="btn sm" data-krset="${oi}:${i}">Update</button></span>`;
  return `<div class="kr2 st-${st}"><div class="kr2-l"><span class="kr2-n">KR${i+1}</span><div><div class="kr2-t">${esc(k.title)}</div>
      <div class="kr2-m">${krKindTag(k)}<span class="hint">${k.period==="quarter"?"this quarter":R.custom?`over these ${R.months} month${R.months===1?"":"s"}`:"this month"} · ${auto?"counts itself":"updated by the team"}</span></div></div></div>
    <div class="kr2-r"><div class="kr2-v">${vtxt}</div><div class="meter"><i style="width:${x.pct}%"></i></div><div class="kr2-p">${Math.round(x.pct)}%${x.met?" · done ✓":""}</div>${upd}</div></div>`;
}
function renderOkrs(){
  const P=$("#pane-okrs"), ed=canEditTargets(), me=myEmail(), people=TG.people||[];
  if(!OKR_WHO || !people.some(p=>p.email===OKR_WHO)) OKR_WHO=(people.find(p=>p.email===me)||people[0]||{}).email||"";
  if(!OKR_R.month) OKR_R.month=today().slice(0,7);
  const p=people.find(x=>x.email===OKR_WHO), R=okrRange(), mine=p&&p.email===me;
  const months=[]; { const d=new Date(); d.setDate(1); for(let i=0;i<8;i++){ months.push(iso(d).slice(0,7)); d.setMonth(d.getMonth()-1); } }
  const obs=p?okrCompute(p,R):[], allKrs=obs.flatMap(o=>o.krs), met=allKrs.filter(x=>x.met).length, overall=allKrs.length?allKrs.reduce((a,x)=>a+x.pct,0)/allKrs.length:0;
  P.innerHTML=`<div class="sec">
    <div class="okr-top-bar"><div class="platsw">${people.map(x=>`<button data-okrwho="${esc(x.email)}" class="${x.email===OKR_WHO?"on":""}">${avatar(personName(x))} ${esc(personName(x))}${x.email===me?" (you)":""}</button>`).join("")}
      ${ed?`<button data-okradd="1" title="Add someone's objectives, e.g. Aditya">＋ Add person</button>`:""}</div></div>
    <div class="okr-dates">
      <select id="okrMonth">${months.map(k=>`<option value="${k}" ${OKR_R.mode==="month"&&k===OKR_R.month?"selected":""}>${monthOf(k).label}${k===today().slice(0,7)?" (this month)":""}</option>`).join("")}
        <option value="custom" ${OKR_R.mode==="custom"?"selected":""}>Custom range</option></select>
      <label class="dfield"><span>From</span><input type="date" id="okrFrom" value="${R.from}" max="${today()}"></label><span class="hint">→</span>
      <label class="dfield"><span>To</span><input type="date" id="okrTo" value="${R.custom?R.to:R.asOf}" max="${today()}"></label>
      <button class="btn dark" id="okrGo">✓ Confirm dates</button>
      <button class="btn" id="okrNow" title="Show the status as of today, with fresh numbers">↻ Refresh to today</button>
      <span class="hint" style="margin-left:auto">Status as of <b>${dmyY(R.asOf)}</b></span></div>
    ${!people.length?`<div class="card"><p style="margin:0"><b>No individual OKRs yet.</b> ${ed?"Press <b>＋ Add person</b> — Shivam starts with his objectives from the OKRs page.":"Someone who can edit social targets sets them up here."}</p></div>`:""}
    ${p?`<div class="okr-hero"><div>${avatar(personName(p))}<div><span class="lbl">${mine?"Your objectives":"Objectives"} · ${esc(R.label)}</span>
        <h2>${mine?"Hi "+esc(personName(p).split(" ")[0])+", here's where you are":esc(personName(p))+"'s OKRs"}</h2>
        <p class="hint">${R.custom?`${days(R.from,R.to)+1} days, targets scaled to ${R.months} month${R.months===1?"":"s"}`:R.finished?"Month finished":"Day "+(days(R.from,R.asOf)+1)+" of "+(days(R.from,R.to)+1)+" · "+(days(R.asOf,R.to))+" days left"}
          · ideas from Ideation, posts from YouTube and Instagram</p></div></div>
      <div class="okr-score"><b>${Math.round(overall)}<small>%</small></b><span class="lbl">${met} of ${allKrs.length} key results done</span></div></div>
      ${obs.map((o,oi)=>`<div class="ob2"><div class="ob2-h"><div><span class="lbl">Objective ${oi+1}${o.tots.length?" · "+[...new Set(o.tots.map(t=>t.pl==="yt"?"YouTube":"Instagram"))].join(" + "):o.ob.pl?" · "+(o.ob.pl==="yt"?"YouTube":"Instagram"):""}</span><h3>${esc(o.ob.title)}</h3></div>
          <div class="ob2-pct"><b>${Math.round(o.pct)}%</b><span class="hint">${o.krs.filter(x=>x.met).length} of ${o.krs.length} done</span></div></div>
        ${o.tots.map(t=>`<div class="ob2-tot"><span>${t.pl==="yt"?"YouTube subscribers":"Instagram followers"} now <b>${t.now==null?"—":fmt(t.now)}</b> of <b>${fmt(t.target)}</b></span>
          <div class="meter"><i style="width:${t.pct}%;background:${t.pl==="yt"?"var(--c1)":"var(--c3)"}"></i></div>
          <span class="hint">${t.gained==null?"":(t.gained>=0?"+":"−")+fmt(Math.abs(t.gained))+" in this period · "}${t.now==null?"":fmt(Math.max(0,t.target-t.now))+" to go"}</span></div>`).join("")}
        <div class="kr2s">${o.krs.map((x,i)=>krRow(x,i,R,ed,oi)).join("")||`<p class="hint">No key results yet.</p>`}</div></div>`).join("")}
      ${ed?`<div class="okr-foot2"><span style="flex:1"></span><button class="btn sm" id="okrEdit">${OKR_EDIT?"Close editing":"✎ Edit objectives & key results"}</button></div>`:""}
      ${ed&&OKR_EDIT?okrEditor(p):""}
      ${canMailOkrs()?okrMailPanel(p, R, canEditTargets()):""}`:""}</div>`;
  wireOkrs(P, p, R, people);
}
function okrEditor(p){
  const catOpts=sel=>Object.entries(REG.ideacat).map(([k,v])=>`<option value="${k}" ${k===sel?"selected":""}>${esc(v)}</option>`).join("")+`<option value="" ${!sel?"selected":""}>Any category</option>`;
  const ptOpts=k=>[["yt:short","YT Short"],["yt:long","YT Long video"],["yt:live","YT Live"],["ig:reel","Insta Reel"],["ig:image","Insta Post"],["ig:story","Insta Story"],["ig:live","Insta Live"]]
    .map(([v,l])=>`<option value="${v}" ${v===k.pl+":"+k.vtype?"selected":""}>${l}</option>`).join("");
  return `<div class="okr-edit card"><h4>${esc(personName(p))}'s objectives and key results</h4>
    ${(p.objectives||[]).map((ob,oi)=>`<div class="ed-ob" data-ob="${oi}">
      <div class="ed-row"><input class="ed-t" data-obt value="${esc(ob.title)}" placeholder="Objective">
        <select data-obpl><option value="">No platform total</option><option value="yt" ${ob.pl==="yt"?"selected":""}>YouTube subscribers</option><option value="ig" ${ob.pl==="ig"?"selected":""}>Instagram followers</option></select>
        <input type="number" data-obtot value="${ob.total??""}" placeholder="total to reach" style="width:120px"><button class="btn sm danger" data-obdel="${oi}">Remove</button></div>
      <div class="ed-row"><span class="hint" style="min-width:0">and also</span>
        <select data-obpl2><option value="">No second total</option><option value="yt" ${ob.pl2==="yt"?"selected":""}>YouTube subscribers</option><option value="ig" ${ob.pl2==="ig"?"selected":""}>Instagram followers</option></select>
        <input type="number" data-obtot2 value="${ob.total2??""}" placeholder="total to reach" style="width:120px"></div>
      ${ob.krs.map((k,ki)=>`<div class="ed-row kr" data-kr="${ki}"><span class="kr2-n">KR${ki+1}</span><input class="ed-t" data-krt value="${esc(k.title)}" placeholder="Key result">
        <select data-krtype>${Object.entries(OKR_TYPES).map(([v,l])=>`<option value="${v}" ${k.type===v?"selected":""}>${l}</option>`).join("")}</select>
        ${k.type==="ideas"?`<select data-krcat>${catOpts(k.cat)}</select><select data-krplat><option value="">Any platform</option><option value="yt" ${k.plat==="yt"?"selected":""}>For YouTube</option><option value="ig" ${k.plat==="ig"?"selected":""}>For Instagram</option></select>`:""}
        ${k.type==="posts"?`<select data-krpt>${ptOpts(k)}</select>`:""}
        <input type="number" min="0" data-krtg value="${k.target??""}" placeholder="target" style="width:80px">
        <select data-krper><option value="month" ${k.period!=="quarter"?"selected":""}>a month</option><option value="quarter" ${k.period==="quarter"?"selected":""}>a quarter</option></select>
        <button class="x" data-krdel="${oi}:${ki}" title="Remove">×</button></div>`).join("")}
      <button class="btn sm" data-kradd="${oi}">＋ Add key result</button></div>`).join("")}
    <div class="row" style="margin-top:12px"><button class="btn sm" id="obAdd">＋ Add objective</button><span style="flex:1"></span>
      <button class="btn danger sm" id="okrDel">Remove person</button><button class="btn pri" id="okrSave">Save</button></div></div>`;
}
function readOkrEditor(p){
  const box=$("#pane-okrs").querySelector(".okr-edit"); if(!box) return;
  box.querySelectorAll(".ed-ob").forEach(el=>{ const ob=p.objectives[Number(el.dataset.ob)]; if(!ob) return;
    ob.title=el.querySelector("[data-obt]").value.trim(); ob.pl=el.querySelector("[data-obpl]").value; const t=el.querySelector("[data-obtot]").value; ob.total=t===""?null:Number(t);
    const p2=el.querySelector("[data-obpl2]"), t2=el.querySelector("[data-obtot2]"); if(p2){ ob.pl2=p2.value; ob.total2=t2.value===""?null:Number(t2.value); }
    el.querySelectorAll(".ed-row.kr").forEach(r=>{ const k=ob.krs[Number(r.dataset.kr)]; if(!k) return;
      k.title=r.querySelector("[data-krt]").value.trim(); k.type=r.querySelector("[data-krtype]").value;
      const c=r.querySelector("[data-krcat]"); if(c) k.cat=c.value; const pf=r.querySelector("[data-krplat]"); if(pf) k.plat=pf.value;
      const pt=r.querySelector("[data-krpt]"); if(pt){ const [pl,vt]=pt.value.split(":"); k.pl=pl; k.vtype=vt; }
      if(k.type==="posts" && !k.pl){ k.pl="yt"; k.vtype="short"; }
      const tg=r.querySelector("[data-krtg]").value; k.target=tg===""?null:Number(tg); k.period=r.querySelector("[data-krper]").value; }); });
}
const nextSends = p => { const t=today(), d=new Date(t+"T00:00:00"), y=d.getFullYear(), m=d.getMonth();
  const mid=d.getDate()<15?iso(new Date(y,m,15)):iso(new Date(y,m+1,15)), last=iso(new Date(y,m+1,0));
  return { mid, end:last }; };
function okrMailPanel(p, R, ed){
  const n=nextSends(p);
  return `<div class="mailp"><div class="sec-h"><h3>✉️ Emails to ${esc(personName(p))}</h3><span class="hint">to ${esc(p.email)} · friendly notes, never warnings</span></div>
    <div class="mailp-g">
      <div class="card"><h4>Sent automatically</h4>
        <label class="pp-chk mrow"><input type="checkbox" data-okrmail="mid" ${p.mail.mid?"checked":""} ${ed?"":"disabled"}> <div><b>15th of every month, 10:00 AM</b><small>OKR status so far: each key result, target vs done</small></div><span class="hint">next ${dmy(n.mid)}</span></label>
        <label class="pp-chk mrow"><input type="checkbox" data-okrmail="end" ${p.mail.end?"checked":""} ${ed?"":"disabled"}> <div><b>Last day of every month, 6:00 PM</b><small>The month's summary: what the target was and what got done</small></div><span class="hint">next ${dmy(n.end)}</span></label>
        ${ed?"":`<p class="hint" style="margin:6px 0 0">Turning these on or off needs the <b>Edit social targets</b> permission.</p>`}
        <div class="row" style="margin-top:10px;gap:6px"><button class="btn sm" data-okrprev="mid">👁 Preview status email</button><button class="btn sm" data-okrprev="end">👁 Preview summary email</button>
          <span style="flex:1"></span><button class="btn sm" data-okrsend="mid">Send status now</button><button class="btn sm" data-okrsend="end">Send summary now</button></div></div>
      ${true?`<div class="card"><h4>✍️ Write a mail</h4>
        <div class="fld"><label>Subject</label><input id="okrMsgSub" placeholder="e.g. Great work on the Shorts this week!"></div>
        <div class="fld"><label>Message</label><textarea id="okrMsg" data-plain rows="5" placeholder="Write anything — it goes to ${esc(personName(p))}'s email, from DU Buddy."></textarea></div>
        <label class="pp-chk"><input type="checkbox" id="okrMsgStatus" checked> Add his OKR status below my message</label>
        <div class="row" style="margin-top:8px"><button class="btn sm" data-okrprev="note">👁 Preview</button><span style="flex:1"></span><button class="btn pri" id="okrMsgSend">Send to ${esc(personName(p).split(" ")[0])}</button></div></div>`:""}
    </div></div>`;
}
// the email exactly as the Edge Function builds it (okr-mail.js is shared by both)
function okrMailModel(p, R){
  return okrCompute(p,R).map(o=>({ title:o.ob.title, pct:Math.round(o.pct),
    total:o.tot?{ label:o.tot.pl==="yt"?"YouTube subscribers":"Instagram followers", now:o.tot.now, target:o.tot.target, gained:o.tot.gained }:null,
    totals:o.tots.map(t=>({ label:t.pl==="yt"?"YouTube subscribers":"Instagram followers", now:t.now, target:t.target, gained:t.gained })),
    krs:o.krs.map(x=>({ title:x.k.title, type:x.k.type, done:x.v, target:x.t, pct:Math.round(x.pct), tag:x.k.type==="posts"?((x.k.vtype==="short"||x.k.vtype==="reel")?"YT Short / Insta Reel":kindOf(x.k.pl,x.k.vtype)):x.k.type==="ideas"?(regLabel("ideacat",x.k.cat)||"Ideas")+" ideas":x.k.type==="count"?"Done count":"%" })) }));
}
function wireOkrs(P, p, R, people){
  P.querySelectorAll("[data-okrwho]").forEach(b=>b.onclick=()=>{ OKR_WHO=b.dataset.okrwho; OKR_EDIT=false; renderOkrs(); });
  const mo=$("#okrMonth"); if(mo) mo.onchange=()=>{ if(mo.value==="custom"){ OKR_R.mode="custom"; OKR_R.from=R.from; OKR_R.to=R.asOf; $("#okrFrom").focus(); return; } OKR_R={ mode:"month", month:mo.value, from:"", to:"" }; renderOkrs(); };
  const go=$("#okrGo"); if(go) go.onclick=async()=>{ let f=$("#okrFrom").value, t=$("#okrTo").value; if(!f||!t){ toast("Pick both dates"); return; } if(f>t) [f,t]=[t,f];
    // a whole month picked by hand stays a month
    const m=monthOf(f.slice(0,7)); OKR_R = f===m.from && (t===m.to || (t===today() && f.slice(0,7)===today().slice(0,7))) ? { mode:"month", month:f.slice(0,7) } : { mode:"custom", from:f, to:t };
    toast("Showing "+rangeText({from:f,to:t})); renderOkrs(); await loadLive(true); };
  const now=$("#okrNow"); if(now) now.onclick=async()=>{ OKR_R={ mode:"month", month:today().slice(0,7) }; toast("Refreshing to today…"); renderOkrs(); await loadLive(true); toast("Up to date as of "+dmy(today())); };
  const oe=$("#okrEdit"); if(oe) oe.onclick=()=>{ OKR_EDIT=!OKR_EDIT; renderOkrs(); };
  const add=P.querySelector("[data-okradd]"); if(add) add.onclick=()=>{
    const taken=new Set(people.map(x=>x.email)), list=memberList().filter(u=>!taken.has(u.email));
    openDrawer(`<div class="dr-h"><div><div class="lbl">Individual OKRs</div><h3 style="margin-top:4px">Add a person</h3></div><button class="btn sm" id="xClose">Close</button></div>
      <div class="fld"><label>Who</label><select id="okrNew">${list.map(u=>`<option value="${esc(u.email)}">${esc(u.name)} · ${esc(u.email)}</option>`).join("")||`<option value="">Everyone already has OKRs here</option>`}</select></div>
      <div class="fld"><label>Start from</label><select id="okrTpl"><option value="creator">The creator's objectives (as on the OKRs page for Shivam)</option><option value="empty">Empty — I'll add objectives</option></select></div>
      <button class="btn pri" id="okrNewGo" ${list.length?"":"disabled"}>Add</button>`);
    $("#xClose").onclick=closeDrawer;
    $("#okrNewGo").onclick=()=>{ const e=$("#okrNew").value; if(!e) return; const u=list.find(x=>x.email===e);
      TG.people=(TG.people||[]).concat([{ email:e, name:u?u.name:"", objectives:$("#okrTpl").value==="creator"?shivamTemplate():[], mail:{mid:true,end:true} }]);
      OKR_WHO=e; saveOkrPeople(); closeDrawer(); renderOkrs(); toast("Added — check the numbers, then Save"); };
  };
  if(!p) return;
  const keyOf=k=>k.period==="quarter"?quarterKeyOf(R.asOf):monthKeyOf(R.asOf);
  P.querySelectorAll("[data-krstep]").forEach(b=>b.onclick=()=>{ const [oi,ki,d]=b.dataset.krstep.split(":").map(Number), k=p.objectives[oi].krs[ki], key=keyOf(k);
    k.log[key]=Math.max(0,Math.min(Number(k.target)||99,(Number(k.log[key])||0)+d)); saveOkrPeople(); renderOkrs(); });
  P.querySelectorAll("[data-krset]").forEach(b=>b.onclick=()=>{ const [oi,ki]=b.dataset.krset.split(":").map(Number), k=p.objectives[oi].krs[ki], inp=P.querySelector(`[data-krpct="${oi}:${ki}"]`);
    k.log[keyOf(k)]=Math.max(0,Math.min(100,Number(inp.value)||0)); saveOkrPeople(); renderOkrs(); toast("Updated"); });
  P.querySelectorAll("[data-okrmail]").forEach(c=>c.onchange=()=>{ if(!canEditTargets()){ c.checked=!c.checked; toast("Needs the Edit social targets permission"); return; }
    p.mail[c.dataset.okrmail]=c.checked; saveOkrPeople(); toast(c.checked?"Turned on":"Turned off"); });
  P.querySelectorAll("[data-okrprev]").forEach(b=>b.onclick=()=>{ const mode=b.dataset.okrprev;
    const m=window.OKRMAIL ? OKRMAIL.build({ mode, name:personName(p), period:R.label, asOf:dmy(R.asOf), daysLeft:R.custom?0:days(R.asOf,R.to), objectives:okrMailModel(p,R),
      subject:mode==="note"?($("#okrMsgSub").value||""):"", message:mode==="note"?($("#okrMsg").value||""):"", withStatus:mode!=="note"||$("#okrMsgStatus").checked, link:location.origin+location.pathname+"?team="+OPT.team }) : null;
    openDrawer(`<div class="dr-h"><div><div class="lbl">Email preview</div><h3 style="margin-top:4px">${esc(m?m.subject:"")}</h3></div><button class="btn sm" id="xClose">Close</button></div>
      <p class="hint" style="margin:0 0 10px">To ${esc(p.email)} · from DU Buddy</p>${m?`<iframe class="mailframe" srcdoc="${esc(m.html)}"></iframe>`:`<p class="hint">Preview isn't available.</p>`}`, true);
    $("#xClose").onclick=closeDrawer; });
  const send=async(mode, extra)=>{
    try{ const r=await OPT.supa.rpc("social_okr_send_now", Object.assign({ p_team:OPT.team, p_email:p.email, p_mode:mode, p_from:R.from, p_to:R.asOf, p_subject:null, p_message:null, p_with_status:true }, extra||{}));
      if(r.error) throw r.error; toast("Sent to "+p.email); return true; }
    catch(e){ toast("Couldn't send: "+((e&&e.message)||"try again")); return false; } };
  P.querySelectorAll("[data-okrsend]").forEach(b=>b.onclick=async()=>{ const mode=b.dataset.okrsend;
    if(!confirm(`Send ${personName(p)} the ${mode==="mid"?"status":"summary"} email for ${R.label} now?`)) return; b.disabled=true; await send(mode); b.disabled=false; });
  const ms=$("#okrMsgSend"); if(ms) ms.onclick=async()=>{ const msg=$("#okrMsg").value.trim(); if(!msg){ toast("Write a message first"); return; }
    ms.disabled=true; if(await send("note",{ p_subject:$("#okrMsgSub").value.trim()||null, p_message:msg, p_with_status:$("#okrMsgStatus").checked })){ $("#okrMsg").value=""; $("#okrMsgSub").value=""; } ms.disabled=false; };
  if(OKR_EDIT){
    const box=P.querySelector(".okr-edit"), redraw=()=>{ readOkrEditor(p); renderOkrs(); };
    box.querySelectorAll("[data-krtype]").forEach(s=>s.onchange=redraw);
    box.querySelectorAll("[data-kradd]").forEach(b=>b.onclick=()=>{ readOkrEditor(p); p.objectives[Number(b.dataset.kradd)].krs.push({ id:uid("kr"), title:"", type:"ideas", cat:"helpful", plat:"", pl:"", vtype:"", target:null, period:"month", log:{} }); renderOkrs(); });
    box.querySelectorAll("[data-krdel]").forEach(b=>b.onclick=()=>{ readOkrEditor(p); const [oi,ki]=b.dataset.krdel.split(":").map(Number); p.objectives[oi].krs.splice(ki,1); renderOkrs(); });
    box.querySelectorAll("[data-obdel]").forEach(b=>b.onclick=()=>{ if(!confirm("Remove this objective and its key results?")) return; readOkrEditor(p); p.objectives.splice(Number(b.dataset.obdel),1); renderOkrs(); });
    box.querySelector("#obAdd").onclick=()=>{ readOkrEditor(p); p.objectives.push({ id:uid("ob"), title:"", pl:"", total:null, krs:[] }); renderOkrs(); };
    box.querySelector("#okrSave").onclick=()=>{ readOkrEditor(p); saveOkrPeople(); OKR_EDIT=false; renderOkrs(); toast("Objectives saved"); };
    box.querySelector("#okrDel").onclick=()=>{ if(!confirm(`Remove ${personName(p)}'s individual OKRs?`)) return; TG.people=TG.people.filter(x=>x.email!==p.email); OKR_WHO=""; OKR_EDIT=false; saveOkrPeople(); renderOkrs(); };
  }
}
function saveOkrPeople(){ if(OPT.saveTargets){ const t=normTargets(TG); OPT.saveTargets(SPACE, t); TG_KEY=canonJSON(t); TG.people=t.people; } }

/* ------------------------------------------------------------ Keep an Eye on 2nd Love */
/* 1st love is our users, 2nd love is our competitors: their accounts, their numbers week
   by week, a fixed study of what works for them, and "Try this" straight into Ideation. */
const RIVAL_FIELDS = [
  { k:"formats", label:"What they post", must:true, ask:"Their mix of formats over the last 2 weeks: reels, long videos, shorts, carousels, lives.", ph:"IG: 2 reels a day, 1 carousel a week · YT: 3 long videos + daily shorts" },
  { k:"timing",  label:"When they post", ask:"Days and times. Look at the timestamps of the last 10 posts.", ph:"Reels at 7 PM every day · long videos Tue & Fri 6 PM" },
  { k:"best",    label:"Their best post this week", must:true, ask:"Link, views, and in one line why it worked.", ph:"instagram.com/reel/… · 820k views · a topper's routine in 30 seconds, face to camera" },
  { k:"hooks",   label:"Hooks they use", must:true, ask:"Copy 3 opening lines word for word.", ph:"“Stop doing this if you want 700+ in CUET”" },
  { k:"visual",  label:"Look and feel", ask:"Thumbnails, captions on screen, faces, colours, editing pace.", ph:"Big yellow text, same teacher's face on every thumbnail, fast cuts" },
  { k:"cta",     label:"What they ask viewers to do", ask:"Follow, comment a word, link in bio, join Telegram, buy a course…", ph:"“Comment NOTES and we'll DM you the PDF”" },
  { k:"comments",label:"What students say in their comments", ask:"Read the top comments. What do students love, ask for or complain about?", ph:"Lots of “please make one for Economics”" },
  { k:"try",     label:"What we'll try from this", must:true, ask:"One thing we'll make or change, so our users get something better.", ph:"A 30-second “topper's routine” reel series for CUET, posted at 7 PM" }
];
const RIVAL_MUST = RIVAL_FIELDS.filter(f=>f.must);
const rivalFilled = r => RIVAL_MUST.filter(f=>String((r.f||{})[f.k]||"").trim()).length;
const lastReading = r => [...(r.readings||[])].sort((a,b)=>a.d.localeCompare(b.d)).slice(-2);
function delta(now, before){ if(now==null || before==null) return ""; const d=now-before; if(!d) return `<small class="hint">±0</small>`;
  return `<small style="color:${d>0?"var(--good)":"var(--crit)"};font-family:var(--mono);font-size:10.5px">${d>0?"+":""}${kfmt(d)}</small>`; }
const handleUrl = (pl, h) => { h=String(h||"").trim(); if(!h) return ""; if(/^https?:\/\//i.test(h)) return h;
  h=h.replace(/^@/,""); return pl==="ig" ? "https://www.instagram.com/"+encodeURIComponent(h)+"/" : "https://www.youtube.com/@"+encodeURIComponent(h); };

function renderRivals(){
  const P=$("#pane-rivals"), ro=!canEdit(), rivals=S.rivals;
  const igL=igSeries(), ytL=ytSeries(), igU=igL[igL.length-1], ytU=ytL[ytL.length-1];
  const num = (v, prev) => v==null||v==="" ? `<span class="hint">—</span>` : `<b class="num">${fmt(v)}</b> ${delta(v, prev)}`;
  const rows = rivals.map(r=>{ const [a,b] = lastReading(r).length===2 ? lastReading(r) : [null, lastReading(r)[0]];
    return { r, now:b||{}, prev:a||{} }; });
  P.innerHTML = `
    <div class="note" style="margin-bottom:18px">
      <div class="lbl">Keep an eye on 2nd love</div>
      <b>1st love is our users.</b> <b>2nd love is our competitors.</b><br>
      We watch what they post, how fast they grow and what works for them, then make something <em>better for our users</em>.
    </div>

    <div class="sec-h"><h3>Us vs them</h3><span class="hint">latest numbers · the small number is the change since the reading before</span>
      ${ro?"":`<button class="btn pri" id="rvAdd" style="margin-left:auto">+ Add a competitor</button>`}</div>
    ${rivals.length ? `<div class="tw" style="margin-bottom:24px"><table class="mini rvtab">
      <thead><tr><th>Account</th><th>Instagram followers</th><th>YouTube subscribers</th><th>IG posts / week</th><th>YT videos / week</th><th>Top post views</th><th>Last checked</th></tr></thead>
      <tbody>
        <tr class="us"><td><b>Dubuddy (us)</b></td><td>${igU?num(igU.v):`<span class="hint">—</span>`}</td><td>${ytU?num(ytU.v):`<span class="hint">—</span>`}</td>
          <td><span class="hint">see Summary</span></td><td><span class="hint">see Summary</span></td><td><span class="hint">see Summary</span></td><td class="hint">${igU||ytU?dmy((ytU||igU).d):"—"}</td></tr>
        ${rows.map(({r,now,prev})=>`<tr><td><button class="rvname" data-rvopen="${esc(r.id)}">${esc(r.name)}</button></td>
          <td>${num(now.ig, prev.ig)}</td><td>${num(now.yt, prev.yt)}</td><td>${num(now.igPosts)}</td><td>${num(now.ytPosts)}</td><td>${num(now.topViews)}</td>
          <td class="hint">${now.d?dmy(now.d):"never"}${ro?"":` <button class="btn sm" data-rvlog="${esc(r.id)}" style="margin-left:6px">Log numbers</button>`}</td></tr>`).join("")}
      </tbody></table></div>` : ""}

    ${rivals.length ? `<div class="sec-h"><h3>Their study</h3><span class="hint">the same boxes for every competitor · ${RIVAL_MUST.length} must fill</span></div>
    <div class="rvgrid">${rivals.map(r=>{ const n=rivalFilled(r), ig=handleUrl("ig",r.ig), yt=handleUrl("yt",r.yt), tr=String((r.f||{}).try||"").trim();
      return `<div class="rvcard">
        <div class="row" style="justify-content:space-between"><h4>${esc(r.name)}</h4>
          <span class="badge ${n===RIVAL_MUST.length?"good":"warn"}">${n===RIVAL_MUST.length?"✓ study done":`${n} of ${RIVAL_MUST.length} must-fill`}</span></div>
        <div class="row" style="gap:6px">${ig?`<a class="chip" href="${esc(ig)}" target="_blank" rel="noopener">Instagram ↗</a>`:""}${yt?`<a class="chip" href="${esc(yt)}" target="_blank" rel="noopener">YouTube ↗</a>`:""}</div>
        ${tr?`<div class="rvtry"><span class="lbl">We'll try</span><p>${rich(tr)}</p>
          ${ro?"":r.ideaId && IDEAS.some(i=>i.id===r.ideaId)?`<span class="badge good">in Ideation ✓</span>`:`<button class="btn sm pri" data-rvidea="${esc(r.id)}">→ Send to Ideation</button>`}</div>`
          :`<p class="hint" style="margin:0">Not studied yet. Open it and fill the boxes.</p>`}
        <div class="row" style="margin-top:auto"><button class="btn sm" data-rvopen="${esc(r.id)}">${ro?"Read the study":"Open study"}</button>
          ${ro?"":`<button class="btn sm" data-rvlog="${esc(r.id)}">Log numbers</button>`}</div>
      </div>`; }).join("")}</div>`
    : `<div class="empty" style="border:1px dashed var(--line-2);border-radius:var(--r);padding:28px 20px;text-align:center;color:var(--ink-3)">
        <h4 style="color:var(--ink-2);margin-bottom:5px">No competitors yet</h4>
        <p style="margin:0 auto 14px;max-width:52ch;font-size:12.5px">Add the accounts students also follow. Log their numbers every week and fill one short study for each.</p>
        ${ro?"":`<button class="btn pri" id="rvAdd2">+ Add the first competitor</button>`}</div>`}`;
  [$("#rvAdd"),$("#rvAdd2")].forEach(b=>{ if(b) b.onclick=()=>openRival(null); });
  P.querySelectorAll("[data-rvopen]").forEach(b=>b.onclick=()=>openRival(b.dataset.rvopen));
  P.querySelectorAll("[data-rvlog]").forEach(b=>b.onclick=()=>openRivalLog(b.dataset.rvlog));
  P.querySelectorAll("[data-rvidea]").forEach(b=>b.onclick=()=>{
    const r=rivals.find(x=>x.id===b.dataset.rvidea); if(!r) return;
    const i=blankIdea({ idea:(window.RT?RT.plain(r.f.try):String(r.f.try)).trim().slice(0,140), by:meName(), why:"Seen at "+r.name+(r.f.best?": "+r.f.best:""), source:"Competitor: "+r.name });
    IDEAS.unshift(i); r.ideaId=i.id;
    if(save()) toast("Sent to Ideation");
  });
}
/* the study of one competitor (or a new one), in the drawer */
function openRival(id){
  const r = id ? S.rivals.find(x=>x.id===id) : null;
  openDrawer(`<div class="dr-h"><div><div class="lbl">Keep an eye on 2nd love</div>
      <h3 style="margin-top:4px">${r?esc(r.name):"New competitor"}</h3></div><button class="btn sm" id="xClose">Close</button></div>
    <div class="fld"><label for="rv-name">Name<span class="req">*</span></label><input id="rv-name" value="${esc(r?r.name:"")}" placeholder="Physics Wallah, Unacademy CUET…"></div>
    <div class="grid2">
      <div class="fld"><label for="rv-ig">Instagram handle</label><input id="rv-ig" value="${esc(r?r.ig:"")}" placeholder="@handle"></div>
      <div class="fld"><label for="rv-yt">YouTube handle</label><input id="rv-yt" value="${esc(r?r.yt:"")}" placeholder="@channel"></div></div>
    <div class="lbl" style="margin:8px 0 10px">The study · same boxes for every competitor</div>
    ${RIVAL_FIELDS.map(f=>`<div class="fld"><label for="rv-${f.k}">${esc(f.label)}${f.must?`<span class="req">must fill</span>`:""}</label>
      <p class="hint" style="margin:0 0 5px">${esc(f.ask)}</p>
      <textarea id="rv-${f.k}" placeholder="e.g. ${esc(f.ph)}">${esc(r?(r.f[f.k]||""):"")}</textarea></div>`).join("")}
    <div class="row" data-w="1"><button class="btn pri" id="rvSave">Save</button>
      ${r?`<button class="btn danger sm" id="rvDel" style="margin-left:auto">Remove ${esc(r.name)}</button>`:""}</div>`);
  $("#xClose").onclick=closeDrawer;
  const sv=$("#rvSave"); if(sv) sv.onclick=()=>{
    const name=$("#rv-name").value.trim(); if(!name){ toast("Give the competitor a name"); return; }
    const t = r || { id:uid("rv"), readings:[], f:{}, created:today() };
    t.name=name; t.ig=$("#rv-ig").value.trim(); t.yt=$("#rv-yt").value.trim();
    RIVAL_FIELDS.forEach(f=>{ t.f[f.k]=$("#rv-"+f.k).value.trim(); });
    t.updated=today(); t.by=meName();
    if(!r) S.rivals.push(t);
    if(save()){ closeDrawer(); toast(r?"Saved":"“"+name+"” added"); }
  };
  const dl=$("#rvDel"); if(dl) dl.onclick=()=>{ if(!confirm("Remove "+r.name+" and its numbers?")) return;
    S.rivals.splice(S.rivals.indexOf(r),1); if(save()){ closeDrawer(); toast("Removed"); } };
  lockDrawer();
}
/* this week's numbers for one competitor */
function openRivalLog(id){
  const r=S.rivals.find(x=>x.id===id); if(!r) return;
  const last=lastReading(r).pop()||{};
  openDrawer(`<div class="dr-h"><div><div class="lbl">Log numbers</div><h3 style="margin-top:4px">${esc(r.name)}</h3></div>
      <button class="btn sm" id="xClose">Close</button></div>
    <p class="hint" style="margin:0 0 12px">Read these off their profiles once a week. Every reading is kept, so we can see who's growing faster.</p>
    <div class="fld"><label for="rl-d">Date</label><input id="rl-d" type="date" value="${today()}"></div>
    <div class="grid2">
      <div class="fld"><label for="rl-ig">Instagram followers</label><input id="rl-ig" type="number" min="0" placeholder="${last.ig??""}"></div>
      <div class="fld"><label for="rl-yt">YouTube subscribers</label><input id="rl-yt" type="number" min="0" placeholder="${last.yt??""}"></div>
      <div class="fld"><label for="rl-igp">IG posts in the last 7 days</label><input id="rl-igp" type="number" min="0"></div>
      <div class="fld"><label for="rl-ytp">YT videos in the last 7 days</label><input id="rl-ytp" type="number" min="0"></div>
      <div class="fld"><label for="rl-tv">Views on their top post this week</label><input id="rl-tv" type="number" min="0"></div></div>
    <div class="row" data-w="1"><button class="btn pri" id="rlSave">Save reading</button></div>
    ${(r.readings||[]).length?`<div style="margin-top:14px">${[...r.readings].sort((a,b)=>b.d.localeCompare(a.d)).slice(0,8).map(x=>`<div class="cmt" style="display:flex;justify-content:space-between;gap:10px">
      <span>${dmy(x.d)}</span><span style="font-family:var(--mono);font-size:12px;color:var(--ink-2)">IG ${fmt(x.ig)} · YT ${fmt(x.yt)}</span></div>`).join("")}</div>`:""}`);
  $("#xClose").onclick=closeDrawer;
  const n = id => { const v=$("#"+id).value; return v==="" ? null : Number(v); };
  const sv=$("#rlSave"); if(sv) sv.onclick=()=>{
    const d=$("#rl-d").value; if(!d){ toast("Pick a date"); return; }
    const x={ d, ig:n("rl-ig"), yt:n("rl-yt"), igPosts:n("rl-igp"), ytPosts:n("rl-ytp"), topViews:n("rl-tv") };
    if([x.ig,x.yt,x.igPosts,x.ytPosts,x.topViews].every(v=>v==null)){ toast("Fill in at least one number"); return; }
    r.readings = (r.readings||[]).filter(y=>y.d!==d); r.readings.push(x);
    if(save()){ closeDrawer(); toast("Reading saved"); }
  };
  lockDrawer();
}


/* ------------------------------------------------------------ ✅ TASKS
   General jobs for the content team that aren't a piece of content: "put this in the caption", "update the bio"…
   S.tasks = [{ id, title, details, imgs:[], ownerIds:[], labels:[], due, status:todo|doing|done, done, doneAt, doneBy, by, at }] — saved with the space.
   Everyone newly assigned gets an email and a 🔔 (OPT.taskAssigned → idea-mail "assign"). */
let TASKF={ who:[], labels:[], date:"all", view:"board", cursor:"", open:null };
const TK_BASE=[["idea","Ideas"],["todo","To do"],["doing","In progress"],["done","Done"]];
// statuses = the three built-in ones + any the team adds with the ＋ after the last column: S.taskStages=[{id,label}]
function tkStages(){ const extra=(Array.isArray(S.taskStages)?S.taskStages:[]).filter(x=>x&&x.id&&x.label&&!TK_BASE.some(b=>b[0]===x.id));
  const nm=(S.taskNames&&typeof S.taskNames==="object")?S.taskNames:{};   // renamed built-in statuses
  const all=TK_BASE.map(([id,l])=>[id, nm[id]||l]).concat(extra.map(x=>[x.id,x.label])), ord=Array.isArray(S.taskOrder)?S.taskOrder:[];   // S.taskOrder: the columns' order, set with ‹ ›
  const at=id=>{ const i=ord.indexOf(id); return i<0 ? 1000+all.findIndex(x=>x[0]===id) : i; };
  return all.slice().sort((a,b)=>at(a[0])-at(b[0])); }
function tkRenameStage(id){ const cur=(tkStages().find(x=>x[0]===id)||[])[1]||""; const n=(prompt("Rename this status", cur)||"").trim().slice(0,30);
  if(!n || n===cur) return; if(tkStages().some(x=>x[0]!==id && x[1].toLowerCase()===n.toLowerCase())){ toast("That name is already used"); return; }
  const ex=(S.taskStages||[]).find(x=>x.id===id); if(ex) ex.label=n; else { S.taskNames=Object.assign({}, S.taskNames||{}, { [id]:n }); }
  if(save()) toast("Renamed to "+n); renderTasks(); }
function tkMoveStageTo(id, before){ const ids=tkStages().map(x=>x[0]).filter(x=>x!==id); const j=ids.indexOf(before); if(j<0) return; ids.splice(j,0,id); S.taskOrder=ids; if(save()) toast("Status moved"); renderTasks(); }
function tkMoveStage(id, dir){ const ids=tkStages().map(x=>x[0]), i=ids.indexOf(id), j=i+dir; if(i<0||j<0||j>=ids.length) return;
  [ids[i],ids[j]]=[ids[j],ids[i]]; S.taskOrder=ids; if(save()) toast("Status moved"); renderTasks(); }
const TK_LABELS=["Caption","Thumbnail","Bio / profile","Edit","Upload","Design","Research","Comments"];
const TK_COLORS=["#C8511B","#6246D4","#0F7F86","#B3417A","#17784F","#9A7C00","#3B6FB6","#AE2318"];
const taskTeam = () => (OPT.teamPeople && OPT.teamPeople()) || [];
const taskName = id => (taskTeam().find(p=>p.id===id)||{}).name || "";
const taskLate = t => t.status!=="done" && !!t.due && t.due < today();
const tkLabelColor = l => TK_COLORS[hue(String(l).toLowerCase())%TK_COLORS.length];
const tkLabel = l => `<span class="ktag" style="--kc:${tkLabelColor(l)}">${esc(l)}</span>`;
const tkAllLabels = () => [...new Set([...TK_LABELS, ...S.tasks.flatMap(t=>t.labels||[])])];
function tkFix(t){ t.labels=Array.isArray(t.labels)?t.labels:[]; t.ownerIds=Array.isArray(t.ownerIds)?t.ownerIds:[];
  if(!tkStages().some(x=>x[0]===t.status)) t.status = t.done ? "done" : "todo"; t.done = t.status==="done"; return t; }
function tkSetStatus(t, st){ t.status=st; const d=st==="done"; if(d!==!!t.done){ t.done=d; t.doneAt=d?today():""; t.doneBy=d?meName():""; } }
function tkInits(t, max){ const names=(t.ownerIds||[]).map(taskName).filter(Boolean); if(!names.length) return "";
  return `<span class="inits" title="${esc(names.join(", "))}">${names.slice(0,max||4).map(n=>`<i style="background:${INI_COLORS[hue(n.toLowerCase())%INI_COLORS.length]}">${esc(n.charAt(0).toUpperCase())}</i>`).join("")}${names.length>(max||4)?`<i class="more">+${names.length-(max||4)}</i>`:""}</span>`; }
function tkDatePass(t){ const d=TASKF.date, T0=today(); if(d==="all"||d==="pick") return true; if(d==="nodate") return !t.due; if(!t.due) return false;
  if(d==="overdue") return taskLate(t); if(d==="today") return t.due===T0;
  if(d==="yesterday"){ const y=new Date(T0+"T00:00:00"); y.setDate(y.getDate()-1); return t.due===iso(y); }
  if(d.startsWith("on:")) return t.due===d.slice(3);
  const n=new Date(T0+"T00:00:00"); n.setDate(n.getDate()+7); const wk=iso(n);
  if(d==="week") return t.due>=T0 && t.due<=wk; return true; }
const TK_DATES=[["all","Any date"],["today","Today"],["yesterday","Yesterday"],["pick","Pick a date…"],["overdue","⏰ Past due"],["week","Next 7 days"],["nodate","No due date"]];
function tkCard(t, ed){ const names=(t.ownerIds||[]).map(taskName).filter(Boolean), late=taskLate(t), done=t.status==="done";
  return `<div class="kcard tkc ${ed?"":"ro"} ${done?"live":""} ${late?"late":""}" data-tk="${esc(t.id)}" draggable="${ed?"true":"false"}">
    <div class="hotbar" style="background:var(--surface-2);color:var(--ink-2)">👤 ${names.length?esc(names.join(", ")):"Not assigned"}</div>
    ${t.by?`<div class="tkc-rep" title="Who created this task${t.at?" · "+esc(dmy(String(t.at).slice(0,10))):""}">✍️ Reporter: <b>${esc(t.by)}</b></div>`:""}
    <h5>${done?"✓ ":""}${esc(t.title)}</h5>
    <div class="meta">${(t.labels||[]).map(tkLabel).join("")}${t.due?`<span class="chip" ${late?'style="color:var(--crit);border-color:var(--crit);font-weight:600"':""}>${late?"⏰ ":""}${esc(dmy(t.due))}</span>`:""}</div>
    ${t.details?`<div class="tkc-d" style="margin-top:7px">${esc(t.details)}</div>`:""}
    ${(t.imgs||[]).length?`<span class="tk-pics" style="margin-top:7px">${t.imgs.slice(0,3).map(u=>`<img src="${esc(u)}" alt="" loading="lazy">`).join("")}${t.imgs.length>3?`<span class="hint">+${t.imgs.length-3}</span>`:""}</span>`:""}
    <div class="tkc-foot">${done&&t.doneBy?`<span class="hint">✓ ${esc(t.doneBy)}${t.doneAt?" · "+esc(dmy(t.doneAt)):""}</span>`:"<span></span>"}
      <span style="display:flex;gap:6px;align-items:center">${ed&&tkCanDel()?`<button type="button" class="tkc-del" data-tkdel title="Delete this task" aria-label="Delete ${esc(t.title)}">🗑</button>`:""}${tkInits(t)}</span></div></div>`; }
function tkSel(key, icon, opts, single){ const cur=TASKF[key], open=TASKF.open===key;
  const label = single ? (String(cur).startsWith("on:") ? dmy(cur.slice(3)) : (opts.find(o=>o[0]===cur)||opts[0])[1]) : !cur.length ? opts.allLabel : cur.length<=2 ? cur.map(v=>(opts.find(o=>o[0]===v)||[v,v])[1]).join(", ") : cur.length+" selected";
  const on = single ? cur!=="all" : cur.length>0;
  return `<div class="pmsel ${on?"on":""}" data-tksel="${key}"><button type="button" class="pmbtn" aria-haspopup="true" aria-expanded="${open}">${icon} ${esc(label)}</button>
    <div class="pmpop" ${open?"":"hidden"} role="group">${opts.map(([v,t,html])=>`<label><input type="${single?"radio":"checkbox"}" name="tk-${key}" value="${esc(v)}" ${single?((cur===v||(v==="pick"&&String(cur).startsWith("on:")))?"checked":""):(cur.includes(v)?"checked":"")}>${html||esc(t)}</label>`).join("")||`<span class="hint" style="padding:6px 8px;display:block">Nothing yet</span>`}
      ${single&&key==="date"?`<div class="tk-pick" ${cur==="pick"||String(cur).startsWith("on:")?"":"hidden"}><input type="date" data-tkpick value="${String(cur).startsWith("on:")?esc(cur.slice(3)):""}" aria-label="Pick a date"></div>`:""}
      ${single?"":`<div class="pmft"><button type="button" class="btn sm" data-tkclr>Clear</button><button type="button" class="btn sm pri" data-tkok>Done</button></div>`}</div></div>`; }
function renderTasks(){
  const P=$("#pane-tasks"), ed=canEdit(), team=taskTeam(); S.tasks.forEach(tkFix); const T=S.tasks;
  if(!TASKF.cursor) TASKF.cursor=today();
  const labs=[...new Set(T.flatMap(t=>t.labels||[]))].sort();
  TASKF.labels=TASKF.labels.filter(l=>labs.includes(l));
  const pass = t => (!TASKF.who.length || TASKF.who.some(w=> w==="_none" ? !(t.ownerIds||[]).length : (t.ownerIds||[]).includes(w)))
    && (!TASKF.labels.length || TASKF.labels.some(l=>(t.labels||[]).includes(l))) && tkDatePass(t);
  const list=T.filter(pass), open=T.filter(t=>t.status!=="done").length, late=T.filter(taskLate).length;
  const whoOpts=team.map(p=>[p.id,p.name,`${`<span class="inits"><i style="background:${INI_COLORS[hue(String(p.name).toLowerCase())%INI_COLORS.length]}">${esc(String(p.name).charAt(0).toUpperCase())}</i></span>`} ${esc(p.name)}`]).concat([["_none","Not assigned"]]); whoOpts.allLabel="Everyone";
  const labOpts=labs.map(l=>[l,l,tkLabel(l)]); labOpts.allLabel="All labels";
  const sortT=(a,b)=> String(a.due||"9999").localeCompare(String(b.due||"9999")) || String(b.at||"").localeCompare(String(a.at||""));
  let body="";
  if(TASKF.view==="calendar"){
    const cur=new Date(TASKF.cursor+"T00:00:00"), y=cur.getFullYear(), m=cur.getMonth(), TODAY=today();
    const start=(new Date(y,m,1).getDay()+6)%7, dim=new Date(y,m+1,0).getDate();
    let cells=""; for(let i=0;i<start;i++) cells+=`<div class="day pad"></div>`;
    for(let dd=1;dd<=dim;dd++){ const key=iso(new Date(y,m,dd)); const ev=list.filter(t=>t.due===key).sort(sortT);
      cells+=`<div class="day ${key===TODAY?"today":""}" data-tkdate="${key}"><span class="dn" style="display:flex;justify-content:space-between;align-items:center">${dd}${ed?`<button type="button" class="tk-dayadd" data-tkdayadd="${key}" title="Add a task due ${esc(dmy(key))}" aria-label="Add a task due ${esc(dmy(key))}">＋</button>`:""}</span>
        ${ev.map(t=>`<button type="button" class="evt ${t.status==="done"?"live":""}" style="border-left-color:${t.status==="done"?"var(--good)":taskLate(t)?"var(--crit)":(t.labels||[])[0]?tkLabelColor(t.labels[0]):"var(--ink-3)"}" data-tk="${esc(t.id)}" draggable="${ed?"true":"false"}">
          <b>${t.status==="done"?"✓ ":""}${esc(t.title)}</b><span class="evrow"><span class="ktags">${(t.labels||[]).map(tkLabel).join("")}</span>${tkInits(t,3)}</span></button>`).join("")}</div>`; }
    const nodate=list.filter(t=>!t.due&&t.status!=="done");
    body=`<div class="sec-h" style="margin-top:4px"><button class="btn sm" data-tkm="-1">←</button><h3>${cur.toLocaleDateString("en-GB",{month:"long",year:"numeric"})}</h3><button class="btn sm" data-tkm="1">→</button><button class="btn sm" data-tkm="0">Today</button>
        <span class="hint" style="margin-left:auto">${ed?"Drag a task to another day to change its due date · ＋ on a day adds a task on it":""}</span>${ed?`<button class="btn pri sm" id="tkCalNew">+ New task</button>`:""}</div>
      <div style="overflow-x:auto"><div class="cal">${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>`<div class="dow">${d}</div>`).join("")}${cells}</div></div>
      ${nodate.length?`<div class="lbl" style="margin:16px 0 8px">No due date · ${nodate.length}</div><div class="tk-nodate">${nodate.sort(sortT).map(t=>tkCard(t,ed)).join("")}</div>`:""}`;
  } else {
    const STG=tkStages();
    body=`<div class="tk-board" style="grid-template-columns:repeat(${STG.length},minmax(230px,1fr))${ed?" 40px":""}">${STG.map(([id,lab])=>{ const items=list.filter(t=>t.status===id).sort(sortT), custom=!TK_BASE.some(b=>b[0]===id);
      const ix=STG.findIndex(x=>x[0]===id);
      return `<div class="col tk-col" data-tkcol="${esc(id)}"><div class="col-h ${ed?"tk-colh":""}" ${ed?`draggable="true" data-tkcolh="${esc(id)}" title="Drag to move this status · double-click the name to rename it"`:""}><h4>${ed?`<span class="tk-grip" aria-hidden="true">⠿</span>`:""}${esc(lab)}${id==="done"?' <span style="color:var(--good)">✓</span>':""}${ed?`<button type="button" class="tk-ren" data-tkren="${esc(id)}" title="Rename this status" aria-label="Rename ${esc(lab)}">✎</button>`:""}</h4>
          <span style="display:flex;gap:4px;align-items:center">${ed?`<span class="tk-mv"><button type="button" data-tkmv="${esc(id)}|-1" ${ix===0?"disabled":""} title="Move this status left" aria-label="Move ${esc(lab)} left">‹</button><button type="button" data-tkmv="${esc(id)}|1" ${ix===STG.length-1?"disabled":""} title="Move this status right" aria-label="Move ${esc(lab)} right">›</button></span>`:""}<span class="count">${items.length}</span>${ed&&custom?`<button type="button" class="tk-colx" data-tkcolx="${esc(id)}" title="Remove this status" aria-label="Remove status ${esc(lab)}">×</button>`:""}</span></div>
        <div class="tk-items">${items.map(t=>tkCard(t,ed)).join("")||(ed?"":`<div class="dashed" style="margin:0">empty</div>`)}</div>
        ${ed?`<button type="button" class="tk-addcard" data-tkadd="${esc(id)}">＋ Add card</button>`:""}</div>`; }).join("")}
      ${ed?`<button type="button" class="tk-addcol" id="tkAddCol" title="Add a status" aria-label="Add a status">＋</button>`:""}</div>`;
  }
  P.innerHTML=`<div class="sec"><div class="sec-h"><h3>Tasks</h3>
      <span class="hint">General jobs for the content team, not tied to a card · ${open} open${late?` · <b style="color:var(--crit)">${late} past due</b>`:""}</span>
      <span style="margin-left:auto;display:flex;gap:8px;align-items:center"><div class="seg" role="group" aria-label="View"><button data-tkv="board" class="${TASKF.view==="board"?"on":""}">▦ Board</button><button data-tkv="calendar" class="${TASKF.view==="calendar"?"on":""}">📅 Calendar</button></div>
      ${ed?`<button class="btn pri" id="tkNew">+ New task</button>`:""}</span></div>
    <div class="row" style="gap:8px;margin-bottom:14px;flex-wrap:wrap"><span class="lbl">Filter</span>
      ${tkSel("date","📅",TK_DATES,true)}${tkSel("who","👤",whoOpts)}${tkSel("labels","🏷",labOpts)}
      ${TASKF.who.length||TASKF.labels.length||!["all","pick"].includes(TASKF.date)?`<button class="btn sm" id="tkClrAll">Clear filters</button>`:""}
      <span class="hint">${list.length} of ${T.length} task${T.length===1?"":"s"}</span></div>
    ${body}</div>`;
  // view, month, filters
  P.querySelectorAll("[data-tkv]").forEach(b=>b.onclick=()=>{ TASKF.view=b.dataset.tkv; renderTasks(); });
  P.querySelectorAll("[data-tkm]").forEach(b=>b.onclick=()=>{ const n=+b.dataset.tkm; if(!n){ TASKF.cursor=today(); } else { const d=new Date(TASKF.cursor+"T00:00:00"); d.setDate(1); d.setMonth(d.getMonth()+n); TASKF.cursor=iso(d); } renderTasks(); });
  const ca=P.querySelector("#tkClrAll"); if(ca) ca.onclick=()=>{ TASKF.who=[]; TASKF.labels=[]; TASKF.date="all"; TASKF.open=null; renderTasks(); };
  P.querySelectorAll("[data-tksel]").forEach(box=>{ const key=box.dataset.tksel, pop=box.querySelector(".pmpop");
    box.querySelector(".pmbtn").onclick=e=>{ e.stopPropagation(); TASKF.open = TASKF.open===key ? null : key; renderTasks(); };
    pop.onclick=e=>e.stopPropagation();
    pop.querySelectorAll("input").forEach(inp=>inp.onchange=()=>{
      if(inp.dataset.tkpick!=null){ if(inp.value){ TASKF.date="on:"+inp.value; TASKF.open=null; } }
      else if(inp.type==="radio"){ TASKF[key]=inp.value; TASKF.open = inp.value==="pick" ? key : null; } else { TASKF[key]=[...pop.querySelectorAll("input:checked")].map(x=>x.value); TASKF.open=key; }
      renderTasks(); });
    const c=pop.querySelector("[data-tkclr]"); if(c) c.onclick=()=>{ TASKF[key]=[]; renderTasks(); };
    const k=pop.querySelector("[data-tkok]"); if(k) k.onclick=()=>{ TASKF.open=null; renderTasks(); }; });
  P.onclick=e=>{ if(TASKF.open && !(e.target.closest && e.target.closest(".pmsel"))){ TASKF.open=null; renderTasks(); } };
  const nb=P.querySelector("#tkNew"); if(nb) nb.onclick=()=>openTask(null);
  const cn=P.querySelector("#tkCalNew"); if(cn) cn.onclick=()=>openTask(null);
  P.querySelectorAll("[data-tkadd]").forEach(b=>b.onclick=()=>openTask(null,{ status:b.dataset.tkadd }));
  P.querySelectorAll("[data-tkdayadd]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); openTask(null,{ due:b.dataset.tkdayadd }); });
  const ac=P.querySelector("#tkAddCol"); if(ac) ac.onclick=()=>{ const n=(prompt("Name of the new status (e.g. Waiting for approval)")||"").trim().slice(0,30); if(!n) return;
    if(tkStages().some(x=>x[1].toLowerCase()===n.toLowerCase())){ toast("That status already exists"); return; }
    S.taskStages=(Array.isArray(S.taskStages)?S.taskStages:[]).concat([{ id:uid("st"), label:n }]); if(save()) toast("Status added: "+n); renderTasks(); };
  P.querySelectorAll("[data-tkmv]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const [id,dir]=b.dataset.tkmv.split("|"); tkMoveStage(id, +dir); });
  P.querySelectorAll("[data-tkcolx]").forEach(b=>b.onclick=()=>{ const id=b.dataset.tkcolx, lab=(tkStages().find(x=>x[0]===id)||[])[1], n=S.tasks.filter(t=>t.status===id).length;
    if(!confirm(`Remove the status “${lab}”?${n?` Its ${n} task${n>1?"s go":" goes"} back to To do.`:""}`)) return;
    S.tasks.forEach(t=>{ if(t.status===id) tkSetStatus(t,"todo"); }); S.taskStages=(S.taskStages||[]).filter(x=>x.id!==id); if(save()) toast("Status removed"); renderTasks(); });
  // cards: open, delete, drag
  let drag=null;
  P.querySelectorAll("[data-tk]").forEach(el=>{ const t=T.find(x=>x.id===el.dataset.tk); if(!t) return;
    el.addEventListener("click",e=>{ if(drag) return; if(e.target.closest("[data-tkdel]")) return; openTask(t.id); });
    const del=el.querySelector("[data-tkdel]"); if(del) del.onclick=e=>{ e.stopPropagation(); tkDelete(t); };
    if(!ed) return;
    el.addEventListener("dragstart",e=>{ drag=t.id; el.classList.add("dragging"); e.dataTransfer.effectAllowed="move"; try{ e.dataTransfer.setData("text/plain",t.id); }catch(_){ } });
    el.addEventListener("dragend",()=>{ el.classList.remove("dragging"); setTimeout(()=>drag=null,30); P.querySelectorAll(".over,.dropon").forEach(x=>x.classList.remove("over","dropon")); }); });
  if(!ed) return;
  let colDrag=null;
  P.querySelectorAll("[data-tkren]").forEach(b=>{ b.onclick=e=>{ e.stopPropagation(); tkRenameStage(b.dataset.tkren); }; b.setAttribute("draggable","false"); });
  P.querySelectorAll("[data-tkcolh]").forEach(h=>{
    h.ondblclick=()=>tkRenameStage(h.dataset.tkcolh);
    h.addEventListener("dragstart",e=>{ if(drag) return; colDrag=h.dataset.tkcolh; h.parentNode.classList.add("dragging"); e.dataTransfer.effectAllowed="move"; try{ e.dataTransfer.setData("text/plain","col:"+colDrag); }catch(_){ } });
    h.addEventListener("dragend",()=>{ colDrag=null; P.querySelectorAll(".tk-col").forEach(c=>c.classList.remove("dragging","colover")); }); });
  P.querySelectorAll("[data-tkcol]").forEach(col=>{
    col.addEventListener("dragover",e=>{ if(colDrag){ if(colDrag!==col.dataset.tkcol){ e.preventDefault(); col.classList.add("colover"); } return; }
      if(!drag) return; e.preventDefault(); e.dataTransfer.dropEffect="move"; col.classList.add("over"); });
    col.addEventListener("dragleave",e=>{ if(!col.contains(e.relatedTarget)) col.classList.remove("over","colover"); });
    col.addEventListener("drop",e=>{ e.preventDefault(); col.classList.remove("over","colover");
      if(colDrag){ const c=colDrag; colDrag=null; if(c!==col.dataset.tkcol){ const ids=tkStages().map(x=>x[0]); const from=ids.indexOf(c), to=ids.indexOf(col.dataset.tkcol);
          if(from<to){ const nx=ids[to+1]; if(nx) tkMoveStageTo(c, nx); else { const r=ids.filter(x=>x!==c); r.push(c); S.taskOrder=r; if(save()) toast("Status moved"); renderTasks(); } } else tkMoveStageTo(c, col.dataset.tkcol); } return; }
      const t=T.find(x=>x.id===drag); drag=null; if(!t) return;
      const to=col.dataset.tkcol; if(t.status===to) return; tkSetStatus(t,to); if(save()) toast("Moved to "+(tkStages().find(s=>s[0]===to)||[,""])[1]); renderTasks(); }); });
  P.querySelectorAll("[data-tkdate]").forEach(day=>{
    day.ondblclick=e=>{ if(e.target.closest("[data-tk]")) return; openTask(null, { due:day.dataset.tkdate }); };
    day.addEventListener("dragover",e=>{ if(!drag) return; e.preventDefault(); e.dataTransfer.dropEffect="move"; day.classList.add("dropon"); });
    day.addEventListener("dragleave",e=>{ if(!day.contains(e.relatedTarget)) day.classList.remove("dropon"); });
    day.addEventListener("drop",e=>{ e.preventDefault(); day.classList.remove("dropon"); const t=T.find(x=>x.id===drag); drag=null; if(!t) return;
      if(t.due===day.dataset.tkdate) return; t.due=day.dataset.tkdate; if(save()) toast("Due "+dmy(t.due)); renderTasks(); }); });
}
const tkCanDel = () => canEdit() && (!OPT.canDeleteWork || !!OPT.canDeleteWork());   // 🛡 Space permissions → Delete work
function tkDelete(t, after){ if(!tkCanDel()){ toast("You can't delete work in this space"); return false; } if(!confirm(`Delete the task “${t.title}”? This can't be undone.`)) return false;
  const i=S.tasks.indexOf(t); if(i>=0) S.tasks.splice(i,1); if(!save()) return false; toast("Task deleted"); if(after) after(); renderTasks(); return true; }
function openTask(id, preset){
  const isNew=!id, t=isNew ? tkFix(Object.assign({ id:uid("tk"), title:"", details:"", imgs:[], ownerIds:[], labels:[], due:"", status:"todo", done:false, by:meName(), at:new Date().toISOString() }, preset||{})) : S.tasks.find(x=>x.id===id);
  if(!t) return; tkFix(t);
  const team=taskTeam(), asg=t.ownerIds.slice(), was=asg.slice(), imgs=(t.imgs||[]).slice(), labs=t.labels.slice(); let st=t.status;
  openDrawer(`<div class="dr-h"><div><div class="lbl">Tasks</div><h3 style="margin-top:4px">${isNew?"New task":esc(t.title)}</h3></div><button class="btn sm" id="xClose">Close</button></div>
    <div class="fld"><label for="tk-t">What needs doing</label><input id="tk-t" value="${esc(t.title)}" placeholder="Put the Diwali sale code in every caption today"></div>
    <p class="hint" style="margin:-6px 0 12px">✍️ Reporter: <b>${esc(t.by||"—")}</b>${isNew?" (you — set automatically)":t.at?" · created "+esc(dmy(String(t.at).slice(0,10))):""}</p>
    <div class="fld"><label>Status</label><div class="seg tk-seg" role="group">${tkStages().map(([v,l])=>`<button type="button" data-tkst="${esc(v)}" class="${st===v?"on":""}">${esc(l)}</button>`).join("")}</div></div>
    <div class="fld"><label>Labels</label><div class="tk-labs" id="tkLabs"></div>
      <div class="row" style="gap:6px;margin-top:6px"><input id="tk-lab" placeholder="Add a label, e.g. Caption" style="max-width:240px"><button type="button" class="btn sm" id="tkLabAdd">Add</button></div>
      <p class="hint" style="margin:4px 0 0">Shown on the card, like the video tags on the content calendar.</p></div>
    <div class="fld"><label>Assigned to</label><div class="aspick">${team.map(p=>`<button type="button" class="aspp ${asg.includes(p.id)?"on":""}" data-asg="${esc(p.id)}" aria-pressed="${asg.includes(p.id)}"><span class="av">${esc((p.name||"?").trim().charAt(0).toUpperCase())}</span>${esc(p.name)}</button>`).join("")}</div>
      <p class="hint" style="margin:4px 0 0">Everyone new gets an email and a 🔔 when you save.</p></div>
    <div class="fld" style="max-width:220px"><label for="tk-due">Due</label><input id="tk-due" type="date" value="${esc(t.due||"")}"></div>
    ${picBox("tk-d","Details", t.details, imgs, "Anything they need to know — links, the exact wording, a screenshot of what to change…")}
    <div class="row dr-foot"><button class="btn pri" id="tkSave">${isNew?"Create task":"Save changes"}</button><button class="btn" id="tkCancel">Cancel</button>
      ${!isNew&&tkCanDel()?`<button class="btn danger" id="tkDel" style="margin-left:auto">🗑 Delete</button>`:""}</div>
    ${isNew?"":`<div data-cmthost></div>`}`, false, "task:"+t.id);
  const D=$("#drawer");
  $("#xClose").onclick=$("#tkCancel").onclick=()=>closeDrawer(true);
  wirePicBox(D, "tk-d", imgs, ()=>{});
  D.querySelectorAll("[data-tkst]").forEach(b=>b.onclick=()=>{ st=b.dataset.tkst; D.querySelectorAll("[data-tkst]").forEach(x=>x.classList.toggle("on",x===b)); });
  const drawLabs=()=>{ const all=[...new Set([...labs, ...tkAllLabels()])];
    D.querySelector("#tkLabs").innerHTML=all.map(l=>`<button type="button" class="tk-lab ${labs.includes(l)?"on":""}" data-lab="${esc(l)}" style="--kc:${tkLabelColor(l)}" aria-pressed="${labs.includes(l)}">${labs.includes(l)?"✓ ":""}${esc(l)}</button>`).join("");
    D.querySelectorAll("[data-lab]").forEach(b=>b.onclick=()=>{ const l=b.dataset.lab, i=labs.indexOf(l); if(i>=0) labs.splice(i,1); else labs.push(l); drawLabs(); }); };
  drawLabs();
  const addLab=()=>{ const inp=$("#tk-lab"), v=inp.value.trim().slice(0,30); if(!v) return; const ex=tkAllLabels().find(x=>x.toLowerCase()===v.toLowerCase())||v; if(!labs.includes(ex)) labs.push(ex); inp.value=""; drawLabs(); };
  $("#tkLabAdd").onclick=addLab; $("#tk-lab").onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); addLab(); } };
  D.querySelectorAll("[data-asg]").forEach(b=>b.onclick=()=>{ const id=b.dataset.asg, i=asg.indexOf(id); if(i>=0) asg.splice(i,1); else asg.push(id); b.classList.toggle("on",i<0); b.setAttribute("aria-pressed",String(i<0)); });
  $("#tkSave").onclick=()=>{ const title=$("#tk-t").value.trim(); if(!title){ toast("Say what needs doing"); return; }
    const pend=$("#tk-lab").value.trim(); if(pend) addLab();
    Object.assign(t, { title, details:$("#tk-d").value.trim(), imgs:imgs.slice(), ownerIds:asg.slice(), labels:labs.slice(), due:$("#tk-due").value||"" });
    tkSetStatus(t, st);
    if(isNew) S.tasks.unshift(t);
    if(!save()) return;
    const fresh=asg.filter(i=>!was.includes(i)); if(fresh.length && OPT.taskAssigned) OPT.taskAssigned(SPACE, t, fresh);
    closeDrawer(true); toast((isNew?"Task created":"Saved")+(fresh.length?` · ${fresh.map(taskName).filter(Boolean).join(", ")} told by email + 🔔`:"")); renderTasks(); };
  const del=$("#tkDel"); if(del) del.onclick=()=>tkDelete(t, ()=>closeDrawer(true));
  if(!isNew){ mountComments("task", t.id, t.title); setTimeout(()=>{ OPEN={kind:"task",id:t.id}; }); }   // 💬 Activity: comments + history
  setTimeout(()=>{ const e=$("#tk-t"); if(e&&isNew) e.focus(); },30);
}

/* ------------------------------------------------------------ mount */
// "targets" (🤝 Our agreement) is no longer a tab: its saved targets still drive the Summary; people's goals live in 🎯 Individual OKRs
const PANES=["summary","tasks","okrs","ideation","process","schedule","rivals"];
function refresh(){
  if(!R || !S) return;
  PANES.forEach(p=>{ const el=$("#pane-"+p); if(el) el.hidden = p!==TAB; });
  ({targets:renderTargets,summary:renderSummary,tasks:renderTasks,okrs:renderOkrs,ideation:renderIdeation,process:renderProcess,schedule:renderSchedule,rivals:renderRivals})[TAB]();
}
function mount(){
  if(HOST) return;
  HOST=document.createElement("div"); HOST.className="sx-host";
  R=HOST.attachShadow({mode:"open"});
  R.innerHTML=`<style>${CSS}</style><div class="sxroot">
    ${PANES.map(p=>`<section id="pane-${p}" hidden></section>`).join("")}
    <div class="scrim" id="scrim"></div><aside class="drawer" id="drawer"></aside>
    <div class="tt" id="tt"></div><div class="toast" id="toast"></div></div>`;
  $("#scrim").onclick=()=>closeDrawer();
  document.addEventListener("keydown",e=>{ if(e.key==="Escape" && HOST.isConnected) closeDrawer(); });
}

window.SX = {
  openState: ()=>OPEN,
  reopen: o=>{ if(!o||!R) return; if(o.kind==="card"&&CARDS.some(c=>c.id===o.id)) openCard(o.id); else if(o.kind==="idea"&&IDEAS.some(i=>i.id===o.id)) openIdea(o.id);
    else if(o.kind==="task"&&(S.tasks||[]).some(t=>t.id===o.id)){ if(TAB!=="tasks"&&OPT.setTab) OPT.setTab("tasks"); setTimeout(()=>openTask(o.id),60); } },
  normalize: normalize,
  tabs: [["summary","Analysis"],["tasks","Tasks"],["okrs","Individual OKRs"],["ideation","Ideation"],["process","Content Process"],["schedule","Schedule"],["rivals","Keep an Eye on 2nd Love"]],
  /* draw the space. opt: {tab, team, supa, canEdit(), isMember(), me(), people(), save(),
       targets(space), canEditTargets(), saveTargets(space, obj), canDeleteCards()} */
  render: function(space, wrap, opt){
    mount();
    OPT = opt || {};
    if(SPACE!==space){ SPACE=space; if(R) closeDrawer(true); }
    S = normalize(space); IDEAS=S.ideas; CARDS=S.cards; REG=S.reg;
    if(HIST.src!==S) histBase();   // fresh data (opened, or teammates' changes): the starting point for 🕘 History
    // targets: their own saved copy, or (before anyone has saved one) what the space held
    const tRaw = (OPT.targets && OPT.targets(space)) || { targets:S.targets, goals:S.goals };
    /* compared regardless of key order (the database hands keys back in its own order), and unsaved edits in
       Our agreement are never thrown away by a refresh */
    if(TD_SPACE!==(space && space.id)){ TD_SPACE=space && space.id; TDRAFT=null; TDIRTY=false; TG_KEY=""; }   // another space: start fresh
    const tKey = canonJSON(tRaw);
    if(tKey!==TG_KEY){ TG_KEY=tKey; TG=normTargets(tRaw); if(!TDIRTY) TDRAFT=null; }
    if(!FILTERS.vtypes){ FILTERS.vtypes=Object.keys(REG.vtype); FILTERS.platforms=Object.keys(REG.platform); }
    if(!SCHED.vtypes){ SCHED.vtypes=Object.keys(REG.vtype); SCHED.platforms=Object.keys(REG.platform); SCHED.cursor=today(); }
    Object.keys(REG.vtype).forEach(k=>{ if(!FILTERS.vtypes.includes(k)) FILTERS.vtypes.push(k); if(!SCHED.vtypes.includes(k)) SCHED.vtypes.push(k); });
    Object.keys(REG.platform).forEach(k=>{ if(!FILTERS.platforms.includes(k)) FILTERS.platforms.push(k); if(!SCHED.platforms.includes(k)) SCHED.platforms.push(k); });
    TAB = PANES.includes(OPT.tab) ? OPT.tab : "summary";
    if(HOST.parentNode!==wrap) wrap.appendChild(HOST);
    if(LIVE.team!==OPT.team || LIVE.status==="idle") loadLive(false);
    refresh();
    if(window.PIPE) PIPE.attach(R, { onJobs: syncPipelineStages });
    sweepBin();
    if(window.DICTATE) DICTATE.attach(R);   // 🎤 in every text box of this space
  },
  // board counts for the team dashboard: {stageId: n}
  stageCounts: function(space){ const out={}; STAGES.forEach(x=>out[x.id]=0);
    const cards = space.sx && Array.isArray(space.sx.cards) ? space.sx.cards
      : (space.cards||[]).map(o=>({stage:OLD_COL[o && o.col]||"todo"}));   // not opened since the update
    cards.forEach(c=>{ if(out[c.stage]!==undefined) out[c.stage]++; }); return { stages:STAGES, counts:out, total:cards.length }; }
};
})();
