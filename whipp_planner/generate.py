from __future__ import annotations

import random
from collections import defaultdict
from typing import Any, Iterable

from .catalog import ingredient_unit_price, recipe_cost
from .models import GroceryItem, PlannedMeal, Preferences, WeekPlan
from .scoring import recipe_passes, score_recipe
from .stores import index_for, market_for


def _pick(weighted: list[tuple[dict[str, Any], float]], rng: random.Random) -> dict[str, Any]:
    total = sum(w for _, w in weighted)
    if total <= 0:
        return weighted[rng.randrange(len(weighted))][0]
    cursor = rng.random() * total
    for recipe, weight in weighted:
        if cursor < weight:
            return recipe
        cursor -= weight
    return weighted[-1][0]


def generate_week(
    recipes: Iterable[dict[str, Any]],
    prefs: Preferences,
    *,
    recent_ids: Iterable[str] = (),
    seed: int | None = None,
    from_day: int = 0,
) -> WeekPlan:
    rng = random.Random(seed)
    catalog = [r for r in recipes if recipe_passes(r, prefs)]
    days = prefs.cooking_days_from(from_day)
    slots_needed = max(0, len(days) * max(1, prefs.meals_per_day))
    if slots_needed == 0 or not catalog:
        return WeekPlan(
            store=prefs.shop,
            budget=prefs.budget,
            people=prefs.people,
            meals=[],
            est_spent=0.0,
            over_budget=False,
            meals_per_day=prefs.meals_per_day,
        )

    remaining = float(prefs.budget)
    per_meal = max(remaining / slots_needed, 0.01)
    recent = set(recent_ids)
    picked: list[dict[str, Any]] = []
    meals: list[PlannedMeal] = []

    for day in days:
        for slot in range(max(1, prefs.meals_per_day)):
            left = slots_needed - len(meals)
            per_meal = max(remaining / max(left, 1), 0.01)
            weighted = [
                (recipe, score_recipe(recipe, prefs, picked, per_meal, recent, prefs.people))
                for recipe in catalog
            ]
            recipe = _pick(weighted, rng)
            cost = recipe_cost(recipe, prefs.people, prefs.shop)
            remaining -= cost
            picked.append(recipe)
            meals.append(
                PlannedMeal(
                    recipe_id=recipe["id"],
                    day=day,
                    slot=slot,
                    name=recipe.get("name") or recipe["id"],
                    cost=cost,
                    protein_type=str(recipe.get("proteinType") or ""),
                    cuisine=str(recipe.get("cuisine") or ""),
                )
            )

    spent = sum(m.cost for m in meals)
    groceries = _groceries(picked, prefs.people, prefs.shop)
    return WeekPlan(
        store=prefs.shop,
        budget=prefs.budget,
        people=prefs.people,
        meals=meals,
        est_spent=spent,
        over_budget=spent > prefs.budget + 0.01,
        meals_per_day=prefs.meals_per_day,
        groceries=groceries,
    )


def _groceries(recipes: list[dict[str, Any]], people: int, shop: str) -> list[GroceryItem]:
    buckets: dict[tuple[str, str, str], dict[str, float]] = defaultdict(
        lambda: {"amount": 0.0, "price": 0.0}
    )
    market = market_for(shop)
    idx = index_for(shop)
    for recipe in recipes:
        serves = max(int(recipe.get("serves") or 1), 1)
        scale = people / serves
        for ing in recipe.get("ingredients") or []:
            if ing.get("isStaple"):
                continue
            key = (ing.get("name") or "item", ing.get("aisle") or "other", ing.get("unit") or "")
            buckets[key]["amount"] += float(ing.get("amount") or 0) * scale
            buckets[key]["price"] += ingredient_unit_price(ing, market) * scale * idx
    items = [
        GroceryItem(name=n, aisle=a, amount=v["amount"], unit=u, est_price=v["price"])
        for (n, a, u), v in buckets.items()
    ]
    items.sort(key=lambda g: (g.aisle, g.name))
    return items
