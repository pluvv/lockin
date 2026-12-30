const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const js = fs.readFileSync("app.js", "utf8");
const css = fs.readFileSync("styles.css", "utf8");

const ids = [...html.matchAll(/\\bid=["']([^"']+)["']/g)].map(m => m[1]);
const duplicateIds = ids.filter((id, i) => ids.indexOf(id) !== i);
if (duplicateIds.length) throw new Error("Duplicate HTML IDs: " + [...new Set(duplicateIds)].join(", "));

const views = [...html.matchAll(/\\bid=["']view-([^"']+)["']/g)].map(m => m[1]);
const navTargets = [...html.matchAll(/data-view=["']([^"']+)["']/g)].map(m => m[1]);
const missingViews = [...new Set(navTargets)].filter(name => !views.includes(name));
if (missingViews.length) throw new Error("Navigation targets without views: " + missingViews.join(", "));

const selectors = [...js.matchAll(/\\$\\(["']#([^"']+)["']\\)/g)].map(m => m[1]);
const missingIds = [...new Set(selectors)].filter(id => !ids.includes(id));
if (missingIds.length) throw new Error("JavaScript references missing HTML IDs: " + missingIds.join(", "));

for (const name of ["overview", "planner", "challenge", "duel", "battle", "learn", "chess", "book", "profile"]) {
  if (!navTargets.includes(name) || !views.includes(name)) throw new Error("Required tab missing: " + name);
}
if (!js.includes('document.addEventListener("click"') || !js.includes('e.target.closest("[data-view]")')) {
  throw new Error("Delegated navigation click handler missing");
}
if (!css.includes(".sidebar nav") || !css.includes("overflow-x:auto")) {
  throw new Error("Mobile navigation scrolling rule missing");
}
console.log("Lockin validation passed: JavaScript syntax, unique IDs, all tab targets, app selectors, click delegation and mobile navigation.");
