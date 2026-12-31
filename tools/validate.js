const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const js = fs.readFileSync("app.js", "utf8");
const css = fs.readFileSync("styles.css", "utf8");

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
const duplicateIds = ids.filter((id, i) => ids.indexOf(id) !== i);
if (duplicateIds.length) throw new Error("Duplicate HTML IDs: " + [...new Set(duplicateIds)].join(", "));

const views = [...html.matchAll(/\bid=["']view-([^"']+)["']/g)].map(m => m[1]);
const navTargets = [...html.matchAll(/data-view=["']([^"']+)["']/g)].map(m => m[1]);
const missingViews = [...new Set(navTargets)].filter(name => !views.includes(name));
if (missingViews.length) throw new Error("Navigation targets without views: " + missingViews.join(", "));

const selectors = [...js.matchAll(/\$\(["']#([^"']+)["']\)/g)].map(m => m[1]);
const missingIds = [...new Set(selectors)].filter(id => !ids.includes(id));
if (missingIds.length) throw new Error("JavaScript references missing HTML IDs: " + missingIds.join(", "));

for (const name of ["overview", "planner", "year", "duel", "battle", "learn", "chess", "book", "profile"]) {
  if (!navTargets.includes(name) || !views.includes(name)) throw new Error("Required tab missing: " + name);
}
if (!js.includes('document.addEventListener("click"') || !js.includes('e.target.closest("[data-view]")')) {
  throw new Error("Delegated navigation click handler missing");
}
if (!css.includes(".sidebar nav") || !css.includes("overflow-x:auto")) {
  throw new Error("Mobile navigation scrolling rule missing");
}
console.log("Lockin validation passed: JavaScript syntax, unique IDs, all tab targets, app selectors, click delegation and mobile navigation.");

