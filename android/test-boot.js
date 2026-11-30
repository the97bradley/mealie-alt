const fs = require("fs");
const path = require("path");
const assets = path.join(__dirname, "app/src/main/assets");

global.window = global;
global.localStorage = {
  store: {},
  getItem(k) { return this.store[k] || null; },
  setItem(k, v) { this.store[k] = String(v); },
};

if (process.argv.includes("--library")) {
  const RECIPES = require(path.join(assets, "recipes.json"));
  const planner = require(path.join(assets, "planner.js"));
  const prefs = {
    shop: "walmart", budget: 80, people: 2, diets: [], priorities: [],
    kitchen: ["oven", "stove", "microwave"], cookingDays: [0, 1, 2, 3, 4],
    mealsPerDay: 1, kidFriendly: false, weekStartDay: 0, alreadyHave: [],
    planAroundHave: true, dislikes: [], lovedDishes: [], hiddenDishes: [], swapCounts: {},
  };
  global.localStorage.store["whipp.v2"] = JSON.stringify({
    prefs, plan: planner.generateWeek(RECIPES, prefs, 7), onboard: 6, checked: {}, seed: 7, tab: "library",
  });
}
let appHtml = "";
const fakeEl = {
  get innerHTML() { return appHtml; },
  set innerHTML(v) { appHtml = String(v); },
  onclick: null,
  oninput: null,
  onchange: null,
  value: "",
  focus() {},
  setSelectionRange() {},
  getAttribute() { return null; },
};
global.document = {
  getElementById(id) { return id === "app" ? fakeEl : fakeEl; },
  querySelector() { return fakeEl; },
  querySelectorAll() { return []; },
};
global.XMLHttpRequest = function () {};
global.XMLHttpRequest.prototype.open = function () {};
global.XMLHttpRequest.prototype.overrideMimeType = function () {};
global.XMLHttpRequest.prototype.send = function () {
  this.status = 200;
  this.responseText = fs.readFileSync(path.join(assets, "recipes.json"), "utf8");
  this.onload();
};

require(path.join(assets, "planner.js"));
require(path.join(assets, "app.js"));

if (appHtml.includes("Could not load recipes")) {
  throw new Error("catalog fetch failed");
}
if (process.argv.includes("--library")) {
  if (!appHtml.includes("1479 dishes")) throw new Error("library missing catalog count:\n" + appHtml.slice(0, 500));
  if ((appHtml.match(/class='dish'/g) || []).length > 24) throw new Error("library should cap the first page");
} else if (!appHtml.includes("Where do you shop?")) {
  throw new Error("onboard did not render after catalog load:\n" + appHtml.slice(0, 400));
}
console.log("ok boot", process.argv.includes("--library") ? "library" : "onboard", "html", appHtml.length);
