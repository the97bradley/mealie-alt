import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const planner = require("../android/app/src/main/assets/planner.js");
const recipes = require("../android/app/src/main/assets/recipes.js");

const vegan = planner.generateWeek(
  recipes,
  {
    shop: "tesco",
    budget: 80,
    people: 2,
    diets: ["vegan"],
    cookingDays: [0, 1, 2, 3, 4],
    kitchen: ["oven", "hob", "microwave"],
    mealsPerDay: 1,
  },
  7,
);

assert.ok(vegan.meals.length);
const allowed = new Set(["chickpea-stew", "tofu-stir-fry", "lentil-dal"]);
for (const meal of vegan.meals) {
  assert.ok(allowed.has(meal.recipeId), meal.recipeId);
  assert.ok(!["chicken-traybake", "pork-chops", "salmon-bowl"].includes(meal.recipeId));
}

const two = planner.recipeCost(recipes[0], 2, "tesco");
const four = planner.recipeCost(recipes[0], 4, "tesco");
assert.ok(Math.abs(four - two * 2) < 1e-9);

const waitrose = planner.recipeCost(
  recipes.find((r) => r.id === "chicken-traybake"),
  2,
  "waitrose",
);
const tesco = planner.recipeCost(
  recipes.find((r) => r.id === "chicken-traybake"),
  2,
  "tesco",
);
assert.ok(waitrose > tesco);

console.log("ok", vegan.meals.length, "vegan meals");
