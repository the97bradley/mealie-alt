"""Map a Whipp week plan onto Mealie's household meal-plan and shopping-list APIs.

Mealie stores one meal-plan row per date/slot (`POST /api/households/mealplans`)
and can dump a recipe's ingredients onto a list
(`POST /api/households/shopping/lists/{id}/recipe`).
This adapter emits those payloads. Recipe IDs must already exist in Mealie;
match on slug (Whipp recipe id) or an explicit map.
"""

from __future__ import annotations

import json
import urllib.error
import urllib.request
from datetime import date, timedelta
from typing import Any

from .models import WeekPlan

SLOT_TO_ENTRY = {0: "dinner", 1: "lunch", 2: "breakfast"}


def mealie_mealplan_entries(
    plan: WeekPlan,
    week_start: date,
    recipe_ids: dict[str, str],
) -> list[dict[str, Any]]:
    entries = []
    for meal in plan.meals:
        mealie_id = recipe_ids.get(meal.recipe_id)
        if not mealie_id:
            continue
        entries.append(
            {
                "date": (week_start + timedelta(days=meal.day)).isoformat(),
                "entryType": SLOT_TO_ENTRY.get(meal.slot, "dinner"),
                "recipeId": mealie_id,
            }
        )
    return entries


def mealie_shopping_additions(
    plan: WeekPlan,
    recipe_ids: dict[str, str],
) -> list[dict[str, Any]]:
    seen: dict[str, int] = {}
    for meal in plan.meals:
        mealie_id = recipe_ids.get(meal.recipe_id)
        if not mealie_id:
            continue
        seen[mealie_id] = seen.get(mealie_id, 0) + 1
    return [
        {"recipeId": rid, "recipeIncrementQuantity": qty}
        for rid, qty in seen.items()
    ]


class MealieClient:
    def __init__(self, base_url: str, token: str):
        self.base_url = base_url.rstrip("/")
        self.token = token

    def _request(self, method: str, path: str, body: Any | None = None) -> Any:
        data = None if body is None else json.dumps(body).encode()
        req = urllib.request.Request(
            self.base_url + path,
            data=data,
            method=method,
            headers={
                "Authorization": f"Bearer {self.token}",
                "Content-Type": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                raw = resp.read()
        except urllib.error.HTTPError as exc:
            raise RuntimeError(f"Mealie {method} {path} failed: {exc.code} {exc.read()[:300]!r}") from exc
        return json.loads(raw) if raw else None

    def push_week(
        self,
        plan: WeekPlan,
        week_start: date,
        recipe_ids: dict[str, str],
        shopping_list_id: str | None = None,
    ) -> dict[str, Any]:
        created = []
        for entry in mealie_mealplan_entries(plan, week_start, recipe_ids):
            created.append(self._request("POST", "/api/households/mealplans", entry))
        shop = None
        if shopping_list_id:
            additions = mealie_shopping_additions(plan, recipe_ids)
            if additions:
                shop = self._request(
                    "POST",
                    f"/api/households/shopping/lists/{shopping_list_id}/recipe",
                    additions,
                )
        return {"mealplans": created, "shoppingList": shop}
