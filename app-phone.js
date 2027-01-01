/* ================= 📱 DU Buddy on the phone: install + alerts + side menu =================
   The site can be installed as an app (manifest.json, sw.js, app/ icons) and every
   🔔 can also arrive as a phone alert, even when the app is closed.
     * Account menu → "📱 Phone app & alerts" opens appPhoneOpen(): how to install
       on this phone, turn alerts on / off, send yourself a test.
     * The device is saved with push_save() (supabase/stage29a_push.sql); the Edge
       Function push-send sends the alerts. Tapping one opens that 🔔.
     * iPhone: alerts only work once the site is on the Home Screen (iOS 16.4+).
     * Signing out takes this phone off the list, so the next person who signs in on
       it doesn't get your alerts. While an admin is in someone else's account
       ("log in as"), the phone stays with the admin.
     * On a phone the side menu is a drawer: ☰ opens it, picking something closes it.
   Uses index.html's globals at call time (SUPA, TEAM, currentUser, toast, NTF …). */
var APPP = { install: null, reg: null };
window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); APPP.install = e; });
window.addEventListener("appinstalled", function () { APPP.install = null; });
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").then(function (r) { APPP.reg = r; }).catch(function () { });
  navigator.serviceWorker.addEventListener("message", function (e) { if (e.data && e.data.type === "ntf") appPhoneShow(e.data.id); });
}

function appPhoneIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); }
function appPhoneInstalled() { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; }
function appPhoneCan() { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }
function appPhoneAsOther() { return typeof loginAsBackSaved === "function" && !!loginAsBackSaved(); }
async function appPhoneSub() { if (!appPhoneCan()) return null; var r = await navigator.serviceWorker.getRegistration(); return r ? r.pushManager.getSubscription() : null; }
async function appPhoneSave(sub) {
  var j = sub.toJSON();
  var r = await SUPA.rpc("push_save", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_device: navigator.userAgent });
  if (r.error) throw new Error(r.error.message);
}
function appPhoneKey(s) {   // the public key as bytes
  s = s.replace(/-/g, "+").replace(/_/g, "/"); var b = atob(s + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(b, function (c) { return c.charCodeAt(0); });
}
async function appPhoneOn() {
  if (await Notification.requestPermission() !== "granted") throw new Error("blocked");   // must come straight from the tap
  var k = await SUPA.functions.invoke("push-send", { body: { action: "key" } });
  if (!k.data || !k.data.key) throw new Error("Alerts aren't set up on the server yet.");
  var reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appPhoneKey(k.data.key) });
  try { await appPhoneSave(sub); } catch (e) { await sub.unsubscribe().catch(function () { }); throw e; }   // never "on" here and unknown to the server
}
async function appPhoneOff() {
  var sub = await appPhoneSub(); if (!sub) return;
  await SUPA.rpc("push_drop", { p_endpoint: sub.endpoint });
  await sub.unsubscribe();
}
/* signing out: never holds it up for long */
function appPhoneSignOut() {
  return Promise.race([appPhoneOff().catch(function () { }), new Promise(function (r) { setTimeout(r, 2500); })]);
}

/* ---------- a tapped alert opens the thing it's about ---------- */
async function appPhoneShow(id) {
  if (!id || !currentUser()) return;
  var find = function () { return NTF.list.find(function (x) { return x.id === id; }); };
  if (!find()) await ntfRefresh();
  var n = find(); if (!n) return;
  ntfMark(n, "read").then(ntfRenderBell);
  var go = !n.video_id && !ntfDrop(n) && ntfRoute(n);
  if (go) go(); else ntfShowBox(n, false);
}
/* after sign-in and the first 🔔 load (notifBoot) */
async function appPhoneBoot() {
  var u = new URL(location.href), id = u.searchParams.get("ntf");
  if (id) { u.searchParams.delete("ntf"); history.replaceState(history.state, "", u); appPhoneShow(id); }
  try {   // keep this device under whoever is signed in
    if (!appPhoneAsOther() && appPhoneCan() && Notification.permission === "granted") { var s = await appPhoneSub(); if (s) await appPhoneSave(s); }
  } catch (_) { }
}

