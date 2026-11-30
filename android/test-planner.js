const fs = require("fs");
const RECIPES = require("./app/src/main/assets/recipes.json");
const planner = require("./app/src/main/assets/planner.js");
const html = fs.readFileSync("./app/src/main/assets/index.html", "utf8");
const app = fs.readFileSync("./app/src/main/assets/app.js", "utf8");

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const prefs = {
  shop: "walmart",
  budget: 80,
  people: 2,
  diets: ["vegan"],
  priorities: ["plantForward"],
  kitchen: ["oven", "stove", "microwave"],
  cookingDays: [0, 1, 2, 3, 4],
  mealsPerDay: 1,
};

const plan = planner.generateWeek(RECIPES, prefs, 7);
assert(plan.meals.length === 5, "weekday vegan plan should fill 5 slots, got " + plan.meals.length);
assert(plan.meals.every((m) => {
  const r = RECIPES.find((x) => x.id === m.recipeId);
  return r.diets.includes("vegan");
}), "every pick should be vegan");
assert(plan.groceries.length > 0, "shop list should have items");

const before = plan.meals[0].recipeId;
const swapped = planner.swapMeal(plan, RECIPES, prefs, 0, 99);
assert(swapped.meals.length === 5, "swap keeps slot count");
assert(swapped.meals[0].recipeId !== before, "swap should change the first meal");
assert(new Set(swapped.meals.map((m) => m.recipeId)).size === 5, "swap should not duplicate the week");

assert(!html.includes("recipes.js"), "index must not block on recipes.js");
assert(html.includes("recipes") || app.includes("recipes.json"), "catalog must load as JSON");
assert(app.includes('req.open("GET", "recipes.json")'), "app must fetch recipes.json");
assert(RECIPES.length >= 1479, "catalog should include the full Whipp recipe bank, got " + RECIPES.length);
assert(RECIPES.every((r) => r.steps && r.steps.length && r.blurb && (r.image || r.photo)), "every recipe needs method, photo and blurb");
assert(RECIPES.some((r) => r.id === "harissa-chicken-chickpea-traybake"), "known Whipp dish should be present");
assert(Object.values(planner.STORE_MARKET).every((m) => m === "us"), "stores must be US-only");
assert(!Object.keys(planner.STORE_MARKET).includes("tesco"), "UK stores must be gone");
assert(!RECIPES.some((r) => /prawn/i.test(r.name)), "dish names should use shrimp, not prawn");
assert(RECIPES.some((r) => /Shrimp/.test(r.name)), "dish names should use Shrimp");

const { execFileSync } = require("child_process");
const harissa = RECIPES.find((r) => r.id === "harissa-chicken-chickpea-traybake");
assert(harissa.ingredients[0].unit === "oz", "ingredient amounts should be ounces, got " + harissa.ingredients[0].unit);
assert(/lb|oz/.test(harissa.ingredients[0].displayQty), "display qty should be US customary");
const hero = "https://d2hxodptfuw1p7.cloudfront.net/heroes/" + harissa.photo + ".jpg";
const head = execFileSync("curl", ["-sI", "-L", "--max-time", "20", hero], { encoding: "utf8" });
assert(/HTTP\/\d(?:\.\d)? 200/.test(head), "hero CDN should serve " + hero + "\n" + head.slice(0, 200));
assert(/content-type:\s*image\//i.test(head), "hero should be an image\n" + head.slice(0, 200));

const empty = planner.generateWeek(RECIPES, { ...prefs, cookingDays: [] }, 1);
assert(empty.meals.length === 0, "no cooking days means no meals");

console.log("ok", plan.meals.map((m) => m.name).join(", "), "->", swapped.meals[0].name);
