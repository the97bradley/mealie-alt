import unittest
from types import SimpleNamespace

from mealie.services.meal_plan.whipp import _diet_tags, _minutes


class WhippCatalogTests(unittest.TestCase):
    def test_diet_tags_from_common_names(self):
        recipe = SimpleNamespace(
            tags=[SimpleNamespace(name="Vegan"), SimpleNamespace(name="Gluten Free")],
            extras={},
        )
        self.assertEqual(set(_diet_tags(recipe)), {"vegan", "glutenFree"})

    def test_minutes_from_seconds(self):
        recipe = SimpleNamespace(total_time_seconds=1800, perform_time_seconds=None)
        self.assertEqual(_minutes(recipe), 30)