/* ---------- Account → 📱 Phone app & alerts ---------- */
async function appPhoneOpen() {
  var old = document.getElementById("appp"); if (old) old.remove();
  var bg = ntfEl("div", "overlay show"); bg.id = "appp"; bg.style.zIndex = 430;
  var d = ntfEl("div", "dialog"); d.style.maxWidth = "420px"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
  d.appendChild(ntfEl("h3", "", "📱 Phone app & alerts"));
  var b = ntfEl("div", "dlg-body"); d.appendChild(b);
  var f = ntfEl("div", "btns"), x = ntfEl("button", "btn", "Close"); x.type = "button"; x.onclick = function () { bg.remove(); }; f.appendChild(x); d.appendChild(f);
  bg.appendChild(d); bg.onclick = function (e) { if (e.target === bg) bg.remove(); };
  document.body.appendChild(bg);
  await appPhoneDraw(b);
}
async function appPhoneDraw(b) {
  var ios = appPhoneIOS(), on = false;
  try { on = Notification.permission === "granted" && !!(await appPhoneSub()); } catch (_) { }
  b.innerHTML = "";
  var step = function (t, list) {
    var s = ntfEl("div", "appp-sec"); s.appendChild(ntfEl("b", "", t));
    (list || []).forEach(function (l) { s.appendChild(ntfEl("p", "", l)); }); b.appendChild(s); return s;
  };
  var btn = function (s, label, fn, pri) {
    var e = ntfEl("button", "btn" + (pri ? " primary" : ""), label); e.type = "button";
    e.onclick = async function () { e.disabled = true; try { await fn(); } catch (er) { toast(er.message === "blocked" ? "Alerts are blocked — allow notifications for DU Buddy in this phone's settings" : "That didn't work: " + er.message); } await appPhoneDraw(b); };
    s.appendChild(e);
  };
  // 1. the app
  if (appPhoneInstalled()) step("✅ The app is installed");
  else if (ios) step("1. Put DU Buddy on your Home Screen", ["In Safari, tap the Share button (the square with an arrow).", "Choose “Add to Home Screen”, then Add.", "Open DU Buddy from the new icon, sign in, and come back to this page to turn alerts on."]);
  else if (APPP.install) btn(step("1. Install the app", ["It gets its own icon and opens full screen."]), "Install DU Buddy", async function () { var p = APPP.install; APPP.install = null; p.prompt(); await p.userChoice; }, true);
  else step("1. Install the app", ["Open this site in Chrome on your phone, tap ⋮ and choose “Install app” or “Add to Home screen”."]);
  // 2. alerts
  if (!appPhoneCan()) { step("2. Alerts", [ios ? "These can be turned on once DU Buddy is opened from your Home Screen (iOS 16.4 or later)." : "This browser can't show alerts. Use Chrome on Android, or the Home Screen app on iPhone."]); return; }
  if (Notification.permission === "denied") { step("2. Alerts are blocked", ["Allow notifications for DU Buddy in this phone's settings, then open this page again."]); return; }
  if (appPhoneAsOther()) { step("2. Alerts", ["You're in someone else's account. Go back to your own to change this phone's alerts."]); return; }
  if (!on) { btn(step("2. Turn on alerts", ["New work, reminders and every other 🔔 arrive on this phone, even when the app is closed."]), "Turn on alerts", async function () { await appPhoneOn(); toast("Alerts are on"); }, true); return; }
  var s = step("✅ Alerts are on for this phone", ["Lock the screen after pressing test, to see how it arrives."]);
  btn(s, "Send me a test", async function () {
    var r = await SUPA.functions.invoke("push-send", { body: { action: "test", team: TEAM } });
    if (!r.data || !r.data.sent) throw new Error("the alert couldn't be sent. Turn alerts off and on again.");
    toast("Sent — it should arrive in a few seconds");
  }, true);
  btn(s, "Turn off", appPhoneOff);
}
/* in the 🔔 panel: a way in, for phones that don't have alerts yet */
function appPhoneHint(panel) {
  if (!matchMedia("(max-width:820px)").matches || appPhoneAsOther()) return;
  if ("Notification" in window && Notification.permission === "granted") return;
  var f = ntfEl("div", "ntf-pf"), s = ntfEl("button", "", "📱 Get these as alerts on your phone");
  s.onclick = function () { ntfClosePanel(); appPhoneOpen(); };
  f.appendChild(s); panel.appendChild(f);
}

/* ---------- the side menu as a drawer on phones ---------- */
document.addEventListener("DOMContentLoaded", function () {
  var phone = matchMedia("(max-width:820px)"), set = function (on) { document.body.classList.toggle("rail-drawer", on); };
  var back = ntfEl("div", "rail-back"); back.onclick = function () { set(false); }; document.body.appendChild(back);
  document.addEventListener("click", function (e) {   // before the desktop buttons' own handlers
    if (!phone.matches || !e.target.closest) return;
    if (e.target.closest("#rail-open")) { e.stopImmediatePropagation(); set(true); return; }
    if (e.target.closest("#rail-min")) { e.stopImmediatePropagation(); set(false); return; }
    var it = e.target.closest(".rail .ws-item, .rail .ws-sub, .rail .mod"); if (!it || e.target.closest(".ws-menu-btn")) return;
    if (it.classList.contains("ws-parent")) return;   // folds / unfolds what's inside
    var sub = !it.classList.contains("ws-item");
    setTimeout(function () { if (sub || !document.querySelector(".rail .ws-sub")) set(false); }, 0);   // a space with sections: stay open to pick one
  }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#acct-phone")) { document.getElementById("account-overlay").classList.remove("show"); appPhoneOpen(); } });
});
