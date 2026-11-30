from __future__ import annotations

import json
from datetime import date
from pathlib import Path
import unittest

from whipp_planner.catalog import load_recipes, recipe_cost
from whipp_planner.generate import generate_week
from whipp_planner.mealie import mealie_mealplan_entries, mealie_shopping_additions
from whipp_planner.models import Preferences
from whipp_planner.scoring import recipe_passes

FIXTURE = Path(__file__).parent / "fixtures" / "recipes.json"


class PlannerTests(unittest.TestCase):
    def setUp(self):
        self.recipes = load_recipes(FIXTURE)

    def test_vegan_drops_meat_and_fish(self):
        prefs = Preferences(diets=["vegan"], cooking_days=[0, 1, 2, 3, 4])
        plan = generate_week(self.recipes, prefs, seed=2)
        ids = {m.recipe_id for m in plan.meals}
        self.assertTrue(ids)
        self.assertTrue(ids <= {"chickpea-stew", "tofu-stir-fry", "lentil-dal"})
        self.assertNotIn("chicken-traybake", ids)
        self.assertNotIn("pork-chops", ids)
        self.assertNotIn("salmon-bowl", ids)

    def test_no_pork_and_dislikes(self):
        prefs = Preferences(diets=["noPork"], dislikes=["salmon"], cooking_days=[0, 1, 2])
        plan = generate_week(self.recipes, prefs, seed=3)
        ids = {m.recipe_id for m in plan.meals}
        self.assertNotIn("pork-chops", ids)
        self.assertNotIn("salmon-bowl", ids)

    def test_kid_friendly_blocks_hot(self):
        prefs = Preferences(kid_friendly=True, diets=["vegan"], cooking_days=[0, 1, 2, 3])
        plan = generate_week(self.recipes, prefs, seed=4)
        self.assertNotIn("lentil-dal", {m.recipe_id for m in plan.meals})

    def test_people_scales_cost(self):
        cheap = next(r for r in self.recipes if r["id"] == "chickpea-stew")
        two = recipe_cost(cheap, 2, "walmart")
        four = recipe_cost(cheap, 4, "walmart")
        self.assertAlmostEqual(four, two * 2, places=4)

    def test_store_index_changes_cost(self):
        recipe = next(r for r in self.recipes if r["id"] == "chicken-traybake")
        kroger = recipe_cost(recipe, 2, "kroger")
        whole = recipe_cost(recipe, 2, "wholeFoods")
        aldi = recipe_cost(recipe, 2, "aldiUS")
        self.assertGreater(whole, kroger)
        self.assertLess(aldi, kroger)

    def test_tight_budget_sets_over_budget_flag(self):
        tight = Preferences(budget=8, people=2, cooking_days=[0, 1, 2, 3, 4])
        loose = Preferences(budget=400, people=2, cooking_days=[0, 1, 2, 3, 4])
        tight_plan = generate_week(self.recipes, tight, seed=5)
        loose_plan = generate_week(self.recipes, loose, seed=5)
        self.assertTrue(tight_plan.meals)
        self.assertTrue(tight_plan.over_budget)
        self.assertFalse(loose_plan.over_budget)
        self.assertLess(tight_plan.est_spent, loose_plan.est_spent + 1e-6)

    def test_mealie_payload_shape(self):
        prefs = Preferences(cooking_days=[0, 1], meals_per_day=1)
        plan = generate_week(self.recipes, prefs, seed=1)
        mapping = {m.recipe_id: f"uuid-{m.recipe_id}" for m in plan.meals}
        entries = mealie_mealplan_entries(plan, date(2026, 11, 23), mapping)
        self.assertEqual(len(entries), len(plan.meals))
        self.assertEqual(entries[0]["date"], "2026-11-23")
        self.assertIn(entries[0]["entryType"], {"dinner", "lunch", "breakfast"})
        self.assertTrue(entries[0]["recipeId"].startswith("uuid-"))
        additions = mealie_shopping_additions(plan, mapping)
        self.assertTrue(all("recipeId" in row and "recipeIncrementQuantity" in row for row in additions))

    def test_hidden_dish_filtered(self):
        prefs = Preferences(hidden_dishes=["chickpea-stew"], diets=["vegan"])
        self.assertFalse(recipe_passes(self.recipes[0], prefs))

    def test_cli_json(self):
        from whipp_planner.cli import main
        import io
        import sys

        buf = io.StringIO()
        old = sys.stdout
        sys.stdout = buf
        try:
            rc = main(["--catalog", str(FIXTURE), "--diet", "vegan", "--people", "3", "--budget", "40", "--seed", "9"])
        finally:
            sys.stdout = old
        self.assertEqual(rc, 0)
        payload = json.loads(buf.getvalue())
        self.assertEqual(payload["people"], 3)
        self.assertTrue(payload["meals"])


if __name__ == "__main__":
    unittest.main()
