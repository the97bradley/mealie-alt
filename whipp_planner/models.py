from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


INCLUSIVE_DIETS = frozenset(
    {"vegetarian", "vegan", "pescatarian", "halal", "kosher", "lowFodmap", "keto"}
)

DIET_ALLERGENS = {
    "vegan": {"dairy", "egg"},
    "glutenFree": {"gluten"},
    "dairyFree": {"dairy"},
    "nutFree": {"nuts"},
    "noEggs": {"egg"},
    "noSoy": {"soy"},
    "noSesame": {"sesame"},
    "noCelery": {"celery"},
    "noMustard": {"mustard"},
    "noSulphites": {"sulphites", "sulfites"},
    "noLupin": {"lupin"},
    "noShellfish": {"shellfish"},
    "noFish": {"fish"},
}

SPICE_RANK = {"none": 0, "mild": 1, "medium": 2, "hot": 3}

# Recovered from app.whipp.core.u83.q / Weights.toString
WEIGHTS = {
    "over_budget": 0.6,
    "repeat_protein": 0.5,
    "repeat_cuisine": 0.25,
    "recently_used": 0.7,
    "priority_match": 0.15,
    "treat_over_cap": 0.8,
    "value_lean": 0.12,
    "appliance_miss": 0.45,
    "kid_family": 0.5,
    "anchor_lead": 0.15,
    "specialist_over_cap": 0.8,
    "loved_lift": 0.5,
    "swapped_away": 0.6,
    "have_lead": 0.5,
}


@dataclass
class Preferences:
    shop: str = "walmart"
    budget: float = 80.0
    people: int = 2
    priorities: list[str] = field(default_factory=list)
    diets: list[str] = field(default_factory=list)
    kitchen: list[str] = field(default_factory=lambda: ["oven", "hob", "microwave"])
    dislikes: list[str] = field(default_factory=list)
    meals_per_day: int = 1
    lunch_only: bool = False
    nicer_prices: bool = False
    calorie_target: int | None = None
    protein_target: int | None = None
    cooking_days: list[int] = field(default_factory=lambda: [0, 1, 2, 3, 4])
    week_start_day: int = 0
    kid_friendly: bool = False
    already_have: list[str] = field(default_factory=list)
    plan_around_have: bool = True
    zip: str | None = None
    hidden_dishes: list[str] = field(default_factory=list)
    loved_dishes: list[str] = field(default_factory=list)
    swap_counts: dict[str, int] = field(default_factory=dict)

    def cooking_days_from(self, from_day: int = 0) -> list[int]:
        return [d for d in sorted({x for x in self.cooking_days if 0 <= x < 7}) if d >= from_day]


@dataclass
class PlannedMeal:
    recipe_id: str
    day: int
    slot: int
    name: str
    cost: float
    protein_type: str
    cuisine: str
    omitted: list[str] = field(default_factory=list)


@dataclass
class GroceryItem:
    name: str
    aisle: str
    amount: float
    unit: str
    est_price: float


@dataclass
class WeekPlan:
    store: str
    budget: float
    people: int
    meals: list[PlannedMeal]
    est_spent: float
    over_budget: bool
    meals_per_day: int
    groceries: list[GroceryItem] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "store": self.store,
            "budget": self.budget,
            "people": self.people,
            "estSpent": round(self.est_spent, 2),
            "overBudget": self.over_budget,
            "mealsPerDay": self.meals_per_day,
            "meals": [
                {
                    "recipeID": m.recipe_id,
                    "name": m.name,
                    "day": m.day,
                    "slot": m.slot,
                    "cost": round(m.cost, 2),
                    "proteinType": m.protein_type,
                    "cuisine": m.cuisine,
                }
                for m in self.meals
            ],
            "groceries": [
                {
                    "name": g.name,
                    "aisle": g.aisle,
                    "amount": g.amount,
                    "unit": g.unit,
                    "estPrice": round(g.est_price, 2),
                }
                for g in self.groceries
            ],
        }
