from __future__ import annotations

import argparse
import json
from datetime import date
from pathlib import Path

from .catalog import load_recipes
from .generate import generate_week
from .mealie import MealieClient, mealie_mealplan_entries
from .models import Preferences


def _prefs(ns: argparse.Namespace) -> Preferences:
    diets = ns.diet or []
    return Preferences(
        shop=ns.store,
        budget=ns.budget,
        people=ns.people,
        diets=diets,
        dislikes=ns.dislike or [],
        priorities=ns.priority or [],
        kitchen=ns.kitchen or ["oven", "hob", "microwave"],
        meals_per_day=ns.meals_per_day,
        cooking_days=ns.days if ns.days is not None else [0, 1, 2, 3, 4],
        kid_friendly=ns.kid_friendly,
    )


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description="Generate a Whipp-style week plan for Mealie")
    p.add_argument("--catalog", required=True, help="recipes.json (Whipp catalog shape)")
    p.add_argument("--store", default="walmart")
    p.add_argument("--budget", type=float, default=80)
    p.add_argument("--people", type=int, default=2)
    p.add_argument("--diet", action="append")
    p.add_argument("--dislike", action="append")
    p.add_argument("--priority", action="append")
    p.add_argument("--kitchen", action="append")
    p.add_argument("--meals-per-day", type=int, default=1)
    p.add_argument("--days", type=int, nargs="*", help="0=Mon … 6=Sun relative to week start")
    p.add_argument("--kid-friendly", action="store_true")
    p.add_argument("--seed", type=int, default=1)
    p.add_argument("--week-start", help="ISO date for Mealie mapping")
    p.add_argument("--recipe-map", help="JSON {whippId: mealieUuid}")
    p.add_argument("--mealie", help="Mealie base URL to POST the plan")
    p.add_argument("--token", help="Mealie API token")
    p.add_argument("--shopping-list", help="Mealie shopping list UUID")
    ns = p.parse_args(argv)

    recipes = load_recipes(ns.catalog)
    plan = generate_week(recipes, _prefs(ns), seed=ns.seed)
    print(json.dumps(plan.to_dict(), indent=2))

    if ns.mealie:
        if not ns.token or not ns.recipe_map or not ns.week_start:
            raise SystemExit("--mealie needs --token, --recipe-map and --week-start")
        mapping = json.loads(Path(ns.recipe_map).read_text())
        start = date.fromisoformat(ns.week_start)
        client = MealieClient(ns.mealie, ns.token)
        result = client.push_week(plan, start, mapping, ns.shopping_list)
        print(json.dumps({"pushed": True, "entries": len(result["mealplans"])}, indent=2))
    elif ns.recipe_map and ns.week_start:
        mapping = json.loads(Path(ns.recipe_map).read_text())
        start = date.fromisoformat(ns.week_start)
        print(json.dumps(mealie_mealplan_entries(plan, start, mapping), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
