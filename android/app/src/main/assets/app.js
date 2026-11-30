(function () {
  let RECIPES = [];
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const DIETS = [
    "vegetarian", "vegan", "pescatarian", "glutenFree", "dairyFree", "nutFree",
    "noPork", "halal", "kosher", "lowFodmap", "keto", "noFish", "noShellfish",
    "noBeef", "noLamb", "noEggs", "noSoy", "noSesame", "noCelery", "noMustard",
    "noSulphites", "noLupin", "noSeedOils",
  ];
  const PRIORITIES = [
    "quickPrep", "highProtein", "familyFavourites", "healthy", "lowCarb",
    "gutFriendly", "comfortFood", "plantForward", "batchCook", "antiInflammatory",
    "lowFat", "lowCalorie", "meatLover", "lowerSugar", "highFibre", "macroTargets",
  ];
  const APPLIANCES = ["oven", "hob", "airFryer", "microwave", "riceCooker", "slowCooker"];
  const STORE_LABELS = {
    sainsburys: "Sainsbury's", tesco: "Tesco", aldi: "Aldi", lidl: "Lidl", asda: "Asda",
    morrisons: "Morrisons", waitrose: "Waitrose", mands: "M&S", coop: "Co-op",
    wholeFoodsUK: "Whole Foods UK", walmart: "Walmart", kroger: "Kroger", target: "Target",
    aldiUS: "Aldi US", publix: "Publix", safeway: "Safeway", wholeFoods: "Whole Foods",
    wegmans: "Wegmans", traderJoes: "Trader Joe's", costco: "Costco", heb: "H-E-B",
    meijer: "Meijer", stopShop: "Stop & Shop", foodLion: "Food Lion", winco: "WinCo",
    staterBros: "Stater Bros", sprouts: "Sprouts", shopRite: "ShopRite", bjs: "BJ's",
    giant: "Giant", weis: "Weis", marketBasket: "Market Basket", priceRite: "Price Rite",
    groceryOutlet: "Grocery Outlet", amazonFresh: "Amazon Fresh", woolworths: "Woolworths",
    coles: "Coles", aldiAU: "Aldi AU", iga: "IGA", loblaws: "Loblaws", noFrills: "No Frills",
    superstore: "Superstore", walmartCA: "Walmart CA", metro: "Metro", sobeys: "Sobeys",
    mercadona: "Mercadona", carrefour: "Carrefour", leclerc: "Leclerc", carrefourFR: "Carrefour FR",
    edeka: "Edeka", rewe: "Rewe", tescoIE: "Tesco IE", dunnes: "Dunnes", superValu: "SuperValu",
    aldiIE: "Aldi IE", lidlIE: "Lidl IE",
  };
  const MARKET_CCY = { uk: "GBP", us: "USD", au: "AUD", ca: "CAD", es: "EUR", fr: "EUR", de: "EUR", ie: "EUR" };
  const KEY = "whipp.v2";

  function label(id) {
    const named = {
      glutenFree: "Gluten-free", dairyFree: "Dairy free", nutFree: "Nut free",
      noPork: "No pork", noFish: "No fish", noShellfish: "No shellfish", noBeef: "No beef",
      noLamb: "No lamb", noEggs: "No eggs", noSoy: "No soy", noSesame: "No sesame",
      noCelery: "No celery", noMustard: "No mustard", noSulphites: "No sulphites",
      noLupin: "No lupin", noSeedOils: "No seed oils", lowFodmap: "Low FODMAP",
      quickPrep: "Quick prep", highProtein: "High protein", familyFavourites: "Family favourites",
      lowCarb: "Low carb", gutFriendly: "Gut friendly", comfortFood: "Comfort food",
      plantForward: "Plant-forward", batchCook: "Batch cook", antiInflammatory: "Anti inflammatory",
      lowFat: "Low fat", lowCalorie: "Low calorie", meatLover: "Meat lover",
      lowerSugar: "Lower sugar", highFibre: "High fibre", macroTargets: "Macro targets",
      airFryer: "Air fryer", riceCooker: "Rice cooker", slowCooker: "Slow cooker",
    };
    if (named[id]) return named[id];
    return String(id).replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
  }

  function hue(id) {
    let h = 0;
    for (let i = 0; i < String(id).length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return "hsl(" + (h % 360) + " 42% 72%)";
  }

  const HERO = "https://d2hxodptfuw1p7.cloudfront.net/heroes/";

  function heroUrl(rec) {
    const slug = rec && (rec.photo || rec.id);
    return slug ? HERO + slug + ".jpg" : "";
  }

  function photo(rec, cls) {
    const src = heroUrl(rec);
    if (src) {
      return "<img class='" + cls + "' src='" + src + "' alt='" + escapeHtml(rec.name) + "' loading='lazy' onerror=\"this.outerHTML='<span class=\\'plate\\' style=\\'--hue:" + hue(rec && rec.id) + "\\'></span>'\">";
    }
    return "<span class='plate' style='--hue:" + hue(rec && rec.id) + "'></span>";
  }


  function defaultPrefs() {
    return {
      shop: "tesco",
      budget: 80,
      people: 2,
      diets: [],
      priorities: [],
      kitchen: ["oven", "hob", "microwave"],
      cookingDays: [0, 1, 2, 3, 4],
      mealsPerDay: 1,
      kidFriendly: false,
      weekStartDay: 0,
      alreadyHave: [],
      planAroundHave: true,
      dislikes: [],
      lovedDishes: [],
      hiddenDishes: [],
      swapCounts: {},
    };
  }

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "null") || { prefs: defaultPrefs(), plan: null, onboard: 0, checked: {}, seed: 7 };
    } catch (e) {
      return { prefs: defaultPrefs(), plan: null, onboard: 0, checked: {}, seed: 7 };
    }
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify({
      prefs: state.prefs, plan: state.plan, onboard: state.onboard,
      checked: state.checked, seed: state.seed, tab: state.tab,
    }));
  }

  const state = Object.assign({ tab: "plan", route: "home", recipeId: null, mealIndex: null, toast: "", storeQuery: "" }, load());
  if (!state.prefs) state.prefs = defaultPrefs();
  if (!state.checked) state.checked = {};

  function fmt(n, shop) {
    const market = (WhippPlanner.STORE_MARKET || {})[shop || state.prefs.shop] || "uk";
    return new Intl.NumberFormat(undefined, { style: "currency", currency: MARKET_CCY[market] || "GBP" }).format(n);
  }

  function toast(msg) {
    state.toast = msg;
    render();
    setTimeout(() => { if (state.toast === msg) { state.toast = ""; render(); } }, 2400);
  }

  function go(route, extra) {
    Object.assign(state, extra || {}, { route: route });
    render();
    save();
  }

  window.WhippGoBack = function () {
    if (state.route === "recipe" || state.route === "settings" || state.route === "congrats") {
      go("home");
      return true;
    }
    if (state.route === "onboard" && state.onboard > 0 && !state.plan) {
      state.onboard -= 1;
      render();
      save();
      return true;
    }
    return false;
  };

  function toggle(list, value) {
    const next = list.slice();
    const i = next.indexOf(value);
    if (i >= 0) next.splice(i, 1);
    else next.push(value);
    return next;
  }

  function generate(seed) {
    if (!RECIPES.length) {
      toast("Recipes are still loading.");
      return;
    }
    state.seed = seed == null ? (Date.now() >>> 0) : seed;
    state.plan = WhippPlanner.generateWeek(RECIPES, state.prefs, state.seed);
    state.checked = {};
    save();
  }

  function recipeById(id) {
    return RECIPES.find((r) => r.id === id);
  }

  function el(html) {
    const wrap = document.createElement("div");
    wrap.innerHTML = html;
    return wrap.firstElementChild;
  }

  function chips(items, selected, attr) {
    return items.map((id) => {
      const on = selected.indexOf(id) >= 0;
      return "<button type='button' class='chip' data-" + attr + "='" + id + "' aria-pressed='" + on + "'>" + label(id) + "</button>";
    }).join("");
  }

  function renderOnboard() {
    const p = state.prefs;
    const step = state.onboard || 0;
    const steps = [
      {
        title: "Where do you shop?",
        hint: "Prices of meal plans adapt to your choice.",
        body: storePicker(),
      },
      {
        title: "Weekly grocery cap",
        hint: "Slide to set your weekly grocery cap.",
        body:
          "<p class='row'><b>" + fmt(p.budget) + "</b></p>" +
          "<input id='budget' type='range' min='20' max='250' step='5' value='" + p.budget + "'>",
      },
      {
        title: "Who is eating?",
        hint: "Two people and weekdays, unless you change it.",
        body:
          "<div class='stepper'><button type='button' id='people-minus'>-</button><b>" + p.people + "</b><button type='button' id='people-plus'>+</button></div>" +
          "<p class='hint'>Cooking days</p><div class='days' id='days'>" +
          DAYS.map((d, i) => "<button type='button' class='chip' data-day='" + i + "' aria-pressed='" + (p.cookingDays.indexOf(i) >= 0) + "'>" + d[0] + "</button>").join("") +
          "</div>" +
          "<p class='hint'>Kid friendly</p>" +
          "<button type='button' class='chip' id='kid' aria-pressed='" + p.kidFriendly + "'>Kid friendly</button>",
      },
      {
        title: "Dietary needs",
        hint: "Dietary needs and every recipe will use olive oil.",
        body: "<div class='chips' id='diets'>" + chips(DIETS, p.diets, "diet") + "</div>",
      },
      {
        title: "Priorities",
        hint: "Select the preferences that shape your meal plans.",
        body: "<div class='chips' id='priorities'>" + chips(PRIORITIES, p.priorities, "priority") + "</div>",
      },
      {
        title: "Already in your kitchen",
        hint: "Plan meals around these. Skip if the cupboards are a mystery.",
        body:
          "<input id='have' type='text' placeholder='chicken, rice, chickpeas' value='" + escapeHtml((p.alreadyHave || []).join(", ")) + "'>",
      },
      {
        title: "Your kitchen",
        hint: "Oven, hob and microwave are on unless you say otherwise.",
        body: "<div class='chips' id='kitchen'>" + chips(APPLIANCES, p.kitchen, "app") + "</div>",
      },
    ];
    const s = steps[Math.min(step, steps.length - 1)];
    const last = step >= steps.length - 1;
    return (
      "<section class='screen forest'>" +
      "<button type='button' class='back' id='back'>" + (step ? "Back" : "") + "</button>" +
      "<p class='mark'>Whipp</p>" +
      "<h2>" + s.title + "</h2>" +
      "<p class='hint'>" + s.hint + "</p>" +
      s.body +
      "<button type='button' class='cta' id='next'>" + (last ? "Plan your week" : "Continue") + "</button>" +
      "</section>"
    );
  }

  function storePicker() {
    const q = (state.storeQuery || "").toLowerCase();
    const keys = Object.keys(WhippPlanner.STORE_MARKET || STORE_LABELS);
    const rows = keys.filter((k) => labelStore(k).toLowerCase().includes(q)).map((k) => {
      const on = state.prefs.shop === k;
      return "<button type='button' class='rowbtn' data-store='" + k + "' aria-pressed='" + on + "'><span>" + labelStore(k) + "</span><span>" + (WhippPlanner.STORE_MARKET[k] || "").toUpperCase() + "</span></button>";
    }).join("");
    return "<input id='storeq' type='text' placeholder='Search stores' value='" + escapeHtml(state.storeQuery || "") + "'><div class='stores'>" + rows + "</div>";
  }

  function labelStore(id) {
    return STORE_LABELS[id] || label(id);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function renderPlan() {
    const plan = state.plan;
    const meals = plan && plan.meals ? plan.meals : [];
    const byDay = {};
    meals.forEach((m, i) => { byDay[m.day] = { meal: m, index: i }; });
    const days = [];
    for (let d = 0; d < 7; d++) days.push(d);
    const spent = plan ? plan.estSpent : 0;
    const over = plan && plan.overBudget;
    return (
      "<section class='screen'>" +
      "<p class='mark'>Whipp</p>" +
      "<h2>This week</h2>" +
      "<div class='spend" + (over ? " over" : "") + "'><b>" + fmt(spent) + "</b> of " + fmt(state.prefs.budget) + (over ? " over budget" : "") + "</div>" +
      "<ol class='meals'>" + days.map((d) => {
        const row = byDay[d];
        if (!row) {
          return "<li><button type='button' class='meal' disabled><span class='day'>" + DAYS[d] + "</span><span class='empty'>No meal planned</span><span></span></button></li>";
        }
        const rec = recipeById(row.meal.recipeId);
        return "<li><button type='button' class='meal' data-open='" + row.index + "'>" +
          photo(rec, "photo") +
          "<span><span class='day'>" + DAYS[d] + "</span><span class='name'>" + escapeHtml(row.meal.name) + "</span></span>" +
          "<span class='price'>" + fmt(row.meal.cost) + (rec ? "<br>" + rec.timeMinutes + " min" : "") + "</span></button></li>";
      }).join("") + "</ol>" +
      "<button type='button' class='ghost' id='nextweek'>Plan next week</button>" +
      "</section>" + tabbar("plan")
    );
  }

  function renderList() {
    const groceries = (state.plan && state.plan.groceries) || [];
    const groups = {};
    groceries.forEach((g) => {
      const aisle = g.aisle || "other";
      (groups[aisle] = groups[aisle] || []).push(g);
    });
    const shop = state.prefs.shop;
    let cart = "";
    if (shop === "kroger") cart = "<button type='button' class='cta' id='cart'>Open my Kroger cart</button>";
    if (shop === "walmart") cart = "<button type='button' class='cta' id='cart'>Open my Walmart cart</button>";
    const body = Object.keys(groups).sort().map((aisle) => {
      return "<p class='aisle'>" + label(aisle) + "</p>" + groups[aisle].map((g) => {
        const key = g.name;
        const on = !!state.checked[key];
        const amt = Math.round(g.amount * 10) / 10;
        return "<label class='groc" + (on ? " done" : "") + "'><input type='checkbox' data-item='" + escapeHtml(key) + "'" + (on ? " checked" : "") + "><span>" + escapeHtml(g.name) + (g.unit ? ", " + amt + g.unit : "") + "</span><span>" + fmt(g.estPrice) + "</span></label>";
      }).join("");
    }).join("");
    return (
      "<section class='screen'><p class='mark'>Whipp</p><h2>Shop list</h2>" +
      (groceries.length ? body : "<p class='hint'>Plan a week first, then add meals to it.</p>") +
      cart + "</section>" + tabbar("list")
    );
  }

  function renderLibrary() {
    const q = (state.storeQuery || "").toLowerCase();
    const hits = RECIPES.filter((r) => {
      const blob = (r.name + " " + (r.blurb || "") + " " + r.cuisine).toLowerCase();
      return blob.includes(q);
    });
    const cap = q.length >= 2 ? 40 : 24;
    const rows = hits.slice(0, cap).map((r) => {
      const loved = (state.prefs.lovedDishes || []).indexOf(r.id) >= 0;
      const cost = fmt(WhippPlanner.recipeCost(r, state.prefs.people, state.prefs.shop));
      return "<button type='button' class='dish' data-recipe='" + r.id + "'>" +
        photo(r, "hero") +
        "<span class='body'><span class='name'>" + escapeHtml(r.name) + "</span>" +
        "<span class='day'>" + r.timeMinutes + " min · " + r.kcal + " kcal · " + (loved ? "Loved" : cost) + "</span>" +
        "<span class='day'>" + escapeHtml(r.blurb || "") + "</span></span></button>";
    }).join("");
    const more = hits.length > cap ? "<p class='hint'>" + (hits.length - cap) + " more. Search to narrow.</p>" : "";
    return (
      "<section class='screen'><p class='mark'>Whipp</p><h2>Recipes</h2>" +
      "<p class='hint'>" + RECIPES.length + " dishes. Search, then open one for the method.</p>" +
      "<input id='storeq' type='text' placeholder='Search recipes' value='" + escapeHtml(state.storeQuery || "") + "'>" +
      "<div class='meals' style='margin-top:0.8rem'>" + rows + "</div>" + more + "</section>" + tabbar("library")
    );
  }

  function renderSettings() {
    const p = state.prefs;
    return (
      "<section class='screen'><p class='mark'>Whipp</p><h2>Change my preferences</h2>" +
      "<p class='hint'>Week starts on</p><div class='chips' id='weekstart'>" +
      DAYS.map((d, i) => "<button type='button' class='chip' data-start='" + i + "' aria-pressed='" + (p.weekStartDay === i) + "'>" + d + "</button>").join("") +
      "</div>" +
      "<button type='button' class='cta' id='reprefs'>Change my preferences</button>" +
      "<button type='button' class='ghost' id='join'>Join a household</button>" +
      "<p class='hint'>Join my Whipp household. Everyone now sees the same weekly plan.</p>" +
      "</section>" + tabbar("settings")
    );
  }

  function renderRecipe() {
    const rec = recipeById(state.recipeId);
    if (!rec) return renderPlan();
    const loved = (state.prefs.lovedDishes || []).indexOf(rec.id) >= 0;
    const ings = (rec.ingredients || []).map((i) =>
      "<li><span>" + escapeHtml(i.name) + "</span><span>" + escapeHtml(i.displayQty || (String(i.amount || "") + (i.unit ? " " + i.unit : ""))) + "</span></li>"
    ).join("");
    const steps = (rec.steps || []).map((s) => "<li>" + escapeHtml(s) + "</li>").join("");
    return (
      "<section class='screen'><button type='button' class='back' id='back'>Back</button>" +
      photo(rec, "hero") +
      "<h2>" + escapeHtml(rec.name) + "</h2>" +
      "<p class='hint'>" + escapeHtml(rec.blurb || "") + "</p>" +
      "<p class='macro'>" + rec.timeMinutes + " min · serves " + rec.serves + " · " + rec.kcal + " kcal</p>" +
      "<p class='macro'>" + rec.protein + "g protein · " + rec.carbs + "g carbs · " + rec.fat + "g fat</p>" +
      "<p class='hint'>" + escapeHtml(rec.cuisine) + " · " + label(rec.tier) + " · " + fmt(WhippPlanner.recipeCost(rec, state.prefs.people, state.prefs.shop)) + "</p>" +
      "<h3>Ingredients</h3><ul class='ings'>" + ings + "</ul>" +
      "<h3>Method</h3><ol class='method'>" + steps + "</ol>" +
      (state.mealIndex != null ? "<button type='button' class='cta' id='swap'>Swap this meal</button>" : "") +
      "<button type='button' class='ghost' id='love'>" + (loved ? "Loved" : "Love this") + "</button>" +
      "</section>"
    );
  }

  function renderCongrats() {
    return (
      "<section class='overlay'><h2>Congratulations! You just solved dinner forever (and lunch! if you explore your settings).</h2>" +
      "<p class='hint'>Your tailored meal plan and groceries are ready.</p>" +
      "<button type='button' class='cta' id='seeplan'>See this week</button></section>"
    );
  }

  function tabbar(current) {
    const tabs = [["plan", "Plan"], ["list", "List"], ["library", "Recipes"], ["settings", "Settings"]];
    return "<nav class='tabbar'>" + tabs.map((t) =>
      "<button type='button' data-tab='" + t[0] + "'" + (t[0] === current ? " aria-current='page'" : "") + ">" + t[1] + "</button>"
    ).join("") + "</nav>";
  }

  function render() {
    const root = document.getElementById("app");
    let html;
    if (state.route === "congrats") html = renderCongrats();
    else if (state.route === "recipe") html = renderRecipe();
    else if (state.route === "onboard" || (!state.plan && state.route !== "settings")) html = renderOnboard();
    else if (state.tab === "list") html = renderList();
    else if (state.tab === "library") html = renderLibrary();
    else if (state.tab === "settings" || state.route === "settings") html = renderSettings();
    else html = renderPlan();
    if (state.toast) html += "<div class='toast' role='status'>" + escapeHtml(state.toast) + "</div>";
    root.innerHTML = html;
    bind();
  }

  function bind() {
    const $ = (sel) => document.querySelector(sel);
    const all = (sel) => [...document.querySelectorAll(sel)];
    if ($("#back")) $("#back").onclick = () => window.WhippGoBack();
    if ($("#next")) $("#next").onclick = () => {
      if (state.onboard >= 6) {
        if (!state.prefs.cookingDays.length) state.prefs.cookingDays = [0, 1, 2, 3, 4];
        generate();
        go("congrats");
        return;
      }
      if (state.onboard === 5) {
        const raw = ($("#have") && $("#have").value) || "";
        state.prefs.alreadyHave = raw.split(",").map((s) => s.trim()).filter(Boolean);
      }
      state.onboard += 1;
      render();
      save();
    };
    if ($("#budget")) $("#budget").oninput = (e) => { state.prefs.budget = Number(e.target.value); render(); };
    if ($("#people-minus")) $("#people-minus").onclick = () => { state.prefs.people = Math.max(1, state.prefs.people - 1); render(); save(); };
    if ($("#people-plus")) $("#people-plus").onclick = () => { state.prefs.people = Math.min(8, state.prefs.people + 1); render(); save(); };
    if ($("#kid")) $("#kid").onclick = () => { state.prefs.kidFriendly = !state.prefs.kidFriendly; render(); save(); };
    all("[data-day]").forEach((btn) => btn.onclick = () => {
      const d = Number(btn.getAttribute("data-day"));
      state.prefs.cookingDays = toggle(state.prefs.cookingDays, d).sort((a, b) => a - b);
      render(); save();
    });
    all("[data-diet]").forEach((btn) => btn.onclick = () => {
      state.prefs.diets = toggle(state.prefs.diets, btn.getAttribute("data-diet"));
      render(); save();
    });
    all("[data-priority]").forEach((btn) => btn.onclick = () => {
      state.prefs.priorities = toggle(state.prefs.priorities, btn.getAttribute("data-priority"));
      render(); save();
    });
    all("[data-app]").forEach((btn) => btn.onclick = () => {
      state.prefs.kitchen = toggle(state.prefs.kitchen, btn.getAttribute("data-app"));
      if (!state.prefs.kitchen.length) state.prefs.kitchen = ["hob"];
      render(); save();
    });
    all("[data-store]").forEach((btn) => btn.onclick = () => {
      state.prefs.shop = btn.getAttribute("data-store");
      render(); save();
    });
    if ($("#storeq")) $("#storeq").oninput = (e) => { state.storeQuery = e.target.value; render(); const el = document.getElementById("storeq"); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
    all("[data-tab]").forEach((btn) => btn.onclick = () => { state.tab = btn.getAttribute("data-tab"); state.route = "home"; render(); save(); });
    all("[data-open]").forEach((btn) => btn.onclick = () => {
      const index = Number(btn.getAttribute("data-open"));
      const meal = state.plan.meals[index];
      go("recipe", { recipeId: meal.recipeId, mealIndex: index });
    });
    all("[data-recipe]").forEach((btn) => btn.onclick = () => {
      go("recipe", { recipeId: btn.getAttribute("data-recipe"), mealIndex: null });
    });
    all("[data-item]").forEach((box) => box.onchange = () => {
      state.checked[box.getAttribute("data-item")] = box.checked;
      save(); render();
    });
    all("[data-start]").forEach((btn) => btn.onclick = () => {
      state.prefs.weekStartDay = Number(btn.getAttribute("data-start"));
      render(); save();
    });
    if ($("#seeplan")) $("#seeplan").onclick = () => go("home", { tab: "plan" });
    if ($("#nextweek")) $("#nextweek").onclick = () => {
      if (!confirm("Your current meals and grocery list will be replaced.")) return;
      generate();
      go("congrats");
    };
    if ($("#swap")) $("#swap").onclick = () => {
      state.prefs.swapCounts = state.prefs.swapCounts || {};
      const id = state.recipeId;
      state.prefs.swapCounts[id] = (state.prefs.swapCounts[id] || 0) + 1;
      state.plan = WhippPlanner.swapMeal(state.plan, RECIPES, state.prefs, state.mealIndex, Date.now());
      const next = state.plan.meals[state.mealIndex];
      state.recipeId = next.recipeId;
      save();
      render();
    };
    if ($("#love")) $("#love").onclick = () => {
      state.prefs.lovedDishes = toggle(state.prefs.lovedDishes || [], state.recipeId);
      save(); render();
    };
    if ($("#cart")) $("#cart").onclick = () => {
      toast(state.prefs.shop === "kroger"
        ? "Kroger didn't answer. Try again, or pick a delivery app above."
        : "Walmart didn't answer. Try again, or pick a delivery app above.");
    };
    if ($("#reprefs")) $("#reprefs").onclick = () => {
      state.onboard = 0;
      state.plan = null;
      go("onboard");
    };
    if ($("#join")) $("#join").onclick = () => toast("This phone is already in a household. Leave it first.");
  }

  function boot() {
    if (!state.plan) state.route = "onboard";
    render();
  }

  window.onerror = function (msg) {
    const root = document.getElementById("app");
    if (root) {
      root.innerHTML = "<section class='screen'><p class='mark'>Whipp</p><p class='hint'>" + escapeHtml(String(msg)) + "</p></section>";
    }
  };

  const req = new XMLHttpRequest();
  req.onload = function () {
    if (req.status !== 200 && req.status !== 0) {
      window.onerror("Could not load recipes.");
      return;
    }
    try {
      RECIPES = JSON.parse(req.responseText);
      boot();
    } catch (e) {
      window.onerror(String(e && e.message ? e.message : e));
    }
  };
  req.onerror = function () {
    window.onerror("Could not load recipes.");
  };
  req.open("GET", "recipes.json");
  req.overrideMimeType("application/json");
  req.send();
})();
