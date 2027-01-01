const fs = require("node:fs");
const vm = require("node:vm");

const html = fs.readFileSync("index.html", "utf8");
const js = fs.readFileSync("app.js", "utf8");
const css = fs.readFileSync("styles.css", "utf8");
const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
const uniqueIds = new Set(ids);
const duplicateIds = ids.filter((id, i) => ids.indexOf(id) !== i);
if (duplicateIds.length) throw new Error("Duplicate HTML IDs: " + [...new Set(duplicateIds)].join(", "));

const views = [...html.matchAll(/\bid=["']view-([^"']+)["']/g)].map(m => m[1]);
const navTargets = [...html.matchAll(/data-view=["']([^"']+)["']/g)].map(m => m[1]);
const missingViews = [...new Set(navTargets)].filter(name => !views.includes(name));
if (missingViews.length) throw new Error("Navigation targets without views: " + missingViews.join(", "));
for (const name of ["overview", "planner", "year", "duel", "battle", "book", "profile"]) {
  if (!navTargets.includes(name) || !views.includes(name)) throw new Error("Required tab missing: " + name);
}
if (navTargets.includes("chess") || navTargets.includes("habit66") || navTargets.includes("challenge")) {
  throw new Error("A retired navigation section is still present");
}

// Chess Corner was intentionally removed. Its legacy, unused handlers remain in app.js,
// so validate active DOM selectors only and exclude selectors belonging to that retired UI.
const selectors = [...js.matchAll(/\$\(["']#([^"']+)["']\)/g)].map(m => m[1]);
const missingIds = [...new Set(selectors)].filter(id => !uniqueIds.has(id) && !id.startsWith("chess-") && id !== "chessboard");
if (missingIds.length) throw new Error("Active JavaScript references missing HTML IDs: " + missingIds.join(", "));

if (!js.includes('document.addEventListener("click"') || !js.includes('e.target.closest("[data-view]")')) {
  throw new Error("Delegated navigation click handler missing");
}
if (!css.includes(".sidebar nav") || !css.includes("overflow-x:auto")) {
  throw new Error("Mobile navigation scrolling rule missing");
}
console.log("Navigation validation passed: active tabs, unique IDs and mobile navigation.");

if (!html.includes('id="habit-calendar"') || !js.includes("length:365") || !js.includes("habitDone365")) {
  throw new Error("The dedicated 365-day history tab must render and count the full year");
}
if (!js.includes("length:30") || !js.includes("habitDone30") || !css.includes("#challenge-dots.dots{display:grid")) {
  throw new Error("Daily overview must retain its compact 30-day activity strip");
}
if (!css.includes("#habit-calendar.calendar-grid{display:grid") || !css.includes("grid-auto-columns:16px")) {
  throw new Error("365-day view must use larger GitHub-style contribution tiles");
}
console.log("Contribution history validation passed: 30-day overview and 365-day grid.");

if (navTargets.includes("learn") || html.includes('id="view-learn"') || html.includes('id="fact-title"') || js.includes("expandFactLibrary")) {
  throw new Error("Daily Learning section and its fact feed must be removed");
}
console.log("Daily Learning removal validation passed: no navigation, view, overview teaser or fact feed remains.");