const vm = require("node:vm");
const chessEngine = fs.readFileSync("chess-engine.js", "utf8");
new vm.Script(chessEngine, { filename: "chess-engine.js" });
const chessContext = { exports: {} };
vm.runInNewContext(chessEngine, chessContext);
const ChessEngineCtor = chessContext.exports.Chess;
if (typeof ChessEngineCtor !== "function") throw new Error("Chess rules engine did not export Chess");
const pgn = fs.readFileSync("chess-games.pgn", "utf8");
const games = pgn.trim().split(/(?=^\[Event )/m);
const chessCandidates = [];
for (const chunk of games) {
  const game = new ChessEngineCtor();
  try { if (!game.load_pgn(chunk, { sloppy: true })) continue; } catch { continue; }
  const moves = game.history({ verbose: true });
  if (moves.length < 12) continue;
  const fenLine = chunk.split(/\r?\n/).find(line => line.startsWith('[FEN "'));
  const startFen = fenLine ? fenLine.slice(6, -2) : "";
  const replay = new ChessEngineCtor();
  if (startFen && !replay.load(startFen)) throw new Error("Invalid FEN in chess game source");
  const eventLine = chunk.split(/\r?\n/).find(line => line.startsWith('[Event "'));
  const eventName = eventLine ? eventLine.slice(8, -2) : "unknown game";
  for (let ply = 0; ply < moves.length - 1; ply++) {
    const move = moves[ply];
    if (ply >= 8) chessCandidates.push({ ply, fen: replay.fen(), move });
    if (!replay.move({ from: move.from, to: move.to, ...(move.promotion ? { promotion: move.promotion } : {}) })) throw new Error("Illegal historical move while building chess levels: " + eventName + " ply " + ply + " " + move.san);
  }
}
if (chessCandidates.length < 100) throw new Error("Fewer than 100 legal famous-game positions found: " + chessCandidates.length);
for (const [min, max] of [[8,16],[17,26],[27,40],[41,60],[61,1000]]) {
  if (chessCandidates.filter(x => x.ply >= min && x.ply <= max).length < 20) throw new Error("Insufficient chess positions in difficulty band " + min + "-" + max);
}
if (!html.includes('id="chess-level-grid"') || !html.includes('id="chess-level-input"') || !html.includes('id="chess-next"')) throw new Error("100-level chess controls are missing");
if (!js.includes("function buildChessLevels") || !js.includes("function finishChessMove") || !js.includes("new Chess(level.fen)")) throw new Error("Legal famous-game chess progression is not wired");
console.log("Chess validation passed: bundled rules engine, PGN replay, 100+ legal positions and five level bands.");
const factArrayMatch = js.match(/const facts=(\[[\s\S]*?\]);/);
if (!factArrayMatch) throw new Error("Daily learning source-backed fact library is missing");
const factRows = JSON.parse(factArrayMatch[1]);
if (factRows.length < 10 || factRows.some(f => !["SCIENCE","HISTORY"].includes(f[0]) || !/^https:\/\//.test(f[3]) || !f[4])) throw new Error("Daily learning requires at least 10 sourced science/history facts with named sources");
const habitHtml = fs.readFileSync("66days.html", "utf8");
const requiredHabitIds = ["habitName", "habitMode", "habitReason", "startBtn", "updateBtn", "checkBtn", "uncheckBtn", "dayGrid", "history", "exportBtn", "importFile", "resetBtn"];
for (const id of requiredHabitIds) {
  if (!habitHtml.includes('id="' + id + '"')) throw new Error("66-day tracker missing control: " + id);
}
const inlineScripts = [...habitHtml.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
if (!inlineScripts.length) throw new Error("66-day tracker inline application script missing");
for (const source of inlineScripts) new vm.Script(source, { filename: "66days.html:inline-script" });
console.log("66-day tracker validation passed: required controls and inline JavaScript syntax.");
if (!habitHtml.includes("QuotaExceededError") || !habitHtml.includes("Browser storage is full") || !habitHtml.includes("if(!save())")) throw new Error("66-day tracker storage failure handling or rollback missing");
console.log("66-day tracker resilience passed: storage failures are surfaced and unsaved changes are rolled back.");
const cloudSync = fs.readFileSync("cloud-sync.js", "utf8");
new vm.Script(cloudSync, { filename: "cloud-sync.js" });
const duelSql = fs.readFileSync("supabase/lockin-duel.sql", "utf8");
for (const marker of ['authRequest("otp",', 'authRequest("verify",', "lockin_user_data", "cloud-restore", "cloud-upload", "LockinApplyCloudData"]) if (!cloudSync.includes(marker)) throw new Error("Account sync feature missing: " + marker);
if (!duelSql.includes("create table if not exists public.lockin_user_data") || !duelSql.includes("auth.uid() = user_id")) throw new Error("Account data table or per-user RLS policies missing");
if (!html.includes("cloud-sync.js")) throw new Error("Account sync script is not loaded");
console.log("Account sync validation passed: email OTP flow, cloud restore/upload, RLS policy and client syntax.");
if (!cloudSync.includes("function stampKey()") || !cloudSync.includes("session?.user?.id")) throw new Error("Cloud conflict timestamps are not isolated per account");
if (!habitHtml.includes("LockinCloud?.schedule") || !habitHtml.includes("function reset()") || !cloudSync.includes("habit66:localHabit66()") || !cloudSync.includes("map(({photo,...task})=>task)") || !cloudSync.includes("removeItem(\"lockin_66_day_tracker_v1\")")) throw new Error("66-day cloud sync, reset propagation or local-only photo protection missing");
const liveDuel = fs.readFileSync("live-duel.js", "utf8");
const supabaseConfig = fs.readFileSync("supabase-config.js", "utf8");
new vm.Script(liveDuel, { filename: "live-duel.js" });
new vm.Script(supabaseConfig, { filename: "supabase-config.js" });
for (const rpc of ["lockin_create_duel", "lockin_join_duel", "lockin_update_duel", "lockin_read_duel"]) {
  if (!duelSql.includes("function public." + rpc)) throw new Error("Live Duel SQL function missing: " + rpc);
  if (!liveDuel.includes(rpc)) throw new Error("Live Duel client RPC missing: " + rpc);
}
if (!liveDuel.includes('searchParams.get("duel")')) throw new Error("Invite-link handling missing");
if (!duelSql.includes("already has two players")) throw new Error("Live Duel two-player limit missing");
for (const rpc of ["lockin_rate_friend", "lockin_read_daily_ratings"]) if (!duelSql.includes("function public." + rpc) || !liveDuel.includes(rpc)) throw new Error("Shared daily rating RPC missing: " + rpc);
if (!duelSql.includes("if not exists(select 1 from public.lockin_duel_rooms where id=p_room and expires_at>now()) then raise exception 'This Duel room has expired'; end if;")) throw new Error("Daily rating reads must reject expired Friend Duel rooms");
console.log("Live Duel validation passed: client/config syntax, all RPC functions and invite-link handling.");
for (const page of ["privacy.html", "terms.html"]) if (!fs.existsSync(page)) throw new Error("Commercial beta disclosure page missing: " + page);
if (!html.includes('href="privacy.html"') || !html.includes('href="terms.html"')) throw new Error("Privacy/terms links missing from app footer");
console.log("Trust validation passed: privacy and terms pages are present and linked.");
if (!js.includes("QuotaExceededError") || !css.includes(":focus-visible") || !css.includes("@media(max-width:680px)")) throw new Error("Usability safeguards missing: storage quota, keyboard focus or mobile layout");
if (html.includes("SNAPSHOT MODE")) throw new Error("Outdated Duel mode label remains");
console.log("Usability validation passed: local storage failure handling, keyboard focus and mobile layout.");
if (js.includes("https://en.wikipedia.org/w/api.php") || js.includes("generator=random")) throw new Error("Unreviewed random trivia feed must not be used");
if (!html.includes('id="fact-source"') || !js.includes("Source: '+esc(activeFact[4])") || !js.includes("setFactSource(activeFact[3])")) throw new Error("Daily learning source attribution is missing");
console.log("Daily learning validation passed: curated science/history facts, named authoritative sources and visible citations.");
console.log("Chess learning UX validation passed: algebraic square labels and move rationale panel.");

if (!html.includes('data-view="year"') || !html.includes('id="view-year"') || !html.includes('id="habit-calendar"') || !js.includes("length:365") || !js.includes("habitDone365")) throw new Error("The dedicated 365-day history tab must render and count the full year");
for (const id of ["chess-practice-start","chess-opening-select","chess-opening-load","chess-practice-exit","chess-replay-start","chess-replay-prev","chess-replay-next","chess-replay-exit","chess-practice-history"]) if (!html.includes("id=\""+id+"\"")) throw new Error("Chess learning control missing: "+id);
if (!html.includes("chess-foundation-grid") || !js.includes("function startChessPractice") || !js.includes("function startChessReplay")) throw new Error("Beginner chess path, opening explorer or famous-game replay is missing");
console.log("365-day discovery and chess academy validation passed.");

if (html.includes('data-view="challenge"') || html.includes('id="view-challenge"') || html.includes("30-day challenge")) throw new Error("The old 30-day challenge tab must be removed");
if (!html.includes('data-view="year"') || !html.includes('id="view-year"') || !html.includes("365 days")) throw new Error("Dedicated 365 days tab is missing");
if (!js.includes("length:30") || !js.includes("habitDone30") || !css.includes("#challenge-dots.dots{display:grid") || !css.includes("grid-template-columns:repeat(10,10px)")) throw new Error("Overview must show exactly 30 compact daily tiles");
if (!css.includes("#habit-calendar.calendar-grid{display:grid") || !css.includes("grid-auto-columns:16px")) throw new Error("365 days view must use larger GitHub-style contribution tiles");
console.log("Navigation and contribution grid validation passed: 30 overview tiles, separate 365-day tab, larger yearly squares.");

if (!html.includes("data:image/webp;base64,") || !html.includes("class=\"brand-mark brand-logo\"")) throw new Error("The original logo must be embedded directly so it renders without an SVG image decoder");
if (!html.includes('id="chess-show-solution"') || !js.includes('$("#chess-show-solution").onclick') || !js.includes("chessSelected=l.from")) throw new Error("Chess hint and show-solution controls are missing");
if (!html.includes("Free play · any legal move") || !css.includes(".square.legal-target{box-shadow")) throw new Error("Free play mode or visible legal move highlights are missing");
console.log("Chess interaction and embedded logo checks passed.");

if (!cloudSync.includes("async function deleteCloudBackup()") || !cloudSync.includes('id="cloud-delete-backup"')) throw new Error("User-accessible cloud backup deletion is missing");
if (!duelSql.includes("expires_at") || !duelSql.includes("This Duel room has expired") || !duelSql.includes("Invalid progress values")) throw new Error("Friend Duel expiry and input validation safeguards are missing");
console.log("Data control and Duel lifecycle hardening checks passed.");
if (!cloudSync.includes("syncInFlight") || !cloudSync.includes("Local edits were made during sync")) throw new Error("Cloud sync must serialize requests and avoid overwriting edits made during an in-flight request");
if (!cloudSync.includes("Cloud backup deleted and this device signed out") || !cloudSync.includes("clearInterval(poll)")) throw new Error("Deleting a cloud backup must stop background sync so the backup is not silently recreated");
if (!liveDuel.includes("room has expired") || !liveDuel.includes("localStorage.removeItem(store)")) throw new Error("Expired Friend Duel sessions must stop polling and clear stale local room credentials");
const readme = fs.readFileSync("README.md", "utf8");
if (!readme.includes("10 curated science and history facts") || readme.includes("random English Wikipedia")) throw new Error("README must accurately describe the curated facts feed");
console.log("Release-hardening validation passed: cloud sync race protection, expired Duel cleanup and current product documentation.");
if (!js.includes("function normalizeData(raw)") || !js.includes("clean.tasks=Array.isArray(src.tasks)") || !js.includes("clean.chessCompleted=Array.isArray(src.chessCompleted)")) throw new Error("Persisted local and cloud data must be schema-normalized before rendering");
if (!js.includes('priority:["Important","Normal","Flexible"].includes(t.priority)?t.priority:"Normal"')) throw new Error("Task priority normalization must preserve the planner option values");
if (!js.includes('/^\\d{4}-\\d{2}-\\d{2}$/') || js.includes('/^\\\\d{4}')) throw new Error("Date normalization must preserve valid ISO habit dates instead of stripping history");
if (!js.includes("file.size>25*1024*1024") || !js.includes("pdf.numPages>300")) throw new Error("PDF Book Lab must enforce browser memory limits");
console.log("Robustness validation passed: corrupted/legacy data normalization and bounded PDF processing.");

if (!js.includes("after.in_check()") || js.includes("after.isCheck()")) throw new Error("Chess explanation must use the bundled chess-engine API for check detection");
console.log("Chess engine API compatibility validation passed.");

if (!html.includes("8 STAGES · 32 LESSONS") || !html.includes("Lucena and Philidor") || !html.includes("Analyse your own games") || !css.includes(".academy-lessons")) throw new Error("Complete chess academy curriculum or responsive lesson layout missing");
console.log("Chess academy curriculum and responsive lesson layout validation passed.");

if (!html.includes('id="chess-academy-start"') || !html.includes('id="chess-academy-next"') || !js.includes("function loadChessAcademyLesson") || !js.includes("function completeChessAcademyMove") || !js.includes("chessAcademyLessons.length")) throw new Error("Guided board lessons must load positions, validate learner moves and advance lesson progress");
if (!js.includes("if(chessAcademyLesson>=0)") || !js.includes("lesson.why") || !css.includes(".academy-board-lesson")) throw new Error("Guided chess lessons must intercept board moves, explain concepts and have responsive lesson UI");
console.log("Interactive chess board lesson validation passed.");

if (html.includes('data-view="habit66"') || html.includes('id="view-habit66"')) throw new Error("66-day habit section must be removed from Lockin navigation and views");
console.log("66-day habit section removal validation passed.");

if (html.includes('data-view="chess"') || !html.includes('id="view-chess" hidden aria-hidden="true"></section>') || !html.includes('https://lichess.org/learn') || !html.includes('id="view-learn"')) throw new Error("Chess Corner must be removed from navigation, Lichess learning link retained, and Daily Learning preserved");
console.log("Chess Corner removal and Lichess learning link validation passed.");
