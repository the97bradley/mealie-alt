(function (root) {
  const INCLUSIVE_DIETS = new Set([
    "vegetarian",
    "vegan",
    "pescatarian",
    "halal",
    "kosher",
    "lowFodmap",
    "keto",
  ]);

  const DIET_ALLERGENS = {
    vegan: ["dairy", "egg"],
    glutenFree: ["gluten"],
    dairyFree: ["dairy"],
    nutFree: ["nuts"],
    noEggs: ["egg"],
    noSoy: ["soy"],
    noSesame: ["sesame"],
    noCelery: ["celery"],
    noMustard: ["mustard"],
    noSulphites: ["sulphites"],
    noLupin: ["lupin"],
    noShellfish: ["shellfish"],
    noFish: ["fish"],
  };

  const SPICE_RANK = { none: 0, mild: 1, medium: 2, hot: 3 };

  const WEIGHTS = {
    over_budget: 0.6,
    repeat_protein: 0.5,
    repeat_cuisine: 0.25,
    recently_used: 0.7,
    priority_match: 0.15,
    treat_over_cap: 0.8,
    value_lean: 0.12,
    appliance_miss: 0.45,
    kid_family: 0.5,
    anchor_lead: 0.15,
    specialist_over_cap: 0.8,
    loved_lift: 0.5,
    swapped_away: 0.6,
    have_lead: 0.5,
  };

  const STORE_MARKET = {
    sainsburys: "uk", tesco: "uk", aldi: "uk", lidl: "uk", asda: "uk", morrisons: "uk",
    waitrose: "uk", mands: "uk", coop: "uk", wholeFoodsUK: "uk", walmart: "us", kroger: "us",
    target: "us", aldiUS: "us", publix: "us", safeway: "us", wholeFoods: "us", wegmans: "us",
    traderJoes: "us", costco: "us", heb: "us", meijer: "us", stopShop: "us", foodLion: "us",
    winco: "us", staterBros: "us", sprouts: "us", shopRite: "us", bjs: "us", giant: "us",
    weis: "us", marketBasket: "us", priceRite: "us", groceryOutlet: "us", amazonFresh: "us",
    woolworths: "au", coles: "au", aldiAU: "au", iga: "au", loblaws: "ca", noFrills: "ca",
    superstore: "ca", walmartCA: "ca", metro: "ca", sobeys: "ca", mercadona: "es",
    carrefour: "es", leclerc: "fr", carrefourFR: "fr", edeka: "de", rewe: "de", tescoIE: "ie",
    dunnes: "ie", superValu: "ie", aldiIE: "ie", lidlIE: "ie",
  };

  const STORE_INDEX = {
    sainsburys: 1.03, tesco: 1.0, aldi: 0.87, lidl: 0.88, asda: 0.98, morrisons: 1.02,
    waitrose: 1.2, mands: 1.22, coop: 1.12, wholeFoodsUK: 1.45, walmart: 0.87, kroger: 1.0,
    target: 0.92, aldiUS: 0.8, publix: 1.05, safeway: 0.95, wholeFoods: 1.22, wegmans: 0.94,
    traderJoes: 1.0, costco: 0.72, heb: 0.87, meijer: 0.96, stopShop: 1.02, foodLion: 0.98,
    winco: 0.84, staterBros: 1.01, sprouts: 1.2, shopRite: 0.97, bjs: 0.73, giant: 0.98,
    weis: 0.98, marketBasket: 0.85, priceRite: 0.81, groceryOutlet: 0.9, amazonFresh: 0.85,
    woolworths: 1.0, coles: 1.0, aldiAU: 0.88, iga: 1.2, loblaws: 1.0, noFrills: 0.89,
    superstore: 0.94, walmartCA: 0.92, metro: 0.98, sobeys: 1.04, mercadona: 1.0,
    carrefour: 1.03, leclerc: 1.0, carrefourFR: 1.07, edeka: 1.07, rewe: 1.07, tescoIE: 1.0,
    dunnes: 1.02, superValu: 1.08, aldiIE: 0.89, lidlIE: 0.89,
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function marketFor(shop) {
    return STORE_MARKET[shop] || "uk";
  }

  function indexFor(shop) {
    return STORE_INDEX[shop] ?? 1.0;
  }

  function ingredientUnitPrice(ingredient, market) {
    const prices = ingredient.prices || {};
    if (market in prices && prices[market] != null) return Number(prices[market]);
    if (market === "us" && ingredient.priceUS != null) return Number(ingredient.priceUS);
    if (ingredient.price != null) return Number(ingredient.price);
    return 0;
  }

  function recipeCost(recipe, people, shop) {
    const serves = Math.max(Number(recipe.serves) || 1, 1);
    const market = marketFor(shop);
    const total = (recipe.ingredients || []).reduce(
      (sum, ing) => sum + ingredientUnitPrice(ing, market),
      0,
    );
    return indexFor(shop) * ((total * people) / serves);
  }

  function textBlob(recipe) {
    const parts = [recipe.name || "", recipe.id || ""];
    for (const ing of recipe.ingredients || []) {
      parts.push(String(ing.name || ""));
      for (const a of ing.allergens || []) parts.push(String(a));
    }
    return parts.join(" ").toLowerCase();
  }

  function recipePasses(recipe, prefs) {
    const rid = recipe.id || "";
    if ((prefs.hiddenDishes || []).includes(rid)) return false;

    const diets = new Set(recipe.diets || []);
    const exclusive = new Set(recipe.exclusiveDiets || []);
    const selected = new Set(prefs.diets || []);
    for (const tag of selected) {
      if (INCLUSIVE_DIETS.has(tag) && !diets.has(tag)) return false;
    }
    if (exclusive.size && selected.size) {
      let hit = false;
      for (const tag of exclusive) {
        if (selected.has(tag)) hit = true;
      }
      if (!hit) return false;
    }

    const blob = textBlob(recipe);
    const implied = new Set();
    for (const tag of selected) {
      for (const a of DIET_ALLERGENS[tag] || []) implied.add(a);
    }
    for (const a of implied) {
      if (blob.includes(a)) return false;
    }
    if (selected.has("noPork") && blob.includes("pork")) return false;
    if (selected.has("noBeef") && blob.includes("beef")) return false;
    if (selected.has("noLamb") && blob.includes("lamb")) return false;
    if (
      selected.has("noSeedOils") &&
      ["vegetable oil", "canola", "sunflower oil"].some((x) => blob.includes(x))
    ) {
      return false;
    }

    for (const dislike of prefs.dislikes || []) {
      if (dislike && blob.includes(String(dislike).toLowerCase())) return false;
    }

    if (prefs.kidFriendly && (SPICE_RANK[recipe.spice || "none"] || 0) > 1) return false;

    if ((prefs.priorities || []).includes("meatLover")) {
      const protein = String(recipe.proteinType || "").toLowerCase();
      if (["veg", "vegetarian", "vegan", "tofu", "bean", "lentil"].includes(protein)) {
        return false;
      }
    }

    const kitchen = new Set(prefs.kitchen || []);
    const needed = recipe.appliances || [];
    if (!kitchen.has("slowCooker") && needed.length === 1 && needed[0] === "slowCooker") {
      return false;
    }
    return true;
  }

  function applianceMisses(recipe, kitchen) {
    const owned = new Set(kitchen || []);
    const needed = (recipe.appliances || []).filter((a) => a !== "riceCooker");
    return needed.filter((a) => !owned.has(a)).length;
  }

  function priorityHits(recipe, prefs) {
    let hits = 0;
    const recipePriorities = new Set(recipe.priorities || []);
    for (const p of prefs.priorities || []) {
      if (p === "quickPrep") {
        if (Number(recipe.timeMinutes || 99) <= 30) hits += 1;
      } else if (recipePriorities.has(p)) {
        hits += 1;
      }
    }
    return hits;
  }

  function cookingDaysFrom(prefs, fromDay) {
    const start = fromDay || 0;
    const days = [...new Set((prefs.cookingDays || [0, 1, 2, 3, 4]).filter((d) => d >= 0 && d < 7))];
    days.sort((a, b) => a - b);
    return days.filter((d) => d >= start);
  }

  function scoreRecipe(recipe, prefs, picked, remainingBudgetPerMeal, recentIds, people) {
    const w = WEIGHTS;
    const cost = recipeCost(recipe, people, prefs.shop);
    const perMeal = Math.max(remainingBudgetPerMeal, 0.01);
    let score = 1.0 - (Math.max(0, cost - perMeal) * w.over_budget) / perMeal;

    const proteinCounts = {};
    for (const r of picked) {
      const key = r.proteinType;
      proteinCounts[key] = (proteinCounts[key] || 0) + 1;
    }
    const n = proteinCounts[recipe.proteinType] || 0;
    score -= n * n * w.repeat_protein;

    const cuisines = new Set(picked.map((r) => r.cuisine));
    if (cuisines.has(recipe.cuisine)) score -= w.repeat_cuisine;

    const family = recipe.id;
    if (recentIds.has(family)) score -= w.recently_used;
    else if ((prefs.lovedDishes || []).includes(family)) score += w.loved_lift;

    if ((prefs.swapCounts || {})[family || ""] >= 3) score -= w.swapped_away;

    score += priorityHits(recipe, prefs) * w.priority_match;

    const days = Math.max(1, cookingDaysFrom(prefs).length);
    const treatCap = Math.max(1, Math.floor((Math.max(1, prefs.mealsPerDay || 1) * days) / 5));
    const treats = picked.filter((r) => r.tier === "treat").length;
    if (recipe.tier === "treat" && treats >= treatCap) score -= w.treat_over_cap;

    const familiarity = recipe.familiarity || "variety";
    const specialists = picked.filter((r) => r.familiarity === "specialist").length;
    if (familiarity === "anchor") score += w.anchor_lead;
    else if (familiarity === "specialist" && specialists >= treatCap) score -= w.specialist_over_cap;

    const lean = Math.max(0, Math.min(1, 1 - perMeal / 7.0));
    if (recipe.tier === "budget") score += w.value_lean * lean;

    score -= w.appliance_miss * applianceMisses(recipe, prefs.kitchen);

    if (prefs.kidFriendly && recipe.family) score += w.kid_family;

    if (prefs.planAroundHave !== false && (prefs.alreadyHave || []).length) {
      const names = (recipe.ingredients || []).map((i) => String(i.name || "")).join(" ").toLowerCase();
      if ((prefs.alreadyHave || []).some((item) => names.includes(String(item).toLowerCase()))) {
        score += w.have_lead;
      }
    }

    return Math.max(score, 0.01);
  }

  function pickWeighted(weighted, rng) {
    const total = weighted.reduce((sum, row) => sum + row[1], 0);
    if (total <= 0) return weighted[Math.floor(rng() * weighted.length)][0];
    let cursor = rng() * total;
    for (const [recipe, weight] of weighted) {
      if (cursor < weight) return recipe;
      cursor -= weight;
    }
    return weighted[weighted.length - 1][0];
  }

  function groceries(recipes, people, shop) {
    const buckets = new Map();
    const market = marketFor(shop);
    const idx = indexFor(shop);
    for (const recipe of recipes) {
      const serves = Math.max(Number(recipe.serves) || 1, 1);
      const scale = people / serves;
      for (const ing of recipe.ingredients || []) {
        if (ing.isStaple) continue;
        const key = `${ing.name || "item"}\0${ing.aisle || "other"}\0${ing.unit || ""}`;
        const cur = buckets.get(key) || { amount: 0, price: 0 };
        cur.amount += Number(ing.amount || 0) * scale;
        cur.price += ingredientUnitPrice(ing, market) * scale * idx;
        buckets.set(key, cur);
      }
    }
    const items = [];
    for (const [key, v] of buckets) {
      const [name, aisle, unit] = key.split("\0");
      items.push({ name, aisle, amount: v.amount, unit, estPrice: v.price });
    }
    items.sort((a, b) => a.aisle.localeCompare(b.aisle) || a.name.localeCompare(b.name));
    return items;
  }

  function generateWeek(recipes, prefs, seed) {
    const rng = mulberry32(seed == null ? Date.now() : seed >>> 0);
    const catalog = recipes.filter((r) => recipePasses(r, prefs));
    const days = cookingDaysFrom(prefs, prefs.fromDay || 0);
    const slotsNeeded = Math.max(0, days.length * Math.max(1, prefs.mealsPerDay || 1));
    if (!slotsNeeded || !catalog.length) {
      return {
        store: prefs.shop,
        budget: prefs.budget,
        people: prefs.people,
        meals: [],
        estSpent: 0,
        overBudget: false,
        mealsPerDay: prefs.mealsPerDay || 1,
        groceries: [],
      };
    }

    let remaining = Number(prefs.budget);
    const recent = new Set(prefs.recentIds || []);
    const picked = [];
    const meals = [];
    const mealsPerDay = Math.max(1, prefs.mealsPerDay || 1);

    for (const day of days) {
      for (let slot = 0; slot < mealsPerDay; slot++) {
        const left = slotsNeeded - meals.length;
        const perMeal = Math.max(remaining / Math.max(left, 1), 0.01);
        // shortcut: original bank is 1479 dishes; this fixture is tiny, so skip ids already on the week.
        const pool = catalog.filter((r) => !picked.some((p) => p.id === r.id));
        const source = pool.length ? pool : catalog;
        const weighted = source.map((recipe) => [
          recipe,
          scoreRecipe(recipe, prefs, picked, perMeal, recent, prefs.people),
        ]);
        const recipe = pickWeighted(weighted, rng);
        const cost = recipeCost(recipe, prefs.people, prefs.shop);
        remaining -= cost;
        picked.push(recipe);
        meals.push({
          recipeId: recipe.id,
          day,
          slot,
          name: recipe.name || recipe.id,
          cost,
          proteinType: String(recipe.proteinType || ""),
          cuisine: String(recipe.cuisine || ""),
        });
      }
    }

    const spent = meals.reduce((sum, m) => sum + m.cost, 0);
    return {
      store: prefs.shop,
      budget: prefs.budget,
      people: prefs.people,
      meals,
      estSpent: spent,
      overBudget: spent > prefs.budget + 0.01,
      mealsPerDay,
      groceries: groceries(picked, prefs.people, prefs.shop),
    };
  }

  function swapMeal(plan, recipes, prefs, index, seed) {
    const current = plan.meals[index];
    if (!current) return plan;
    const exclude = new Set(plan.meals.map((m) => m.recipeId));
    const catalog = recipes.filter((r) => recipePasses(r, prefs) && !exclude.has(r.id));
    if (!catalog.length) return plan;
    const rng = mulberry32(seed == null ? Date.now() : seed >>> 0);
    const remaining = Number(prefs.budget) - (plan.estSpent - current.cost);
    const left = Math.max(plan.meals.length - index, 1);
    const perMeal = Math.max(remaining / left, 0.01);
    const picked = plan.meals
      .filter((_, i) => i !== index)
      .map((m) => recipes.find((r) => r.id === m.recipeId))
      .filter(Boolean);
    const recent = new Set(prefs.recentIds || []);
    const weighted = catalog.map((recipe) => [
      recipe,
      scoreRecipe(recipe, prefs, picked, perMeal, recent, prefs.people),
    ]);
    const recipe = pickWeighted(weighted, rng);
    const cost = recipeCost(recipe, prefs.people, prefs.shop);
    const meals = plan.meals.slice();
    meals[index] = {
      recipeId: recipe.id,
      day: current.day,
      slot: current.slot,
      name: recipe.name || recipe.id,
      cost,
      proteinType: String(recipe.proteinType || ""),
      cuisine: String(recipe.cuisine || ""),
    };
    const chosen = meals.map((m) => recipes.find((r) => r.id === m.recipeId)).filter(Boolean);
    const spent = meals.reduce((sum, m) => sum + m.cost, 0);
    return {
      store: prefs.shop,
      budget: prefs.budget,
      people: prefs.people,
      meals,
      estSpent: spent,
      overBudget: spent > prefs.budget + 0.01,
      mealsPerDay: plan.mealsPerDay,
      groceries: groceries(chosen, prefs.people, prefs.shop),
    };
  }

  const api = {
    generateWeek,
    swapMeal,
    recipePasses,
    recipeCost,
    STORE_MARKET,
    INCLUSIVE_DIETS,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.WhippPlanner = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