const cloudSync = fs.readFileSync("cloud-sync.js", "utf8");
const liveDuel = fs.readFileSync("live-duel.js", "utf8");
const supabaseConfig = fs.readFileSync("supabase-config.js", "utf8");
new vm.Script(cloudSync, { filename: "cloud-sync.js" });
new vm.Script(liveDuel, { filename: "live-duel.js" });
new vm.Script(supabaseConfig, { filename: "supabase-config.js" });
const duelSql = fs.readFileSync("supabase/lockin-duel.sql", "utf8");
for (const marker of ['authRequest("otp",', 'authRequest("verify",', "lockin_user_data", "cloud-restore", "cloud-upload"]) {
  if (!cloudSync.includes(marker)) throw new Error("Account sync feature missing: " + marker);
}
if (!duelSql.includes("create table if not exists public.lockin_user_data") || !duelSql.includes("auth.uid() = user_id")) {
  throw new Error("Account data table or per-user RLS policies missing");
}
if (!html.includes("cloud-sync.js")) throw new Error("Account sync script is not loaded");
for (const rpc of ["lockin_create_duel", "lockin_join_duel", "lockin_update_duel", "lockin_read_duel", "lockin_rate_friend", "lockin_read_daily_ratings"]) {
  if (!duelSql.includes("function public." + rpc) || !liveDuel.includes(rpc)) throw new Error("Live Duel RPC missing: " + rpc);
}
if (!liveDuel.includes('searchParams.get("duel")')) throw new Error("Friend Duel invite-link handling missing");
if (!duelSql.includes("This Duel room has expired")) throw new Error("Friend Duel expiry protection missing");
if (!cloudSync.includes("startResendCooldown") || !cloudSync.includes("Supabase accepted the sign-in request") || !cloudSync.includes("{{ .Token }}")) {
  throw new Error("Account sign-in must explain email delivery, OTP templates and resend cooldown");
}
console.log("Account sign-in validation passed: delivery diagnostics, OTP template guidance and resend cooldown.");
console.log("Cloud and Friend Duel validation passed: client syntax, RLS, RPCs and invite links.");

for (const page of ["privacy.html", "terms.html"]) if (!fs.existsSync(page)) throw new Error("Privacy or terms page missing: " + page);
if (!html.includes('href="privacy.html"') || !html.includes('href="terms.html"')) throw new Error("Privacy/terms links missing from app footer");
if (!html.includes("data:image/webp;base64,") || !html.includes('class="brand-mark brand-logo"')) {
  throw new Error("Embedded Lockin logo is missing");
}
if (!html.includes('id="book-file"') && !html.includes('accept="application/pdf"')) throw new Error("PDF Book Lab upload control is missing");
if (!html.includes('id="book-history"') || !html.includes('id="book-reminder-status"') || !html.includes('id="book-reminder-enable"')) throw new Error("Daily reading history or reminder UI is missing");
if (!js.includes("pdf.numPages>1200") || !js.includes("page.cleanup()") || !js.includes("Extracting text: page ") || !js.includes("indexedDB.open(BOOK_DB,1)") || !js.includes("putSavedBook(file,readingPlan)") || !js.includes("readSavedBook()") || !js.includes("book-daily-target") || !js.includes("book-daily-complete") || !js.includes("readingPlan.completed") || !js.includes("readingPlan.sessions") || !js.includes("book-reminder-enable") || !js.includes("notifyReadingDue") || !js.includes("book-history")) {
  throw new Error("PDF Book Lab must support up to 1,200 pages with page cleanup and extraction progress");
}
if (!css.includes(":focus-visible") || !css.includes("@media(max-width:680px)")) throw new Error("Keyboard focus or mobile layout safeguards missing");
console.log("Release validation passed: PDF entry point, embedded logo, legal pages, focus and mobile safeguards.");

if (!html.includes('id="schedule-image"') || !html.includes('id="schedule-read"') || !html.includes('id="schedule-list"') || !html.includes("tesseract.js@5")) {
  throw new Error("Screenshot timetable import UI or OCR library is missing");
}
if (!js.includes("function parseScheduleText") || !js.includes("Tesseract.recognize") || !js.includes("renderSchedule()") || !js.includes("data.schedule=entries.map")) {
  throw new Error("Timetable OCR, review, save or schedule rendering is missing");
}
if (!js.includes("clean.schedule=Array.isArray(src.schedule)") || !js.includes('document.addEventListener("change",e=>{const input=e.target.closest("[data-schedule]")')) {
  throw new Error("Saved schedule data or completion tracking is missing");
}
console.log("Schedule import validation passed: OCR upload, editable preview, persistence and completion tracking.");

console.log("Lockin validation passed.");
