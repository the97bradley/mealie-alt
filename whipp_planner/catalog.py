from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .stores import index_for, market_for


def load_recipes(path: str | Path) -> list[dict[str, Any]]:
    data = json.loads(Path(path).read_text())
    if isinstance(data, dict) and "recipes" in data:
        return list(data["recipes"])
    if isinstance(data, list):
        return data
    raise ValueError("catalog must be a recipe list or {recipes: [...]}")


def ingredient_unit_price(ingredient: dict[str, Any], market: str) -> float:
    prices = ingredient.get("prices") or {}
    if market in prices and prices[market] is not None:
        return float(prices[market])
    if market == "us" and ingredient.get("priceUS") is not None:
        return float(ingredient["priceUS"])
    if ingredient.get("price") is not None:
        return float(ingredient["price"])
    return 0.0


def recipe_cost(recipe: dict[str, Any], people: int, shop: str) -> float:
    serves = max(int(recipe.get("serves") or 1), 1)
    market = market_for(shop)
    total = sum(ingredient_unit_price(ing, market) for ing in recipe.get("ingredients") or [])
    return index_for(shop) * (total * people / serves)


def scaled_ingredients(recipe: dict[str, Any], people: int) -> list[dict[str, Any]]:
    serves = max(int(recipe.get("serves") or 1), 1)
    scale = people / serves
    out = []
    for ing in recipe.get("ingredients") or []:
        if ing.get("isStaple"):
            continue
        amount = float(ing.get("amount") or 0) * scale
        out.append(
            {
                "name": ing.get("name") or "item",
                "aisle": ing.get("aisle") or "other",
                "amount": amount,
                "unit": ing.get("unit") or "",
                "price": float(ing.get("price") or 0) * scale,
            }
        )
    return out
