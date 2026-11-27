from __future__ import annotations

from collections import Counter
from typing import Any, Iterable

from .catalog import recipe_cost
from .models import DIET_ALLERGENS, INCLUSIVE_DIETS, Preferences, SPICE_RANK, WEIGHTS


def _text_blob(recipe: dict[str, Any]) -> str:
    parts = [recipe.get("name") or "", recipe.get("id") or ""]
    for ing in recipe.get("ingredients") or []:
        parts.append(str(ing.get("name") or ""))
        parts.extend(str(a) for a in (ing.get("allergens") or []))
    return " ".join(parts).lower()


def recipe_passes(recipe: dict[str, Any], prefs: Preferences) -> bool:
    rid = recipe.get("id") or ""
    if rid in prefs.hidden_dishes:
        return False

    diets = set(recipe.get("diets") or [])
    exclusive = set(recipe.get("exclusiveDiets") or [])
    selected = set(prefs.diets)
    for tag in selected & INCLUSIVE_DIETS:
        if tag not in diets:
            return False
    if exclusive and selected and not (exclusive & selected):
        return False

    blob = _text_blob(recipe)
    implied: set[str] = set()
    for tag in selected:
        implied.update(DIET_ALLERGENS.get(tag, ()))
    if any(a in blob for a in implied):
        return False
    if "noPork" in selected and "pork" in blob:
        return False
    if "noBeef" in selected and "beef" in blob:
        return False
    if "noLamb" in selected and "lamb" in blob:
        return False
    if "noSeedOils" in selected and any(x in blob for x in ("vegetable oil", "canola", "sunflower oil")):
        return False

    for dislike in prefs.dislikes:
        if dislike and dislike.lower() in blob:
            return False

    if prefs.kid_friendly and SPICE_RANK.get(str(recipe.get("spice") or "none"), 0) > 1:
        return False

    if "meatLover" in prefs.priorities:
        protein = str(recipe.get("proteinType") or "").lower()
        if protein in {"veg", "vegetarian", "vegan", "tofu", "bean", "lentil"}:
            return False

    kitchen = set(prefs.kitchen)
    needed = recipe.get("appliances") or []
    if "slowCooker" not in kitchen and needed == ["slowCooker"]:
        return False
    return True


def appliance_misses(recipe: dict[str, Any], kitchen: Iterable[str]) -> int:
    owned = set(kitchen)
    needed = [a for a in (recipe.get("appliances") or []) if a != "riceCooker"]
    return sum(1 for a in needed if a not in owned)


def priority_hits(recipe: dict[str, Any], prefs: Preferences) -> int:
    hits = 0
    recipe_priorities = set(recipe.get("priorities") or [])
    for p in prefs.priorities:
        if p == "quickPrep":
            if int(recipe.get("timeMinutes") or 99) <= 30:
                hits += 1
        elif p in recipe_priorities:
            hits += 1
    return hits


def score_recipe(
    recipe: dict[str, Any],
    prefs: Preferences,
    picked: list[dict[str, Any]],
    remaining_budget_per_meal: float,
    recent_ids: set[str],
    people: int,
) -> float:
    w = WEIGHTS
    cost = recipe_cost(recipe, people, prefs.shop)
    per_meal = max(remaining_budget_per_meal, 0.01)
    score = 1.0 - (max(0.0, cost - per_meal) * w["over_budget"] / per_meal)

    protein_counts = Counter(r.get("proteinType") for r in picked)
    n = protein_counts.get(recipe.get("proteinType")) or 0
    score -= (n * n) * w["repeat_protein"]

    if recipe.get("cuisine") in {r.get("cuisine") for r in picked}:
        score -= w["repeat_cuisine"]

    family = recipe.get("id")
    if family in recent_ids:
        score -= w["recently_used"]
    elif family in prefs.loved_dishes:
        score += w["loved_lift"]

    if prefs.swap_counts.get(family or "", 0) >= 3:
        score -= w["swapped_away"]

    score += priority_hits(recipe, prefs) * w["priority_match"]

    days = max(1, len(prefs.cooking_days_from()))
    treat_cap = max(1, max(1, prefs.meals_per_day) * days // 5)
    treats = sum(1 for r in picked if r.get("tier") == "treat")
    if recipe.get("tier") == "treat" and treats >= treat_cap:
        score -= w["treat_over_cap"]

    familiarity = recipe.get("familiarity") or "variety"
    specialists = sum(1 for r in picked if r.get("familiarity") == "specialist")
    if familiarity == "anchor":
        score += w["anchor_lead"]
    elif familiarity == "specialist" and specialists >= treat_cap:
        score -= w["specialist_over_cap"]

    lean = max(0.0, min(1.0, 1.0 - (per_meal / 7.0)))
    if recipe.get("tier") == "budget":
        score += w["value_lean"] * lean

    score -= w["appliance_miss"] * appliance_misses(recipe, prefs.kitchen)

    if prefs.kid_friendly and recipe.get("family"):
        score += w["kid_family"]

    if prefs.plan_around_have and prefs.already_have:
        names = " ".join(str(i.get("name") or "") for i in recipe.get("ingredients") or []).lower()
        if any(item.lower() in names for item in prefs.already_have):
            score += w["have_lead"]

    return max(score, 0.01)
